import { forwardRef } from 'react';
import { cn } from '../../lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-lime-neon text-void hover:bg-lime-hover border border-lime-neon font-semibold',
  secondary:
    'bg-surface text-white border border-white/15 hover:border-white/35 hover:bg-surface-elevated font-medium',
  ghost:
    'bg-transparent text-ink-muted border border-transparent hover:text-white hover:bg-white/5 font-medium',
  danger:
    'bg-red-alert/15 text-red-alert border border-red-alert/40 hover:bg-red-alert/25 font-semibold',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-5 text-sm rounded-lg gap-2',
  lg: 'h-12 px-6 text-base rounded-lg gap-2.5',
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
    'pressable inline-flex items-center justify-center whitespace-nowrap cursor-pointer select-none disabled:opacity-45 disabled:cursor-not-allowed',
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
