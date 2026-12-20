import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'signal' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-red-alert text-ink hover:bg-[#ff2c46] border border-red-alert font-semibold shadow-[0_0_24px_rgba(232,35,60,0.22)] hover:shadow-[0_0_30px_rgba(232,35,60,0.34)]',
  signal:
    'bg-lime-neon text-void hover:bg-lime-hover border border-lime-neon font-semibold',
  secondary:
    'bg-surface/90 text-ink border border-white/18 hover:border-white/40 hover:bg-surface-elevated font-medium',
  ghost:
    'bg-transparent text-ink-muted border border-transparent hover:text-ink hover:bg-white/6 font-medium',
  danger:
    'bg-red-alert/12 text-red-soft border border-red-alert/45 hover:bg-red-alert/22 hover:text-red-bright font-semibold',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-[4px] gap-1.5',
  md: 'h-11 px-5 text-sm rounded-[4px] gap-2',
  lg: 'h-12 px-6 text-[0.95rem] rounded-[4px] gap-2.5',
};

export function buttonClassName({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}): string {
  return cn(
    'pressable inline-flex items-center justify-center whitespace-nowrap cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none',
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={buttonClassName({ variant, size, className })}
      {...props}
    />
  ),
);

Button.displayName = 'Button';
