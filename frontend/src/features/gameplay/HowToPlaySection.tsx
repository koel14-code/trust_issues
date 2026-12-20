import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { HOW_TO_PLAY_STEPS, TIMELINE_PHASES } from '../../constants/game';
import type { GamePhaseId } from '../../types/game';
import {
  VIEWPORT_ONCE,
  cardRevealVariants,
  fadeUpVariants,
  staggerContainer,
  staggerItem,
} from '../../lib/motion';
import { cn } from '../../lib/cn';

const dotColor = {
  lime: 'bg-lime-neon',
  purple: 'bg-purple-electric',
  red: 'bg-red-alert',
};

const activeBorder = {
  lime: 'border-lime-neon',
  purple: 'border-purple-electric',
  red: 'border-red-alert',
};

const rangeColor = {
  lime: 'text-lime-neon',
  purple: 'text-purple-soft',
  red: 'text-red-soft',
};

export function HowToPlaySection() {
  const [activePhaseId, setActivePhaseId] = useState<GamePhaseId>('alibi-submission');
  const activePhase =
    TIMELINE_PHASES.find((phase) => phase.id === activePhaseId) ?? TIMELINE_PHASES[0];

  return (
    <section
      id="how-to-play"
      className="scroll-mt-20 border-t border-white/8 bg-void py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="max-w-2xl"
        >
          <p className="font-display text-xs font-bold tracking-[0.16em] text-lime-neon uppercase">
            How it plays
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            One minute from invite link to instant betrayal.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-muted">
            Built for quick multiplayer rounds — no rulebook study, no half-hour
            commitment, just fast bluffs and immediate rematches.
          </p>
        </motion.div>

        {/* Open editorial 3-step sequence separated by hairlines */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12 grid grid-cols-1 divide-y divide-white/10 border-y border-white/10 md:grid-cols-3 md:divide-x md:divide-y-0"
        >
          {HOW_TO_PLAY_STEPS.map((step, index) => (
            <motion.div
              key={step.number}
              variants={staggerItem}
              className={cn(
                'py-8 md:py-10',
                index === 0 && 'md:pr-8',
                index === 1 && 'md:px-8',
                index === 2 && 'md:pl-8',
              )}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-display text-4xl font-bold tracking-tight text-lime-neon tabular-nums">
                  {step.number}
                </span>
                <span className="text-xs font-medium text-ink-dim" aria-hidden="true">
                  —
                </span>
                <h3 className="font-display text-lg font-bold tracking-tight text-ink">
                  {step.title}
                </h3>
              </div>

              <p className="mt-4 text-base font-medium leading-snug text-ink">
                {step.description}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.detail}</p>
            </motion.div>
          ))}
        </motion.div>

        {/* Connected horizontal 60-second phase rail */}
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-ink">
              Intended 60-second round flow
            </h3>
            <span className="text-xs text-ink-dim">
              Select a phase to preview — planned timing, not yet live
            </span>
          </div>

          <div
            className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
            role="group"
            aria-label="60-second round phases"
          >
            {TIMELINE_PHASES.map((phase) => {
              const isActive = phase.id === activePhaseId;

              return (
                <button
                  key={phase.id}
                  type="button"
                  onClick={() => setActivePhaseId(phase.id)}
                  aria-pressed={isActive}
                  className={cn(
                    'pressable flex flex-col items-start border-t-2 px-3 py-3 text-left transition-colors cursor-pointer rounded-b-lg',
                    isActive
                      ? cn(activeBorder[phase.accent], 'bg-surface')
                      : 'border-white/15 bg-transparent hover:border-white/35 hover:bg-white/4',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full',
                        isActive ? dotColor[phase.accent] : 'bg-white/25',
                      )}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'font-display text-xs font-bold tabular-nums',
                        isActive ? rangeColor[phase.accent] : 'text-ink-dim',
                      )}
                    >
                      {phase.range}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'mt-1.5 font-display text-sm font-semibold',
                      isActive ? 'text-ink' : 'text-ink-muted',
                    )}
                  >
                    {phase.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 min-h-[64px] border-l-2 border-white/15 pl-4 py-1">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePhase.id}
                variants={cardRevealVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3"
              >
                <span
                  className={cn(
                    'font-display text-sm font-bold tabular-nums',
                    rangeColor[activePhase.accent],
                  )}
                >
                  {activePhase.range} — {activePhase.label}
                </span>
                <span className="text-sm text-ink-muted">{activePhase.description}</span>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
