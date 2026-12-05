import { ClerkLoaded, ClerkLoading, SignedIn, SignedOut, RedirectToSignIn } from "@clerk/clerk-react";
import { PageLoader } from "@/shared/components/page-loader";

/**
 * Guards routes that require an authenticated user.
 *
 * Why a dedicated component: route protection lives in one place instead of
 * being re-implemented inside each page. Signed-out users are sent to Clerk's
 * sign-in flow; we wait for Clerk to load before deciding so there is no flash
 * of protected content.
 */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ClerkLoading>
        <PageLoader />
      </ClerkLoading>
      <ClerkLoaded>
        <SignedIn>{children}</SignedIn>
        <SignedOut>
          <RedirectToSignIn />
        </SignedOut>
      </ClerkLoaded>
    </>
  );
}
