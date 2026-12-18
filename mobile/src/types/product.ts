export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  retailStock: number;
  wholesaleOrderLimit?: number | null;
  categoryId: string;
  category?: string;
  status: "active" | "inactive";
  imageUrl?: string;
}
