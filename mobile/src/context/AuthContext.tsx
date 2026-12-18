
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User,
} from "firebase/auth";

import {
  doc,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { auth, db } from "../config/firebase";
import { getMyAccount } from "../services/accountService";

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: "customer" | "dealer" | "admin";
  status: "active" | "pending" | "rejected";
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Monitor Firebase authentication state.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        setUser(firebaseUser);
        setUserProfile(null);

        if (firebaseUser) {
          // Verify account through Firebase Cloud Function.
          const response = await getMyAccount();

          if (!response.success) {
            throw new Error("Account verification failed.");
          }

          // Use backend-verified account information.
          const profile: UserProfile = {
            uid: response.account.uid,
            email: response.account.email,
            displayName: firebaseUser.displayName ?? "",
            role: response.account.role,
            status: response.account.status as UserProfile["status"],
          };

          setUserProfile(profile);
        }
      } catch (error) {
        console.error("Auth state verification error:", error);
        setUserProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  // Customer registration.
  const register = async (
    name: string,
    email: string,
    password: string
  ) => {
    const credential = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );

    const firebaseUser = credential.user;

    try {
      await updateProfile(firebaseUser, {
        displayName: name.trim(),
      });

      const profile: UserProfile = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? email.trim(),
        displayName: name.trim(),
        role: "customer",
        status: "active",
      };

      await setDoc(doc(db, "users", firebaseUser.uid), {
        ...profile,
        createdAt: serverTimestamp(),
      });

      setUser(firebaseUser);
      setUserProfile(profile);
    } catch (error) {
      await signOut(auth);
      throw error;
    }
  };

  // Customer login.
  const login = async (email: string, password: string) => {
    await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
  };

  // Logout.
  const logout = async () => {
    await signOut(auth);
    setUser(null);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
