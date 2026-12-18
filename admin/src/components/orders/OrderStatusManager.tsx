import type { OrderStatus } from "../../types/order.types";

export function OrderStatusManager({ status, onChange, disabled = true }: { status: OrderStatus; onChange: (status: OrderStatus) => void; disabled?: boolean }) {
  const statuses: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="font-medium text-slate-700">Order status</span>
      <select value={status} disabled={disabled} onChange={(event) => onChange(event.target.value as OrderStatus)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 capitalize disabled:bg-slate-50 disabled:text-slate-400">
        {statuses.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      {disabled && <span className="block text-xs text-slate-400">Status updates will be enabled after the secured order-update function is implemented.</span>}
    </label>
  );
}
