import { useState, type FormEvent } from "react";
import { Droplets, ShieldCheck } from "lucide-react";
import { Navigate } from "react-router-dom";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { auth } from "../config/firebase";
import { useAuth } from "../hooks/useAuth";
import { getMyAccount } from "../services/accountService";
import { Input } from "../components/common/Input";
import { Button } from "../components/common/Button";
import { LoadingSpinner } from "../components/common/LoadingSpinner";

export function LoginPage() {
  const { user, loading: authLoading, refreshAccount } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (authLoading) return <LoadingSpinner fullScreen label="Checking your session..." />;
  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      const result = await getMyAccount();
      if (!result.success || result.account.role !== "admin" || result.account.status !== "active") {
        throw new Error("Access denied. Active administrator privileges are required.");
      }
      await refreshAccount();
    } catch (cause) {
      await signOut(auth);
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-100 via-slate-50 to-slate-100 p-4">
      <section className="w-full max-w-md rounded-3xl border border-white bg-white p-8 shadow-xl shadow-slate-200/70 sm:p-10">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-cyan-700 text-white shadow-lg shadow-cyan-700/20"><Droplets size={28} /></div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Aqua Flow</h1>
          <p className="mt-1 text-sm text-slate-500">Administrator sign in</p>
        </div>
        <div className="mb-6 flex items-center gap-3 rounded-xl bg-cyan-50 p-3 text-cyan-900"><ShieldCheck size={19} /><p className="text-xs leading-5">Secure access for authorized Aqua Flow administrators.</p></div>
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Email address" type="email" autoComplete="username" placeholder="admin@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Input label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
          <Button type="submit" className="w-full py-3" disabled={submitting}>{submitting ? "Verifying access..." : "Sign in to dashboard"}</Button>
        </form>
        <p className="mt-7 text-center text-xs text-slate-400">Aqua Flow · Administration Portal</p>
      </section>
    </main>
  );
}
