import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { DataTable, type Column } from "../common/DataTable";
import type { Order } from "../../types/order.types";

const columns: Column<Order>[] = [
  { key: "number", header: "Order", render: (row) => <span className="font-semibold">{row.orderNumber}</span> },
  { key: "customer", header: "Customer", render: (row) => row.customerName },
  { key: "type", header: "Type", render: (row) => <span className="capitalize">{row.orderType}</span> },
  { key: "total", header: "Total", render: (row) => `₹${row.total.toLocaleString("en-IN")}` },
];

export function RecentOrders({ orders = [] }: { orders?: Order[] }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-100">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h3 className="font-semibold text-slate-900">Recent orders</h3><p className="mt-1 text-xs text-slate-500">Latest customer and dealer orders</p></div><Link to="/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-900">View all <ArrowRight size={14} /></Link></div>
      <DataTable columns={columns} rows={orders} emptyTitle="No orders available" emptyDescription="New orders will appear here after the order backend is connected." />
    </section>
  );
}
