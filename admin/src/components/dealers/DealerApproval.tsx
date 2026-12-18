import { Button } from "../common/Button";

export function DealerApproval({ onApprove, onReject, disabled = true }: { onApprove: () => void; onReject: () => void; disabled?: boolean }) {
  return <div className="flex flex-wrap gap-2">
    <Button disabled={disabled} onClick={onApprove}>Approve dealer</Button>
    <Button disabled={disabled} variant="danger" onClick={onReject}>Reject application</Button>
    {disabled && <p className="w-full text-xs text-slate-400">Approval actions will be enabled after the secured dealer-review functions are implemented.</p>}
  </div>;
}
