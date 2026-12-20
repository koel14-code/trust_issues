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
      className="scroll-mt-20 border-t border-white/10 bg-void-soft py-18 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="max-w-2xl"
        >
          <p className="font-display text-xs font-bold tracking-[0.16em] text-red-soft uppercase">
            How it plays
          </p>
          <h2 className="mt-2 font-noir text-4xl font-bold leading-[0.95] tracking-[0.01em] text-ink uppercase sm:text-6xl">
            One minute from invite link to betrayal.
          </h2>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-ink-muted">
            Built for rapid rounds — zero accounts, fast bluffs, and immediate rematches
            right in your browser.
          </p>
        </motion.div>

        {/* Open editorial 3-act sequence separated by crisp hairlines */}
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
                'py-7 md:py-10',
                index === 0 && 'md:pr-8',
                index === 1 && 'md:px-8',
                index === 2 && 'md:pl-8',
              )}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-noir text-5xl font-bold leading-none text-red-alert tabular-nums">
                  {step.number}
                </span>
                <h3 className="font-display text-base font-bold tracking-[0.04em] text-ink uppercase">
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

        {/* Interactive 60-second phase filmstrip */}
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-12"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-bold tracking-[0.08em] text-ink uppercase">
              60-second round sequence
            </h3>
            <span className="text-xs text-ink-dim">
              Select any phase to inspect what happens
            </span>
          </div>

          <div
            className="mt-4 grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-6"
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
                    'pressable flex min-h-[68px] flex-col items-start border-t-2 px-3 py-3 text-left transition-colors cursor-pointer',
                    isActive
                      ? cn(activeBorder[phase.accent], 'bg-surface')
                      : 'border-white/14 bg-void/40 hover:border-white/35 hover:bg-surface/60',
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
                        'font-noir text-base font-bold leading-none tracking-[0.04em] tabular-nums',
                        isActive ? rangeColor[phase.accent] : 'text-ink-dim',
                      )}
                    >
                      {phase.range}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'mt-1.5 font-display text-xs font-semibold tracking-[0.02em]',
                      isActive ? 'text-ink' : 'text-ink-muted',
                    )}
                  >
                    {phase.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 min-h-[60px] border-l-2 border-red-alert/70 pl-4 py-1.5">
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
                    'font-noir text-xl font-bold leading-none tracking-[0.04em] uppercase tabular-nums',
                    rangeColor[activePhase.accent],
                  )}
                >
                  {activePhase.range} · {activePhase.label}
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
