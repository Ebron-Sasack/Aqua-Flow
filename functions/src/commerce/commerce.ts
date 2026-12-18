import {FieldValue} from "firebase-admin/firestore";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {adminDb} from "../config/firebase";
import {requireRole} from "../middleware/auth";

type OrderStatus = "confirmed" | "shipped" | "delivered" | "cancelled";
type CartLine = {productId: string; quantity: number};

const users = adminDb.collection("users");
const products = adminDb.collection("products");
const orders = adminDb.collection("orders");
const categories = adminDb.collection("categories");

function cleanText(value: unknown, label: string, max = 160): string {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new HttpsError("invalid-argument", `${label} is required.`);
  }
  return value.trim();
}

function parseCartItems(value: unknown): CartLine[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    throw new HttpsError("invalid-argument", "Your cart is empty or too large.");
  }
  const lines = value.map((line) => {
    const item = line as Partial<CartLine>;
    if (typeof item.productId !== "string" || !item.productId.trim() ||
        !Number.isInteger(item.quantity) || Number(item.quantity) < 1 || Number(item.quantity) > 200) {
      throw new HttpsError("invalid-argument", "Invalid cart item.");
    }
    return {productId: item.productId, quantity: Number(item.quantity)};
  });
  if (new Set(lines.map((line) => line.productId)).size !== lines.length) {
    throw new HttpsError("invalid-argument", "Duplicate products are not allowed in the cart.");
  }
  return lines;
}

// A single cloud cart per account; the mobile app keeps an AsyncStorage copy for fast rendering.
export const getMyCart = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const snapshot = await users.doc(user.uid).collection("carts").doc("current").get();
  return {success: true, items: snapshot.exists ? snapshot.data()?.items ?? [] : []};
});

export const saveMyCart = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const items = request.data?.items == null || (Array.isArray(request.data.items) && request.data.items.length === 0) ? [] : parseCartItems(request.data.items);
  await users.doc(user.uid).collection("carts").doc("current").set({
    items, updatedAt: FieldValue.serverTimestamp(),
  }, {merge: true});
  return {success: true};
});

// Categories are centrally managed by Admin. Customers receive active categories through this callable.
export const getActiveCategories = onCall(async (request) => {
  await requireRole(request, ["customer", "dealer"]);
  const snapshot = await categories.where("status", "==", "active").orderBy("displayOrder", "asc").limit(100).get();
  return {success: true, categories: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const getCategories = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const snapshot = await categories.orderBy("displayOrder", "asc").limit(200).get();
  return {success: true, categories: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const saveCategory = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const {categoryId, name, description = "", imageUrl = "", displayOrder = 0, status = "active"} = request.data ?? {};
  const categoryName = cleanText(name, "Category name", 80);
  if (typeof description !== "string" || typeof imageUrl !== "string" ||
      !Number.isInteger(displayOrder) || !["active", "inactive"].includes(status)) {
    throw new HttpsError("invalid-argument", "Invalid category details.");
  }
  const payload = {name: categoryName, description: description.trim(), imageUrl: imageUrl.trim(),
    displayOrder, status, updatedAt: FieldValue.serverTimestamp()};
  if (categoryId) {
    if (typeof categoryId !== "string") throw new HttpsError("invalid-argument", "Invalid category ID.");
    await categories.doc(categoryId).update(payload);
    return {success: true, categoryId};
  }
  const ref = await categories.add({...payload, createdAt: FieldValue.serverTimestamp()});
  return {success: true, categoryId: ref.id};
});

export const deactivateCategory = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const categoryId = cleanText(request.data?.categoryId, "Category ID");
  const linked = await products.where("categoryId", "==", categoryId).where("status", "==", "active").limit(1).get();
  if (!linked.empty) throw new HttpsError("failed-precondition", "Move active products to another category before deactivating this category.");
  await categories.doc(categoryId).update({status: "inactive", updatedAt: FieldValue.serverTimestamp()});
  return {success: true};
});

// Customer order placement. Prices and availability are always read from Firestore, never trusted from the app.
export const createCustomerOrder = onCall(async (request) => {
  const user = await requireRole(request, ["customer"]);
  const items = parseCartItems(request.data?.items);
  const address = request.data?.shippingAddress;
  if (!address || typeof address !== "object") throw new HttpsError("invalid-argument", "Delivery address is required.");
  const shippingAddress = {
    fullName: cleanText(address.fullName, "Recipient name"),
    phone: cleanText(address.phone, "Phone number", 20),
    line1: cleanText(address.line1, "Address"),
    line2: typeof address.line2 === "string" ? address.line2.trim() : "",
    city: cleanText(address.city, "City"),
    state: cleanText(address.state, "State"),
    postalCode: cleanText(address.postalCode, "PIN code", 12),
  };
  const paymentMethod = request.data?.paymentMethod;
  if (paymentMethod !== "cod") {
    throw new HttpsError("failed-precondition", "Online payment checkout is not configured yet.");
  }

  const orderRef = orders.doc();
  const result = await adminDb.runTransaction(async (tx) => {
    const productDocs = await Promise.all(items.map((item) => tx.get(products.doc(item.productId))));
    const orderItems = [];
    let total = 0;
    for (let i = 0; i < items.length; i++) {
      const line = items[i];
      const doc = productDocs[i];
      if (!doc.exists) throw new HttpsError("not-found", "A product in your cart no longer exists.");
      const data = doc.data()!;
      if (data.status !== "active") throw new HttpsError("failed-precondition", `${data.name ?? "A product"} is unavailable.`);
      const stock = Number(data.retailStock ?? data.stockQuantity ?? 0);
      if (!Number.isInteger(stock) || stock < line.quantity) {
        throw new HttpsError("failed-precondition", `${data.name ?? "A product"} does not have enough stock.`);
      }
      const unitPrice = Number(data.retailPrice);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new HttpsError("failed-precondition", "Product price is invalid.");
      total += unitPrice * line.quantity;
      orderItems.push({productId: doc.id, name: String(data.name ?? ""), sku: String(data.sku ?? ""),
        imageUrl: String(data.imageUrl ?? ""), unitPrice, quantity: line.quantity, lineTotal: unitPrice * line.quantity});
      tx.update(doc.ref, {retailStock: stock - line.quantity, updatedAt: FieldValue.serverTimestamp()});
    }
    tx.create(orderRef, {
      userId: user.uid, userEmail: user.email, orderType: "customer", items: orderItems,
      subtotal: total, total, shippingAddress, paymentMethod: "cod", paymentStatus: "pending",
      status: "confirmed" satisfies OrderStatus, createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {total};
  });
  await users.doc(user.uid).collection("carts").doc("current").set({items: [], updatedAt: FieldValue.serverTimestamp()}, {merge: true});
  return {success: true, orderId: orderRef.id, total: result.total, message: "Your order is confirmed."};
});

export const getMyOrders = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const snapshot = await orders.where("userId", "==", user.uid).orderBy("createdAt", "desc").limit(100).get();
  return {success: true, orders: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const getOrders = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const snapshot = await orders.orderBy("createdAt", "desc").limit(200).get();
  return {success: true, orders: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const updateOrderStatus = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const orderId = cleanText(request.data?.orderId, "Order ID");
  const status = request.data?.status as OrderStatus;
  if (!["shipped", "delivered"].includes(status)) throw new HttpsError("invalid-argument", "Admin can move confirmed orders to shipped or shipped orders to delivered.");
  const ref = orders.doc(orderId);
  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists) throw new HttpsError("not-found", "Order not found.");
    const current = doc.data()!.status;
    if ((status === "shipped" && current !== "confirmed") || (status === "delivered" && current !== "shipped")) {
      throw new HttpsError("failed-precondition", "Invalid order status transition.");
    }
    tx.update(ref, {status, updatedAt: FieldValue.serverTimestamp(), ...(status === "shipped" ? {shippedAt: FieldValue.serverTimestamp()} : {deliveredAt: FieldValue.serverTimestamp()})});
  });
  return {success: true};
});

export const cancelMyOrder = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const orderId = cleanText(request.data?.orderId, "Order ID");
  const reason = typeof request.data?.reason === "string" ? request.data.reason.trim().slice(0, 300) : "";
  const ref = orders.doc(orderId);
  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists || doc.data()?.userId !== user.uid) throw new HttpsError("not-found", "Order not found.");
    const data = doc.data()!;
    if (data.status !== "confirmed") throw new HttpsError("failed-precondition", "Orders can only be cancelled before shipment.");
    if (data.orderType === "customer") {
      for (const item of data.items ?? []) {
        const productRef = products.doc(item.productId);
        const productDoc = await tx.get(productRef);
        if (productDoc.exists) tx.update(productRef, {retailStock: Number(productDoc.data()?.retailStock ?? 0) + Number(item.quantity), updatedAt: FieldValue.serverTimestamp()});
      }
    }
    tx.update(ref, {status: "cancelled", cancellationReason: reason, cancelledAt: FieldValue.serverTimestamp(),
      refundStatus: data.paymentMethod === "cod" ? "not_required" : "pending", updatedAt: FieldValue.serverTimestamp()});
  });
  return {success: true};
});

// Dealer requests begin on a customer account. Approval is the only operation that grants dealer role.
export const submitDealerApplication = onCall(async (request) => {
  const user = await requireRole(request, ["customer"]);
  const businessName = cleanText(request.data?.businessName, "Business name", 120);
  const businessAddress = cleanText(request.data?.businessAddress, "Business address", 500);
  const phone = cleanText(request.data?.phone, "Contact number", 20);
  const existing = await adminDb.collection("dealerApplications").where("userId", "==", user.uid).where("status", "==", "pending").limit(1).get();
  if (!existing.empty) throw new HttpsError("already-exists", "You already have a pending dealer application.");
  const ref = await adminDb.collection("dealerApplications").add({
    userId: user.uid, email: user.email, businessName, businessAddress, phone,
    status: "pending", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  return {success: true, applicationId: ref.id};
});

export const getDealerApplications = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const snapshot = await adminDb.collection("dealerApplications").orderBy("createdAt", "desc").limit(200).get();
  return {success: true, applications: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const reviewDealerApplication = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const applicationId = cleanText(request.data?.applicationId, "Application ID");
  const decision = request.data?.decision;
  if (!["approved", "rejected"].includes(decision)) throw new HttpsError("invalid-argument", "Choose approve or reject.");
  await adminDb.runTransaction(async (tx) => {
    const ref = adminDb.collection("dealerApplications").doc(applicationId);
    const application = await tx.get(ref);
    if (!application.exists || application.data()?.status !== "pending") throw new HttpsError("failed-precondition", "Application is no longer pending.");
    const userRef = users.doc(String(application.data()?.userId));
    const profile = await tx.get(userRef);
    if (!profile.exists || profile.data()?.role !== "customer") throw new HttpsError("failed-precondition", "Customer account is unavailable.");
    tx.update(ref, {status: decision, reviewedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
    if (decision === "approved") tx.update(userRef, {role: "dealer", businessName: application.data()?.businessName,
      businessAddress: application.data()?.businessAddress, phone: application.data()?.phone, updatedAt: FieldValue.serverTimestamp()});
  });
  return {success: true};
});

export const subscribeToProduct = onCall(async (request) => {
  const user = await requireRole(request, ["customer"]);
  const productId = cleanText(request.data?.productId, "Product ID");
  const product = await products.doc(productId).get();
  if (!product.exists || product.data()?.status !== "active") throw new HttpsError("not-found", "Product not found.");
  if (Number(product.data()?.retailStock ?? 0) > 0) throw new HttpsError("failed-precondition", "This product is currently in stock.");
  const ref = adminDb.collection("productSubscriptions").doc(`${user.uid}_${productId}`);
  await ref.set({userId: user.uid, productId, status: "active", createdAt: FieldValue.serverTimestamp()}, {merge: true});
  return {success: true};
});

export const restockProduct = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const productId = cleanText(request.data?.productId, "Product ID");
  const quantity = request.data?.retailStock;
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > 100000) throw new HttpsError("invalid-argument", "Enter a valid retail stock quantity.");
  const productRef = products.doc(productId);
  const productDoc = await productRef.get();
  if (!productDoc.exists) throw new HttpsError("not-found", "Product not found.");
  await productRef.update({retailStock: quantity, updatedAt: FieldValue.serverTimestamp()});
  if (quantity > 0) {
    const subscriptions = await adminDb.collection("productSubscriptions").where("productId", "==", productId).where("status", "==", "active").get();
    const batch = adminDb.batch();
    for (const sub of subscriptions.docs) {
      batch.set(adminDb.collection("notifications").doc(), {userId: sub.data().userId, type: "back_in_stock",
        title: "Back in stock", message: `${productDoc.data()?.name ?? "A product"} is available again.`,
        productId, isRead: false, createdAt: FieldValue.serverTimestamp()});
      batch.update(sub.ref, {status: "notified", notifiedAt: FieldValue.serverTimestamp()});
    }
    await batch.commit();
  }
  return {success: true};
});


export const getDashboardSummary = onCall(async (request) => {
  await requireRole(request, ["admin"]);
  const [ordersCount, customersCount, dealersCount, productsCount, pendingApplicationsCount, outOfStockCount] = await Promise.all([
    orders.count().get(),
    users.where("role", "==", "customer").count().get(),
    users.where("role", "==", "dealer").count().get(),
    products.where("status", "==", "active").count().get(),
    adminDb.collection("dealerApplications").where("status", "==", "pending").count().get(),
    products.where("status", "==", "active").where("retailStock", "<=", 0).count().get(),
  ]);
  return {
    success: true,
    summary: {
      totalOrders: ordersCount.data().count,
      customers: customersCount.data().count,
      dealers: dealersCount.data().count,
      activeProducts: productsCount.data().count,
      pendingDealerApplications: pendingApplicationsCount.data().count,
      outOfStockProducts: outOfStockCount.data().count,
    },
  };
});
