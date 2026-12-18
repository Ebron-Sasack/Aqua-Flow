import {
  Bell, ChartNoAxesCombined, LayoutDashboard, Package, Settings, ShoppingCart, Store, Tags, Users, Wrench,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { ADMIN_NAVIGATION } from "../../utils/constants";

const icons = {
  LayoutDashboard, Package, ShoppingCart, Users, Store, Tags, Wrench, Bell,
  ChartNoAxesCombined, Settings,
};

export function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {ADMIN_NAVIGATION.map((item) => {
        const Icon = icons[item.icon as keyof typeof icons];
        return (
          <NavLink key={item.path} to={item.path} end={item.path === "/"} onClick={onNavigate}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition ${isActive ? "bg-cyan-700 text-white shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}`}>
            <Icon size={18} strokeWidth={1.8} />
            {item.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
