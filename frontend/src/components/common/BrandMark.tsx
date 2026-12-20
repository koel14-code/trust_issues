import { cn } from '../../lib/cn';

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-lime-neon/45 bg-void"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M5 7h14M12 7v11"
            stroke="#C8FF00"
            strokeWidth="2.6"
            strokeLinecap="square"
          />
          <circle cx="18.25" cy="17.25" r="2.25" fill="#FF4057" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-base font-bold tracking-tight text-white sm:text-lg">
          TRUST ISSUES
        </span>
      )}
    </span>
  );
}
