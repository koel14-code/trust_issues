import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Crosshair } from 'lucide-react';
import { HERO_SUSPECTS, SAMPLE_INCIDENT } from '../../constants/game';
import { useDemoCountdown } from '../../hooks/useDemoCountdown';
import { CountdownRing } from '../../components/ui/CountdownRing';
import { SuspectAvatar } from '../players/SuspectAvatar';
import { EASE_OUT_EXPO, cardRevealVariants } from '../../lib/motion';
import { cn } from '../../lib/cn';

const accentText = {
  lime: 'text-lime-neon',
  purple: 'text-purple-soft',
  red: 'text-red-soft',
};

const accentBorder = {
  lime: 'border-lime-neon/50 bg-lime-neon/10',
  purple: 'border-purple-electric/50 bg-purple-electric/12',
  red: 'border-red-alert/50 bg-red-alert/12',
};

const accentLine = {
  lime: '#C8FF00',
  purple: '#9B5CFF',
  red: '#FF4057',
};

export function HeroInterrogationStage() {
  const [selectedId, setSelectedId] = useState<string>('maya');
  const secondsLeft = useDemoCountdown(60, true);
  const selectedSuspect =
    HERO_SUSPECTS.find((suspect) => suspect.id === selectedId) ?? HERO_SUSPECTS[0];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/12 bg-stage stage-grid shadow-2xl">
      {/* Subtle center spotlight */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(155, 92, 255, 0.14), transparent 58%)',
        }}
        aria-hidden="true"
      />

      {/* Top incident alert bar + live CountdownRing */}
      <div className="relative z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-surface/95 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-red-alert/40 bg-red-alert/12"
            aria-hidden="true"
          >
            <AlertTriangle className="h-4 w-4 text-red-alert" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold tracking-wide text-ink">
              INCIDENT: Spreadsheet vanished
            </p>
            <p className="text-[11px] text-ink-dim">
              {SAMPLE_INCIDENT.caseNumber} — interactive preview
            </p>
          </div>
        </div>

        <CountdownRing
          secondsLeft={secondsLeft}
          totalSeconds={60}
          size="sm"
          tone="lime"
          urgentThreshold={15}
          label=""
          className="shrink-0"
        />
      </div>

      {/* Desktop & tablet spatial interrogation board */}
      <div className="relative hidden h-[330px] w-full sm:block">
        {/* Animated SVG suspicion vectors linking suspects to the selected suspect */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {HERO_SUSPECTS.filter((s) => s.id !== selectedSuspect.id).map((suspect) => (
            <motion.line
              key={`${selectedSuspect.id}-${suspect.id}`}
              x1={suspect.x}
              y1={suspect.y}
              x2={selectedSuspect.x}
              y2={selectedSuspect.y}
              stroke={accentLine[selectedSuspect.accent]}
              strokeWidth="0.45"
              strokeDasharray="1.6 1.6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.45 }}
              transition={{ duration: 0.25, ease: EASE_OUT_EXPO }}
            />
          ))}
        </svg>

        {HERO_SUSPECTS.map((suspect, index) => {
          const isSelected = suspect.id === selectedSuspect.id;

          return (
            <div
              key={suspect.id}
              style={{
                left: `${suspect.x}%`,
                top: `${suspect.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="absolute"
            >
              <motion.button
                type="button"
                onClick={() => setSelectedId(suspect.id)}
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.35,
                  delay: 0.08 + index * 0.05,
                  ease: EASE_OUT_EXPO,
                }}
                className="group flex flex-col items-center gap-1.5 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-lime-neon focus-visible:outline-offset-4"
                aria-pressed={isSelected}
                aria-label={`Inspect suspect ${suspect.codename}: ${suspect.accusation}`}
              >
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide whitespace-nowrap transition-opacity',
                    accentBorder[suspect.accent],
                    accentText[suspect.accent],
                    isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100',
                  )}
                >
                  {suspect.accusation}
                </span>

                <div className="relative transition-transform duration-150 group-hover:scale-105 group-active:scale-95">
                  {isSelected && (
                    <span
                      className={cn(
                        'pointer-events-none absolute -inset-2 rounded-[18px] border border-dashed reticle-pulse',
                        suspect.accent === 'lime' && 'border-lime-neon',
                        suspect.accent === 'purple' && 'border-purple-electric',
                        suspect.accent === 'red' && 'border-red-alert',
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <SuspectAvatar
                    variant={suspect.silhouetteVariant}
                    accent={suspect.accent}
                    selected={isSelected}
                    className="h-13 w-13 md:h-14 md:w-14"
                  />
                  {isSelected && (
                    <span
                      className={cn(
                        'absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-void bg-void',
                        accentText[suspect.accent],
                      )}
                      aria-hidden="true"
                    >
                      <Crosshair className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                <span className="rounded bg-void/90 px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-ink">
                  {suspect.codename}
                </span>
              </motion.button>
            </div>
          );
        })}
      </div>

      {/* Mobile compact suspect selector */}
      <div className="relative z-10 grid grid-cols-5 gap-1.5 px-3 py-5 sm:hidden">
        {HERO_SUSPECTS.map((suspect) => {
          const isSelected = suspect.id === selectedSuspect.id;

          return (
            <button
              key={suspect.id}
              type="button"
              onClick={() => setSelectedId(suspect.id)}
              aria-pressed={isSelected}
              aria-label={`Inspect suspect ${suspect.codename}: ${suspect.accusation}`}
              className={cn(
                'pressable flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl p-1 cursor-pointer',
                isSelected ? 'bg-white/8' : 'opacity-75',
              )}
            >
              <span className="relative">
                {isSelected && (
                  <span
                    className={cn(
                      'pointer-events-none absolute -inset-1 rounded-[15px] border border-dashed reticle-pulse',
                      suspect.accent === 'lime' && 'border-lime-neon',
                      suspect.accent === 'purple' && 'border-purple-electric',
                      suspect.accent === 'red' && 'border-red-alert',
                    )}
                    aria-hidden="true"
                  />
                )}
                <SuspectAvatar
                  variant={suspect.silhouetteVariant}
                  accent={suspect.accent}
                  selected={isSelected}
                  className="h-11 w-11"
                />
              </span>
              <span className="font-display text-[10px] font-bold tracking-wide text-ink">
                {suspect.codename}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected suspect alibi readout with smooth cross-fade */}
      <div className="relative z-10 min-h-[112px] border-t border-white/10 bg-surface/95 px-4 py-3.5">
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedSuspect.id}
            variants={cardRevealVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-xs font-bold tracking-wider text-ink">
                  {selectedSuspect.codename}
                </span>
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                    accentBorder[selectedSuspect.accent],
                    accentText[selectedSuspect.accent],
                  )}
                >
                  {selectedSuspect.accusation}
                </span>
              </div>
              <span className="text-[11px] font-medium tabular-nums text-ink-muted">
                Suspicion {selectedSuspect.suspicionScore}%
              </span>
            </div>

            <p className="mt-2 text-sm leading-relaxed text-ink/90">
              {selectedSuspect.alibi}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-dim">
          <span>Tap any suspect to pin their alibi</span>
          <span>Preview only</span>
        </div>
      </div>
    </div>
  );
}
