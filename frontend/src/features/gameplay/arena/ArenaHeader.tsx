import { Pause, Play, SkipForward } from 'lucide-react';
import { ARENA_PHASES, type PhaseClockSnapshot } from '../../../lib/gameEngine';
import { CountdownRing } from '../../../components/ui/CountdownRing';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { formatCountdown } from '../../../lib/timer';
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
  const totalFormatted = formatCountdown(clock.totalSecondsLeft);
  const phaseIndexStr = String(clock.phaseIndex + 1).padStart(2, '0');

  return (
    <div className="rounded-[4px] border border-white/14 bg-surface/95 p-3.5 sm:p-5">
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Compact single-row timer + phase identity even on 360px phones */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <CountdownRing
            secondsLeft={clock.phaseSecondsLeft}
            totalSeconds={clock.phase.durationSeconds}
            size="sm"
            tone={clock.phase.accent}
            urgentThreshold={3}
            label=""
            className="shrink-0 sm:hidden"
          />
          <CountdownRing
            secondsLeft={clock.phaseSecondsLeft}
            totalSeconds={clock.phase.durationSeconds}
            size="md"
            tone={clock.phase.accent}
            urgentThreshold={3}
            label=""
            className="hidden shrink-0 sm:inline-flex"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={phaseTone[clock.phase.accent]}>
                {phaseIndexStr}/06 · {clock.phase.label}
              </Badge>
              <span className="font-display text-[11px] font-bold tracking-[0.14em] text-ink-dim uppercase">
                {roomCode} · R{roundNumber}
              </span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
              <span className="font-display text-[11px] font-semibold tracking-[0.06em] text-ink-dim uppercase">
                Round Left
              </span>
              <span
                className={cn(
                  'font-noir text-2xl font-bold leading-none tabular-nums',
                  clock.totalSecondsLeft <= 10 ? 'text-red-soft' : 'text-ink',
                )}
              >
                {totalFormatted}
              </span>
              {isPaused && (
                <span className="font-display text-[11px] font-bold tracking-[0.06em] text-purple-soft uppercase">
                  Paused
                </span>
              )}
            </div>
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
                className="border-white/14 text-purple-soft hover:border-purple-electric/50 hover:text-purple-bright"
              >
                Next Phase
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Ultra-thin 6-segment timeline rail */}
      <ol
        className="mt-3.5 grid grid-cols-6 gap-1"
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
              <div className="h-1 w-full overflow-hidden bg-white/10">
                <div
                  className={cn(
                    'h-full transition-[width] duration-150',
                    barColor[phase.accent],
                    isCompleted ? 'opacity-65' : 'opacity-100',
                  )}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
              <span
                className={cn(
                  'mt-1.5 hidden truncate font-display text-[10px] font-semibold tracking-[0.08em] uppercase sm:block',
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
