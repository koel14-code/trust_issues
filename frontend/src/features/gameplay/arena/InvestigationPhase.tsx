import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Flag, Search } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { SuspectAvatar } from '../../players/SuspectAvatar';
import { DetectiveClueDrawer } from './DetectiveClueDrawer';
import type { PrivateRoleView, PublicGameSnapshot } from '../../../services/mockGameService';
import { dossierCardVariants } from '../../../lib/motion';
import { cn } from '../../../lib/cn';

interface InvestigationPhaseProps {
  snapshot: PublicGameSnapshot;
  viewerId: string;
  privateView: PrivateRoleView;
}

interface PinSegment {
  key: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['red', 'purple', 'lime'];

export function InvestigationPhase({
  snapshot,
  viewerId,
  privateView,
}: InvestigationPhaseProps) {
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [segments, setSegments] = useState<PinSegment[]>([]);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const alibis = snapshot.alibis ?? {};

  const toggleFlag = (playerId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
    );
  };

  // Measure actual red pin dot centers so desktop SVG threads stay aligned
  // regardless of varying alibi heights. Local-flags-only, zero role leakage.
  const measureThreads = useCallback(() => {
    const boardEl = boardRef.current;
    if (!boardEl || flaggedIds.length < 2) {
      setSegments([]);
      return;
    }

    const boardRect = boardEl.getBoundingClientRect();
    const next: PinSegment[] = [];

    for (let i = 0; i < flaggedIds.length - 1; i += 1) {
      const aId = flaggedIds[i];
      const bId = flaggedIds[i + 1];
      const pinA = pinRefs.current[aId];
      const pinB = pinRefs.current[bId];
      if (!pinA || !pinB) continue;

      const rectA = pinA.getBoundingClientRect();
      const rectB = pinB.getBoundingClientRect();
      next.push({
        key: `${aId}-${bId}`,
        x1: rectA.left - boardRect.left + rectA.width / 2,
        y1: rectA.top - boardRect.top + rectA.height / 2,
        x2: rectB.left - boardRect.left + rectB.width / 2,
        y2: rectB.top - boardRect.top + rectB.height / 2,
      });
    }

    setSegments(next);
  }, [flaggedIds]);

  useEffect(() => {
    if (flaggedIds.length < 2) {
      setSegments([]);
      return;
    }

    const rafId = window.requestAnimationFrame(measureThreads);
    const boardEl = boardRef.current;

    if (typeof ResizeObserver === 'undefined' || !boardEl) {
      window.addEventListener('resize', measureThreads);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', measureThreads);
      };
    }

    const observer = new ResizeObserver(measureThreads);
    observer.observe(boardEl);
    window.addEventListener('resize', measureThreads);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', measureThreads);
    };
  }, [flaggedIds, snapshot.players.length, measureThreads]);

  return (
    <div className="space-y-5">
      {/* Investigation board header */}
      <div className="relative overflow-hidden rounded-[4px] border border-white/14 border-t-2 border-t-purple-electric bg-surface p-5 sm:p-6">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 scanline-sweep"
          style={{
            background:
              'linear-gradient(to bottom, transparent, rgba(155, 92, 255, 0.12), transparent)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="purple">
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              04/06 · Investigation Board
            </Badge>
            <span className="font-display text-xs font-bold tracking-[0.12em] text-ink-dim">
              {snapshot.incident.caseNumber}
            </span>
          </div>
          <h2 className="mt-3 font-noir text-3xl font-bold leading-tight tracking-[0.01em] text-ink uppercase sm:text-4xl">
            &ldquo;{snapshot.incident.headline}&rdquo;
          </h2>
          <p className="mt-1.5 text-xs text-ink-muted">
            Inspect every alibi and flag suspicious stories before voting opens. Flags stay
            strictly private to your device.
          </p>
        </div>

        {/* Private Detective-only clue drawer (never rendered for Innocents or Culprit) */}
        {privateView.role === 'detective' && (
          <DetectiveClueDrawer clue={privateView.privateClue} />
        )}
      </div>

      {/* Suspect Alibi Grid (no roles exposed!) + measured desktop SVG threads for LOCAL flags only */}
      <div ref={boardRef} className="relative">
        {segments.length > 0 && (
          <svg
            className="pointer-events-none absolute inset-0 z-20 hidden h-full w-full md:block"
            aria-hidden="true"
          >
            {segments.map((seg) => (
              <line
                key={seg.key}
                x1={seg.x1}
                y1={seg.y1}
                x2={seg.x2}
                y2={seg.y2}
                stroke="#E8233C"
                strokeOpacity="0.65"
                strokeWidth="1.5"
                strokeDasharray="5 5"
              />
            ))}
          </svg>
        )}

        <ul className="relative z-10 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {snapshot.players.map((player, index) => {
            const isViewer = player.id === viewerId;
            const isFlagged = flaggedIds.includes(player.id);
            const alibiText = alibis[player.id];
            const accent = avatarAccents[index % avatarAccents.length];

            return (
              <motion.li
                key={player.id}
                variants={dossierCardVariants}
                initial="hidden"
                animate="visible"
                transition={{ delay: index * 0.04 }}
                className={cn(
                  'relative flex flex-col justify-between rounded-[4px] border bg-surface p-4 transition-colors',
                  isFlagged
                    ? 'border-red-alert/75 shadow-[0_0_24px_rgba(232,35,60,0.12)]'
                    : 'border-white/10 hover:border-white/26',
                )}
              >
                {/* Murder-board crimson pin dot (measured target for SVG thread lines) */}
                {isFlagged && (
                  <span
                    ref={(el) => {
                      pinRefs.current[player.id] = el;
                    }}
                    className="pointer-events-none absolute left-1/2 -top-1.5 z-30 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-void bg-red-alert shadow-[0_0_8px_rgba(232,35,60,0.8)]"
                    aria-hidden="true"
                  />
                )}

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <SuspectAvatar
                        variant={player.avatarVariant}
                        accent={isFlagged ? 'red' : accent}
                        selected={isFlagged}
                        className="h-11 w-11"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-ink">
                          {player.displayName}
                          {isViewer && (
                            <span className="ml-1.5 text-xs font-medium text-lime-neon">
                              (You)
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-ink-dim">
                          {alibiText ? 'Statement recorded' : 'No statement filed'}
                        </p>
                      </div>
                    </div>

                    {!isViewer && (
                      <button
                        type="button"
                        onClick={() => toggleFlag(player.id)}
                        aria-pressed={isFlagged}
                        aria-label={
                          isFlagged
                            ? `Remove suspicion flag from ${player.displayName}`
                            : `Flag ${player.displayName} as suspicious`
                        }
                        className={cn(
                          'pressable inline-flex min-h-[38px] items-center gap-1.5 rounded-[3px] border px-3 py-1.5 font-display text-[11px] font-bold tracking-[0.06em] uppercase cursor-pointer',
                          isFlagged
                            ? 'border-red-alert bg-red-alert/16 text-red-bright'
                            : 'border-white/14 bg-void-soft text-ink-dim hover:border-white/35 hover:text-ink',
                        )}
                      >
                        <Flag className="h-3 w-3" aria-hidden="true" />
                        {isFlagged ? 'Flagged' : 'Flag'}
                      </button>
                    )}
                  </div>

                  <div className="mt-3.5 border-l-2 border-white/12 bg-void-soft px-3.5 py-3">
                    {alibiText ? (
                      <p className="text-sm leading-relaxed text-ink/90">
                        &ldquo;{alibiText}&rdquo;
                      </p>
                    ) : (
                      <p className="text-xs italic text-ink-dim">
                        No alibi submitted before the deadline.
                      </p>
                    )}
                  </div>
                </div>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
