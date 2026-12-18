import { httpsCallable } from "firebase/functions";
import { functions } from "@/config/firebase";
import type { Product } from "@/types/product";

interface ProductListResponse {
  success: boolean;
  products: Product[];
}

interface ProductResponse {
  success: boolean;
  product: Product;
}

const getCustomerProductsCallable = httpsCallable<void, ProductListResponse>(
  functions,
  "getCustomerProducts"
);

const getCustomerProductByIdCallable = httpsCallable<
  { productId: string },
  ProductResponse
>(functions, "getCustomerProductById");

export async function getCustomerProducts(): Promise<Product[]> {
  const result = await getCustomerProductsCallable();

  if (!result.data.success) {
    throw new Error("Unable to load the product catalogue.");
  }

  return result.data.products ?? [];
}

export async function getCustomerProductById(id: string): Promise<Product> {
  const result = await getCustomerProductByIdCallable({ productId: id });

  if (!result.data.success || !result.data.product) {
    throw new Error("Product not found.");
  }

  return result.data.product;
}
