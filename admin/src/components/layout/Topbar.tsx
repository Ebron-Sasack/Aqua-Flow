import { Bell, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { account } = useAuth();

  return (
    <header className="relative z-20 flex h-[72px] shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-7">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>
        <div className="hidden h-8 w-px bg-slate-200 lg:block" />
        <span className="hidden text-sm font-medium tracking-wide text-slate-500 sm:block">
          AQUA FLOW <span className="mx-1 text-slate-300">/</span> MANAGEMENT
        </span>
      </div>

      <div className="flex items-center gap-3 sm:gap-5">
        <span className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          System active
        </span>
        <Link
          to="/notifications"
          className="relative rounded-xl p-2.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          aria-label="Open notifications"
        >
          <Bell size={19} strokeWidth={1.8} />
        </Link>
        <div className="grid h-9 w-9 place-items-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-800 ring-2 ring-white">
          {(account?.displayName ?? "A").slice(0, 1).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
