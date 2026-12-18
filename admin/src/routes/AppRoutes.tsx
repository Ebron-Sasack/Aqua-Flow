import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { AdminLayout } from "../components/layout/AdminLayout";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { LoginPage } from "../pages/LoginPage";
import { DashboardPage } from "../pages/DashboardPage";
import { ProductsPage } from "../pages/ProductsPage";
import { CategoriesPage } from "../pages/CategoriesPage";
import { NotificationsPage } from "../pages/NotificationsPage";
import { OrdersPage } from "../pages/OrdersPage";
import { CustomersPage } from "../pages/CustomersPage";
import { DealersPage } from "../pages/DealersPage";
import { ServicesPage } from "../pages/ServicesPage";
import { ReportsPage } from "../pages/ReportsPage";
import { SettingsPage } from "../pages/SettingsPage";
import { NotFoundPage } from "../pages/NotFoundPage";

function ProtectedLayout() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner fullScreen label="Verifying administrator..." />;
  return user ? <AdminLayout /> : <Navigate to="/login" replace />;
}

export function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<ProtectedLayout />}>
      <Route index element={<DashboardPage />} />
      <Route path="/products" element={<ProductsPage />} />
      <Route path="/categories" element={<CategoriesPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/orders" element={<OrdersPage />} />
      <Route path="/customers" element={<CustomersPage />} />
      <Route path="/dealers" element={<DealersPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/reports" element={<ReportsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Route>
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}
