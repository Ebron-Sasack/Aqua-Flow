import type { Product } from "../../types/product.types";
import { StatusBadge } from "../common/StatusBadge";

export function ProductDetails({ product }: { product: Product }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between"><span className="text-slate-500">Status</span><StatusBadge status={product.status} /></div>
      <div className="flex justify-between"><span className="text-slate-500">SKU</span><strong>{product.sku}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Retail price</span><strong>₹{product.retailPrice.toLocaleString("en-IN")}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Wholesale price</span><strong>₹{product.wholesalePrice.toLocaleString("en-IN")}</strong></div>
      <p className="text-slate-600">{product.description}</p>
    </div>
  );
}
