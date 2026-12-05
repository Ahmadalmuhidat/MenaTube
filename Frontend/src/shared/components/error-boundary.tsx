import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * App-level error boundary. Catches render-time errors anywhere in the subtree
 * so a single broken component can't blank the whole app. Provides a recovery
 * action instead of leaving the user on a white screen.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Central place to forward to an error-reporting service (Sentry, etc.)
    console.error("Uncaught error:", error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-white px-4 text-center dark:bg-slate-950">
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Something went wrong</h1>
          <p className="max-w-sm font-medium text-slate-500 dark:text-slate-400">
            An unexpected error occurred. Try reloading the page.
          </p>
          <button
            onClick={() => {
              this.handleReset();
              window.location.reload();
            }}
            className="mt-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700"
          >
            Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
