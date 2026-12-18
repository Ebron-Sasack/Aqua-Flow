import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

export function DataTable<T extends { id: string }>({ columns, rows, emptyTitle = "Nothing here yet", emptyDescription = "Records will appear here when they are available." }: {
  columns: Column<T>[]; rows: T[]; emptyTitle?: string; emptyDescription?: string;
}) {
  if (!rows.length) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
        <div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-cyan-50 text-cyan-700">—</div>
        <h3 className="text-sm font-semibold text-slate-800">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{emptyDescription}</p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>{columns.map((column) => <th key={column.key} className="px-5 py-3 font-semibold">{column.header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => <tr key={row.id} className="hover:bg-slate-50/70">{columns.map((column) => <td key={column.key} className="px-5 py-4 text-slate-700">{column.render(row)}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}
