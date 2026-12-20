import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Crosshair,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  Search,
  Send,
  ShieldAlert,
  Vote,
} from 'lucide-react';
import type {
  GamePhaseId,
  PrivatePlayerState,
  PublicRoomSnapshot,
  RoundResults,
} from '../../../backend/shared/types/game.ts';
import { useAudio } from '../components/common/AudioProvider';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { SoundToggle } from '../components/common/SoundToggle';
import { GlitchText } from '../components/motion/GlitchText';
import { InkBrushWipe } from '../components/motion/InkBrushWipe';
import { PhaseChapterBanner } from '../components/motion/PhaseChapterBanner';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClassName } from '../components/ui/Button';
import { CountdownRing } from '../components/ui/CountdownRing';
import { FinalRevealScreen } from '../features/gameplay/FinalRevealScreen';
import { SuspectAvatar } from '../features/players/SuspectAvatar';
import { TIMELINE_PHASES } from '../constants/game';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';
import { EASE_OUT_EXPO, cardRevealVariants } from '../lib/motion';
import { normalizeRoomCode } from '../lib/roomCode';
import { cn } from '../lib/cn';
import {
  ApiClientError,
  computeSecondsRemaining,
  getRoomState,
  loadRoomSession,
  playAgain,
  revealResults,
  submitAlibi,
  submitVote,
} from '../services/apiClient';
import { subscribeToRoomRealtime } from '../services/realtimeClient';

const PHASE_ORDER: GamePhaseId[] = [
  'role-reveal',
  'incident-reveal',
  'alibi-submission',
  'investigation',
  'voting',
  'final-reveal',
];

const PHASE_LABELS: Record<GamePhaseId, string> = {
  'role-reveal': 'Role Reveal',
  'incident-reveal': 'Incident Reveal',
  'alibi-submission': 'Alibi Submission',
  investigation: 'Investigation',
  voting: 'Voting',
  'final-reveal': 'Final Reveal',
};

const PHASE_DURATIONS: Record<GamePhaseId, number> = {
  'role-reveal': 5,
  'incident-reveal': 10,
  'alibi-submission': 15,
  investigation: 15,
  voting: 10,
  'final-reveal': 5,
};

const PHASE_ACCENTS: Record<GamePhaseId, 'lime' | 'purple' | 'red'> = {
  'role-reveal': 'purple',
  'incident-reveal': 'red',
  'alibi-submission': 'lime',
  investigation: 'purple',
  voting: 'red',
  'final-reveal': 'lime',
};

const ROLE_META = {
  culprit: {
    label: 'CULPRIT',
    tone: 'red' as const,
    note: 'You caused the incident. Blend in and survive the vote.',
    icon: <Fingerprint className="h-7 w-7 text-red-alert" aria-hidden="true" />,
  },
  detective: {
    label: 'DETECTIVE',
    tone: 'purple' as const,
    note: 'Use your private clue to guide the room to the culprit.',
    icon: <Eye className="h-7 w-7 text-purple-soft" aria-hidden="true" />,
  },
  innocent: {
    label: 'INNOCENT',
    tone: 'lime' as const,
    note: 'Spot contradictions and vote out the culprit.',
    icon: <ShieldAlert className="h-7 w-7 text-lime-neon" aria-hidden="true" />,
  },
};

export function GamePage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || PREVIEW_ROOM_CODE;
  const navigate = useNavigate();
  const { play, playOnce, setAmbience, setTension, duckMusic } = useAudio();
  const shouldReduceMotion = useReducedMotion();
  const session = useMemo(() => loadRoomSession(roomCode), [roomCode]);

  const [snapshot, setSnapshot] = useState<PublicRoomSnapshot | null>(null);
  const [privateState, setPrivateState] = useState<PrivatePlayerState | null>(null);
  const [hasSubmittedAlibi, setHasSubmittedAlibi] = useState(false);
  const [myVoteTargetId, setMyVoteTargetId] = useState<string | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [alibiText, setAlibiText] = useState('');
  const [hideRole, setHideRole] = useState(false);
  const [showAlibisInVoting, setShowAlibisInVoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(Boolean(session));
  const [error, setError] = useState<string | null>(null);
  const advancedForKeyRef = useRef<string | null>(null);
  const lastTickSecondRef = useRef<string | null>(null);
  const riserTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const outcomeTimerRef = useRef<number | null>(null);

  const isDemoPreview = !session && roomCode === PREVIEW_ROOM_CODE;

  const syncRoom = useCallback(async () => {
    if (!session) return;
    try {
      const res = await getRoomState({
        roomCode,
        sessionToken: session.sessionToken,
      });
      setSnapshot(res.data.snapshot);
      setPrivateState(res.data.privateState);
      setHasSubmittedAlibi(res.data.hasSubmittedAlibi);
      setMyVoteTargetId(res.data.myVoteTargetId);
      setServerOffsetMs(res.serverOffsetMs);
      setError(null);

      if (res.data.snapshot.status === 'waiting') {
        navigate(ROUTES.room(roomCode), { replace: true });
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to sync game state.');
    } finally {
      setLoading(false);
    }
  }, [navigate, roomCode, session]);

  useEffect(() => {
    if (!session) return;
    void syncRoom();

    const handle = subscribeToRoomRealtime({
      roomCode,
      presence: {
        playerId: session.playerId,
        displayName: session.displayName,
        isHost: false,
        joinedAt: new Date().toISOString(),
      },
      handlers: {
        phase_changed: () => {
          void syncRoom();
        },
        alibi_count_updated: (payload) => {
          setSnapshot((prev) =>
            prev
              ? {
                  ...prev,
                  alibiCount: payload.alibiCount,
                  totalPlayers: payload.totalPlayers,
                }
              : prev,
          );
        },
        vote_count_updated: (payload) => {
          setSnapshot((prev) =>
            prev
              ? {
                  ...prev,
                  voteCount: payload.voteCount,
                  totalPlayers: payload.totalPlayers,
                }
              : prev,
          );
        },
        results_revealed: (payload) => {
          setSnapshot((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'finished',
                  currentPhase: 'final-reveal',
                  phaseEndsAt: payload.phaseEndsAt,
                  results: payload.results,
                }
              : prev,
          );
        },
        room_reset: () => {
          navigate(ROUTES.room(roomCode));
        },
        room_expired: (payload) => {
          setError(payload.reason || 'This room expired.');
        },
      },
    });

    return () => {
      if (handle) handle.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, session?.sessionToken]);

  // Synced countdown anchored to server `phaseEndsAt`
  useEffect(() => {
    const endsAt = snapshot?.phaseEndsAt ?? null;
    if (!endsAt) {
      setSecondsLeft(0);
      return;
    }

    const tick = () => {
      const remaining = computeSecondsRemaining(endsAt, serverOffsetMs);
      setSecondsLeft(remaining);

      if (
        remaining === 0 &&
        session &&
        snapshot?.status === 'in-round' &&
        snapshot.currentPhase
      ) {
        const key = `${snapshot.currentRoundId}:${snapshot.currentPhase}:${endsAt}`;
        if (advancedForKeyRef.current === key) return;
        advancedForKeyRef.current = key;

        if (snapshot.currentPhase === 'voting') {
          void revealResults({ roomCode, sessionToken: session.sessionToken })
            .then((res) => {
              setSnapshot(res.data.snapshot);
              setServerOffsetMs(res.serverOffsetMs);
            })
            .catch(() => {
              void syncRoom();
            });
        } else {
          void syncRoom();
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [
    roomCode,
    serverOffsetMs,
    session,
    snapshot?.currentPhase,
    snapshot?.currentRoundId,
    snapshot?.phaseEndsAt,
    snapshot?.status,
    syncRoom,
  ]);

  const handleSubmitAlibi = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!session) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitAlibi({
        roomCode,
        text: alibiText,
        sessionToken: session.sessionToken,
      });
      play('alibi-submit');
      setHasSubmittedAlibi(true);
      await syncRoom();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not submit alibi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (targetPlayerId: string) => {
    if (!session || myVoteTargetId) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await submitVote({
        roomCode,
        targetPlayerId,
        sessionToken: session.sessionToken,
      });
      play('vote-submit');
      setMyVoteTargetId(targetPlayerId);
      if (res.data.roundFinalized) {
        await syncRoom();
      }
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not submit vote.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlayAgain = async () => {
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      await playAgain({ roomCode, sessionToken: session.sessionToken });
      navigate(ROUTES.room(roomCode));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to reset lobby.');
    } finally {
      setSubmitting(false);
    }
  };

  const phase = snapshot?.currentPhase ?? null;
  const roundKey = snapshot?.currentRoundId ?? roomCode;
  const phaseIndex = phase ? Math.max(0, PHASE_ORDER.indexOf(phase)) : 0;
  const phaseDuration = phase ? PHASE_DURATIONS[phase] : 60;
  const phaseAccent = phase ? PHASE_ACCENTS[phase] : 'red';
  const results: RoundResults | null = snapshot?.results ?? null;

  // Cleanup any pending riser/reveal/outcome sting timers on unmount.
  useEffect(() => {
    return () => {
      if (riserTimerRef.current !== null) {
        window.clearTimeout(riserTimerRef.current);
      }
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
      }
      if (outcomeTimerRef.current !== null) {
        window.clearTimeout(outcomeTimerRef.current);
      }
    };
  }, []);

  // Musical scene crossfade strictly local to this client.
  useEffect(() => {
    if (isDemoPreview || !phase) {
      setAmbience('none');
      setTension(0);
      return;
    }
    if (phase === 'investigation') {
      setTension(0);
      setAmbience('investigation');
    } else if (phase === 'voting') {
      setAmbience('voting');
    } else if (phase === 'final-reveal') {
      setTension(0);
      setAmbience('none');
    } else {
      setTension(0);
      setAmbience('lobby');
    }
  }, [isDemoPreview, phase, setAmbience, setTension]);

  // One-shot phase transition impacts (IDENTICAL role-reveal cue for every role — zero leak).
  useEffect(() => {
    setShowAlibisInVoting(false);
    if (isDemoPreview || !phase) return;
    if (phase === 'role-reveal') {
      playOnce(`round:${roundKey}:role-reveal`, 'phase-role-reveal');
    } else if (phase === 'incident-reveal') {
      playOnce(`round:${roundKey}:incident-reveal`, 'phase-incident-reveal');
    }
  }, [isDemoPreview, phase, playOnce, roundKey]);

  // Smoothly rising tactical pulse during Voting only (Investigation stays pure mystery music).
  useEffect(() => {
    if (isDemoPreview || phase !== 'voting' || secondsLeft <= 0) return;

    const normalizedTension = Math.max(0, Math.min(1, 1 - secondsLeft / 10));
    setTension(normalizedTension);

    const tickKey = `${roundKey}:voting:${secondsLeft}`;
    if (lastTickSecondRef.current === tickKey) return;
    lastTickSecondRef.current = tickKey;

    play(secondsLeft <= 4 ? 'vote-pulse-urgent' : 'vote-pulse');
  }, [isDemoPreview, phase, play, roundKey, secondsLeft, setTension]);

  // Final Reveal climax: sharp music cutoff -> brief silence -> riser -> impact -> outcome music.
  useEffect(() => {
    if (isDemoPreview || phase !== 'final-reveal' || !results) return;

    duckMusic(0.015, 70);

    const riserKey = `round:${roundKey}:final-riser`;
    const impactKey = `round:${roundKey}:final-impact`;
    const outcomeKey = `round:${roundKey}:outcome`;
    const outcomeSound =
      results.outcome === 'group-wins'
        ? 'outcome-caught'
        : results.outcome === 'tie-culprit-escapes'
          ? 'outcome-tie'
          : 'outcome-escaped';

    if (riserTimerRef.current !== null) window.clearTimeout(riserTimerRef.current);
    if (revealTimerRef.current !== null) window.clearTimeout(revealTimerRef.current);
    if (outcomeTimerRef.current !== null) window.clearTimeout(outcomeTimerRef.current);

    riserTimerRef.current = window.setTimeout(() => {
      playOnce(riserKey, 'final-reveal-riser');
      riserTimerRef.current = null;
    }, 200);

    revealTimerRef.current = window.setTimeout(() => {
      playOnce(impactKey, 'final-reveal-impact');
      revealTimerRef.current = null;
    }, 820);

    outcomeTimerRef.current = window.setTimeout(() => {
      playOnce(outcomeKey, outcomeSound);
      outcomeTimerRef.current = null;
    }, 1680);

    return () => {
      if (riserTimerRef.current !== null) {
        window.clearTimeout(riserTimerRef.current);
        riserTimerRef.current = null;
      }
      if (revealTimerRef.current !== null) {
        window.clearTimeout(revealTimerRef.current);
        revealTimerRef.current = null;
      }
      if (outcomeTimerRef.current !== null) {
        window.clearTimeout(outcomeTimerRef.current);
        outcomeTimerRef.current = null;
      }
    };
  }, [duckMusic, isDemoPreview, phase, playOnce, results, roundKey]);
  const isHost = Boolean(session && snapshot?.hostPlayerId === session.playerId);
  const roleInfo = privateState ? ROLE_META[privateState.role] : null;
  const voteProgressPct =
    snapshot && snapshot.totalPlayers > 0
      ? Math.round((snapshot.voteCount / snapshot.totalPlayers) * 100)
      : 0;

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-void text-ink">
      <NoirAtmosphere
        intensity={phase === 'role-reveal' || phase === 'final-reveal' ? 'hero' : 'stage'}
        showScanline={phase === 'investigation'}
      />

      {/* Dynamic phase-tinted atmospheric wash (pure opacity transition, zero layout shift) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
        style={{
          background:
            phase === 'role-reveal' || phase === 'incident-reveal' || phase === 'voting'
              ? 'radial-gradient(ellipse 68% 50% at 50% 18%, rgba(232,35,60,0.14), transparent 70%)'
              : phase === 'investigation'
                ? 'radial-gradient(ellipse 65% 48% at 50% 24%, rgba(155,92,255,0.1), transparent 70%)'
                : phase === 'final-reveal' && results?.outcome === 'group-wins'
                  ? 'radial-gradient(ellipse 65% 50% at 50% 16%, rgba(200,255,0,0.12), transparent 70%)'
                  : phase === 'final-reveal' && results
                    ? 'radial-gradient(ellipse 65% 50% at 50% 16%, rgba(232,35,60,0.18), transparent 70%)'
                    : 'transparent',
        }}
      />

      {/* Minimal top header — sticky so compact countdown nests cleanly beneath it on mobile */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-void/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to={ROUTES.room(roomCode)}
            className="inline-flex min-h-[40px] items-center gap-1.5 font-display text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Lobby
          </Link>

          <div className="flex items-center gap-3">
            <span className="font-display text-xs font-bold tracking-[0.18em] text-ink-dim uppercase">
              {roomCode}
            </span>
            <SoundToggle />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-9"
      >
        {/* Brief non-blocking kinetic chapter flash (<420ms) across all six game phases */}
        {phase && (
          <PhaseChapterBanner
            triggerKey={`${snapshot?.currentRoundId ?? 'r'}-${phase}`}
            phaseIndex={phaseIndex}
            label={PHASE_LABELS[phase]}
            accent={phaseAccent}
            alignment={
              phase === 'role-reveal' || phase === 'alibi-submission'
                ? 'left'
                : phase === 'incident-reveal' || phase === 'voting'
                  ? 'center'
                  : 'right'
            }
          />
        )}

        {/* Shared Arena Timer & 6-Phase Progress Rail — compact & sticky on mobile during active phases */}
        <div
          className={cn(
            'rounded-[4px] border border-white/14 bg-surface/95 p-3 backdrop-blur-md sm:p-5',
            !isDemoPreview &&
              phase &&
              phase !== 'final-reveal' &&
              'sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-20 shadow-[0_10px_28px_rgba(0,0,0,0.48)] sm:static sm:shadow-none',
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <CountdownRing
                secondsLeft={isDemoPreview ? 60 : secondsLeft}
                totalSeconds={isDemoPreview ? 60 : phaseDuration}
                size="sm"
                tone={phaseAccent}
                urgentThreshold={3}
                label=""
                className="shrink-0"
              />

              <div className="min-w-0">
                <Badge tone={phaseAccent}>
                  {phase
                    ? `${String(phaseIndex + 1).padStart(2, '0')}/06 · ${PHASE_LABELS[phase]}`
                    : 'WHO DID IT?'}
                </Badge>
                <p className="mt-1 font-display text-xs font-semibold text-ink-muted tabular-nums sm:mt-1.5">
                  {isDemoPreview
                    ? 'Preview · 60s total loop'
                    : `${secondsLeft}s remaining in phase`}
                </p>
              </div>
            </div>
          </div>

          {!isDemoPreview && phase && (
            <ol className="mt-2.5 grid grid-cols-6 gap-1 sm:mt-4" aria-label="Round phase progress">
              {PHASE_ORDER.map((id, idx) => (
                <li key={id}>
                  <div
                    className={cn(
                      'h-1 w-full',
                      idx < phaseIndex
                        ? 'bg-white/45'
                        : idx === phaseIndex
                          ? PHASE_ACCENTS[id] === 'red'
                            ? 'bg-red-alert'
                            : PHASE_ACCENTS[id] === 'purple'
                              ? 'bg-purple-electric'
                              : 'bg-lime-neon'
                          : 'bg-white/10',
                    )}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* Body States */}
        {isDemoPreview || !session ? (
          <div className="space-y-6 rounded-[4px] border border-white/14 border-t-2 border-t-red-alert bg-surface/95 p-6 sm:p-8">
            <div>
              <h1 className="font-noir text-4xl font-bold leading-none text-ink uppercase sm:text-5xl">
                Who Did It? — 60-Second Loop
              </h1>
              <PreviewBanner className="mt-5">
                Join or create a live room to play this round with real players.
              </PreviewBanner>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TIMELINE_PHASES.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[4px] border border-white/10 bg-void-soft p-4"
                >
                  <span className="font-noir text-lg font-bold leading-none text-red-soft tabular-nums">
                    {p.range}
                  </span>
                  <p className="mt-1.5 font-display text-sm font-semibold text-ink">
                    {p.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {p.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to={ROUTES.JOIN}
                className={buttonClassName({
                  variant: 'primary',
                  size: 'md',
                  className: 'font-display text-xs tracking-[0.1em] uppercase',
                })}
              >
                Join a Room
              </Link>
              <Link
                to={ROUTES.HOME}
                className={buttonClassName({ variant: 'ghost', size: 'md' })}
              >
                Home
              </Link>
            </div>
          </div>
        ) : loading ? (
          <div
            role="status"
            className="flex flex-col items-center gap-4 py-20 text-center"
          >
            <span className="font-noir text-3xl font-bold tracking-[0.06em] text-ink uppercase">
              Syncing Live Round
            </span>
            <div className="h-[2px] w-48 overflow-hidden bg-white/12">
              <div className="noir-scan-bar h-full w-1/3 bg-red-alert" />
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${snapshot?.currentRoundId ?? 'r'}-${phase ?? 'idle'}`}
              variants={cardRevealVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex flex-col gap-5"
            >
              {error && (
                <ErrorBanner
                  message={error}
                  onRetry={() => void syncRoom()}
                  retryLabel="Retry Sync"
                />
              )}

              {/* Private Role Briefing — dramatic red-lit glitch reveal on role-reveal */}
              {roleInfo && (
                <div
                  className={cn(
                    'relative overflow-hidden rounded-[4px] border border-t-2 bg-surface/95 p-5 transition-colors',
                    roleInfo.tone === 'red'
                      ? 'border-red-alert/55 border-t-red-alert'
                      : roleInfo.tone === 'purple'
                        ? 'border-purple-electric/55 border-t-purple-electric'
                        : 'border-lime-neon/45 border-t-lime-neon',
                  )}
                >
                  {phase === 'role-reveal' && (
                    <>
                      <div
                        aria-hidden="true"
                        className="phase-light-bloom pointer-events-none absolute inset-0"
                        style={{
                          background:
                            'radial-gradient(ellipse 68% 58% at 50% 28%, rgba(232,35,60,0.22), transparent 72%)',
                        }}
                      />
                      <InkBrushWipe
                        triggerKey={`role-${snapshot?.currentRoundId}-${privateState?.role}`}
                        tone={roleInfo.tone}
                      />
                    </>
                  )}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-semibold tracking-[0.1em] text-ink-muted uppercase">
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Private Role · Only You
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideRole((h) => !h)}
                      aria-pressed={hideRole}
                      className="pressable inline-flex min-h-[40px] min-w-[64px] items-center justify-center rounded-[3px] border border-white/14 bg-void-soft/60 px-3 font-display text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase hover:border-white/30 hover:text-ink cursor-pointer"
                    >
                      {hideRole ? 'Show' : 'Hide'}
                    </button>
                  </div>

                  {hideRole ? (
                    <p className="relative z-10 mt-3 text-sm text-ink-dim">
                      Role hidden — tap &ldquo;Show&rdquo; when nobody is peeking.
                    </p>
                  ) : (
                    <motion.div
                      initial={
                        phase === 'role-reveal' && !shouldReduceMotion
                          ? { opacity: 0, y: 8, scale: 0.96 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.34, ease: EASE_OUT_EXPO }}
                      className="relative z-10 mt-3 flex flex-wrap items-center gap-4"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border border-white/14 bg-void">
                        {roleInfo.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'font-noir text-3xl font-extrabold leading-none tracking-[0.04em] uppercase sm:text-4xl',
                            roleInfo.tone === 'red'
                              ? 'text-red-soft'
                              : roleInfo.tone === 'purple'
                                ? 'text-purple-soft'
                                : 'text-lime-neon',
                          )}
                        >
                          {phase === 'role-reveal' ? (
                            <GlitchText
                              text={roleInfo.label}
                              triggerKey={`${snapshot?.currentRoundId}-${phase}`}
                            />
                          ) : (
                            roleInfo.label
                          )}
                        </p>
                        <p className="mt-1 text-sm text-ink-muted">{roleInfo.note}</p>
                      </div>
                    </motion.div>
                  )}

                  {!hideRole && privateState?.privateClue && (
                    <div className="relative z-10 mt-4 border-l-2 border-purple-electric bg-void-soft px-4 py-3 text-sm text-purple-bright">
                      <span className="inline-flex items-center gap-1.5 font-display text-[10px] font-bold tracking-[0.1em] text-purple-soft uppercase mr-2">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        Private Clue
                      </span>
                      {privateState.privateClue}
                    </div>
                  )}
                </div>
              )}

              {/* Incident Dispatch — unfolds like a newly opened classified case file */}
              {snapshot?.incident && (
                <div
                  className={cn(
                    'relative overflow-hidden rounded-[4px] border border-red-alert/45 bg-surface/95',
                    phase === 'incident-reveal' && 'evidence-unfold shadow-[0_24px_70px_rgba(0,0,0,0.65)]',
                  )}
                >
                  <div className="noir-hazard h-2 w-full border-b border-red-alert/35" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-5 h-3 w-3 border-l border-t border-red-alert/75"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-red-alert/75"
                  />
                  <div className="relative p-5 sm:p-6">
                    {phase === 'incident-reveal' && (
                      <InkBrushWipe triggerKey={`inc-${snapshot.currentRoundId}`} tone="red" />
                    )}
                    <div className="relative z-10">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone="red">
                          <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                          {snapshot.incident.location}
                        </Badge>
                        {phase === 'incident-reveal' && (
                          <span className="font-display text-[10px] font-bold tracking-[0.16em] text-red-soft uppercase">
                            Case File Opened
                          </span>
                        )}
                      </div>
                      <h2 className="mt-3 font-noir text-3xl font-extrabold leading-[1.02] text-ink uppercase sm:text-4xl">
                        {phase === 'incident-reveal' ? (
                          <GlitchText
                            text={snapshot.incident.headline}
                            triggerKey={`inc-h-${snapshot.currentRoundId}`}
                          />
                        ) : (
                          snapshot.incident.headline
                        )}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {snapshot.incident.context}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase: Alibi Submission (180 chars — focused, calm statement interface) */}
              {phase === 'alibi-submission' && (
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
                  className="rounded-[4px] border border-lime-neon/35 border-t-2 border-t-lime-neon bg-surface/95 p-5 shadow-[0_0_40px_rgba(200,255,0,0.06)] sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-noir text-3xl font-bold leading-none text-ink uppercase">
                      Submit Your Alibi
                    </h3>
                    <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
                      {snapshot?.alibiCount ?? 0} / {snapshot?.totalPlayers ?? 0} submitted
                    </span>
                  </div>

                  {hasSubmittedAlibi ? (
                    <motion.p
                      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                      className="mt-4 inline-flex items-center gap-2 border-l-2 border-lime-neon bg-void-soft px-4 py-3 text-sm font-medium text-lime-neon"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      Alibi locked in. Waiting for everyone else...
                    </motion.p>
                  ) : (
                    <form onSubmit={handleSubmitAlibi} className="mt-4 space-y-3">
                      <textarea
                        value={alibiText}
                        onChange={(e) => {
                          if (e.target.value !== alibiText) play('type-tick');
                          setAlibiText(e.target.value);
                        }}
                        maxLength={180}
                        rows={3}
                        placeholder="Where were you? Keep it short and believable..."
                        className="w-full scroll-mt-36 resize-none rounded-[4px] border border-white/22 bg-void-soft px-4 py-3 text-base text-ink placeholder:text-ink-dim transition-colors focus:border-lime-neon focus:shadow-[0_0_0_1px_rgba(200,255,0,0.35)] focus:outline-none sm:text-sm"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <span
                          className={cn(
                            'font-display text-xs font-semibold tabular-nums',
                            alibiText.length >= 165 ? 'text-red-soft' : 'text-ink-dim',
                          )}
                        >
                          {alibiText.length}/180
                        </span>
                        <Button
                          type="submit"
                          variant="signal"
                          disabled={submitting || alibiText.trim().length === 0}
                          className="min-h-[44px] font-display text-xs tracking-[0.1em] uppercase"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Submit Alibi
                        </Button>
                      </div>
                    </form>
                  )}
                </motion.div>
              )}

              {/* Phase: Investigation / Alibis List — subtle evidence-board atmosphere */}
              {(phase === 'investigation' || phase === 'voting' || phase === 'final-reveal') &&
                snapshot?.alibis && (
                  <div
                    className={cn(
                      'relative space-y-3',
                      phase === 'investigation' &&
                        'rounded-[4px] border border-purple-electric/25 bg-[#09090d]/70 p-4 sm:p-5',
                    )}
                  >
                    {phase === 'investigation' && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[4px] opacity-[0.16]"
                        style={{
                          backgroundImage:
                            'radial-gradient(rgba(244,243,239,0.22) 0.75px, transparent 0.75px)',
                          backgroundSize: '22px 22px',
                        }}
                      />
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-purple-soft uppercase">
                        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {phase === 'investigation' ? 'Evidence Board · Submitted Alibis' : 'Submitted Alibis'}
                      </h3>
                      {phase === 'voting' && snapshot.alibis.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowAlibisInVoting((prev) => !prev)}
                          aria-expanded={showAlibisInVoting}
                          className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-[3px] border border-white/14 bg-void-soft/75 px-3 font-display text-[11px] font-semibold tracking-[0.08em] text-ink-muted uppercase hover:text-ink sm:hidden cursor-pointer"
                        >
                          {showAlibisInVoting ? 'Hide' : `Review (${snapshot.alibis.length})`}
                          <ChevronDown
                            className={cn(
                              'h-3.5 w-3.5 transition-transform duration-150',
                              showAlibisInVoting && 'rotate-180',
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                    {snapshot.alibis.length === 0 ? (
                      <p className="relative z-10 text-sm text-ink-muted">No alibis were submitted.</p>
                    ) : (
                      <div
                        className={cn(
                          'relative z-10 grid-cols-1 gap-3 sm:grid sm:grid-cols-2',
                          phase === 'voting' && !showAlibisInVoting ? 'hidden sm:grid' : 'grid',
                        )}
                      >
                        {snapshot.alibis.map((alibi, i) => (
                          <motion.div
                            key={alibi.playerId}
                            initial={
                              phase === 'investigation' && !shouldReduceMotion
                                ? { opacity: 0, y: 10 }
                                : false
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.24,
                              delay: phase === 'investigation' ? Math.min(i * 0.045, 0.24) : 0,
                              ease: EASE_OUT_EXPO,
                            }}
                            className="relative rounded-[4px] border border-white/10 bg-surface/90 p-4"
                          >
                            {phase === 'investigation' && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute left-1/2 -top-1.5 h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-[#ff8b9c]/70 bg-[#b31227] shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                              />
                            )}
                            <div className="flex items-center gap-2.5">
                              <SuspectAvatar
                                variant={(i % 5) as 0 | 1 | 2 | 3 | 4}
                                accent="purple"
                                className="h-8 w-8"
                              />
                              <p className="font-display text-sm font-bold text-ink">
                                {alibi.displayName ?? 'Player'}
                              </p>
                            </div>
                            <p className="mt-2.5 border-l-2 border-white/12 pl-3 text-sm text-ink/90">
                              &ldquo;{alibi.text}&rdquo;
                            </p>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              {/* Phase: Voting — prioritized above the fold on mobile */}
              {phase === 'voting' && (
                <div className="order-first rounded-[4px] border border-red-alert/50 border-t-2 border-t-red-alert bg-surface/95 p-5 sm:order-none sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 font-noir text-3xl font-bold leading-none text-ink uppercase">
                      <Vote className="h-5 w-5 text-red-alert" aria-hidden="true" />
                      Vote for the Culprit
                    </h3>
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          'font-noir text-xl font-bold leading-none tabular-nums',
                          secondsLeft <= 3 ? 'deadline-urgent text-red-bright' : 'text-red-soft',
                        )}
                      >
                        00:{String(secondsLeft).padStart(2, '0')}
                      </span>
                      <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
                        {snapshot?.voteCount ?? 0}/{snapshot?.totalPlayers ?? 0} voted
                      </span>
                    </div>
                  </div>

                  {/* Voting deadline progress strip */}
                  <div className="mt-3 h-1.5 w-full overflow-hidden bg-void-soft">
                    <div
                      className="h-full bg-red-alert transition-[width] duration-300"
                      style={{ width: `${voteProgressPct}%` }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {(snapshot?.players ?? []).map((p, i) => {
                      const isSelf = p.id === session.playerId;
                      const votedThis = myVoteTargetId === p.id;
                      return (
                        <motion.button
                          key={p.id}
                          type="button"
                          whileTap={
                            isSelf || Boolean(myVoteTargetId) || submitting || shouldReduceMotion
                              ? undefined
                              : { scale: 0.98 }
                          }
                          disabled={isSelf || Boolean(myVoteTargetId) || submitting}
                          onClick={() => handleVote(p.id)}
                          aria-pressed={votedThis}
                          className={cn(
                            'pressable relative flex min-h-[66px] items-center justify-between gap-3 overflow-hidden rounded-[4px] border px-4 py-3 text-left transition-colors',
                            isSelf
                              ? 'cursor-not-allowed border-white/8 bg-void-soft/65 opacity-45'
                              : votedThis
                                ? 'border-red-alert border-l-4 border-l-red-alert bg-red-alert/15 text-ink shadow-[0_0_24px_rgba(232,35,60,0.18)]'
                                : Boolean(myVoteTargetId)
                                  ? 'cursor-not-allowed border-white/10 bg-void-soft/55 opacity-55'
                                  : 'cursor-pointer border-white/14 bg-void-soft hover:border-red-alert/65',
                          )}
                        >
                          {votedThis && (
                            <span
                              aria-hidden="true"
                              className="vote-lock-ring pointer-events-none absolute inset-0 rounded-[4px] border-2 border-red-alert"
                            />
                          )}
                          <div className="flex min-w-0 items-center gap-3">
                            <SuspectAvatar
                              variant={(i % 5) as 0 | 1 | 2 | 3 | 4}
                              accent={votedThis ? 'red' : 'purple'}
                              selected={votedThis}
                              className="h-10 w-10"
                            />
                            <div className="min-w-0">
                              <span className="block truncate font-display text-sm font-bold text-ink">
                                {p.displayName}
                                {isSelf && (
                                  <span className="ml-1.5 text-xs font-normal text-ink-dim">
                                    (You)
                                  </span>
                                )}
                              </span>
                              <span className="block font-display text-[10px] font-semibold tracking-[0.08em] text-ink-dim uppercase">
                                {isSelf
                                  ? 'Self-vote sealed'
                                  : votedThis
                                    ? 'Vote Locked'
                                    : myVoteTargetId
                                      ? 'Ballot closed'
                                      : 'Tap to accuse'}
                              </span>
                            </div>
                          </div>
                          {votedThis && (
                            <motion.span
                              initial={shouldReduceMotion ? false : { scale: 0.7, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                            >
                              <Crosshair className="h-4 w-4 shrink-0 text-red-alert" aria-hidden="true" />
                            </motion.span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Phase: Final Reveal & Results — cinematic climax powered by server results */}
              {phase === 'final-reveal' && results && (
                <FinalRevealScreen
                  roundKey={snapshot?.currentRoundId ?? results.roundId}
                  players={snapshot?.players ?? []}
                  results={results}
                  isHost={isHost}
                  submitting={submitting}
                  onPlayAgain={handlePlayAgain}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}
