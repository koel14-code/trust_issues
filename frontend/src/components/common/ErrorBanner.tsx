import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/cn';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/**
 * Unified noir alert strip with sharp crimson rule and optional recovery CTA.
 */
export function ErrorBanner({
  message,
  onRetry,
  retryLabel = 'Retry',
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-l-2 border-red-alert bg-red-alert/10 px-4 py-3 text-sm text-red-bright',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-soft" aria-hidden="true" />
        <p className="leading-snug">{message}</p>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="shrink-0">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
