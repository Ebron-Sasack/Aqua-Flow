import { httpsCallable } from "firebase/functions";
import { functions } from "@/config/firebase";
import { demoProducts, type Product } from "@/data/demoProducts";

const demoEnabled = process.env.EXPO_PUBLIC_USE_DEMO_CATALOGUE !== "false";

export async function getCustomerProducts(): Promise<Product[]> {
  if (demoEnabled) return demoProducts;
  const callable = httpsCallable<void, { success: boolean; products: Product[] }>(
    functions, "getCustomerProducts"
  );
  const result = await callable();
  return result.data.products.filter((item) => item.status === "active");
}

export async function getCustomerProductById(id: string): Promise<Product | undefined> {
  if (demoEnabled) return demoProducts.find((item) => item.id === id);
  const callable = httpsCallable<{ productId: string }, { success: boolean; product: Product }>(
    functions, "getCustomerProductById"
  );
  const result = await callable({ productId: id });
  return result.data.product;
}

export const isDemoCatalogue = demoEnabled;
