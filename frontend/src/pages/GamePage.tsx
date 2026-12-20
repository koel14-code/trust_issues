import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  EyeOff,
  Loader2,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Timer,
  Vote,
} from 'lucide-react';
import type {
  GamePhaseId,
  PrivatePlayerState,
  PublicRoomSnapshot,
  RoundResults,
} from '../../../backend/shared/types/game.ts';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { TIMELINE_PHASES } from '../constants/game';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';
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

const PHASE_LABELS: Record<GamePhaseId, string> = {
  'role-reveal': 'Role Reveal',
  'incident-reveal': 'Incident Reveal',
  'alibi-submission': 'Alibi Submission',
  investigation: 'Investigation',
  voting: 'Voting',
  'final-reveal': 'Final Reveal',
};

const ROLE_META = {
  culprit: { label: 'CULPRIT', tone: 'red' as const, note: 'You caused the incident. Blend in and survive the vote!' },
  detective: { label: 'DETECTIVE', tone: 'purple' as const, note: 'Use your private clue to guide the room to the culprit.' },
  innocent: { label: 'INNOCENT', tone: 'lime' as const, note: 'Spot the liar and vote out the culprit.' },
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
            prev ? { ...prev, alibiCount: payload.alibiCount, totalPlayers: payload.totalPlayers } : prev,
          );
        },
        vote_count_updated: (payload) => {
          setSnapshot((prev) =>
            prev ? { ...prev, voteCount: payload.voteCount, totalPlayers: payload.totalPlayers } : prev,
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
  }, [roomCode, serverOffsetMs, session, snapshot?.currentPhase, snapshot?.currentRoundId, snapshot?.phaseEndsAt, snapshot?.status, syncRoom]);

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
  const results: RoundResults | null = snapshot?.results ?? null;
  const isHost = Boolean(session && snapshot?.hostPlayerId === session.playerId);
  const roleInfo = privateState ? ROLE_META[privateState.role] : null;

  return (
    <PageShell>
      {() => (
        <section className="mx-auto max-w-4xl px-5 py-14 sm:px-6 sm:py-20">
          <Link
            to={ROUTES.room(roomCode)}
            className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to lobby
          </Link>

          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Badge tone={phase === 'voting' || isDemoPreview ? 'red' : phase === 'final-reveal' ? 'lime' : 'purple'}>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {phase ? PHASE_LABELS[phase] : 'WHO DID IT?'}
                </Badge>
                <span className="font-display text-sm font-bold tracking-widest text-white">
                  {roomCode}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-void px-3 py-1.5 font-display text-sm font-bold tabular-nums text-lime-neon">
                <Timer className="h-4 w-4" />
                {isDemoPreview ? '00:60' : `00:${String(secondsLeft).padStart(2, '0')}`}
              </div>
            </div>

            {isDemoPreview || !session ? (
              <>
                <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  WHO DID IT? — 60-Second Loop
                </h1>
                <PreviewBanner className="mt-6">
                  Join or create a live room to play this round with real players.
                </PreviewBanner>
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {TIMELINE_PHASES.map((p) => (
                    <div key={p.id} className="rounded-xl border border-white/10 bg-void p-4">
                      <span className="font-display text-xs font-bold tabular-nums text-ink-dim">{p.range}</span>
                      <p className="mt-1 font-display text-sm font-semibold text-white">{p.label}</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">{p.description}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <Link to={ROUTES.JOIN} className={buttonClassName({ variant: 'primary', size: 'md' })}>
                    Join a Room
                  </Link>
                  <Link to={ROUTES.HOME} className={buttonClassName({ variant: 'ghost', size: 'md' })}>
                    Home
                  </Link>
                </div>
              </>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Syncing live round...
              </div>
            ) : (
              <div className="mt-6 space-y-6">
                {error && (
                  <p className="rounded-lg border border-red-alert/35 bg-red-alert/10 px-4 py-2.5 text-sm text-red-alert" role="alert">
                    {error}
                  </p>
                )}

                {roleInfo && (
                  <div className="rounded-xl border border-white/12 bg-void p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                        <EyeOff className="h-3.5 w-3.5" />
                        Your secret role (only you see this)
                      </span>
                      <Badge tone={roleInfo.tone}>{roleInfo.label}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-white/90">{roleInfo.note}</p>
                    {privateState?.privateClue && (
                      <p className="mt-2 rounded-lg border border-purple-electric/35 bg-purple-electric/10 px-3 py-2 text-sm text-[#dcc4ff]">
                        <strong>Private Clue:</strong> {privateState.privateClue}
                      </p>
                    )}
                  </div>
                )}

                {snapshot?.incident && (
                  <div className="rounded-xl border border-red-alert/30 bg-red-alert/5 p-5">
                    <p className="text-xs font-semibold tracking-wider text-red-alert uppercase">
                      {snapshot.incident.location}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-bold text-white">
                      {snapshot.incident.headline}
                    </h2>
                    <p className="mt-2 text-sm text-ink-muted">{snapshot.incident.context}</p>
                  </div>
                )}

                {phase === 'alibi-submission' && (
                  <div className="rounded-xl border border-white/10 bg-void p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-white">
                        Submit your alibi
                      </h3>
                      <span className="text-xs text-ink-muted">
                        {snapshot?.alibiCount ?? 0}/{snapshot?.totalPlayers ?? 0} submitted
                      </span>
                    </div>
                    {hasSubmittedAlibi ? (
                      <p className="mt-3 inline-flex items-center gap-2 text-sm text-lime-neon">
                        <CheckCircle2 className="h-4 w-4" />
                        Alibi locked in. Waiting for everyone else...
                      </p>
                    ) : (
                      <form onSubmit={handleSubmitAlibi} className="mt-3 space-y-3">
                        <textarea
                          value={alibiText}
                          onChange={(e) => setAlibiText(e.target.value)}
                          maxLength={180}
                          rows={3}
                          placeholder="Where were you? Keep it short and believable..."
                          className="w-full rounded-lg border border-white/15 bg-surface px-3.5 py-2.5 text-sm text-white placeholder:text-ink-dim focus:border-lime-neon focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs text-ink-dim">{alibiText.length}/180</span>
                          <Button type="submit" disabled={submitting || alibiText.trim().length === 0}>
                            <Send className="h-4 w-4" />
                            Submit Alibi
                          </Button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {(phase === 'investigation' || phase === 'voting' || phase === 'final-reveal') &&
                  snapshot?.alibis && (
                    <div className="space-y-3">
                      <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-white">
                        <Search className="h-4 w-4 text-purple-electric" />
                        Submitted Alibis
                      </h3>
                      {snapshot.alibis.length === 0 ? (
                        <p className="text-sm text-ink-muted">No alibis were submitted.</p>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {snapshot.alibis.map((alibi) => (
                            <div key={alibi.playerId} className="rounded-xl border border-white/10 bg-void p-4">
                              <p className="text-xs font-semibold text-lime-neon">
                                {alibi.displayName ?? 'Player'}
                              </p>
                              <p className="mt-1 text-sm text-white/90">&ldquo;{alibi.text}&rdquo;</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                {phase === 'voting' && (
                  <div className="rounded-xl border border-red-alert/35 bg-void p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-white">
                        <Vote className="h-4 w-4 text-red-alert" />
                        Vote for the Culprit
                      </h3>
                      <span className="text-xs text-ink-muted">
                        {snapshot?.voteCount ?? 0}/{snapshot?.totalPlayers ?? 0} voted
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {(snapshot?.players ?? []).map((p) => {
                        const isSelf = p.id === session.playerId;
                        const votedThis = myVoteTargetId === p.id;
                        return (
                          <Button
                            key={p.id}
                            variant={votedThis ? 'danger' : 'secondary'}
                            disabled={isSelf || Boolean(myVoteTargetId) || submitting}
                            onClick={() => handleVote(p.id)}
                            className="justify-between"
                          >
                            <span>
                              {p.displayName}
                              {isSelf ? ' (you)' : ''}
                            </span>
                            {votedThis && <CheckCircle2 className="h-4 w-4" />}
                          </Button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {phase === 'final-reveal' && results && (
                  <div className="space-y-4 rounded-xl border border-lime-neon/35 bg-void p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={results.outcome === 'group-wins' ? 'lime' : 'red'}>
                        {results.outcome === 'group-wins'
                          ? 'Group Wins!'
                          : results.outcome === 'culprit-wins'
                            ? 'Culprit Wins!'
                            : 'Tie — Culprit Escapes!'}
                      </Badge>
                    </div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {results.reason}
                    </h2>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-red-alert/35 bg-red-alert/10 p-3.5 text-sm">
                        <span className="text-xs text-ink-muted">Culprit</span>
                        <p className="font-display text-lg font-bold text-white">{results.culpritName}</p>
                      </div>
                      <div className="rounded-lg border border-purple-electric/35 bg-purple-electric/10 p-3.5 text-sm">
                        <span className="text-xs text-ink-muted">Detective</span>
                        <p className="font-display text-lg font-bold text-white">{results.detectiveName}</p>
                      </div>
                    </div>
                    <p className="text-sm text-ink-muted">
                      <strong>Detective clue:</strong> {results.detectiveClue}
                    </p>
                    <div className="pt-2">
                      {isHost ? (
                        <Button variant="primary" onClick={handlePlayAgain} disabled={submitting}>
                          <RotateCcw className="h-4 w-4" />
                          Play Again
                        </Button>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          Waiting for the host to start another round...
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
