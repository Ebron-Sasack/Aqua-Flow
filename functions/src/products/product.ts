
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {FieldValue} from "firebase-admin/firestore";
import {adminDb} from "../config/firebase";
import {requireRole} from "../middleware/auth";
import {notifyProductSubscribersBackInStock} from "../commerce/commerce";

const productsCollection = adminDb.collection("products");

interface ProductInput {
  name: string;
  sku: string;
  description?: string | null;
  retailPrice: number;
  wholesalePrice: number;
  status?: "active" | "inactive";
  imageUrl?: string | null;
  categoryId?: string | null;
  retailStock?: number;
  wholesaleOrderLimit?: number | null;
}

function validateProduct(data: ProductInput) {
  if (!data || typeof data !== "object") {
    throw new HttpsError("invalid-argument", "Invalid product data.");
  }

  if (typeof data.name !== "string" || !data.name.trim()) {
    throw new HttpsError("invalid-argument", "Product name is required.");
  }

  if (typeof data.sku !== "string" || !data.sku.trim()) {
    throw new HttpsError("invalid-argument", "Product SKU is required.");
  }

  if (
    data.description != null &&
    typeof data.description !== "string"
  ) {
    throw new HttpsError("invalid-argument", "Invalid description.");
  }

  if (
    typeof data.retailPrice !== "number" ||
    !Number.isFinite(data.retailPrice) ||
    data.retailPrice < 0
  ) {
    throw new HttpsError("invalid-argument", "Invalid retail price.");
  }

  if (
    typeof data.wholesalePrice !== "number" ||
    !Number.isFinite(data.wholesalePrice) ||
    data.wholesalePrice < 0
  ) {
    throw new HttpsError("invalid-argument", "Invalid wholesale price.");
  }

  if (
    data.status !== undefined &&
    !["active", "inactive"].includes(data.status)
  ) {
    throw new HttpsError("invalid-argument", "Invalid product status.");
  }

  if (data.categoryId != null && typeof data.categoryId !== "string") {
    throw new HttpsError("invalid-argument", "Invalid category.");
  }

  if (data.retailStock !== undefined &&
      (!Number.isInteger(data.retailStock) || data.retailStock < 0)) {
    throw new HttpsError("invalid-argument", "Retail stock must be a non-negative whole number.");
  }

  if (data.wholesaleOrderLimit != null &&
      (!Number.isInteger(data.wholesaleOrderLimit) || data.wholesaleOrderLimit < 1)) {
    throw new HttpsError("invalid-argument", "Wholesale order limit must be a positive whole number.");
  }

  if (data.imageUrl != null) {
    if (typeof data.imageUrl !== "string") {
      throw new HttpsError("invalid-argument", "Invalid image URL.");
    }

    if (data.imageUrl.trim()) {
      try {
        const url = new URL(data.imageUrl.trim());

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error("Invalid protocol");
        }
      } catch {
        throw new HttpsError("invalid-argument", "Invalid image URL.");
      }
    }
  }
}

// GET ALL PRODUCTS
export const getProducts = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const snapshot = await productsCollection
    .orderBy("createdAt", "desc")
    .limit(100)
    .get();

  return {
    success: true,
    products: snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })),
  };
});

// GET PRODUCT BY ID
export const getProductById = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const {productId} = request.data as {productId?: string};

  if (!productId?.trim()) {
    throw new HttpsError("invalid-argument", "Product ID is required.");
  }

  const doc = await productsCollection.doc(productId).get();

  if (!doc.exists) {
    throw new HttpsError("not-found", "Product not found.");
  }

  return {
    success: true,
    product: {
      id: doc.id,
      ...doc.data(),
    },
  };
});

// CREATE PRODUCT
export const createProduct = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const data = request.data as ProductInput;

  validateProduct(data);

  const sku = data.sku.trim().toUpperCase();

  const existing = await productsCollection
    .where("sku", "==", sku)
    .limit(1)
    .get();

  if (!existing.empty) {
    throw new HttpsError(
      "already-exists",
      "Product SKU already exists."
    );
  }

  const productData = {
    name: data.name.trim(),
    sku,
    description: data.description?.trim() ?? "",
    retailPrice: data.retailPrice,
    wholesalePrice: data.wholesalePrice,
    status: data.status ?? "active",
    imageUrl: data.imageUrl?.trim() ?? "",
    categoryId: data.categoryId?.trim() ?? "",
    retailStock: data.retailStock ?? 0,
    wholesaleOrderLimit: data.wholesaleOrderLimit ?? null,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  };

  const doc = await productsCollection.add(productData);

  return {
    success: true,
    message: "Product created successfully.",
    product: {
      id: doc.id,
      name: productData.name,
      sku: productData.sku,
      description: productData.description,
      retailPrice: productData.retailPrice,
      wholesalePrice: productData.wholesalePrice,
      status: productData.status,
      imageUrl: productData.imageUrl,
      categoryId: productData.categoryId,
      retailStock: productData.retailStock,
      wholesaleOrderLimit: productData.wholesaleOrderLimit,
    },
  };
});

// UPDATE PRODUCT
export const updateProduct = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const {productId, ...data} = request.data as {
    productId?: string;
  } & Partial<ProductInput>;

  if (!productId?.trim()) {
    throw new HttpsError("invalid-argument", "Product ID is required.");
  }

  const productRef = productsCollection.doc(productId);
  const existing = await productRef.get();

  if (!existing.exists) {
    throw new HttpsError("not-found", "Product not found.");
  }

  const allowedFields = [
    "name",
    "sku",
    "description",
    "retailPrice",
    "wholesalePrice",
    "status",
    "imageUrl",
    "categoryId",
    "retailStock",
    "wholesaleOrderLimit",
  ];

  const keys = Object.keys(data);

  if (keys.length === 0 || keys.some((key) => !allowedFields.includes(key))) {
    throw new HttpsError("invalid-argument", "Invalid update fields.");
  }

  const current = existing.data()!;

  const updated = {
    name: data.name ?? current.name,
    sku: data.sku ?? current.sku,
    description: data.description ?? current.description,
    retailPrice: data.retailPrice ?? current.retailPrice,
    wholesalePrice: data.wholesalePrice ?? current.wholesalePrice,
    status: data.status ?? current.status,
    imageUrl: data.imageUrl ?? current.imageUrl ?? "",
    categoryId: data.categoryId ?? current.categoryId ?? "",
    retailStock: data.retailStock ?? current.retailStock ?? 0,
    wholesaleOrderLimit: data.wholesaleOrderLimit ?? current.wholesaleOrderLimit ?? null,
  };

  validateProduct(updated);

  updated.sku = updated.sku.trim().toUpperCase();

  const duplicate = await productsCollection
    .where("sku", "==", updated.sku)
    .limit(2)
    .get();

  if (duplicate.docs.some((doc) => doc.id !== productId)) {
    throw new HttpsError("already-exists", "Product SKU already exists.");
  }

  await productRef.update({
    ...updated,
    updatedAt: FieldValue.serverTimestamp(),
  });

  if (Number(updated.retailStock) > Number(current.retailStock ?? 0) && Number(updated.retailStock) > 0) {
    await notifyProductSubscribersBackInStock(productId, updated.name);
  }

  return {
    success: true,
    message: "Product updated successfully.",
  };
});

// DELETE PRODUCT (SOFT DELETE)
export const deleteProduct = onCall(async (request) => {
  await requireRole(request, ["admin"]);

  const {productId} = request.data as {productId?: string};

  if (!productId?.trim()) {
    throw new HttpsError("invalid-argument", "Product ID is required.");
  }

  const productRef = productsCollection.doc(productId);
  const doc = await productRef.get();

  if (!doc.exists) {
    throw new HttpsError("not-found", "Product not found.");
  }

  // Preserve historical order references.
  await productRef.update({
    status: "inactive",
    updatedAt: FieldValue.serverTimestamp(),
  });

  return {
    success: true,
    message: "Product deactivated successfully.",
  };
});
