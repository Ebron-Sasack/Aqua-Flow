import { useAuth } from "./useAuth";

export function useAdmin() {
  const { account, loading } = useAuth();
  return {
    isAdmin: account?.role === "admin" && account.status === "active",
    account,
    loading,
  };
}
