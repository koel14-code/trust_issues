import { Pause, Play, SkipForward } from 'lucide-react';
import { ARENA_PHASES, type PhaseClockSnapshot } from '../../../lib/gameEngine';
import { CountdownRing } from '../../../components/ui/CountdownRing';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { cn } from '../../../lib/cn';

interface ArenaHeaderProps {
  roomCode: string;
  roundNumber: number;
  clock: PhaseClockSnapshot;
  isPaused: boolean;
  showDemoControls?: boolean;
  onTogglePause: () => void;
  onNextPhase: () => void;
}

const phaseTone = {
  lime: 'lime',
  purple: 'purple',
  red: 'red',
} as const;

const barColor = {
  lime: 'bg-lime-neon',
  purple: 'bg-purple-electric',
  red: 'bg-red-alert',
};

export function ArenaHeader({
  roomCode,
  roundNumber,
  clock,
  isPaused,
  showDemoControls = true,
  onTogglePause,
  onNextPhase,
}: ArenaHeaderProps) {
  const isLastPhase = clock.phaseIndex === ARENA_PHASES.length - 1;

  return (
    <div className="rounded-2xl border border-white/12 bg-surface/95 p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Phase identity & room tag */}
        <div className="flex items-center gap-4">
          <CountdownRing
            secondsLeft={clock.phaseSecondsLeft}
            totalSeconds={clock.phase.durationSeconds}
            size="md"
            tone={clock.phase.accent}
            urgentThreshold={3}
            label=""
            className="shrink-0"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={phaseTone[clock.phase.accent]}>
                Phase {clock.phaseIndex + 1}/6 — {clock.phase.label}
              </Badge>
              <span className="font-display text-xs font-bold tracking-[0.14em] text-ink-dim">
                {roomCode} · R{roundNumber}
              </span>
            </div>

            <p className="mt-2 font-display text-sm font-medium text-ink-muted tabular-nums">
              Total round remaining:{' '}
              <span className={clock.totalSecondsLeft <= 10 ? 'text-red-soft font-bold' : 'text-ink font-bold'}>
                {clock.totalSecondsLeft}s
              </span>
              {isPaused && (
                <span className="ml-2 text-xs font-semibold text-purple-soft">
                  (Paused)
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Local demo playback controls */}
        {showDemoControls && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onTogglePause}
              aria-label={isPaused ? 'Resume round timer' : 'Pause round timer'}
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </>
              )}
            </Button>

            {!isLastPhase && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onNextPhase}
                className="border-white/10 text-purple-soft hover:border-purple-electric/40 hover:text-purple-bright"
              >
                Next Phase
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* 6-phase horizontal segmented timeline rail */}
      <ol
        className="mt-4 grid grid-cols-6 gap-1.5"
        aria-label="Round phase progress"
      >
        {ARENA_PHASES.map((phase, index) => {
          const isCompleted = index < clock.phaseIndex || clock.isComplete;
          const isCurrent = index === clock.phaseIndex && !clock.isComplete;
          const fillPct = isCompleted
            ? 100
            : isCurrent
              ? Math.min(100, (clock.phaseElapsedSeconds / phase.durationSeconds) * 100)
              : 0;

          return (
            <li key={phase.id} className="min-w-0">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn(
                    'h-full rounded-full transition-[width] duration-150',
                    barColor[phase.accent],
                    isCompleted ? 'opacity-65' : 'opacity-100',
                  )}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <span
                className={cn(
                  'mt-1.5 hidden truncate font-display text-[10px] font-semibold tracking-wider uppercase sm:block',
                  isCurrent ? 'text-ink' : isCompleted ? 'text-ink-muted' : 'text-ink-dim',
                )}
              >
                {phase.shortLabel}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
