import { motion, useReducedMotion } from 'framer-motion';
import { Eye, Fingerprint, Lock, RotateCcw, ShieldCheck, Vote } from 'lucide-react';
import type {
  PublicPlayerView,
  RoundResults,
} from '../../../../backend/shared/types/game.ts';
import { culpritTeamWon, didPlayerWinRound } from '../../../../backend/shared/game-engine/results.ts';
import { GlitchText } from '../../components/motion/GlitchText';
import { InkBrushWipe } from '../../components/motion/InkBrushWipe';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SuspectAvatar } from '../players/SuspectAvatar';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';

interface FinalRevealScreenProps {
  roundKey: string;
  players: PublicPlayerView[];
  results: RoundResults;
  viewerPlayerId: string;
  isHost: boolean;
  submitting: boolean;
  onPlayAgain: () => void;
}

/**
 * Cinematic dark-noir Final Reveal climax powered strictly by server-authoritative
 * `RoundResults`. Never invents point scores or reveals roles before finalization.
 */
export function FinalRevealScreen({
  roundKey,
  players,
  results,
  viewerPlayerId,
  isHost,
  submitting,
  onPlayAgain,
}: FinalRevealScreenProps) {
  const shouldReduceMotion = useReducedMotion();
  const groupWon = results.outcome === 'group-wins';
  const youWon = didPlayerWinRound(viewerPlayerId, results);
  const culpritTeamWonRound = culpritTeamWon(results.outcome);
  const maxVotes = Math.max(1, ...Object.values(results.voteCounts), 0);
  const culpritPlayerIdx = players.findIndex((p) => p.id === results.culpritPlayerId);
  const culpritVariant = (Math.max(0, culpritPlayerIdx) % 5) as 0 | 1 | 2 | 3 | 4;

  const outcomeTitle =
    results.outcome === 'group-wins'
      ? 'Culprit Caught — Group Wins'
      : results.outcome === 'culprit-wins'
        ? 'Innocents Fooled — Culprit Wins'
        : 'Vote Tied — Culprit Escapes';

  const d = (seconds: number) => (shouldReduceMotion ? 0 : seconds);

  return (
    <div className="space-y-5">
      {/* Beat 1: Darkened Stage + Crimson Interrogation Spotlight + GUILTY Stamp */}
      <motion.section
        aria-label="Final culprit reveal"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: d(0.3), ease: EASE_OUT_EXPO }}
        className="relative overflow-hidden rounded-[4px] border border-red-alert/55 bg-[#040406] px-5 pb-9 pt-10 text-center shadow-[0_32px_90px_rgba(0,0,0,0.9)] sm:px-10 sm:pb-11 sm:pt-12"
      >
        {/* Subtle procedural film grain */}
        <div
          aria-hidden="true"
          className="noir-grain pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-screen"
        />

        {/* Overhead crimson interrogation spotlight cone */}
        <div
          aria-hidden="true"
          className="spotlight-beam pointer-events-none absolute inset-0"
          style={{
            background:
              'conic-gradient(from 180deg at 50% -12%, transparent 152deg, rgba(232,35,60,0.22) 172deg, rgba(255,77,100,0.3) 180deg, rgba(232,35,60,0.22) 188deg, transparent 208deg), radial-gradient(ellipse 56% 48% at 50% 42%, rgba(232,35,60,0.24), transparent 72%)',
          }}
        />

        {/* Faint horizontal light streak crossing behind the culprit name */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[46%] h-px bg-gradient-to-r from-transparent via-red-alert/50 to-transparent"
        />

        {/* Subtle atmospheric crimson particles */}
        <span
          aria-hidden="true"
          className="crime-mote pointer-events-none absolute left-[14%] top-[28%] h-1 w-1 rounded-full bg-red-soft/65"
        />
        <span
          aria-hidden="true"
          className="crime-mote pointer-events-none absolute right-[16%] top-[34%] h-1 w-1 rounded-full bg-red-alert/60"
          style={{ animationDelay: '2.5s' }}
        />
        <span
          aria-hidden="true"
          className="crime-mote pointer-events-none absolute left-[24%] bottom-[22%] h-0.5 w-0.5 rounded-full bg-white/45"
          style={{ animationDelay: '5s' }}
        />
        <span
          aria-hidden="true"
          className="crime-mote pointer-events-none absolute right-[22%] bottom-[26%] h-1 w-1 rounded-full bg-red-soft/50"
          style={{ animationDelay: '7s' }}
        />

        {/* Brief non-blocking brush wipe */}
        <InkBrushWipe triggerKey={`climax-${roundKey}`} tone="red" />

        {/* Registration corner ticks */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-red-alert/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-red-alert/80"
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Headline */}
          <motion.p
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: d(0.28), delay: d(0.08), ease: EASE_OUT_EXPO }}
            className="font-display text-xs font-bold tracking-[0.26em] text-red-soft uppercase sm:text-sm"
          >
            The Culprit Is...
          </motion.p>

          {/* Culprit portrait under spotlight */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: d(0.32), delay: d(0.18), ease: EASE_OUT_EXPO }}
            className="relative mt-5"
          >
            <SuspectAvatar
              variant={culpritVariant}
              accent="red"
              selected
              className="h-20 w-20 shadow-[0_0_40px_rgba(232,35,60,0.45)] sm:h-24 sm:w-24"
            />
          </motion.div>

          {/* Culprit name + one-shot glitch + bold GUILTY stamp */}
          <div className="relative mt-5 inline-flex w-full max-w-full flex-col items-center">
            <motion.h2
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.06, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: d(0.34), delay: d(0.24), ease: EASE_OUT_EXPO }}
              className="max-w-full break-words font-noir text-[clamp(2.35rem,13vw,5.75rem)] font-extrabold leading-[0.88] tracking-[0.02em] text-ink uppercase [overflow-wrap:anywhere] drop-shadow-[0_0_32px_rgba(232,35,60,0.48)]"
            >
              <GlitchText
                text={results.culpritName}
                triggerKey={`culprit-${roundKey}-${results.culpritPlayerId}`}
              />
            </motion.h2>

            {/* Bold slanted GUILTY verdict stamp — placed cleanly beneath name so long names never clip */}
            <span
              className="guilty-stamp mt-4 inline-flex items-center gap-1.5 rounded-[3px] border-2 border-red-alert bg-red-alert/14 px-5 py-1 font-noir text-2xl font-extrabold tracking-[0.22em] text-red-bright uppercase shadow-[0_0_24px_rgba(232,35,60,0.35)] sm:text-3xl"
            >
              <Fingerprint className="h-5 w-5 shrink-0" aria-hidden="true" />
              Guilty
            </span>
          </div>

          {/* Group Caught / Escaped Outcome */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: d(0.28), delay: d(0.46), ease: EASE_OUT_EXPO }}
            className="mt-7 flex flex-col items-center gap-3"
          >
            <p
              className={cn(
                'font-noir text-5xl font-extrabold leading-none tracking-[0.04em] uppercase sm:text-6xl',
                youWon ? 'text-lime-neon' : 'text-red-soft',
              )}
            >
              {youWon ? 'YOU WON!' : 'YOU LOST'}
            </p>
            <Badge tone={culpritTeamWonRound ? 'red' : 'lime'} className="px-3.5 py-1 text-xs">
              {groupWon ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Winning team: {culpritTeamWonRound ? 'Culprit' : 'Innocents'}
            </Badge>
            <Badge tone={groupWon ? 'lime' : 'red'} className="px-3.5 py-1 text-xs">
              {outcomeTitle}
            </Badge>
            <p className="max-w-lg text-sm leading-relaxed text-ink-muted">
              {results.reason}
            </p>
          </motion.div>
        </div>
      </motion.section>

      {/* Beat 2: Detective Identity (Visually distinct amethyst strip) */}
      <motion.section
        aria-label="Detective identity and clue"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: d(0.28), delay: d(0.52), ease: EASE_OUT_EXPO }}
        className="rounded-[4px] border border-purple-electric/45 border-l-4 border-l-purple-electric bg-surface/95 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-purple-electric/45 bg-void-soft">
              <Eye className="h-5 w-5 text-purple-soft" aria-hidden="true" />
            </div>
            <div>
              <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-purple-soft uppercase">
                The Detective
              </span>
              <p className="font-noir text-3xl font-bold leading-none text-ink uppercase">
                {results.detectiveName}
              </p>
            </div>
          </div>

          <Badge tone="purple">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Verified Investigator
          </Badge>
        </div>

        <p className="mt-4 border-t border-white/10 pt-3.5 text-sm leading-relaxed text-purple-bright">
          <strong className="mr-2 font-display text-[11px] font-bold tracking-[0.1em] text-purple-soft uppercase">
            Key Clue
          </strong>
          {results.detectiveClue}
        </p>
      </motion.section>

      {/* Beat 3: Server-Authoritative Vote Tally Breakdown (zero invented scores) */}
      <motion.section
        aria-label="Final voting breakdown"
        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: d(0.28), delay: d(0.6), ease: EASE_OUT_EXPO }}
        className="rounded-[4px] border border-white/14 bg-surface/95 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <h3 className="inline-flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-ink uppercase">
            <Vote className="h-4 w-4 text-red-soft" aria-hidden="true" />
            Roles and Final Vote Tally
          </h3>
          <span className="font-display text-xs font-semibold tabular-nums text-ink-dim">
            {results.votes.length} / {players.length} vote{results.votes.length === 1 ? '' : 's'} cast
          </span>
        </div>

        <ul className="divide-y divide-white/10">
          {players.map((player, index) => {
            const isCulprit = player.id === results.culpritPlayerId;
            const isDetective = player.id === results.detectivePlayerId;
            const voteCount = results.voteCounts[player.id] ?? 0;
            const isTopVoted = results.topVotedPlayerIds.includes(player.id) && voteCount > 0;
            const barWidth = Math.round((voteCount / maxVotes) * 100);

            return (
              <li
                key={player.id}
                className={cn(
                  'py-3.5',
                  isCulprit && 'border-l-2 border-l-red-alert bg-red-alert/[0.04] px-2.5',
                  isDetective && 'border-l-2 border-l-purple-electric bg-purple-electric/[0.05] px-2.5',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <SuspectAvatar
                      variant={(index % 5) as 0 | 1 | 2 | 3 | 4}
                      accent={isCulprit ? 'red' : isDetective ? 'purple' : 'lime'}
                      selected={isCulprit || isDetective}
                      className="h-9 w-9 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-sm font-bold text-ink">
                          {player.displayName}
                          {player.id === viewerPlayerId && (
                            <span className="ml-1.5 text-xs font-normal text-ink-dim">(You)</span>
                          )}
                        </span>
                        <Badge
                          tone={isCulprit ? 'red' : isDetective ? 'purple' : 'neutral'}
                          className="px-2 py-0.5 text-[10px]"
                        >
                          {isCulprit ? 'Culprit' : isDetective ? 'Detective' : 'Innocent'}
                        </Badge>
                        {isTopVoted && (
                          <span className="font-display text-[10px] font-bold tracking-[0.08em] text-red-soft uppercase">
                            Most Voted
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="font-noir text-2xl font-bold leading-none tabular-nums text-ink">
                    {voteCount}{' '}
                    <span className="font-display text-[11px] font-medium text-ink-dim">
                      vote{voteCount === 1 ? '' : 's'}
                    </span>
                  </span>
                </div>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden bg-white/8">
                  <motion.div
                    initial={shouldReduceMotion ? { width: `${barWidth}%` } : { width: 0 }}
                    animate={{ width: `${barWidth}%` }}
                    transition={{
                      duration: d(0.42),
                      delay: d(0.68 + index * 0.05),
                      ease: EASE_OUT_EXPO,
                    }}
                    className={cn(
                      'h-full',
                      isCulprit
                        ? 'bg-red-alert'
                        : isDetective
                          ? 'bg-purple-electric'
                          : 'bg-white/35',
                    )}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
          {isHost ? (
            <Button
              variant="primary"
              size="lg"
              onClick={onPlayAgain}
              disabled={submitting}
              className="w-full font-display text-sm tracking-[0.1em] uppercase sm:w-auto"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play Again
            </Button>
          ) : (
            <p className="text-xs text-ink-muted">
              Waiting for the host to start another round...
            </p>
          )}
        </div>
      </motion.section>
    </div>
  );
}
