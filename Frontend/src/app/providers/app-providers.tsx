import { ClerkProvider } from "@clerk/clerk-react";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/shared/ui/sonner";
import { QueryProvider } from "@/app/providers/query-provider";
import { env } from "@/config/env";

/**
 * Composes every cross-cutting provider (auth, theme, server-state, toasts) in
 * one place. Keeping the provider stack here means `main.tsx` stays a thin entry
 * point and the ordering of providers is documented and testable in isolation.
 */
export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider publishableKey={env.clerkPublishableKey} afterSignOutUrl="/">
      <ThemeProvider attribute="class" defaultTheme="light" forcedTheme="light" enableSystem={false}>
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </ThemeProvider>
    </ClerkProvider>
  );
}
