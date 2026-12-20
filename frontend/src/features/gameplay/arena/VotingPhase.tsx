import { Check, Lock, Vote } from 'lucide-react';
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

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['lime', 'purple', 'red'];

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
      <div className="rounded-2xl border border-red-alert/40 bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone="red">
            <Vote className="h-3.5 w-3.5" aria-hidden="true" />
            Cast Your Vote
          </Badge>
          <span className="font-display text-xs font-bold tabular-nums text-ink">
            {snapshot.voteCount} / {snapshot.totalPlayers} votes locked
          </span>
        </div>

        <h2 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink">
          Who is the culprit?
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Choose one suspect. You can change your vote until the timer hits zero.
          Individual votes stay hidden until Final Reveal.
        </p>

        {/* Blind voting progress bar (count only — zero target leakage) */}
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-void">
            <div
              className="h-full rounded-full bg-red-alert transition-[width] duration-300"
              style={{ width: `${voteProgressPct}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-ink-dim">
            {myVoteTargetId
              ? 'Your vote is locked in — tap another suspect to switch.'
              : 'Self-voting is disabled.'}
          </p>
        </div>
      </div>

      {/* Suspect Selection Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                'pressable flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-colors',
                isSelf
                  ? 'cursor-not-allowed border-white/8 bg-void/60 opacity-55'
                  : isSelected
                    ? 'cursor-pointer border-red-alert bg-red-alert/12 shadow-[0_0_24px_rgba(255,64,87,0.12)]'
                    : 'cursor-pointer border-white/12 bg-surface hover:border-red-alert/45',
              )}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <SuspectAvatar
                    variant={player.avatarVariant}
                    accent={isSelected ? 'red' : accent}
                    selected={isSelected}
                    className="h-11 w-11"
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
                    <p className="text-[11px] text-ink-dim">
                      {isSelf
                        ? 'Cannot vote for yourself'
                        : isSelected
                          ? 'Selected suspect'
                          : 'Tap to accuse'}
                    </p>
                  </div>
                </div>

                {isSelf ? (
                  <Lock className="h-4 w-4 shrink-0 text-ink-dim" aria-hidden="true" />
                ) : isSelected ? (
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-alert text-white">
                    <Check className="h-4 w-4" aria-hidden="true" />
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
