import { LoaderCircle } from "lucide-react";

export function LoadingSpinner({ fullScreen = false, label = "Loading..." }: { fullScreen?: boolean; label?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-slate-500 ${fullScreen ? "min-h-screen" : "py-10"}`}>
      <LoaderCircle className="h-5 w-5 animate-spin text-cyan-600" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
