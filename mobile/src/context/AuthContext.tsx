
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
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

function getErrorCode(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error
  ) {
    return String(error.code);
  }

  return "";
}

function shouldClearSession(error: unknown): boolean {
  const code = getErrorCode(error);

  return (
    code === "auth/invalid-refresh-token" ||
    code === "auth/user-token-expired" ||
    code === "auth/invalid-user-token" ||
    code === "functions/not-found" ||
    code === "functions/permission-denied" ||
    code === "functions/unauthenticated"
  );
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] =
    useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Prevent auth verification while a new customer is registering.
  const isRegisteringRef = useRef(false);

  // Monitor Firebase authentication state.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        // Registration creates the Auth user before its Firestore profile.
        // Do not verify the account during this process.
        if (isRegisteringRef.current) {
          return;
        }

        setUser(firebaseUser);
        setUserProfile(null);

        if (!firebaseUser) {
          setLoading(false);
          return;
        }

        setLoading(true);

        try {
          const response = await getMyAccount();

          if (!response.success) {
            throw new Error("Account verification failed.");
          }

          const profile: UserProfile = {
            uid: response.account.uid,
            email: response.account.email,
            displayName: firebaseUser.displayName ?? "",
            role: response.account.role,
            status: response.account.status as UserProfile["status"],
          };

          setUserProfile(profile);
        } catch (error) {
          console.error(
            "Auth state verification error:",
            error
          );

          if (shouldClearSession(error)) {
            console.warn(
              "Invalid or missing account profile. Clearing session."
            );

            try {
              await signOut(auth);
            } catch (signOutError) {
              console.error(
                "Unable to clear Firebase session:",
                signOutError
              );
            }

            setUser(null);
            setUserProfile(null);
          } else {
            setUserProfile(null);
          }
        } finally {
          setLoading(false);
        }
      }
    );

    return unsubscribe;
  }, []);

  // Customer registration.
  const register = async (
    name: string,
    email: string,
    password: string
  ) => {
    isRegisteringRef.current = true;

    try {
      // Step 1: Create Firebase Authentication account.
      const credential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const firebaseUser = credential.user;

      // Step 2: Update Firebase display name.
      await updateProfile(firebaseUser, {
        displayName: name.trim(),
      });

      // Step 3: Prepare Firestore customer profile.
      const profile: UserProfile = {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? email.trim(),
        displayName: name.trim(),
        role: "customer",
        status: "active",
      };

      // Step 4: Save customer profile in Firestore.
      await setDoc(
        doc(db, "users", firebaseUser.uid),
        {
          ...profile,
          createdAt: serverTimestamp(),
        }
      );

      console.log(
        "Customer profile successfully created:",
        firebaseUser.uid
      );

      // Step 5: Update application authentication state.
      setUser(firebaseUser);
      setUserProfile(profile);
    } catch (error) {
      console.error(
        "Customer registration failed:",
        error
      );

      // Remove partially created Authentication session.
      try {
        if (auth.currentUser) {
          await signOut(auth);
        }
      } catch (signOutError) {
        console.error(
          "Registration cleanup failed:",
          signOutError
        );
      }

      setUser(null);
      setUserProfile(null);

      throw error;
    } finally {
      isRegisteringRef.current = false;
    }
  };

  // Customer login.
  const login = async (
    email: string,
    password: string
  ) => {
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
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
