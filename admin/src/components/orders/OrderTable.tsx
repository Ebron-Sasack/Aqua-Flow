import type { Order } from "../../types/order.types";
import { DataTable, type Column } from "../common/DataTable";
import { StatusBadge } from "../common/StatusBadge";

const columns: Column<Order>[] = [
  { key: "number", header: "Order", render: (row) => <span className="font-semibold">{row.orderNumber}</span> },
  { key: "customer", header: "Customer", render: (row) => row.customerName },
  { key: "kind", header: "Order type", render: (row) => <span className="capitalize">{row.orderType}</span> },
  { key: "payment", header: "Payment", render: (row) => row.paymentMethod.toUpperCase() },
  { key: "total", header: "Total", render: (row) => `₹${row.total.toLocaleString("en-IN")}` },
  { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
];

export function OrderTable({ orders = [] }: { orders?: Order[] }) {
  return <DataTable columns={columns} rows={orders} emptyTitle="No orders found" emptyDescription="Customer and dealer orders will be listed here when order backend integration is complete." />;
}
