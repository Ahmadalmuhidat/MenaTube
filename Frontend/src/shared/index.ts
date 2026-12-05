// Public API of the shared layer — cross-cutting utilities and components
// that any feature may reuse.
export { cn } from "./utils/utils";
export { ErrorBoundary } from "./components/error-boundary";
export { PageLoader } from "./components/page-loader";
export { NotFoundPage } from "./components/not-found-page";
export { UnauthorizedPage } from "./components/unauthorized-page";
export { default as apiClient } from "./services/api-client";
