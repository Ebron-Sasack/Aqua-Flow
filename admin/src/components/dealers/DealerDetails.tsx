import type { Dealer } from "../../types/dealer.types";
import { StatusBadge } from "../common/StatusBadge";

export function DealerDetails({ dealer }: { dealer: Dealer }) {
  return <div className="space-y-3 text-sm">
    <div className="flex justify-between"><span className="text-slate-500">Business</span><strong>{dealer.businessName}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Contact</span><strong>{dealer.contactName}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Email</span><strong>{dealer.email}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Phone</span><strong>{dealer.phone || "—"}</strong></div>
    <div className="flex justify-between"><span className="text-slate-500">Status</span><StatusBadge status={dealer.status} /></div>
  </div>;
}
