import { Link } from "react-router-dom";
import { Button } from "../components/common/Button";

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center">
      <p className="text-sm font-bold tracking-widest text-cyan-700">404</p>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">The page you're looking for doesn't exist.</p>
      <Link to="/" className="mt-6"><Button>Back to dashboard</Button></Link>
    </main>
  );
}
