
import { httpsCallable } from "firebase/functions";
import { functions } from "../config/firebase";
import type { Product } from "../types/product.types";

interface ProductResponse {
  success: boolean;
  products?: Product[];
  product?: Product;
  message?: string;
}

const getProductsCallable = httpsCallable<void, ProductResponse>(
  functions,
  "getProducts"
);

const getProductByIdCallable = httpsCallable<
  { id: string },
  ProductResponse
>(functions, "getProductById");

const createProductCallable = httpsCallable<
  Omit<Product, "id">,
  ProductResponse
>(functions, "createProduct");

const updateProductCallable = httpsCallable<
  { id: string } & Partial<Omit<Product, "id">>,
  ProductResponse
>(functions, "updateProduct");

const deleteProductCallable = httpsCallable<
  { id: string },
  ProductResponse
>(functions, "deleteProduct");

export async function getProducts(): Promise<Product[]> {
  const result = await getProductsCallable();
  return result.data.products ?? [];
}

export async function getProductById(id: string): Promise<Product> {
  const result = await getProductByIdCallable({ id });

  if (!result.data.product) {
    throw new Error("Product not found.");
  }

  return result.data.product;
}

export async function createProduct(
  product: Omit<Product, "id">
): Promise<Product> {
  const result = await createProductCallable(product);

  if (!result.data.product) {
    throw new Error("Unable to create product.");
  }

  return result.data.product;
}

export async function updateProduct(
  id: string,
  product: Partial<Omit<Product, "id">>
): Promise<Product> {
  const result = await updateProductCallable({ id, ...product });

  if (!result.data.product) {
    throw new Error("Unable to update product.");
  }

  return result.data.product;
}

export async function deleteProduct(id: string): Promise<void> {
  await deleteProductCallable({ id });
}
