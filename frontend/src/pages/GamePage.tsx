import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Loader2, Radio, RotateCcw, Users } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { useToast } from '../components/ui/Toast';
import { ArenaHeader } from '../features/gameplay/arena/ArenaHeader';
import { PhaseChapterBanner } from '../components/motion/PhaseChapterBanner';
import { RoleRevealPhase } from '../features/gameplay/arena/RoleRevealPhase';
import { IncidentRevealPhase } from '../features/gameplay/arena/IncidentRevealPhase';
import { AlibiSubmissionPhase } from '../features/gameplay/arena/AlibiSubmissionPhase';
import { InvestigationPhase } from '../features/gameplay/arena/InvestigationPhase';
import { VotingPhase } from '../features/gameplay/arena/VotingPhase';
import { FinalRevealPhase } from '../features/gameplay/arena/FinalRevealPhase';
import { useGameClock } from '../hooks/useGameClock';
import { ARENA_PHASES } from '../lib/gameEngine';
import { normalizeRoomCode } from '../lib/roomCode';
import { getCurrentMockSession } from '../services/mockRoomService';
import {
  fetchLiveRoomSnapshot,
  getLivePlayerToken,
  revealLiveResults,
  startLiveGame,
  submitLiveAlibi,
  submitLiveVote,
  type LiveRoomSnapshotResponse,
} from '../services/gameApiService';
import {
  subscribeToRoomChannel,
  type RealtimeConnectionStatus,
} from '../services/realtimeRoomService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import {
  createMockRound,
  getFinalRoundResults,
  getOrCreateMockGame,
  getPrivateRoleView,
  getPublicGameSnapshot,
  jumpToPhaseStart,
  populateDemoAlibis,
  populateDemoVotes,
  saveMockGame,
  submitMockAlibi,
  submitMockVote,
  type MockGameState,
} from '../services/mockGameService';
import { ROUTES } from '../constants/routes';
import { cardRevealVariants } from '../lib/motion';

export function GamePage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || 'DEMO60';
  const { pushToast } = useToast();

  const isLiveMode = isSupabaseConfigured && Boolean(getLivePlayerToken(roomCode));
  const [liveSnapshot, setLiveSnapshot] = useState<LiveRoomSnapshotResponse | null>(null);
  const [liveViewerId, setLiveViewerId] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<RealtimeConnectionStatus>('offline');
  const [liveError, setLiveError] = useState<string | null>(null);
  const finalizingRef = useRef(false);

  const [game, setGame] = useState<MockGameState>(() => getOrCreateMockGame(roomCode));
  const [viewerId, setViewerId] = useState<string>(() => {
    const initial = getOrCreateMockGame(roomCode);
    const session = getCurrentMockSession();
    if (
      session &&
      session.roomCode === initial.roomCode &&
      initial.players.some((player) => player.id === session.playerId)
    ) {
      return session.playerId;
    }
    return initial.players[0]?.id ?? '';
  });

  // Reload mock round cleanly if the URL room code changes.
  useEffect(() => {
    const loaded = getOrCreateMockGame(roomCode);
    setGame(loaded);
    const session = getCurrentMockSession();
    if (
      session &&
      session.roomCode === loaded.roomCode &&
      loaded.players.some((player) => player.id === session.playerId)
    ) {
      setViewerId(session.playerId);
    } else {
      setViewerId(loaded.players[0]?.id ?? '');
    }
  }, [roomCode]);

  const loadLiveSnapshot = useCallback(async () => {
    const res = await fetchLiveRoomSnapshot(roomCode);
    if (!res.ok) {
      setLiveError(res.message);
      return;
    }
    setLiveError(null);
    setLiveSnapshot(res.data);
    setLiveViewerId((prev) => prev ?? res.data.viewerPlayerId);
  }, [roomCode]);

  // Initial snapshot load once per roomCode in live mode.
  useEffect(() => {
    if (!isLiveMode) return;
    finalizingRef.current = false;
    void loadLiveSnapshot();
  }, [isLiveMode, loadLiveSnapshot]);

  // Subscribe cleanly ONCE per (isLiveMode, roomCode, liveViewerId) — zero reconnect churn.
  useEffect(() => {
    if (!isLiveMode) return;

    return subscribeToRoomChannel({
      roomCode,
      playerId: liveViewerId,
      onStatusChange: setLiveStatus,
      onPresenceChange: () => {},
      onPublicEvent: () => {
        void loadLiveSnapshot();
      },
    });
  }, [isLiveMode, roomCode, liveViewerId, loadLiveSnapshot]);

  const clock = useGameClock({
    startedAtMs:
      isLiveMode && liveSnapshot?.game
        ? Date.parse(liveSnapshot.game.startedAt)
        : game.startedAtMs,
    pausedAtMs: isLiveMode ? null : game.pausedAtMs,
    pausedAccumulatedMs: isLiveMode ? 0 : game.pausedAccumulatedMs,
  });

  const phaseId = clock.phase.id;

  // Trigger authoritative server finalization ONCE when clock reaches final-reveal in live mode.
  useEffect(() => {
    if (
      !isLiveMode ||
      phaseId !== 'final-reveal' ||
      liveSnapshot?.game?.status !== 'active' ||
      finalizingRef.current
    ) {
      return;
    }

    finalizingRef.current = true;
    void revealLiveResults(roomCode).then(async (res) => {
      if (!res.ok) {
        finalizingRef.current = false;
        setLiveError(res.message);
        return;
      }
      await loadLiveSnapshot();
    });
  }, [isLiveMode, phaseId, liveSnapshot?.game?.status, roomCode, loadLiveSnapshot]);

  // Populate funny mock alibis / votes for non-viewer players in MOCK mode only.
  useEffect(() => {
    if (isLiveMode) return;
    if (phaseId === 'investigation' || phaseId === 'voting' || phaseId === 'final-reveal') {
      setGame((prev) => {
        let next = populateDemoAlibis(prev, viewerId);
        if (phaseId === 'final-reveal') {
          next = populateDemoVotes(next, viewerId);
        }
        if (next !== prev) {
          saveMockGame(next);
        }
        return next;
      });
    }
  }, [isLiveMode, phaseId, viewerId]);

  const activeLiveGame = isLiveMode ? liveSnapshot?.game ?? null : null;
  const effectivePlayers =
    isLiveMode && liveSnapshot ? liveSnapshot.room.players : game.players;
  const activeViewer = isLiveMode
    ? effectivePlayers.find((player) => player.id === liveSnapshot?.viewerPlayerId) ??
      effectivePlayers[0]
    : game.players.find((player) => player.id === viewerId) ?? game.players[0];

  const publicSnapshot =
    activeLiveGame && activeLiveGame.incident
      ? {
          roomCode,
          roundNumber: activeLiveGame.roundNumber,
          players: effectivePlayers,
          incident: activeLiveGame.incident,
          alibiCount: activeLiveGame.alibiCount,
          voteCount: activeLiveGame.voteCount,
          totalPlayers: effectivePlayers.length,
          alibis: activeLiveGame.alibis,
          isDemoRoster: false,
        }
      : getPublicGameSnapshot(game, phaseId);

  const privateView =
    activeLiveGame && activeLiveGame.myPrivateRole
      ? activeLiveGame.myPrivateRole
      : getPrivateRoleView(game, activeViewer?.id ?? '');

  const myAlibiValue = activeLiveGame
    ? activeLiveGame.myAlibi
    : game.alibis[activeViewer?.id ?? ''] ?? null;

  const myVoteValue = activeLiveGame
    ? activeLiveGame.myVoteTargetId
    : game.votes[activeViewer?.id ?? ''] ?? null;

  const effectiveRoundNumber = activeLiveGame
    ? activeLiveGame.roundNumber
    : game.roundNumber;

  const effectiveFinalRoles =
    activeLiveGame?.reveal?.roles ?? (isLiveMode ? {} : game.roles);

  const finalResults =
    phaseId === 'final-reveal'
      ? activeLiveGame?.reveal
        ? {
            culpritId: activeLiveGame.reveal.culpritId ?? '',
            detectiveId:
              Object.keys(activeLiveGame.reveal.roles).find(
                (id) => activeLiveGame.reveal?.roles[id] === 'detective',
              ) ?? '',
            winningTeam: activeLiveGame.reveal.winningTeam ?? 'culprit',
            culpritCaught: activeLiveGame.reveal.winningTeam === 'innocents',
            mostVotedIds: (() => {
              const counts = activeLiveGame.reveal.voteCounts;
              const max = Math.max(0, ...Object.values(counts));
              return max > 0
                ? Object.keys(counts).filter((id) => counts[id] === max)
                : [];
            })(),
            topVoteCount: Math.max(
              0,
              ...Object.values(activeLiveGame.reveal.voteCounts),
            ),
            totalVotes: activeLiveGame.reveal.totalVotes,
            voteCounts: activeLiveGame.reveal.voteCounts,
            scores: activeLiveGame.reveal.scores,
          }
        : isLiveMode
          ? null
          : getFinalRoundResults(game)
      : null;

  const persistGame = (next: MockGameState) => {
    setGame(next);
    saveMockGame(next);
  };

  const handleTogglePause = () => {
    const now = Date.now();
    if (game.pausedAtMs !== null) {
      const pausedDelta = Math.max(0, now - game.pausedAtMs);
      persistGame({
        ...game,
        pausedAtMs: null,
        pausedAccumulatedMs: game.pausedAccumulatedMs + pausedDelta,
      });
    } else {
      persistGame({
        ...game,
        pausedAtMs: now,
      });
    }
  };

  const handleNextPhase = () => {
    const nextIdx = Math.min(ARENA_PHASES.length - 1, clock.phaseIndex + 1);
    const nextPhase = ARENA_PHASES[nextIdx];
    persistGame(jumpToPhaseStart(game, nextPhase.id));
  };

  const handleSubmitAlibi = (text: string): { ok: boolean; message?: string } => {
    if (isLiveMode) {
      void submitLiveAlibi(roomCode, text).then((res) => {
        if (!res.ok) {
          pushToast({ title: res.message, tone: 'red' });
          return;
        }
        pushToast({ title: 'Alibi submitted', tone: 'lime' });
        void fetchLiveRoomSnapshot(roomCode).then((snap) => {
          if (snap.ok) setLiveSnapshot(snap.data);
        });
      });
      return { ok: true };
    }
    if (!activeViewer) return { ok: false, message: 'No active player selected.' };
    const result = submitMockAlibi(game, activeViewer.id, text);
    if (!result.ok) return { ok: false, message: result.message };
    persistGame(result.state);
    pushToast({ title: 'Alibi submitted', tone: 'lime' });
    return { ok: true };
  };

  const handleCastVote = (targetId: string) => {
    if (isLiveMode) {
      void submitLiveVote(roomCode, targetId).then((res) => {
        if (!res.ok) {
          pushToast({ title: res.message, tone: 'red' });
          return;
        }
        pushToast({ title: 'Vote locked in', tone: 'purple' });
        void fetchLiveRoomSnapshot(roomCode).then((snap) => {
          if (snap.ok) setLiveSnapshot(snap.data);
        });
      });
      return;
    }
    if (!activeViewer) return;
    const result = submitMockVote(game, activeViewer.id, targetId);
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    const targetName = game.players.find((p) => p.id === targetId)?.displayName ?? 'suspect';
    persistGame(result.state);
    pushToast({ title: `Vote locked on ${targetName}`, tone: 'purple' });
  };

  const handlePlayAgain = () => {
    if (isLiveMode) {
      void startLiveGame(roomCode).then((res) => {
        if (!res.ok) {
          pushToast({ title: res.message, tone: 'red' });
          return;
        }
        pushToast({ title: 'New live round started', tone: 'lime' });
        void fetchLiveRoomSnapshot(roomCode).then((snap) => {
          if (snap.ok) setLiveSnapshot(snap.data);
        });
      });
      return;
    }
    const nextRound = createMockRound({
      roomCode: game.roomCode,
      players: game.players,
      roundNumber: game.roundNumber + 1,
      recentIncidentIds: game.recentIncidentIds,
      isDemoRoster: game.isDemoRoster,
    });
    persistGame(nextRound);
    pushToast({
      title: `Round ${nextRound.roundNumber} started`,
      description: 'New secret roles and incident assigned.',
      tone: 'lime',
    });
  };

  return (
    <PageShell>
      {() => (
        <section className="relative overflow-hidden bg-void py-8 sm:py-12">
          <div
            className="pointer-events-none absolute inset-0 stage-grid opacity-35"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-5xl space-y-5 px-5 sm:px-6 lg:px-8">
            {/* Top utility bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to={ROUTES.room(roomCode)}
                className="inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to lobby
              </Link>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs text-ink-dim">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  {isLiveMode ? `Live (${liveStatus})` : 'Local mock arena'}
                </span>
                <Button variant="ghost" size="sm" onClick={handlePlayAgain}>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  New Round
                </Button>
              </div>
            </div>

            {/* Honest Mode Notice + Demo Perspective Switcher (mock mode only) */}
            <PreviewBanner>
              {isLiveMode ? (
                <span className="max-w-2xl">
                  <strong>Live Supabase mode:</strong> Server-authoritative timestamps,
                  private role delivery over HTTPS, and Realtime room events are active.
                  Connection status: <strong>{liveStatus}</strong>.
                </span>
              ) : (
                <>
                  <span className="max-w-2xl">
                    <strong>Local mock mode:</strong> All 6 phases run in this browser tab.{' '}
                    {game.isDemoRoster
                      ? 'Using a 4-player demo roster because no mock lobby existed.'
                      : 'Using players from your mock lobby.'}{' '}
                    Secret roles stay private to the active viewer until Final Reveal.
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-purple-soft" aria-hidden="true" />
                    <label htmlFor="arena-viewer-select" className="sr-only">
                      Switch active demo player perspective
                    </label>
                    <select
                      id="arena-viewer-select"
                      value={activeViewer?.id ?? ''}
                      onChange={(event) => setViewerId(event.target.value)}
                      className="h-8 rounded-lg border border-purple-electric/35 bg-void px-2.5 text-xs font-medium text-ink focus:border-lime-neon focus:outline-none"
                    >
                      {game.players.map((player) => (
                        <option key={player.id} value={player.id}>
                          View as {player.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </PreviewBanner>

            {isLiveMode && liveError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-alert/40 bg-red-alert/10 px-4 py-3 text-sm text-red-soft"
              >
                <span>{liveError}</span>
                <Button variant="secondary" size="sm" onClick={() => void loadLiveSnapshot()}>
                  Retry Sync
                </Button>
              </div>
            )}

            {/* Brief non-blocking kinetic chapter flash (<460ms) for heavy phases only */}
            {(phaseId === 'role-reveal' ||
              phaseId === 'incident-reveal' ||
              phaseId === 'final-reveal') && (
              <PhaseChapterBanner
                triggerKey={`${effectiveRoundNumber}-${phaseId}`}
                phaseIndex={clock.phaseIndex}
                label={clock.phase.label}
                accent={clock.phase.accent}
                alignment={
                  phaseId === 'role-reveal'
                    ? 'left'
                    : phaseId === 'incident-reveal'
                      ? 'center'
                      : 'right'
                }
              />
            )}

            {/* Shared 60s Countdown + 6-Phase Rail */}
            <ArenaHeader
              roomCode={roomCode}
              roundNumber={effectiveRoundNumber}
              clock={clock}
              isPaused={isLiveMode ? false : game.pausedAtMs !== null}
              showDemoControls={!isLiveMode}
              onTogglePause={handleTogglePause}
              onNextPhase={handleNextPhase}
            />

            {/* Animated Active Phase Stage */}
            <div className="min-h-[360px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${effectiveRoundNumber}-${phaseId}`}
                  variants={cardRevealVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  {phaseId === 'role-reveal' && activeViewer && (
                    <RoleRevealPhase
                      playerName={activeViewer.displayName}
                      privateView={privateView}
                    />
                  )}

                  {phaseId === 'incident-reveal' && (
                    <IncidentRevealPhase incident={publicSnapshot.incident} />
                  )}

                  {phaseId === 'alibi-submission' && activeViewer && (
                    <AlibiSubmissionPhase
                      incidentHeadline={publicSnapshot.incident.headline}
                      playerName={activeViewer.displayName}
                      existingAlibi={myAlibiValue}
                      alibiCount={publicSnapshot.alibiCount}
                      totalPlayers={publicSnapshot.totalPlayers}
                      onSubmitAlibi={handleSubmitAlibi}
                    />
                  )}

                  {phaseId === 'investigation' && activeViewer && (
                    <InvestigationPhase
                      snapshot={publicSnapshot}
                      viewerId={activeViewer.id}
                      privateView={privateView}
                    />
                  )}

                  {phaseId === 'voting' && activeViewer && (
                    <VotingPhase
                      snapshot={publicSnapshot}
                      viewerId={activeViewer.id}
                      myVoteTargetId={myVoteValue}
                      onCastVote={handleCastVote}
                    />
                  )}

                  {phaseId === 'final-reveal' && finalResults && (
                    <FinalRevealPhase
                      roomCode={roomCode}
                      players={effectivePlayers}
                      roles={effectiveFinalRoles}
                      results={finalResults}
                      onPlayAgain={handlePlayAgain}
                    />
                  )}

                  {phaseId === 'final-reveal' && isLiveMode && !finalResults && (
                    <div className="mx-auto max-w-md rounded-2xl border border-purple-electric/40 bg-surface p-8 text-center">
                      <Loader2 className="mx-auto h-8 w-8 animate-spin text-lime-neon" aria-hidden="true" />
                      <h2 className="mt-4 font-display text-xl font-bold text-ink">
                        Finalizing verdict...
                      </h2>
                      <p className="mt-2 text-sm text-ink-muted">
                        Waiting for authoritative vote tally and scoring from the server.
                      </p>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
