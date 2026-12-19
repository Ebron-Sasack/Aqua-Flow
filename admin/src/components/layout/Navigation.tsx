import {
  ChartNoAxesCombined, LayoutDashboard, Package, Settings, ShoppingCart, Store, Tags, Users, Wrench,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { ADMIN_NAVIGATION } from "../../utils/constants";

const icons = { LayoutDashboard, Package, ShoppingCart, Users, Store, Tags, Wrench, ChartNoAxesCombined, Settings };

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {ADMIN_NAVIGATION.map((item) => {
        const Icon = icons[item.icon as keyof typeof icons];
        return (
          <NavLink key={item.path} to={item.path} end={item.path === "/"} onClick={onNavigate}
            className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all duration-200 ${isActive ? "translate-x-0.5 bg-gradient-to-r from-cyan-600 to-cyan-700 text-white shadow-lg shadow-cyan-950/20" : "text-slate-300 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"}`}>
            <Icon size={18} strokeWidth={1.8} />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
