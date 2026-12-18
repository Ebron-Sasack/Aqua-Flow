import { Construction } from "lucide-react";
import { PageHeader } from "../layout/PageHeader";

export function ModulePlaceholder({ title, description, detail }: { title: string; description: string; detail: string }) {
  return (
    <div>
      <PageHeader title={title} description={description} />
      <section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 text-center shadow-sm">
        <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-amber-50 text-amber-700"><Construction size={26} /></div>
        <h3 className="text-lg font-semibold text-slate-900">{title} module foundation is ready</h3>
        <p className="mt-2 max-w-lg text-sm leading-6 text-slate-500">{detail}</p>
        <span className="mt-5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">Backend integration pending</span>
      </section>
    </div>
  );
}
