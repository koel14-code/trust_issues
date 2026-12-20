import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Award, Fingerprint, RotateCcw, ShieldCheck } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button, buttonClassName } from '../../../components/ui/Button';
import { InkBrushWipe } from '../../../components/motion/InkBrushWipe';
import { SuspectAvatar } from '../../players/SuspectAvatar';
import type { RoundResults } from '../../../lib/gameEngine';
import type { RoleId } from '../../../types/game';
import type { MockRoomPlayer } from '../../../types/room';
import { ROUTES } from '../../../constants/routes';
import { EASE_OUT_EXPO } from '../../../lib/motion';
import { cn } from '../../../lib/cn';

interface FinalRevealPhaseProps {
  roomCode: string;
  players: MockRoomPlayer[];
  roles: Record<string, RoleId>;
  results: RoundResults;
  onPlayAgain: () => void;
}

const roleBadgeTone: Record<RoleId, 'lime' | 'purple' | 'red'> = {
  innocent: 'lime',
  detective: 'purple',
  culprit: 'red',
};

export function FinalRevealPhase({
  roomCode,
  players,
  roles,
  results,
  onPlayAgain,
}: FinalRevealPhaseProps) {
  const culprit = players.find((p) => p.id === results.culpritId);
  const mostVotedNames = results.mostVotedIds
    .map((id) => players.find((p) => p.id === id)?.displayName)
    .filter(Boolean)
    .join(', ');

  const innocentsWon = results.winningTeam === 'innocents';
  const maxVotes = Math.max(1, results.topVoteCount);

  return (
    <div className="space-y-6">
      {/* Verdict Spotlight */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
        className={cn(
          'relative overflow-hidden rounded-2xl border bg-surface p-7 text-center shadow-2xl sm:p-10',
          innocentsWon ? 'border-lime-neon/50' : 'border-red-alert/55',
        )}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: innocentsWon
              ? 'radial-gradient(circle at 50% 25%, rgba(200, 255, 0, 0.16), transparent 65%)'
              : 'radial-gradient(circle at 50% 25%, rgba(255, 64, 87, 0.2), transparent 65%)',
          }}
          aria-hidden="true"
        />
        <InkBrushWipe
          triggerKey={`verdict-${results.culpritId}-${results.winningTeam}`}
          tone={innocentsWon ? 'lime' : 'red'}
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-display text-[11px] font-bold tracking-[0.16em] text-ink-dim tabular-nums">
              [ 06 / 06 ]
            </span>
            <Badge tone={innocentsWon ? 'lime' : 'red'}>
            {innocentsWon ? (
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Final Verdict
            </Badge>
          </div>

          <h2
            className={cn(
              'mt-5 font-display text-3xl font-bold tracking-tight sm:text-5xl',
              innocentsWon ? 'text-lime-neon' : 'text-red-soft',
            )}
          >
            {innocentsWon ? 'INNOCENT TEAM WINS!' : 'CULPRIT ESCAPED!'}
          </h2>

          <p className="mt-3 text-sm text-ink-muted sm:text-base">
            The actual culprit was{' '}
            <strong className="font-display text-ink">
              {culprit?.displayName ?? 'Unknown'}
            </strong>
            .
          </p>

          <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3 text-left">
            <div className="rounded-xl border border-white/10 bg-void p-3.5">
              <p className="text-[11px] text-ink-dim">Most voted</p>
              <p className="mt-1 truncate font-display text-sm font-bold text-ink">
                {mostVotedNames || 'No votes cast'}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-void p-3.5">
              <p className="text-[11px] text-ink-dim">Total votes</p>
              <p className="mt-1 font-display text-sm font-bold tabular-nums text-ink">
                {results.totalVotes} / {players.length}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Role Reveal, Vote Tally & Scoring Breakdown */}
      <div className="rounded-2xl border border-white/12 bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
            <Award className="h-4 w-4 text-lime-neon" aria-hidden="true" />
            Votes, Roles &amp; Round Score
          </h3>
          <span className="text-xs text-ink-dim">
            {innocentsWon ? 'Detective bonus (+50) applied' : 'Culprit wins all'}
          </span>
        </div>

        <ul className="mt-4 space-y-3">
          {players.map((player, index) => {
            const role = roles[player.id] ?? 'innocent';
            const voteCount = results.voteCounts[player.id] ?? 0;
            const score = results.scores[player.id] ?? { base: 0, bonus: 0, total: 0 };
            const isCulprit = player.id === results.culpritId;
            const barWidth = Math.round((voteCount / maxVotes) * 100);

            return (
              <motion.li
                key={player.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25, delay: index * 0.06, ease: EASE_OUT_EXPO }}
                className={cn(
                  'rounded-xl border p-4',
                  isCulprit ? 'border-red-alert/50 bg-void' : 'border-white/10 bg-void',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <SuspectAvatar
                      variant={player.avatarVariant}
                      accent={isCulprit ? 'red' : role === 'detective' ? 'purple' : 'lime'}
                      selected={isCulprit}
                      className="h-10 w-10"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-display text-sm font-bold text-ink">
                          {player.displayName}
                        </p>
                        <Badge tone={roleBadgeTone[role]} className="px-2 py-0.5 text-[10px]">
                          {role.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs tabular-nums text-ink-muted">
                        {voteCount} vote{voteCount === 1 ? '' : 's'} received
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p
                      className={cn(
                        'font-display text-base font-bold tabular-nums',
                        score.total > 0 ? 'text-lime-neon' : 'text-ink-dim',
                      )}
                    >
                      +{score.total} pts
                    </p>
                    {score.bonus > 0 && (
                      <p className="text-[11px] font-medium text-purple-soft">
                        includes +{score.bonus} detective bonus
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/8">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${barWidth}%` }}
                    transition={{ duration: 0.45, delay: 0.1 + index * 0.05, ease: EASE_OUT_EXPO }}
                    className={cn(
                      'h-full rounded-full',
                      isCulprit ? 'bg-red-alert' : 'bg-purple-electric',
                    )}
                  />
                </div>
              </motion.li>
            );
          })}
        </ul>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="primary"
            size="lg"
            onClick={onPlayAgain}
            className="font-display tracking-wide"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            PLAY AGAIN
          </Button>

          <div className="flex flex-wrap gap-2">
            <Link
              to={ROUTES.room(roomCode)}
              className={buttonClassName({ variant: 'secondary', size: 'md' })}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Lobby
            </Link>
            <Link
              to={ROUTES.HOME}
              className={buttonClassName({ variant: 'ghost', size: 'md' })}
            >
              Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
