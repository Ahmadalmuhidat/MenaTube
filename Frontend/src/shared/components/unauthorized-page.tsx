import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

export function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-slate-950">
      <h1 className="text-7xl font-black text-slate-900 dark:text-white">403</h1>
      <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-300">Access denied</h2>
      <p className="max-w-sm font-medium text-slate-500 dark:text-slate-400">
        You don't have permission to view this page.
      </p>
      <Link
        to={ROUTES.home}
        className="mt-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700"
      >
        Back to home
      </Link>
    </div>
  );
}
