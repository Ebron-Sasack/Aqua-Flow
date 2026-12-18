import { ChartNoAxesCombined } from "lucide-react";

export function RevenueChart() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100">
      <div className="mb-5"><h3 className="font-semibold text-slate-900">Revenue overview</h3><p className="mt-1 text-xs text-slate-500">Revenue analytics will appear when transaction data is connected.</p></div>
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center">
        <ChartNoAxesCombined className="mb-3 text-slate-300" size={32} />
        <p className="text-sm font-medium text-slate-600">No revenue data available</p>
        <p className="mt-1 text-xs text-slate-400">Connect verified order and payment records to display this chart.</p>
      </div>
    </section>
  );
}
