import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '../ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred while rendering this screen.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[trust-issues] UI error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[100svh] items-center justify-center bg-void px-5 text-white">
          <div className="w-full max-w-md rounded-2xl border border-red-alert/35 bg-surface p-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-alert/15 text-red-alert">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="mt-2 break-words text-sm text-ink-muted">{this.state.message}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={() => window.location.reload()}>
                <RefreshCw className="h-4 w-4" />
                Reload Page
              </Button>
              <Button variant="secondary" onClick={() => (window.location.href = '/')}>
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
