/**
 * Centralized, typed access to environment configuration.
 *
 * Why: keeps `import.meta.env` reads in one place so the rest of the app never
 * touches raw env strings. Makes required-vs-optional explicit and fails fast
 * at startup if a required variable is missing.
 */

function required(value: string | undefined, name: string) {
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  clerkPublishableKey: required(
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
    "VITE_CLERK_PUBLISHABLE_KEY"
  ),
  apiUrl: import.meta.env.VITE_BACKEND_URL ?? "/api",
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
} as const;
