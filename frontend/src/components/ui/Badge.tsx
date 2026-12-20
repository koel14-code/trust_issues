import { cn } from '../../lib/cn';

type BadgeTone = 'neutral' | 'lime' | 'purple' | 'red';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/6 text-ink-muted border-white/12',
  lime: 'bg-lime-neon/10 text-lime-neon border-lime-neon/35',
  purple: 'bg-purple-electric/12 text-purple-soft border-purple-electric/35',
  red: 'bg-red-alert/12 text-red-soft border-red-alert/35',
};

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium tracking-wide',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
