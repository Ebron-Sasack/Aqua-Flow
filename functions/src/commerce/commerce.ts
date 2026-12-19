import {FieldValue} from "firebase-admin/firestore";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {defineSecret} from "firebase-functions/params";
import {adminDb} from "../config/firebase";
import {requireRole} from "../middleware/auth";

type OrderStatus = "confirmed" | "shipped" | "delivered" | "cancelled";
type CartLine = {productId: string; quantity: number};

const users = adminDb.collection("users");
const products = adminDb.collection("products");
const orders = adminDb.collection("orders");
const categories = adminDb.collection("categories");
const razorpayKeyId = defineSecret("RAZORPAY_KEY_ID");
const razorpayKeySecret = defineSecret("RAZORPAY_KEY_SECRET");


export async function notifyProductSubscribersBackInStock(productId: string, productName: string) {
  const subscriptions = await adminDb.collection("productSubscriptions")
    .where("productId", "==", productId).where("status", "==", "active").get();
  if (subscriptions.empty) return;
  const batch = adminDb.batch();
  for (const sub of subscriptions.docs) {
    batch.set(adminDb.collection("notifications").doc(), {
      userId: sub.data().userId, type: "back_in_stock", title: "Back in stock",
      message: `${productName} is available again.`, productId, isRead: false,
      createdAt: FieldValue.serverTimestamp(),
    });
    batch.update(sub.ref, {status: "notified", notifiedAt: FieldValue.serverTimestamp()});
  }
  await batch.commit();
}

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
        !Number.isInteger(item.quantity) || Number(item.quantity) < 1 || Number(item.quantity) > 100000) {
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
    const outOfStockProducts: string[] = [];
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
      if (stock === line.quantity) outOfStockProducts.push(String(data.name ?? "A product"));
    }
    tx.create(orderRef, {
      userId: user.uid, userEmail: user.email, orderType: "customer", items: orderItems,
      subtotal: total, total, shippingAddress, paymentMethod: "cod", paymentStatus: "pending",
      status: "confirmed" satisfies OrderStatus, createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {total, outOfStockProducts};
  });
  if (result.outOfStockProducts.length) {
    const admins = await users.where("role", "==", "admin").where("status", "==", "active").get();
    const batch = adminDb.batch();
    for (const admin of admins.docs) for (const productName of result.outOfStockProducts) {
      batch.set(adminDb.collection("notifications").doc(), {userId: admin.id, type: "out_of_stock",
        title: "Product out of stock", message: `${productName} has reached zero retail stock.`, isRead: false,
        createdAt: FieldValue.serverTimestamp()});
    }
    await batch.commit();
  }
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

export const cancelMyOrder = onCall({secrets: [razorpayKeyId, razorpayKeySecret]}, async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const orderId = cleanText(request.data?.orderId, "Order ID");
  const reason = typeof request.data?.reason === "string" ? request.data.reason.trim().slice(0, 300) : "";
  const ref = orders.doc(orderId);
  const beforeCancel = await ref.get();
  if (!beforeCancel.exists || beforeCancel.data()?.userId !== user.uid) throw new HttpsError("not-found", "Order not found.");
  const beforeData = beforeCancel.data()!;
  if (beforeData.status !== "confirmed" && beforeData.status !== "pending_payment") throw new HttpsError("failed-precondition", "Orders can only be cancelled before shipment.");
  if (beforeData.paymentLinkId && beforeData.paymentStatus !== "paid") {
    const credentials = Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString("base64");
    const paymentStatusResponse = await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(String(beforeData.paymentLinkId))}`, {headers: {"Authorization": `Basic ${credentials}`}});
    const paymentLink = await paymentStatusResponse.json() as {status?: string};
    if (!paymentStatusResponse.ok) throw new HttpsError("unavailable", "Unable to check the online payment before cancellation.");
    if (paymentLink.status === "paid") throw new HttpsError("failed-precondition", "Payment is already completed. Verify payment before cancelling.");
    if (paymentLink.status !== "cancelled" && paymentLink.status !== "expired") {
      await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(String(beforeData.paymentLinkId))}/cancel`, {method: "POST", headers: {"Authorization": `Basic ${credentials}`}});
    }
  }
  await adminDb.runTransaction(async (tx) => {
    const doc = await tx.get(ref);
    if (!doc.exists || doc.data()?.userId !== user.uid) throw new HttpsError("not-found", "Order not found.");
    const data = doc.data()!;
    if (data.status !== "confirmed" && data.status !== "pending_payment") throw new HttpsError("failed-precondition", "Orders can only be cancelled before shipment.");
    if (data.orderType === "customer" && data.status === "confirmed") {
      for (const item of data.items ?? []) {
        const productRef = products.doc(item.productId);
        const productDoc = await tx.get(productRef);
        if (productDoc.exists) tx.update(productRef, {retailStock: Number(productDoc.data()?.retailStock ?? 0) + Number(item.quantity), updatedAt: FieldValue.serverTimestamp()});
      }
    }
    tx.update(ref, {status: "cancelled", cancellationReason: reason, cancelledAt: FieldValue.serverTimestamp(),
      refundStatus: data.paymentStatus === "paid" ? "pending" : "not_required", updatedAt: FieldValue.serverTimestamp()});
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

export const getMyDealerApplication = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const snapshot = await adminDb.collection("dealerApplications")
    .where("userId", "==", user.uid)
    .get();
  if (snapshot.empty) return {success: true, application: null};
  const latest = snapshot.docs.sort((a, b) => {
    const aTime = a.data().createdAt?.toMillis?.() ?? 0;
    const bTime = b.data().createdAt?.toMillis?.() ?? 0;
    return bTime - aTime;
  })[0];
  return {success: true, application: {id: latest.id, ...latest.data()}};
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

  const wasApprovedDealer = await adminDb.runTransaction(async (tx) => {
    const ref = adminDb.collection("dealerApplications").doc(applicationId);
    const application = await tx.get(ref);
    if (!application.exists) throw new HttpsError("not-found", "Dealer application not found.");

    const currentStatus = application.data()?.status;
    const userRef = users.doc(String(application.data()?.userId));
    const profile = await tx.get(userRef);
    if (!profile.exists) throw new HttpsError("failed-precondition", "Applicant account is unavailable.");

    if (currentStatus === "pending") {
      if (profile.data()?.role !== "customer") throw new HttpsError("failed-precondition", "Applicant account is not eligible for dealer approval.");
      tx.update(ref, {status: decision, reviewedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
      if (decision === "approved") {
        tx.update(userRef, {
          role: "dealer",
          businessName: application.data()?.businessName,
          businessAddress: application.data()?.businessAddress,
          phone: application.data()?.phone,
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
      return false;
    }

    if (currentStatus === "approved" && decision === "rejected") {
      if (profile.data()?.role !== "dealer") throw new HttpsError("failed-precondition", "Approved dealer account is not active.");
      tx.update(ref, {status: "rejected", reviewedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
      tx.update(userRef, {
        role: "customer",
        businessName: FieldValue.delete(),
        businessAddress: FieldValue.delete(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      return true;
    }

    throw new HttpsError("failed-precondition", "This application cannot be changed from its current status.");
  });

  if (decision === "rejected") {
    const applicationDoc = await adminDb.collection("dealerApplications").doc(applicationId).get();
    const applicationData = applicationDoc.data();
    if (applicationData?.userId) {
      await adminDb.collection("notifications").add({
        userId: String(applicationData.userId),
        type: wasApprovedDealer ? "dealer_access_revoked" : "dealer_application_rejected",
        title: wasApprovedDealer ? "Dealer access updated" : "Dealer application update",
        message: wasApprovedDealer
          ? "Your dealer access has been revoked by Aqua Flow Admin. Your account is now a customer account."
          : "Your dealer application was rejected by Aqua Flow Admin. You can apply again from your profile.",
        relatedApplicationId: applicationId,
        isRead: false,
        createdAt: FieldValue.serverTimestamp(),
      });
    }
  }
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
  if (quantity > 0) await notifyProductSubscribersBackInStock(productId, String(productDoc.data()?.name ?? "A product"));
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


// Razorpay Payment Links keep the checkout compatible with Expo Go: payment happens
// in the browser, then the app asks this callable to verify the link with Razorpay.
export const createRazorpayPaymentLink = onCall({secrets: [razorpayKeyId, razorpayKeySecret]}, async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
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
  const orderType = user.role === "dealer" ? "dealer" : "customer";
  const productDocs = await Promise.all(items.map((item) => products.doc(item.productId).get()));
  const orderItems = [];
  let total = 0;
  for (let i = 0; i < items.length; i++) {
    const doc = productDocs[i];
    const line = items[i];
    if (!doc.exists || doc.data()?.status !== "active") throw new HttpsError("failed-precondition", "A product in your cart is unavailable.");
    const data = doc.data()!;
    if (orderType === "customer" && Number(data.retailStock ?? 0) < line.quantity) {
      throw new HttpsError("failed-precondition", `${data.name ?? "A product"} does not have enough stock.`);
    }
    const unitPrice = Number(orderType === "dealer" ? data.wholesalePrice : data.retailPrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new HttpsError("failed-precondition", "Product price is invalid.");
    total += unitPrice * line.quantity;
    orderItems.push({productId: doc.id, name: String(data.name ?? ""), sku: String(data.sku ?? ""),
      imageUrl: String(data.imageUrl ?? ""), unitPrice, quantity: line.quantity, lineTotal: unitPrice * line.quantity});
  }
  if (total <= 0) throw new HttpsError("failed-precondition", "Order total must be greater than zero.");
  const orderRef = orders.doc();
  await orderRef.set({
    userId: user.uid, userEmail: user.email, orderType, items: orderItems,
    subtotal: total, total, shippingAddress, paymentMethod: "online", paymentStatus: "pending",
    status: "pending_payment", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
  try {
    const credentials = Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString("base64");
    const response = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: {"Authorization": `Basic ${credentials}`, "Content-Type": "application/json"},
      body: JSON.stringify({
        amount: Math.round(total * 100), currency: "INR", accept_partial: false,
        reference_id: orderRef.id, description: `Aqua Flow ${orderType} order`,
        customer: {name: shippingAddress.fullName, contact: shippingAddress.phone, email: user.email},
        notify: {sms: false, email: false}, reminder_enable: false,
        expire_by: Math.floor(Date.now() / 1000) + 1800,
      }),
    });
    const paymentLink = await response.json() as {id?: string; short_url?: string; error?: {description?: string}};
    if (!response.ok || !paymentLink.id || !paymentLink.short_url) {
      throw new Error(paymentLink.error?.description ?? "Razorpay could not create a payment link.");
    }
    await orderRef.update({paymentLinkId: paymentLink.id, paymentLinkUrl: paymentLink.short_url, paymentLinkExpiresAt: new Date((Math.floor(Date.now() / 1000) + 1800) * 1000), updatedAt: FieldValue.serverTimestamp()});
    return {success: true, orderId: orderRef.id, paymentUrl: paymentLink.short_url, total};
  } catch (error) {
    await orderRef.delete();
    console.error("Razorpay payment link creation failed:", error);
    throw new HttpsError("failed-precondition", error instanceof Error ? error.message : "Unable to start online payment.");
  }
});

export const verifyRazorpayPayment = onCall({secrets: [razorpayKeyId, razorpayKeySecret]}, async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const orderId = cleanText(request.data?.orderId, "Order ID");
  const orderRef = orders.doc(orderId);
  const orderDoc = await orderRef.get();
  if (!orderDoc.exists || orderDoc.data()?.userId !== user.uid) throw new HttpsError("not-found", "Order not found.");
  const order = orderDoc.data()!;
  if (order.paymentStatus === "paid") return {success: true, status: order.status, message: "Payment already verified."};
  if (typeof order.paymentLinkId !== "string" || !order.paymentLinkId) throw new HttpsError("failed-precondition", "Payment link is unavailable.");
  const credentials = Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString("base64");
  const response = await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(order.paymentLinkId)}`, {
    headers: {"Authorization": `Basic ${credentials}`},
  });
  const paymentLink = await response.json() as {status?: string; amount_paid?: number; amount?: number; error?: {description?: string}};
  if (!response.ok) throw new HttpsError("unavailable", paymentLink.error?.description ?? "Unable to verify payment with Razorpay.");
  if (paymentLink.status !== "paid") return {success: false, status: paymentLink.status ?? "pending", message: "Payment has not been confirmed by Razorpay yet."};
  if (Number(paymentLink.amount_paid) < Number(paymentLink.amount)) throw new HttpsError("failed-precondition", "The verified payment amount does not match the order.");
  let finalStatus = "confirmed";
  await adminDb.runTransaction(async (tx) => {
    const current = await tx.get(orderRef);
    if (!current.exists) throw new HttpsError("not-found", "Order not found.");
    if (current.data()?.paymentStatus === "paid") return;
    if (current.data()?.status !== "pending_payment") throw new HttpsError("failed-precondition", "This order is no longer awaiting payment.");
    if (current.data()?.orderType === "customer") {
      const lines = current.data()?.items as {productId: string; quantity: number}[];
      const refs = lines.map((line) => products.doc(line.productId));
      const docs = await Promise.all(refs.map((ref) => tx.get(ref)));
      for (let i = 0; i < docs.length; i++) {
        const productDoc = docs[i];
        const line = lines[i];
        if (!productDoc.exists || Number(productDoc.data()?.retailStock ?? 0) < line.quantity) {
          finalStatus = "payment_review";
          break;
        }
      }
      if (finalStatus === "confirmed") {
        for (let i = 0; i < docs.length; i++) {
          tx.update(refs[i], {retailStock: Number(docs[i].data()?.retailStock ?? 0) - lines[i].quantity, updatedAt: FieldValue.serverTimestamp()});
        }
      }
    }
    tx.update(orderRef, {paymentStatus: "paid", status: finalStatus, refundStatus: finalStatus === "payment_review" ? "pending" : "not_required", paidAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
  });
  if (finalStatus === "payment_review") {
    const admins = await users.where("role", "==", "admin").where("status", "==", "active").get();
    const batch = adminDb.batch();
    for (const admin of admins.docs) batch.set(adminDb.collection("notifications").doc(), {
      userId: admin.id, type: "payment_review", title: "Paid order needs stock review",
      message: `Order ${orderId} was paid, but retail stock needs manual review.`,
      relatedOrderId: orderId, isRead: false, createdAt: FieldValue.serverTimestamp(),
    });
    await batch.commit();
  }
  await users.doc(user.uid).collection("carts").doc("current").set({items: [], updatedAt: FieldValue.serverTimestamp()}, {merge: true});
  return {success: true, status: finalStatus, message: finalStatus === "confirmed" ? "Payment verified and order confirmed." : "Payment received. Admin will review product availability."};
});


export const getMyAddresses = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const snapshot = await users.doc(user.uid).collection("addresses").orderBy("createdAt", "desc").limit(30).get();
  return {success: true, addresses: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const saveMyAddress = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const data = request.data ?? {};
  const address = {
    label: typeof data.label === "string" && data.label.trim() ? data.label.trim().slice(0, 40) : "Saved address",
    fullName: cleanText(data.fullName, "Recipient name"),
    phone: cleanText(data.phone, "Phone number", 20),
    line1: cleanText(data.line1, "Address"),
    line2: typeof data.line2 === "string" ? data.line2.trim().slice(0, 160) : "",
    city: cleanText(data.city, "City"),
    state: cleanText(data.state, "State"),
    postalCode: cleanText(data.postalCode, "PIN code", 12),
    isDefault: data.isDefault === true,
    updatedAt: FieldValue.serverTimestamp(),
  };
  const collection = users.doc(user.uid).collection("addresses");
  const batch = adminDb.batch();
  if (address.isDefault) {
    const existing = await collection.get();
    for (const doc of existing.docs) batch.update(doc.ref, {isDefault: false});
  }
  const ref = typeof data.addressId === "string" && data.addressId.trim()
    ? collection.doc(data.addressId)
    : collection.doc();
  batch.set(ref, {...address, createdAt: FieldValue.serverTimestamp()}, {merge: true});
  await batch.commit();
  return {success: true, addressId: ref.id};
});

export const deleteMyAddress = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer"]);
  const addressId = cleanText(request.data?.addressId, "Address ID");
  await users.doc(user.uid).collection("addresses").doc(addressId).delete();
  return {success: true};
});


export const getMyNotifications = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer", "admin"]);
  const snapshot = await adminDb.collection("notifications").where("userId", "==", user.uid).orderBy("createdAt", "desc").limit(100).get();
  return {success: true, notifications: snapshot.docs.map((doc) => ({id: doc.id, ...doc.data()}))};
});

export const markNotificationRead = onCall(async (request) => {
  const user = await requireRole(request, ["customer", "dealer", "admin"]);
  const notificationId = cleanText(request.data?.notificationId, "Notification ID");
  const ref = adminDb.collection("notifications").doc(notificationId);
  const doc = await ref.get();
  if (!doc.exists || doc.data()?.userId !== user.uid) throw new HttpsError("not-found", "Notification not found.");
  await ref.update({isRead: true, readAt: FieldValue.serverTimestamp()});
  return {success: true};
});


export const refundCancelledOrder = onCall({secrets: [razorpayKeyId, razorpayKeySecret]}, async (request) => {
  await requireRole(request, ["admin"]);
  const orderId = cleanText(request.data?.orderId, "Order ID");
  const ref = orders.doc(orderId);
  const doc = await ref.get();
  if (!doc.exists) throw new HttpsError("not-found", "Order not found.");
  const order = doc.data()!;
  if (!["cancelled", "payment_review"].includes(order.status) || order.paymentStatus !== "paid" || order.paymentMethod !== "online") {
    throw new HttpsError("failed-precondition", "Only cancelled, paid online orders can be refunded.");
  }
  if (order.refundStatus === "processed") return {success: true, message: "Refund has already been processed."};
  if (typeof order.paymentLinkId !== "string") throw new HttpsError("failed-precondition", "Payment link reference is missing.");
  const credentials = Buffer.from(`${razorpayKeyId.value()}:${razorpayKeySecret.value()}`).toString("base64");
  const paymentsResponse = await fetch(`https://api.razorpay.com/v1/payment_links/${encodeURIComponent(order.paymentLinkId)}/payments`, {
    headers: {"Authorization": `Basic ${credentials}`},
  });
  const payments = await paymentsResponse.json() as {items?: {id: string; status: string}[]; error?: {description?: string}};
  if (!paymentsResponse.ok) throw new HttpsError("unavailable", payments.error?.description ?? "Unable to retrieve payment details.");
  const captured = payments.items?.find((payment) => payment.status === "captured");
  if (!captured) throw new HttpsError("failed-precondition", "No captured payment was found for this order.");
  const refundResponse = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(captured.id)}/refund`, {
    method: "POST", headers: {"Authorization": `Basic ${credentials}`, "Content-Type": "application/json"},
    body: JSON.stringify({amount: Math.round(Number(order.total) * 100), notes: {orderId}}),
  });
  const refund = await refundResponse.json() as {id?: string; error?: {description?: string}};
  if (!refundResponse.ok || !refund.id) throw new HttpsError("failed-precondition", refund.error?.description ?? "Razorpay could not process the refund.");
  await ref.update({status: "cancelled", refundStatus: "processed", refundId: refund.id, refundedAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp()});
  return {success: true, refundId: refund.id, message: "Refund submitted to the original payment method."};
});
