/**
 * Centralized route definitions — the single source of truth for URL paths.
 *
 * Why: eliminates magic path strings scattered across navbars, sidebars, links
 * and the router. Renaming a route changes one line here. `build` helpers keep
 * dynamic links type-safe and consistent.
 */

export const ROUTES = {
  home: "/",
  search: "/search",
  history: "/history",
  liked: "/liked",
  watchLater: "/watch-later",
  playlists: "/playlists",
  playlist: "/playlists/:id",
  subscriptions: "/subscriptions",
  channel: "/channels/:id",
  watch: "/watch/:videoId",
  studio: "/studio",
  studioContent: "/studio/content",
  studioSettings: "/studio/settings",
  login: "/login",
  register: "/register",
  unauthorized: "/unauthorized",
  notFound: "*",
} as const;
