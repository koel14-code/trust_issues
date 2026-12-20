import { Crosshair, Lock, Vote } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { SuspectAvatar } from '../../players/SuspectAvatar';
import type { PublicGameSnapshot } from '../../../services/mockGameService';
import { cn } from '../../../lib/cn';

interface VotingPhaseProps {
  snapshot: PublicGameSnapshot;
  viewerId: string;
  myVoteTargetId: string | null;
  onCastVote: (targetId: string) => void;
}

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['red', 'purple', 'lime'];

export function VotingPhase({
  snapshot,
  viewerId,
  myVoteTargetId,
  onCastVote,
}: VotingPhaseProps) {
  const alibis = snapshot.alibis ?? {};
  const voteProgressPct =
    snapshot.totalPlayers > 0
      ? Math.round((snapshot.voteCount / snapshot.totalPlayers) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-[4px] border border-red-alert/45 border-t-2 border-t-red-alert bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="red">
            <Vote className="h-3.5 w-3.5" aria-hidden="true" />
            05/06 · Cast Your Vote
          </Badge>
          <span className="font-display text-xs font-bold tabular-nums text-ink">
            {snapshot.voteCount} / {snapshot.totalPlayers} votes sealed
          </span>
        </div>

        <h2 className="mt-3 font-noir text-4xl font-bold leading-none tracking-[0.02em] text-ink uppercase sm:text-5xl">
          Who is the culprit?
        </h2>
        <p className="mt-2 text-sm text-ink-muted">
          Lock in one suspect. Switch anytime before zero. Individual votes stay hidden
          until Final Reveal.
        </p>

        {/* Blind voting progress bar (aggregate count only — zero target leakage) */}
        <div className="mt-4">
          <div className="h-1.5 w-full overflow-hidden bg-void-soft">
            <div
              className="h-full bg-red-alert transition-[width] duration-300"
              style={{ width: `${voteProgressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-ink-dim">
            {myVoteTargetId
              ? 'Target locked — tap another suspect to change your vote.'
              : 'Self-voting is sealed.'}
          </p>
        </div>
      </div>

      {/* Suspect Selection Wall — >=64px tap targets on 360px phones */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {snapshot.players.map((player, index) => {
          const isSelf = player.id === viewerId;
          const isSelected = player.id === myVoteTargetId;
          const accent = avatarAccents[index % avatarAccents.length];

          return (
            <button
              key={player.id}
              type="button"
              disabled={isSelf}
              onClick={() => onCastVote(player.id)}
              aria-pressed={isSelected}
              className={cn(
                'pressable relative flex min-h-[76px] flex-col items-start gap-3 rounded-[4px] border p-4 text-left transition-colors',
                isSelf
                  ? 'cursor-not-allowed border-white/8 bg-void-soft/70 opacity-50'
                  : isSelected
                    ? 'cursor-pointer border-red-alert border-l-4 border-l-red-alert bg-red-alert/12 shadow-[0_0_28px_rgba(232,35,60,0.16)]'
                    : 'cursor-pointer border-white/12 bg-surface hover:border-red-alert/55',
              )}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <SuspectAvatar
                    variant={player.avatarVariant}
                    accent={isSelected ? 'red' : accent}
                    selected={isSelected}
                    className="h-12 w-12"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-ink">
                      {player.displayName}
                      {isSelf && (
                        <span className="ml-1.5 text-xs font-normal text-ink-dim">
                          (You)
                        </span>
                      )}
                    </p>
                    <p className="font-display text-[11px] font-semibold tracking-[0.06em] uppercase text-ink-dim">
                      {isSelf
                        ? 'Sealed'
                        : isSelected
                          ? 'Target Locked'
                          : 'Tap to Accuse'}
                    </p>
                  </div>
                </div>

                {isSelf ? (
                  <Lock className="h-4 w-4 shrink-0 text-ink-dim" aria-hidden="true" />
                ) : isSelected ? (
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-red-alert text-ink">
                    <Crosshair className="h-4 w-4" aria-hidden="true" />
                  </span>
                ) : null}
              </div>

              {alibis[player.id] && (
                <p className="line-clamp-2 text-xs leading-relaxed text-ink-muted">
                  &ldquo;{alibis[player.id]}&rdquo;
                </p>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
