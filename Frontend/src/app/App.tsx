import { lazy, Suspense } from "react";
import { Routes, Route, Outlet } from "react-router-dom";

import HomeLayout from "@/layouts/home-layout";
import { StudioLayout } from "@/layouts/studio-layout";
import WatchLayout from "@/layouts/watch-layout";

import { ProtectedRoute } from "@/app/routes/protected-route";
import { ErrorBoundary } from "@/shared/components/error-boundary";
import { PageLoader } from "@/shared/components/page-loader";
import { NotFoundPage } from "@/shared/components/not-found-page";
import { UnauthorizedPage } from "@/shared/components/unauthorized-page";
import { ROUTES } from "@/config/routes";

// Route-based code splitting: each page is its own chunk, loaded on demand.
// This keeps the initial bundle small instead of shipping every page upfront.
const HomePage = lazy(() => import("@/features/videos/pages/home-page"));
const WatchPage = lazy(() => import("@/features/videos/pages/watch-page"));
const SearchPage = lazy(() => import("@/features/search/pages/search-page"));
const ChannelPage = lazy(() => import("@/features/channels/pages/channel-page"));
const HistoryPage = lazy(() => import("@/features/playlists/pages/history-page"));
const LikedPage = lazy(() => import("@/features/playlists/pages/liked-page"));
const WatchLaterPage = lazy(() => import("@/features/playlists/pages/watch-later-page"));
const PlaylistsPage = lazy(() => import("@/features/playlists/pages/playlists-page"));
const PlaylistPage = lazy(() => import("@/features/playlists/pages/playlist-page"));
const SubscriptionsPage = lazy(() => import("@/features/subscriptions/pages/subscriptions-page"));
const StudioPage = lazy(() => import("@/features/studio/pages/studio-page"));
const StudioContentPage = lazy(() => import("@/features/studio/pages/studio-content-page"));
const StudioSettingsPage = lazy(() => import("@/features/studio/pages/studio-settings-page"));
const LoginPage = lazy(() => import("@/features/auth/pages/login-page"));
const RegisterPage = lazy(() => import("@/features/auth/pages/register-page"));

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Public browsing shell */}
          <Route element={<HomeLayout><Outlet /></HomeLayout>}>
            <Route path={ROUTES.home} element={<HomePage />} />
            <Route path={ROUTES.search} element={<SearchPage />} />
            <Route path={ROUTES.history} element={<HistoryPage />} />
            <Route path={ROUTES.liked} element={<LikedPage />} />
            <Route path={ROUTES.watchLater} element={<WatchLaterPage />} />
            <Route path={ROUTES.playlists} element={<PlaylistsPage />} />
            <Route path={ROUTES.playlist} element={<PlaylistPage />} />
            <Route path={ROUTES.subscriptions} element={<SubscriptionsPage />} />
            <Route path={ROUTES.channel} element={<ChannelPage />} />
          </Route>

          {/* Watch shell (sidebar collapsed) */}
          <Route element={<WatchLayout><Outlet /></WatchLayout>}>
            <Route path={ROUTES.watch} element={<WatchPage />} />
          </Route>

          {/* Studio shell — creator area, requires authentication */}
          <Route
            element={
              <ProtectedRoute>
                <StudioLayout><Outlet /></StudioLayout>
              </ProtectedRoute>
            }
          >
            <Route path={ROUTES.studio} element={<StudioPage />} />
            <Route path={ROUTES.studioContent} element={<StudioContentPage />} />
            <Route path={ROUTES.studioSettings} element={<StudioSettingsPage />} />
          </Route>

          {/* Auth (Clerk catch-all sub-paths) */}
          <Route path={`${ROUTES.login}/*`} element={<LoginPage />} />
          <Route path={`${ROUTES.register}/*`} element={<RegisterPage />} />

          {/* System pages */}
          <Route path={ROUTES.unauthorized} element={<UnauthorizedPage />} />
          <Route path={ROUTES.notFound} element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
