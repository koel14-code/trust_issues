import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT_EXPO, chapterTitleVariants } from '../../lib/motion';
import { cn } from '../../lib/cn';

interface PhaseChapterBannerProps {
  /** Unique key per round + phase transition (e.g. `1-incident-reveal`). */
  triggerKey: string;
  phaseIndex: number;
  totalPhases?: number;
  label: string;
  accent?: 'lime' | 'purple' | 'red';
  alignment?: 'left' | 'center' | 'right';
}

const accentText: Record<'lime' | 'purple' | 'red', string> = {
  lime: 'text-lime-neon',
  purple: 'text-purple-soft',
  red: 'text-red-soft',
};

const accentRule: Record<'lime' | 'purple' | 'red', string> = {
  lime: 'bg-lime-neon',
  purple: 'bg-purple-electric',
  red: 'bg-red-alert',
};

/**
 * Brief kinetic chapter title flash (<460ms total lifetime, `pointer-events-none`).
 * Never blocks interaction during 5s Role Reveal or 10s Voting phases.
 */
export function PhaseChapterBanner({
  triggerKey,
  phaseIndex,
  totalPhases = 6,
  label,
  accent = 'red',
  alignment = 'left',
}: PhaseChapterBannerProps) {
  const [visible, setVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), 420);
    return () => window.clearTimeout(timeout);
  }, [triggerKey]);

  const indexLabel = `${String(phaseIndex + 1).padStart(2, '0')} / ${String(
    totalPhases,
  ).padStart(2, '0')}`;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={triggerKey}
          variants={
            shouldReduceMotion
              ? { hidden: { opacity: 0 }, visible: { opacity: 1 }, exit: { opacity: 0 } }
              : chapterTitleVariants
          }
          initial="hidden"
          animate="visible"
          exit="exit"
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed inset-x-0 top-20 z-30 flex px-5 sm:px-8',
            alignment === 'center' && 'justify-center',
            alignment === 'right' && 'justify-end',
            alignment === 'left' && 'justify-start',
          )}
        >
          <div className="relative overflow-hidden rounded-[3px] border border-white/18 bg-void/94 px-4 py-2 shadow-2xl backdrop-blur-xs">
            <motion.span
              initial={shouldReduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
              style={{ transformOrigin: '0% 50%' }}
              className={cn('absolute inset-x-0 bottom-0 h-[2px]', accentRule[accent])}
            />
            <span
              aria-hidden="true"
              className={cn('absolute left-0 top-0 bottom-0 w-[2px]', accentRule[accent])}
            />

            <div className="flex items-baseline gap-3">
              <span
                className={cn(
                  'font-display text-xs font-bold tracking-[0.14em] tabular-nums',
                  accentText[accent],
                )}
              >
                [ {indexLabel} ]
              </span>
              <span className="font-noir text-2xl font-bold leading-none tracking-[0.05em] text-ink uppercase sm:text-3xl">
                {label}
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
