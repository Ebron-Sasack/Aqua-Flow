import { Droplets, LogOut, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { Navigation } from "./Navigation";

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { logout, account } = useAuth();

  return (
    <>
      {open && (
        <button
          aria-label="Close navigation overlay"
          className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-dvh w-64 flex-col overflow-hidden bg-[#102b46] px-4 py-5 transition-transform duration-300 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="mb-8 flex shrink-0 items-center justify-between px-2">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500 text-white">
              <Droplets size={23} />
            </div>
            <div>
              <p className="text-base font-bold text-white">Aqua Flow</p>
              <p className="text-[10px] tracking-[0.2em] text-slate-400">ADMIN PORTAL</p>
            </div>
          </div>
          <button className="text-slate-300 lg:hidden" onClick={onClose} aria-label="Close sidebar">
            <X size={20} />
          </button>
        </div>

        <p className="mb-3 shrink-0 px-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
          WORKSPACE
        </p>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-4">
          <Navigation onNavigate={onClose} />
        </div>

        <div className="mt-3 shrink-0 border-t border-white/10 pt-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-cyan-100 text-sm font-bold text-cyan-800">
              {(account?.displayName ?? "A").slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {account?.displayName || "Administrator"}
              </p>
              <p className="truncate text-xs text-slate-400">{account?.email}</p>
            </div>
          </div>
          <button
            onClick={() => void logout()}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
