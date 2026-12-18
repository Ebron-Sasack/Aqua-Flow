export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  status: "active" | "inactive";
  category?: string;
  imageUrl?: string;
}
