import { Users } from "lucide-react";

export function RecentCustomers() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100">
      <div className="mb-5"><h3 className="font-semibold text-slate-900">Customer activity</h3><p className="mt-1 text-xs text-slate-500">Recently registered customers</p></div>
      <div className="flex min-h-36 flex-col items-center justify-center text-center"><Users size={28} className="mb-2 text-slate-300" /><p className="text-sm font-medium text-slate-600">No customer activity yet</p><p className="mt-1 text-xs text-slate-400">Customer records will appear when connected.</p></div>
    </section>
  );
}
