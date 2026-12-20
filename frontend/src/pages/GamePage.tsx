import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  Fingerprint,
  Lock,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Vote,
} from 'lucide-react';
import type {
  GamePhaseId,
  PrivatePlayerState,
  PublicRoomSnapshot,
  RoundResults,
} from '../../../backend/shared/types/game.ts';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { GlitchText } from '../components/motion/GlitchText';
import { InkBrushWipe } from '../components/motion/InkBrushWipe';
import { PhaseChapterBanner } from '../components/motion/PhaseChapterBanner';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClassName } from '../components/ui/Button';
import { CountdownRing } from '../components/ui/CountdownRing';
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
  const session = useMemo(() => loadRoomSession(roomCode), [roomCode]);

  const [snapshot, setSnapshot] = useState<PublicRoomSnapshot | null>(null);
  const [privateState, setPrivateState] = useState<PrivatePlayerState | null>(null);
  const [hasSubmittedAlibi, setHasSubmittedAlibi] = useState(false);
  const [myVoteTargetId, setMyVoteTargetId] = useState<string | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [alibiText, setAlibiText] = useState('');
  const [hideRole, setHideRole] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(Boolean(session));
  const [error, setError] = useState<string | null>(null);
  const advancedForKeyRef = useRef<string | null>(null);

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
  const phaseIndex = phase ? Math.max(0, PHASE_ORDER.indexOf(phase)) : 0;
  const phaseDuration = phase ? PHASE_DURATIONS[phase] : 60;
  const phaseAccent = phase ? PHASE_ACCENTS[phase] : 'red';
  const results: RoundResults | null = snapshot?.results ?? null;
  const isHost = Boolean(session && snapshot?.hostPlayerId === session.playerId);
  const roleInfo = privateState ? ROLE_META[privateState.role] : null;
  const voteProgressPct =
    snapshot && snapshot.totalPlayers > 0
      ? Math.round((snapshot.voteCount / snapshot.totalPlayers) * 100)
      : 0;

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-void text-ink">
      <NoirAtmosphere intensity="stage" />

      {/* Minimal top header */}
      <header className="relative z-20 border-b border-white/10 bg-void/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            to={ROUTES.room(roomCode)}
            className="inline-flex min-h-[40px] items-center gap-1.5 font-display text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Lobby
          </Link>

          <span className="font-display text-xs font-bold tracking-[0.18em] text-ink-dim uppercase">
            {roomCode}
          </span>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto w-full max-w-4xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-9"
      >
        {/* Brief non-blocking chapter flash on heavy beats */}
        {phase &&
          (phase === 'role-reveal' ||
            phase === 'incident-reveal' ||
            phase === 'final-reveal') && (
            <PhaseChapterBanner
              triggerKey={`${snapshot?.currentRoundId ?? 'r'}-${phase}`}
              phaseIndex={phaseIndex}
              label={PHASE_LABELS[phase]}
              accent={phaseAccent}
              alignment={
                phase === 'role-reveal'
                  ? 'left'
                  : phase === 'incident-reveal'
                    ? 'center'
                    : 'right'
              }
            />
          )}

        {/* Shared Arena Timer & 6-Phase Progress Rail */}
        <div className="rounded-[4px] border border-white/14 bg-surface/95 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3.5">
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
                <p className="mt-1.5 font-display text-xs font-semibold text-ink-muted tabular-nums">
                  {isDemoPreview
                    ? 'Preview · 60s total loop'
                    : `${secondsLeft}s remaining in phase`}
                </p>
              </div>
            </div>
          </div>

          {!isDemoPreview && phase && (
            <ol className="mt-4 grid grid-cols-6 gap-1" aria-label="Round phase progress">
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
              className="space-y-5"
            >
              {error && (
                <ErrorBanner
                  message={error}
                  onRetry={() => void syncRoom()}
                  retryLabel="Retry Sync"
                />
              )}

              {/* Private Role Briefing */}
              {roleInfo && (
                <div
                  className={cn(
                    'relative overflow-hidden rounded-[4px] border border-t-2 bg-surface/95 p-5',
                    roleInfo.tone === 'red'
                      ? 'border-red-alert/50 border-t-red-alert'
                      : roleInfo.tone === 'purple'
                        ? 'border-purple-electric/50 border-t-purple-electric'
                        : 'border-lime-neon/45 border-t-lime-neon',
                  )}
                >
                  {phase === 'role-reveal' && (
                    <InkBrushWipe
                      triggerKey={`role-${snapshot?.currentRoundId}-${privateState?.role}`}
                      tone={roleInfo.tone}
                    />
                  )}
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-semibold tracking-[0.1em] text-ink-muted uppercase">
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      Private Role · Only You
                    </span>
                    <button
                      type="button"
                      onClick={() => setHideRole((h) => !h)}
                      className="pressable font-display text-[11px] font-semibold tracking-[0.08em] text-ink-dim uppercase hover:text-ink cursor-pointer"
                    >
                      {hideRole ? 'Show' : 'Hide'}
                    </button>
                  </div>

                  {hideRole ? (
                    <p className="relative z-10 mt-3 text-sm text-ink-dim">
                      Role hidden — tap &ldquo;Show&rdquo; when nobody is peeking.
                    </p>
                  ) : (
                    <div className="relative z-10 mt-3 flex flex-wrap items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border border-white/12 bg-void">
                        {roleInfo.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            'font-noir text-3xl font-extrabold leading-none tracking-[0.04em] uppercase',
                            roleInfo.tone === 'red'
                              ? 'text-red-soft'
                              : roleInfo.tone === 'purple'
                                ? 'text-purple-soft'
                                : 'text-lime-neon',
                          )}
                        >
                          {phase === 'role-reveal' ? (
                            <GlitchText text={roleInfo.label} triggerKey={phase} />
                          ) : (
                            roleInfo.label
                          )}
                        </p>
                        <p className="mt-1 text-sm text-ink-muted">{roleInfo.note}</p>
                      </div>
                    </div>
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

              {/* Incident Dispatch */}
              {snapshot?.incident && (
                <div className="relative overflow-hidden rounded-[4px] border border-red-alert/45 bg-surface/95">
                  <div className="noir-hazard h-2 w-full border-b border-red-alert/35" aria-hidden="true" />
                  <div className="relative p-5 sm:p-6">
                    {phase === 'incident-reveal' && (
                      <InkBrushWipe triggerKey={`inc-${snapshot.currentRoundId}`} tone="red" />
                    )}
                    <div className="relative z-10">
                      <Badge tone="red">
                        <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                        {snapshot.incident.location}
                      </Badge>
                      <h2 className="mt-3 font-noir text-3xl font-extrabold leading-[1.02] text-ink uppercase sm:text-4xl">
                        {snapshot.incident.headline}
                      </h2>
                      <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                        {snapshot.incident.context}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Phase: Alibi Submission (180 chars — matching main's backend) */}
              {phase === 'alibi-submission' && (
                <div className="rounded-[4px] border border-white/14 border-t-2 border-t-lime-neon bg-surface/95 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-noir text-3xl font-bold leading-none text-ink uppercase">
                      Submit Your Alibi
                    </h3>
                    <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
                      {snapshot?.alibiCount ?? 0} / {snapshot?.totalPlayers ?? 0} submitted
                    </span>
                  </div>

                  {hasSubmittedAlibi ? (
                    <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-lime-neon">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Alibi locked in. Waiting for everyone else...
                    </p>
                  ) : (
                    <form onSubmit={handleSubmitAlibi} className="mt-4 space-y-3">
                      <textarea
                        value={alibiText}
                        onChange={(e) => setAlibiText(e.target.value)}
                        maxLength={180}
                        rows={3}
                        placeholder="Where were you? Keep it short and believable..."
                        className="w-full resize-none rounded-[4px] border border-white/18 bg-void-soft px-4 py-3 text-sm text-ink placeholder:text-ink-dim focus:border-lime-neon focus:outline-none"
                      />
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-display text-xs font-semibold tabular-nums text-ink-dim">
                          {alibiText.length}/180
                        </span>
                        <Button
                          type="submit"
                          variant="signal"
                          disabled={submitting || alibiText.trim().length === 0}
                          className="font-display text-xs tracking-[0.1em] uppercase"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          Submit Alibi
                        </Button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Phase: Investigation / Alibis List */}
              {(phase === 'investigation' || phase === 'voting' || phase === 'final-reveal') &&
                snapshot?.alibis && (
                  <div className="space-y-3">
                    <h3 className="inline-flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-purple-soft uppercase">
                      <Search className="h-4 w-4" aria-hidden="true" />
                      Submitted Alibis
                    </h3>
                    {snapshot.alibis.length === 0 ? (
                      <p className="text-sm text-ink-muted">No alibis were submitted.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {snapshot.alibis.map((alibi, i) => (
                          <div
                            key={alibi.playerId}
                            className="rounded-[4px] border border-white/10 bg-surface/90 p-4"
                          >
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
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              {/* Phase: Voting */}
              {phase === 'voting' && (
                <div className="rounded-[4px] border border-red-alert/45 border-t-2 border-t-red-alert bg-surface/95 p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 font-noir text-3xl font-bold leading-none text-ink uppercase">
                      <Vote className="h-5 w-5 text-red-alert" aria-hidden="true" />
                      Vote for the Culprit
                    </h3>
                    <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
                      {snapshot?.voteCount ?? 0} / {snapshot?.totalPlayers ?? 0} voted
                    </span>
                  </div>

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
                        <button
                          key={p.id}
                          type="button"
                          disabled={isSelf || Boolean(myVoteTargetId) || submitting}
                          onClick={() => handleVote(p.id)}
                          aria-pressed={votedThis}
                          className={cn(
                            'pressable flex min-h-[64px] items-center justify-between gap-3 rounded-[4px] border px-4 py-3 text-left transition-colors',
                            isSelf
                              ? 'cursor-not-allowed border-white/8 bg-void-soft/65 opacity-50'
                              : votedThis
                                ? 'border-red-alert border-l-4 border-l-red-alert bg-red-alert/14 text-ink'
                                : Boolean(myVoteTargetId)
                                  ? 'cursor-not-allowed border-white/10 bg-void-soft/60 opacity-65'
                                  : 'cursor-pointer border-white/14 bg-void-soft hover:border-red-alert/60',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <SuspectAvatar
                              variant={(i % 5) as 0 | 1 | 2 | 3 | 4}
                              accent={votedThis ? 'red' : 'purple'}
                              selected={votedThis}
                              className="h-10 w-10"
                            />
                            <span className="truncate font-display text-sm font-bold text-ink">
                              {p.displayName}
                              {isSelf && (
                                <span className="ml-1.5 text-xs font-normal text-ink-dim">
                                  (You)
                                </span>
                              )}
                            </span>
                          </div>
                          {votedThis && (
                            <Crosshair className="h-4 w-4 shrink-0 text-red-alert" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Phase: Final Reveal & Results */}
              {phase === 'final-reveal' && results && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
                  className={cn(
                    'relative overflow-hidden rounded-[4px] border border-t-2 bg-surface/95 p-6 sm:p-8',
                    results.outcome === 'group-wins'
                      ? 'border-lime-neon/45 border-t-lime-neon'
                      : 'border-red-alert/55 border-t-red-alert',
                  )}
                >
                  <InkBrushWipe
                    triggerKey={`results-${snapshot?.currentRoundId}`}
                    tone={results.outcome === 'group-wins' ? 'lime' : 'red'}
                  />

                  <div className="relative z-10 space-y-5">
                    <Badge tone={results.outcome === 'group-wins' ? 'lime' : 'red'}>
                      {results.outcome === 'group-wins' ? (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Fingerprint className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Case Closed
                    </Badge>

                    <h2
                      className={cn(
                        'font-noir text-[clamp(2.5rem,11vw,4.25rem)] font-extrabold leading-[0.9] uppercase',
                        results.outcome === 'group-wins' ? 'text-lime-neon' : 'text-red-soft',
                      )}
                    >
                      <GlitchText
                        text={
                          results.outcome === 'group-wins'
                            ? 'Group Wins'
                            : results.outcome === 'culprit-wins'
                              ? 'Culprit Wins'
                              : 'Tie — Culprit Escapes'
                        }
                        triggerKey={results.outcome}
                      />
                    </h2>

                    <p className="text-sm text-ink-muted">{results.reason}</p>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="border-l-2 border-red-alert bg-void-soft p-4">
                        <span className="font-display text-[10px] font-bold tracking-[0.12em] text-red-soft uppercase">
                          Culprit
                        </span>
                        <p className="mt-1 font-noir text-3xl font-bold leading-none text-ink uppercase">
                          {results.culpritName}
                        </p>
                      </div>
                      <div className="border-l-2 border-purple-electric bg-void-soft p-4">
                        <span className="font-display text-[10px] font-bold tracking-[0.12em] text-purple-soft uppercase">
                          Detective
                        </span>
                        <p className="mt-1 font-noir text-3xl font-bold leading-none text-ink uppercase">
                          {results.detectiveName}
                        </p>
                      </div>
                    </div>

                    <p className="border-t border-white/10 pt-4 text-sm text-ink-muted">
                      <strong className="font-display text-xs tracking-[0.08em] text-purple-soft uppercase mr-2">
                        Detective Clue
                      </strong>
                      {results.detectiveClue}
                    </p>

                    <div className="pt-1">
                      {isHost ? (
                        <Button
                          variant="primary"
                          size="lg"
                          onClick={handlePlayAgain}
                          disabled={submitting}
                          className="font-display text-sm tracking-[0.1em] uppercase"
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
                  </div>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}
