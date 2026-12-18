import { useContext } from "react";
import { AdminAuthContext } from "../context/AdminAuthContext";

export function useAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error("useAuth must be used inside AdminAuthProvider.");
  return { ...context, user: context.account };
}
