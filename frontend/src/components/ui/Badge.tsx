import { cn } from '../../lib/cn';

type BadgeTone = 'neutral' | 'lime' | 'purple' | 'red';

interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-white/5 text-ink-muted border-white/14',
  lime: 'bg-lime-neon/10 text-lime-neon border-lime-neon/35',
  purple: 'bg-purple-electric/12 text-purple-soft border-purple-electric/38',
  red: 'bg-red-alert/12 text-red-soft border-red-alert/42',
};

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[3px] border px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-[0.06em] uppercase',
        toneClasses[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
