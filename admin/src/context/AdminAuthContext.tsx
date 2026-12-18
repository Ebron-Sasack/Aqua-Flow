
import {
  onAuthStateChanged,
  signOut,
  type User,
} from "firebase/auth";

import {
  createContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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

export const AdminAuthContext =
  createContext<AdminAuthContextValue | undefined>(undefined);

export function AdminAuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAccount = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setAccount(null);
      throw new Error("Please log in to continue.");
    }

    await currentUser.getIdToken();

    const result = await getMyAccount();

    if (
      !result.success ||
      result.account.role !== "admin" ||
      result.account.status !== "active"
    ) {
      setAccount(null);
      await signOut(auth);
      throw new Error("Administrator access is required.");
    }

    setAccount(result.account);
  };

  useEffect(() => {
    let mounted = true;

    const unsubscribe = onAuthStateChanged(
      auth,
      async (user) => {
        if (!mounted) return;

        setFirebaseUser(user);
        setAccount(null);

        if (!user) {
          setLoading(false);
          return;
        }

        setLoading(true);

        try {
          await user.getIdToken();

          const result = await getMyAccount();

          if (
            !result.success ||
            result.account.role !== "admin" ||
            result.account.status !== "active"
          ) {
            throw new Error("Administrator access is required.");
          }

          if (mounted) {
            setAccount(result.account);
          }
        } catch (error) {
          console.error(
            "Admin session verification failed:",
            error
          );

          if (mounted) {
            setAccount(null);
          }

          // Do not silently turn a temporary network failure
          // into a successful administrator session.
          if (
            error instanceof Error &&
            error.message.includes("Administrator access")
          ) {
            await signOut(auth);
          }
        } finally {
          if (mounted) {
            setLoading(false);
          }
        }
      }
    );

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const logout = async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setAccount(null);
  };

  const value = useMemo(
    () => ({
      firebaseUser,
      account,
      loading,
      refreshAccount,
      logout,
    }),
    [firebaseUser, account, loading]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}
