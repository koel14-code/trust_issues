import { cn } from '../../lib/cn';

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span
        className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-red-alert/65 bg-void-soft"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
          <path
            d="M4.5 7h15M12 7v11"
            stroke="#F4F3EF"
            strokeWidth="2.5"
            strokeLinecap="square"
          />
          <circle cx="18.2" cy="17.2" r="2.4" fill="#E8233C" />
        </svg>
      </span>
      {!compact && (
        <span className="font-noir text-2xl font-bold leading-none tracking-[0.06em] text-ink uppercase">
          TRUST ISSUES
        </span>
      )}
    </span>
  );
}
