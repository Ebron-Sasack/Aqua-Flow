import { Bell, Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { ADMIN_NAVIGATION } from "../../utils/constants";
import { useAuth } from "../../hooks/useAuth";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const location = useLocation();
  const { account } = useAuth();
  const current = ADMIN_NAVIGATION.find((item) => item.path === location.pathname);
  return (
    <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
      <div className="flex items-center gap-3">
        <button onClick={onMenuClick} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open menu"><Menu size={21} /></button>
        <div><h1 className="text-lg font-bold text-slate-900">{current?.label ?? "Admin"}</h1><p className="hidden text-xs text-slate-500 sm:block">Aqua Flow administration</p></div>
      </div>
      <div className="flex items-center gap-3 sm:gap-5">
        <span className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:inline-flex"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Admin session active</span>
        <button className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications (coming soon)"><Bell size={19} /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-cyan-600" /></button>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-800">{(account?.displayName ?? "A").slice(0, 1).toUpperCase()}</div>
      </div>
    </header>
  );
}
