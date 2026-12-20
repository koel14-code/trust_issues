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
  sm: { dimension: 56, stroke: 3, text: 'text-[17px]', caption: 'text-[10px]' },
  md: { dimension: 80, stroke: 4, text: 'text-2xl', caption: 'text-[11px]' },
  lg: { dimension: 118, stroke: 5, text: 'text-4xl', caption: 'text-xs' },
};

const strokeColor: Record<CountdownTone, string> = {
  lime: '#c8ff00',
  purple: '#9b5cff',
  red: '#e8233c',
};

const textTone: Record<CountdownTone, string> = {
  lime: 'text-lime-neon',
  purple: 'text-purple-soft',
  red: 'text-red-soft',
};

/**
 * Accessible SVG radial countdown indicator formatted via `formatCountdown`.
 * Uses condensed Barlow Condensed display numerals for high-tension readability.
 * Automatically shifts to crimson alert when remaining time hits `urgentThreshold`.
 */
export function CountdownRing({
  secondsLeft,
  totalSeconds,
  size = 'md',
  tone = 'red',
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
            stroke="rgba(244, 243, 239, 0.1)"
            strokeWidth={stroke}
          />
          <motion.circle
            cx={dimension / 2}
            cy={dimension / 2}
            r={radius}
            fill="none"
            stroke={strokeColor[activeTone]}
            strokeWidth={stroke}
            strokeLinecap="butt"
            strokeDasharray={circumference}
            initial={false}
            animate={{ strokeDashoffset: dashOffset }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.4, ease: EASE_OUT_EXPO }
            }
          />
        </svg>

        <span
          className={cn(
            'absolute font-noir font-bold leading-none tracking-[0.02em] tabular-nums',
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
