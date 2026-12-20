import { motion, useReducedMotion } from 'framer-motion';
import {
  formatCountdown,
  getCountdownProgress,
  isCountdownUrgent,
} from '../../lib/timer';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';

type CountdownSize = 'sm' | 'md' | 'lg';
type CountdownTone = 'lime' | 'purple' | 'red';

interface CountdownRingProps {
  secondsLeft: number;
  totalSeconds: number;
  size?: CountdownSize;
  tone?: CountdownTone;
  urgentThreshold?: number;
  label?: string;
  className?: string;
}

const sizeConfig: Record<
  CountdownSize,
  { dimension: number; stroke: number; text: string; caption: string }
> = {
  sm: { dimension: 56, stroke: 3.5, text: 'text-xs', caption: 'text-[10px]' },
  md: { dimension: 84, stroke: 4.5, text: 'text-base', caption: 'text-[11px]' },
  lg: { dimension: 120, stroke: 5.5, text: 'text-2xl', caption: 'text-xs' },
};

const strokeColor: Record<CountdownTone, string> = {
  lime: '#c8ff00',
  purple: '#9b5cff',
  red: '#ff4057',
};

const textTone: Record<CountdownTone, string> = {
  lime: 'text-lime-neon',
  purple: 'text-purple-soft',
  red: 'text-red-soft',
};

/**
 * Accessible SVG radial countdown indicator formatted via `formatCountdown`.
 * Automatically shifts to alert red when remaining time hits `urgentThreshold`.
 */
export function CountdownRing({
  secondsLeft,
  totalSeconds,
  size = 'md',
  tone = 'lime',
  urgentThreshold = 15,
  label,
  className,
}: CountdownRingProps) {
  const shouldReduceMotion = useReducedMotion();
  const { dimension, stroke, text, caption } = sizeConfig[size];

  const radius = (dimension - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = getCountdownProgress(secondsLeft, totalSeconds);
  const dashOffset = circumference * (1 - progress);

  const urgent = isCountdownUrgent(secondsLeft, urgentThreshold);
  const activeTone: CountdownTone = urgent ? 'red' : tone;
  const formatted = formatCountdown(secondsLeft);

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={label ? `${label}: ${formatted} remaining` : `${formatted} remaining`}
      className={cn('inline-flex flex-col items-center gap-1.5', className)}
    >
      <div
        className="relative inline-flex items-center justify-center"
        style={{ width: dimension, height: dimension }}
      >
        <svg
          width={dimension}
          height={dimension}
          viewBox={`0 0 ${dimension} ${dimension}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.1)"
            strokeWidth={stroke}
          />
          <motion.circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            fill="none"
            stroke={strokeColor[activeTone]}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.45, ease: EASE_OUT_EXPO }
            }
          />
        </svg>

        <span
          className={cn(
            'absolute font-display font-bold tracking-tight tabular-nums',
            text,
            textTone[activeTone],
          )}
        >
          {formatted}
        </span>
      </div>

      {label && (
        <span className={cn('font-medium text-ink-muted', caption)}>{label}</span>
      )}
    </div>
  );
}
