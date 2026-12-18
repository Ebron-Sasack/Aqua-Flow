import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { createContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { auth } from "../config/firebase";
import { getMyAccount } from "../services/accountService";
import type { AdminAccount } from "../types/auth.types";

interface AdminAuthContextValue {
  firebaseUser: User | null;
  account: AdminAccount | null;
  loading: boolean;
  refreshAccount: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AdminAuthContext = createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAccount = async () => {
    const result = await getMyAccount();
    if (!result.success || result.account.role !== "admin" || result.account.status !== "active") {
      await signOut(auth);
      setAccount(null);
      throw new Error("Administrator access is required.");
    }
    setAccount(result.account);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccount(null);
        setLoading(false);
        return;
      }
      try {
        await refreshAccount();
      } catch (error) {
        console.error("Admin session verification failed:", error);
        setAccount(null);
      } finally {
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const logout = async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setAccount(null);
  };

  const value = useMemo(
    () => ({ firebaseUser, account, loading, refreshAccount, logout }),
    [firebaseUser, account, loading],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}
