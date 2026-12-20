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
        <div className="flex min-h-[100svh] items-center justify-center bg-void px-5 text-ink">
          <div className="w-full max-w-md rounded-[4px] border border-red-alert/45 border-t-2 border-t-red-alert bg-surface p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[4px] border border-red-alert/40 bg-red-alert/12 text-red-soft">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-noir text-3xl font-bold tracking-[0.03em] text-ink uppercase">
              System Interrupted
            </h1>
            <p className="mt-2 break-words text-sm text-ink-muted">{this.state.message}</p>
            <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
              <Button onClick={() => window.location.reload()}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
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
