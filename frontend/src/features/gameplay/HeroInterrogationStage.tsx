import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Crosshair, Timer } from 'lucide-react';
import { HERO_SUSPECTS, SAMPLE_INCIDENT } from '../../constants/game';
import { useDemoCountdown } from '../../hooks/useDemoCountdown';
import { SuspectAvatar } from '../players/SuspectAvatar';
import { cn } from '../../lib/cn';

const accentText = {
  lime: 'text-lime-neon',
  purple: 'text-[#c8a6ff]',
  red: 'text-[#ff7383]',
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

  const isUrgent = secondsLeft <= 15;
  const formattedSeconds = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d0d] stage-grid">
      {/* Subtle focused glow behind center only */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(155, 92, 255, 0.14), transparent 58%)',
        }}
        aria-hidden="true"
      />

      {/* Top incident alert bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-surface/90 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-alert" />
          <span className="truncate text-xs font-semibold tracking-wide text-white">
            INCIDENT: Spreadsheet vanished
          </span>
        </div>

        <div
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 font-display text-sm font-bold tabular-nums',
            isUrgent
              ? 'border-red-alert/60 bg-red-alert/15 text-red-alert'
              : 'border-lime-neon/40 bg-lime-neon/10 text-lime-neon',
          )}
          aria-label={`Illustrative countdown preview: ${secondsLeft} seconds`}
        >
          <Timer className="h-3.5 w-3.5" />
          <span>{formattedSeconds}</span>
        </div>
      </div>

      {/* Desktop spatial interrogation board */}
      <div className="relative hidden h-[330px] w-full sm:block">
        {/* SVG suspicion vectors linking suspects to the selected suspect */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {HERO_SUSPECTS.filter((s) => s.id !== selectedSuspect.id).map((suspect) => (
            <line
              key={suspect.id}
              x1={suspect.x}
              y1={suspect.y}
              x2={selectedSuspect.x}
              y2={selectedSuspect.y}
              stroke={accentLine[selectedSuspect.accent]}
              strokeOpacity="0.4"
              strokeWidth="0.45"
              strokeDasharray="1.6 1.6"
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
                  delay: 0.1 + index * 0.055,
                  ease: [0.23, 1, 0.32, 1],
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
                        'pointer-events-none absolute -inset-2 rounded-[18px] border border-dashed opacity-70',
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
                    className="h-14 w-14"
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

                <span className="rounded bg-void/90 px-1.5 py-0.5 font-display text-[11px] font-bold tracking-wider text-white">
                  {suspect.codename}
                </span>
              </motion.button>
            </div>
          );
        })}
      </div>

      {/* Mobile compact suspect selector */}
      <div className="relative z-10 grid grid-cols-5 gap-2 px-4 py-5 sm:hidden">
        {HERO_SUSPECTS.map((suspect) => {
          const isSelected = suspect.id === selectedSuspect.id;

          return (
            <button
              key={suspect.id}
              type="button"
              onClick={() => setSelectedId(suspect.id)}
              aria-pressed={isSelected}
              aria-label={`Inspect suspect ${suspect.codename}`}
              className={cn(
                'pressable flex flex-col items-center gap-1.5 rounded-xl p-1 cursor-pointer',
                isSelected ? 'bg-white/6' : 'opacity-75',
              )}
            >
              <SuspectAvatar
                variant={suspect.silhouetteVariant}
                accent={suspect.accent}
                selected={isSelected}
                className="h-11 w-11"
              />
              <span className="font-display text-[10px] font-bold tracking-wide text-white">
                {suspect.codename}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected suspect alibi readout */}
      <div className="relative z-10 border-t border-white/10 bg-surface/95 px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs font-bold tracking-wider text-white">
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

        <p className="mt-2 text-sm text-white/90">{selectedSuspect.alibi}</p>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-dim">
          <span>Click any suspect to pin their alibi</span>
          <span>{SAMPLE_INCIDENT.caseNumber} preview</span>
        </div>
      </div>
    </div>
  );
}
