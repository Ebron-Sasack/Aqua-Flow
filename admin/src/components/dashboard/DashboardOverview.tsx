import { Package, ShoppingCart, Store, Users } from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { StatCard } from "./StatCard";
import { RevenueChart } from "./RevenueChart";
import { RecentOrders } from "./RecentOrders";
import { RecentCustomers } from "./RecentCustomers";

export function DashboardOverview() {
  return (
    <div>
      <PageHeader title="Dashboard overview" description="Monitor Aqua Flow operations from one place." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total orders" value="—" note="Awaiting live order integration" icon={ShoppingCart} />
        <StatCard label="Total revenue" value="—" note="Awaiting verified payment data" icon={Package} />
        <StatCard label="Customers" value="—" note="Awaiting customer integration" icon={Users} />
        <StatCard label="Active dealers" value="—" note="Awaiting dealer integration" icon={Store} />
      </div>
      <div className="mb-6 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <RevenueChart />
        <RecentCustomers />
      </div>
      <RecentOrders />
    </div>
  );
}
