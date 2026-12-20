import { Info } from 'lucide-react';
import { cn } from '../../lib/cn';

interface PreviewBannerProps {
  children: React.ReactNode;
  className?: string;
}

export function PreviewBanner({ children, className }: PreviewBannerProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-[4px] border border-white/10 border-l-2 border-l-purple-electric bg-surface/85 px-4 py-3 text-sm text-ink-muted',
        className,
      )}
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-purple-soft" aria-hidden="true" />
      <div className="flex flex-1 flex-wrap items-center justify-between gap-3 leading-relaxed">
        {children}
      </div>
    </div>
  );
}
