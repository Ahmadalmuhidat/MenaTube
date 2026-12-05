/**
 * Full-page loading fallback used for Suspense boundaries (lazy routes) and
 * while auth state is resolving. Centralized so every loading state looks the same.
 */
export function PageLoader({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center gap-4">
      <div className="size-10 animate-spin rounded-full border-4 border-slate-200 border-t-red-600 dark:border-slate-800 dark:border-t-red-600" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}
