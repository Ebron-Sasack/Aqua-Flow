import type { Product } from "../../types/product.types";
import { DataTable, type Column } from "../common/DataTable";
import { StatusBadge } from "../common/StatusBadge";

const columns: Column<Product>[] = [
  { key: "name", header: "Product", render: (row) => <span className="font-semibold">{row.name}</span> },
  { key: "sku", header: "SKU", render: (row) => row.sku },
  { key: "retail", header: "Retail price", render: (row) => `₹${row.retailPrice.toLocaleString("en-IN")}` },
  { key: "wholesale", header: "Wholesale price", render: (row) => `₹${row.wholesalePrice.toLocaleString("en-IN")}` },
  { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

export function ProductTable({ products = [] }: { products?: Product[] }) {
  return <DataTable columns={columns} rows={products} emptyTitle="No products found" emptyDescription="Products will appear here after the secured product backend is connected." />;
}
