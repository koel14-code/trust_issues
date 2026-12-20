import { forwardRef, useId } from 'react';
import { cn } from '../../lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string | null;
  leadingIcon?: React.ReactNode;
  showCount?: boolean;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      hint,
      error,
      leadingIcon,
      showCount = false,
      maxLength,
      value,
      id,
      className,
      containerClassName,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = `${inputId}-hint`;
    const errorId = `${inputId}-error`;
    const describedBy =
      [error ? errorId : null, !error && hint ? hintId : null]
        .filter(Boolean)
        .join(' ') || undefined;

    const currentLength =
      typeof value === 'string' || Array.isArray(value) ? value.length : undefined;

    return (
      <div className={cn('w-full', containerClassName)}>
        {(label || (showCount && maxLength !== undefined)) && (
          <div className="mb-2 flex items-baseline justify-between gap-3">
            {label && (
              <label
                htmlFor={inputId}
                className="font-display text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase"
              >
                {label}
              </label>
            )}
            {showCount && maxLength !== undefined && currentLength !== undefined && (
              <span
                className="font-display text-xs font-medium tabular-nums text-ink-dim"
                aria-hidden="true"
              >
                {currentLength}/{maxLength}
              </span>
            )}
          </div>
        )}

        <div className="relative">
          {leadingIcon && (
            <span
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-dim"
              aria-hidden="true"
            >
              {leadingIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            value={value}
            maxLength={maxLength}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'h-12 w-full rounded-[4px] border bg-void-soft px-4 text-sm text-ink placeholder:text-ink-dim transition-colors',
              'focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2',
              leadingIcon ? 'pl-10' : undefined,
              error
                ? 'border-red-alert/80 focus-visible:outline-red-alert'
                : 'border-white/16 focus:border-red-alert focus-visible:outline-lime-neon',
              'disabled:cursor-not-allowed disabled:opacity-50',
              className,
            )}
            {...props}
          />
        </div>

        {error ? (
          <p id={errorId} className="mt-2 text-xs font-medium text-red-soft" role="alert">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="mt-2 text-xs text-ink-dim">
            {hint}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = 'Input';
