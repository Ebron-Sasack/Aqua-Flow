import type { LucideIcon } from "lucide-react";

export function StatCard({ label, value, note, icon: Icon }: { label: string; value: string; note: string; icon: LucideIcon }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-100">
      <div className="flex items-start justify-between"><p className="text-sm font-medium text-slate-500">{label}</p><div className="rounded-xl bg-cyan-50 p-2.5 text-cyan-700"><Icon size={19} /></div></div>
      <p className="mt-5 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </article>
  );
}
