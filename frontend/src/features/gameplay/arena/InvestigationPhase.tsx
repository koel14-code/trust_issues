import { useState } from 'react';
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

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['lime', 'purple', 'red'];

export function InvestigationPhase({
  snapshot,
  viewerId,
  privateView,
}: InvestigationPhaseProps) {
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const alibis = snapshot.alibis ?? {};

  const toggleFlag = (playerId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId],
    );
  };

  return (
    <div className="space-y-5">
      {/* Investigation board header */}
      <div className="relative overflow-hidden rounded-2xl border border-purple-electric/35 bg-surface p-5 sm:p-6">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20 scanline-sweep"
          style={{
            background:
              'linear-gradient(to bottom, transparent, rgba(155, 92, 255, 0.1), transparent)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="purple">
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                Investigation Board
              </Badge>
              <span className="font-display text-xs font-semibold text-ink-dim">
                {snapshot.incident.caseNumber}
              </span>
            </div>
            <h2 className="mt-3 font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
              &ldquo;{snapshot.incident.headline}&rdquo;
            </h2>
            <p className="mt-1.5 text-xs text-ink-muted">
              Read every alibi and flag suspicious stories before voting opens. Flags are
              local notes only.
            </p>
          </div>
        </div>

        {/* Private Detective-only clue drawer (never rendered for Innocents or Culprit) */}
        {privateView.role === 'detective' && (
          <DetectiveClueDrawer clue={privateView.privateClue} />
        )}
      </div>

      {/* Suspect Alibi Grid (no roles exposed!) + subtle desktop SVG threads for LOCAL flags only */}
      <div className="relative">
        {flaggedIds.length >= 2 && (
          <svg
            className="pointer-events-none absolute inset-0 z-0 hidden h-full w-full md:block"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {flaggedIds.slice(0, -1).map((id, i) => {
              const aIdx = snapshot.players.findIndex((p) => p.id === id);
              const bIdx = snapshot.players.findIndex((p) => p.id === flaggedIds[i + 1]);
              if (aIdx === -1 || bIdx === -1) return null;

              const totalRows = Math.max(1, Math.ceil(snapshot.players.length / 2));
              const ax = aIdx % 2 === 0 ? 25 : 75;
              const ay = ((Math.floor(aIdx / 2) + 0.5) / totalRows) * 100;
              const bx = bIdx % 2 === 0 ? 25 : 75;
              const by = ((Math.floor(bIdx / 2) + 0.5) / totalRows) * 100;

              return (
                <line
                  key={`${id}-${flaggedIds[i + 1]}`}
                  x1={ax}
                  y1={ay}
                  x2={bx}
                  y2={by}
                  stroke="#FF4057"
                  strokeOpacity="0.45"
                  strokeWidth="0.6"
                  strokeDasharray="2 2"
                />
              );
            })}
          </svg>
        )}

        <ul className="relative z-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                  'relative flex flex-col justify-between rounded-xl border p-4 transition-colors',
                  isFlagged
                    ? 'border-red-alert/65 bg-surface shadow-[0_0_20px_rgba(255,64,87,0.08)]'
                    : 'border-white/10 bg-surface hover:border-white/25',
                )}
              >
                {/* Subtle murder-board pin dot (local flag indicator) */}
                {isFlagged && (
                  <span
                    className="pointer-events-none absolute left-1/2 -top-1.5 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-void bg-red-alert"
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
                          <span className="ml-1.5 text-xs font-normal text-lime-neon">
                            (You)
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-ink-dim">Alibi submitted</p>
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
                        'pressable inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-display text-[11px] font-bold tracking-wide cursor-pointer',
                        isFlagged
                          ? 'border-red-alert bg-red-alert/15 text-red-soft'
                          : 'border-white/12 bg-void text-ink-dim hover:border-white/30 hover:text-ink',
                      )}
                    >
                      <Flag className="h-3 w-3" aria-hidden="true" />
                      {isFlagged ? 'Flagged' : 'Flag'}
                    </button>
                  )}
                </div>

                <div className="mt-3.5 rounded-lg border border-white/8 bg-void px-3.5 py-3">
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
