export interface Product {
  id: string;
  name: string;
  sku: string;
  description: string;
  retailPrice: number;
  wholesalePrice: number;
  status: "active" | "inactive";
  category: string;
  icon: string;
  tag?: string;
}
export const demoProducts: Product[] = [
  { id: "pureflow-ro", name: "PureFlow RO+UV", sku: "AF-RO-001", description: "Multi-stage RO and UV purification for everyday family drinking water.", retailPrice: 14999, wholesalePrice: 11200, status: "active", category: "Purifiers", icon: "💧", tag: "Bestseller" },
  { id: "aqua-smart", name: "Aqua Smart UV", sku: "AF-UV-002", description: "Compact UV purifier for municipal water with smart service reminders.", retailPrice: 8999, wholesalePrice: 6800, status: "active", category: "Purifiers", icon: "🚰", tag: "Popular" },
  { id: "mineral-plus", name: "Mineral Plus Filter", sku: "AF-FL-003", description: "Replacement mineral cartridge designed to improve water taste.", retailPrice: 1299, wholesalePrice: 850, status: "active", category: "Filters", icon: "🧊" },
  { id: "sediment-pro", name: "Sediment Pre-filter", sku: "AF-FL-004", description: "Replacement sediment filter to capture visible particles.", retailPrice: 499, wholesalePrice: 320, status: "active", category: "Filters", icon: "🫧" },
  { id: "alkaline-max", name: "Alkaline Max", sku: "AF-RO-005", description: "RO purifier with mineral balancing and a modern compact design.", retailPrice: 17999, wholesalePrice: 13400, status: "active", category: "Purifiers", icon: "✨", tag: "New" },
  { id: "service-kit", name: "Annual Care Kit", sku: "AF-KT-006", description: "Consumable maintenance kit for scheduled purifier care.", retailPrice: 2199, wholesalePrice: 1550, status: "active", category: "Accessories", icon: "🧰" }
];
