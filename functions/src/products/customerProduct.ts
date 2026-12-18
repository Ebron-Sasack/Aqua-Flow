import {onCall, HttpsError} from "firebase-functions/v2/https";
import {adminDb} from "../config/firebase";
import {requireRole} from "../middleware/auth";

const productsCollection = adminDb.collection("products");
const categoriesCollection = adminDb.collection("categories");

function toCustomerProduct(id: string, data: Record<string, unknown>, categoryName = "") {
  return {
    id,
    name: typeof data.name === "string" ? data.name : "",
    sku: typeof data.sku === "string" ? data.sku : "",
    description: typeof data.description === "string" ? data.description : "",
    retailPrice: Number(data.retailPrice ?? 0),
    wholesalePrice: Number(data.wholesalePrice ?? 0),
    status: data.status === "active" ? "active" as const : "inactive" as const,
        retailStock: Number(data.retailStock ?? data.stockQuantity ?? 0),
        categoryId: typeof data.categoryId === "string" ? data.categoryId : "",
    ...(categoryName ? {category: categoryName} : typeof data.category === "string" ? {category: data.category} : {}),
    ...(typeof data.imageUrl === "string" ? {imageUrl: data.imageUrl} : {}),
  };
}

// Customer-facing catalogue: expose active products only.
export const getCustomerProducts = onCall(async (request) => {
  await requireRole(request, ["customer", "dealer"]);

  const [snapshot, categorySnapshot] = await Promise.all([
    productsCollection.limit(100).get(), categoriesCollection.where("status", "==", "active").get(),
  ]);
  const categoryNames = new Map(categorySnapshot.docs.map((doc) => [doc.id, String(doc.data().name ?? "")]));
  const products = snapshot.docs
    .filter((doc) => doc.data().status === "active")
    .map((doc) => toCustomerProduct(doc.id, doc.data(), categoryNames.get(String(doc.data().categoryId ?? "")) ?? ""));

  return {
    success: true,
    products,
  };
});

// Customer-facing product details: inactive and missing products are hidden.
export const getCustomerProductById = onCall(async (request) => {
  await requireRole(request, ["customer", "dealer"]);

  const {productId} = request.data as {productId?: string};

  if (typeof productId !== "string" || !productId.trim()) {
    throw new HttpsError("invalid-argument", "Product ID is required.");
  }

  const doc = await productsCollection.doc(productId).get();

  if (!doc.exists || doc.data()?.status !== "active") {
    throw new HttpsError("not-found", "Product not found.");
  }

  const categoryId = String(doc.data()?.categoryId ?? "");
  const categoryDoc = categoryId ? await categoriesCollection.doc(categoryId).get() : null;
  return {
    success: true,
    product: toCustomerProduct(doc.id, doc.data()!, String(categoryDoc?.data()?.name ?? "")),
  };
});
