import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';

interface InkBrushWipeProps {
  /** Change `triggerKey` to replay the crisp (<440ms) brushstroke sweep. */
  triggerKey: string | number;
  tone?: 'red' | 'lime' | 'purple';
  className?: string;
}

const brushFill: Record<'red' | 'lime' | 'purple', string> = {
  red: '#E8233C',
  lime: '#C8FF00',
  purple: '#9B5CFF',
};

/**
 * Non-blocking SVG ink-brush wipe accent tuned strictly under 500ms (440ms total)
 * so 5s Role Reveal and 10s Voting timers never lose interactive time.
 * Respects `prefers-reduced-motion` by degrading to a subtle opacity flash.
 */
export function InkBrushWipe({
  triggerKey,
  tone = 'red',
  className,
}: InkBrushWipeProps) {
  const shouldReduceMotion = useReducedMotion();
  const color = brushFill[tone];

  if (shouldReduceMotion) {
    return (
      <motion.div
        key={`reduced-${triggerKey}`}
        initial={{ opacity: 0.16 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        aria-hidden="true"
        style={{ backgroundColor: color }}
        className={cn('pointer-events-none absolute inset-0', className)}
      />
    );
  }

  return (
    <motion.div
      key={triggerKey}
      initial={{ opacity: 0, scaleX: 0.08 }}
      animate={{ opacity: [0, 0.34, 0.2, 0], scaleX: [0.08, 1, 1.03, 1.05] }}
      transition={{
        duration: 0.44,
        times: [0, 0.35, 0.65, 1],
        ease: EASE_OUT_EXPO,
      }}
      style={{ transformOrigin: '0% 50%' }}
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <svg
        viewBox="0 0 800 180"
        preserveAspectRatio="none"
        className="h-full w-full"
        aria-hidden="true"
      >
        <path
          d="M0 24 C120 8, 220 42, 340 18 C470 -4, 620 30, 800 12 L800 156 C670 174, 520 142, 380 164 C240 184, 120 148, 0 166 Z"
          fill={color}
          fillOpacity="0.92"
        />
        <path
          d="M0 58 C180 40, 360 72, 540 50 C660 36, 740 56, 800 44 L800 92 C690 108, 520 84, 340 102 C180 116, 90 92, 0 104 Z"
          fill="#050506"
          fillOpacity="0.28"
        />
        <circle cx="712" cy="36" r="10" fill={color} />
        <circle cx="146" cy="146" r="7" fill={color} />
      </svg>
    </motion.div>
  );
}
