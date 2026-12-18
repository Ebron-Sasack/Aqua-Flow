const styles: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-700",
  approved: "bg-emerald-50 text-emerald-700",
  delivered: "bg-emerald-50 text-emerald-700",
  completed: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  processing: "bg-sky-50 text-sky-700",
  confirmed: "bg-sky-50 text-sky-700",
  shipped: "bg-indigo-50 text-indigo-700",
  inactive: "bg-slate-100 text-slate-600",
  rejected: "bg-rose-50 text-rose-700",
  suspended: "bg-rose-50 text-rose-700",
  cancelled: "bg-rose-50 text-rose-700",
  assigned: "bg-violet-50 text-violet-700",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles[status.toLowerCase()] ?? "bg-slate-100 text-slate-600"}`}>{status}</span>;
}
