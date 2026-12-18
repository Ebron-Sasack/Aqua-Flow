import type { Order } from "../../types/order.types";
import { StatusBadge } from "../common/StatusBadge";
import { formatDate } from "../../utils/formatDate";

export function OrderDetails({ order }: { order: Order }) {
  return (
    <div className="space-y-3 text-sm">
      <div className="flex justify-between"><span className="text-slate-500">Order number</span><strong>{order.orderNumber}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Customer</span><strong>{order.customerName}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Order type</span><strong className="capitalize">{order.orderType}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Payment method</span><strong>{order.paymentMethod.toUpperCase()}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Total</span><strong>₹{order.total.toLocaleString("en-IN")}</strong></div>
      <div className="flex justify-between"><span className="text-slate-500">Status</span><StatusBadge status={order.status} /></div>
      <div className="flex justify-between"><span className="text-slate-500">Created</span><strong>{formatDate(order.createdAt)}</strong></div>
    </div>
  );
}
