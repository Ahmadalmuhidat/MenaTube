import { Link } from "react-router-dom";
import { ROUTES } from "@/config/routes";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-slate-950">
      <h1 className="text-7xl font-black text-slate-900 dark:text-white">404</h1>
      <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-300">Page not found</h2>
      <p className="max-w-sm font-medium text-slate-500 dark:text-slate-400">
        The page you are looking for doesn't exist or has been moved.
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
