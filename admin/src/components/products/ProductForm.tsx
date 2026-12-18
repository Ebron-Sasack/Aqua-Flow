import { Button } from "../common/Button";
import { Input } from "../common/Input";

export function ProductForm({ onCancel }: { onCancel: () => void }) {
  return (
    <form onSubmit={(event) => event.preventDefault()} className="space-y-4">
      <Input label="Product name" placeholder="Enter product name" />
      <Input label="SKU" placeholder="Enter product SKU" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Retail price (₹)" type="number" min="0" placeholder="0" />
        <Input label="Wholesale price (₹)" type="number" min="0" placeholder="0" />
      </div>
      <p className="rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800">Form UI scaffold only. Saving is disabled until the product creation Firebase Function is implemented.</p>
      <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={onCancel}>Close</Button><Button type="button" disabled>Save product (backend pending)</Button></div>
    </form>
  );
}
