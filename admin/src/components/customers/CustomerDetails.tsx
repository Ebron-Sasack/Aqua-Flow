import type { Customer } from "../../types/customer.types";
import { StatusBadge } from "../common/StatusBadge";
import { formatDate } from "../../utils/formatDate";

export function CustomerDetails({ customer }: { customer: Customer }) {
  return <div className="space-y-3 text-sm">
    <div className="flex justify-between"><span className="text-slate-500">Name</span><strong>{customer.displayName}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Email</span><strong>{customer.email}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Phone</span><strong>{customer.phone || "—"}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Joined</span><strong>{formatDate(customer.createdAt)}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Status</span><StatusBadge status={customer.status} /></div>
  </div>;
}
