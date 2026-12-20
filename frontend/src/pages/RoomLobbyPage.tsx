import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  Check,
  Copy,
  Link2,
  LogOut,
  Play,
  Users,
} from 'lucide-react';
import { Button, buttonClassName } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { BrandMark } from '../components/common/BrandMark';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { CreateRoomPreviewModal } from '../features/lobby/CreateRoomPreviewModal';
import { LobbyPlayerCard } from '../features/lobby/LobbyPlayerCard';
import { LobbyControlsPanel } from '../features/lobby/LobbyControlsPanel';
import { LobbyConfirmModal } from '../features/lobby/LobbyConfirmModal';
import {
  addMockDemoPlayer,
  buildInviteUrl,
  getCurrentMockSession,
  getMockRoom,
  leaveMockRoom,
  removeMockPlayer,
  setPlayerReady,
  startMockGame,
  switchMockSessionPlayer,
  updateMockRoomCapacity,
} from '../services/mockRoomService';
import {
  claimHostIfDisconnected,
  fetchLiveRoomSnapshot,
  getLivePlayerToken,
  leaveLiveRoom,
  removeLivePlayer,
  sendLiveHeartbeat,
  setLivePlayerReady,
  startLiveGame,
  updateLiveRoomCapacity,
} from '../services/gameApiService';
import {
  DEFAULT_HEARTBEAT_INTERVAL_MS,
  startRoomHeartbeat,
  subscribeToRoomChannel,
  type RealtimeConnectionStatus,
} from '../services/realtimeRoomService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';
import { cn } from '../lib/cn';
import type { MockRoom, MockRoomPlayer } from '../types/room';

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['red', 'purple', 'lime'];

export function RoomLobbyPage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || 'DEMO60';
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const [room, setRoom] = useState<MockRoom | null>(null);
  const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [playerToRemove, setPlayerToRemove] = useState<MockRoomPlayer | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<RealtimeConnectionStatus>('offline');
  const [onlinePlayerIds, setOnlinePlayerIds] = useState<string[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const displayNameRef = useRef<string | undefined>(undefined);
  const isLiveMode = isSupabaseConfigured && Boolean(getLivePlayerToken(roomCode));

  const syncFromSource = useCallback(async () => {
    if (isLiveMode) {
      const res = await fetchLiveRoomSnapshot(roomCode);
      if (res.ok) {
        setRoom(res.data.room);
        setCurrentPlayerId(res.data.viewerPlayerId);
        displayNameRef.current = res.data.room.players.find(
          (p) => p.id === res.data.viewerPlayerId,
        )?.displayName;
        setExpiredMessage(null);
        setSyncError(null);
        if (res.data.room.status === 'in-round') {
          navigate(ROUTES.game(res.data.room.code));
        }
      } else if (res.code === 'ROOM_EXPIRED') {
        setRoom(null);
        setCurrentPlayerId(null);
        setExpiredMessage(res.message);
        setSyncError(null);
      } else {
        setSyncError(res.message);
      }
      return;
    }

    const result = getMockRoom(roomCode);
    if (result.ok) {
      setRoom(result.data);
      setExpiredMessage(null);
      const session = getCurrentMockSession();
      if (
        session &&
        session.roomCode === result.data.code &&
        result.data.players.some((player) => player.id === session.playerId)
      ) {
        setCurrentPlayerId(session.playerId);
      } else {
        setCurrentPlayerId(result.data.players[0]?.id ?? null);
      }
    } else if (result.code === 'ROOM_EXPIRED') {
      setRoom(null);
      setCurrentPlayerId(null);
      setExpiredMessage(result.message);
    } else {
      setRoom(null);
      setCurrentPlayerId(null);
      setExpiredMessage(null);
    }
  }, [roomCode, isLiveMode, navigate]);

  useEffect(() => {
    void syncFromSource();
  }, [syncFromSource]);

  // Subscribe ONCE per (isLiveMode, roomCode, currentPlayerId) — avoids tearing down
  // the Realtime WebSocket whenever players join or toggle ready.
  useEffect(() => {
    if (!isLiveMode) {
      setConnectionStatus('offline');
      setOnlinePlayerIds([]);
      return;
    }

    return subscribeToRoomChannel({
      roomCode,
      playerId: currentPlayerId,
      displayName: displayNameRef.current,
      onStatusChange: setConnectionStatus,
      onPresenceChange: setOnlinePlayerIds,
      onPublicEvent: (event) => {
        if (event.type === 'phase_changed') {
          navigate(ROUTES.game(roomCode));
          return;
        }
        if (event.type === 'room_updated') {
          void syncFromSource();
        }
      },
    });
  }, [isLiveMode, roomCode, currentPlayerId, navigate, syncFromSource]);

  // Keep authenticated player's `last_seen_at` fresh while connected to the live lobby.
  // Stops automatically on disconnect, leave, or unmount (zero leaked intervals).
  useEffect(() => {
    if (!isLiveMode || connectionStatus !== 'connected' || !room || !currentPlayerId) {
      return;
    }

    return startRoomHeartbeat({
      intervalMs: DEFAULT_HEARTBEAT_INTERVAL_MS,
      onBeat: () => sendLiveHeartbeat(roomCode),
    });
  }, [isLiveMode, connectionStatus, room?.code, currentPlayerId, roomCode]);

  // Trigger safe server-side host transfer check if the host disappears from Presence.
  useEffect(() => {
    if (!isLiveMode || !room || !currentPlayerId) return;
    if (connectionStatus !== 'connected' || onlinePlayerIds.length === 0) return;
    if (onlinePlayerIds.includes(room.hostId)) return;

    const timer = window.setTimeout(() => {
      void claimHostIfDisconnected(roomCode).then((res) => {
        if (res.ok && res.data.transferred) {
          void syncFromSource();
        }
      });
    }, 31_000);

    return () => window.clearTimeout(timer);
  }, [isLiveMode, room, currentPlayerId, connectionStatus, onlinePlayerIds, roomCode, syncFromSource]);

  const inviteUrl = buildInviteUrl(roomCode);

  const handleCopy = async (value: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      pushToast({
        title: type === 'code' ? `Room code ${roomCode} copied` : 'Invite link copied',
        description: type === 'link' ? inviteUrl : undefined,
        tone: 'lime',
      });
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      setCopiedType(null);
      pushToast({
        title: 'Could not copy automatically',
        description: `Copy manually: ${value}`,
        tone: 'red',
      });
    }
  };

  const handleToggleReady = async (playerId: string, nextReady: boolean) => {
    if (!room || !currentPlayerId) return;
    if (isLiveMode) {
      const res = await setLivePlayerReady(room.code, nextReady);
      if (!res.ok) {
        pushToast({ title: res.message, tone: 'red' });
        return;
      }
      await syncFromSource();
      return;
    }
    const result = setPlayerReady({
      roomCode: room.code,
      playerId,
      isReady: nextReady,
      actorId: currentPlayerId,
    });
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    setRoom(result.data);
  };

  const handleChangeCapacity = async (nextMax: number) => {
    if (!room || !currentPlayerId) return;
    if (isLiveMode) {
      const res = await updateLiveRoomCapacity(room.code, nextMax);
      if (!res.ok) {
        pushToast({ title: res.message, tone: 'red' });
        return;
      }
      await syncFromSource();
      pushToast({ title: `Room capacity updated to ${nextMax}`, tone: 'neutral' });
      return;
    }
    const result = updateMockRoomCapacity({
      roomCode: room.code,
      actorId: currentPlayerId,
      maxPlayers: nextMax,
    });
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    setRoom(result.data);
    pushToast({ title: `Room capacity updated to ${nextMax}`, tone: 'neutral' });
  };

  const handleConfirmRemove = async () => {
    if (!room || !currentPlayerId || !playerToRemove) return;
    const targetName = playerToRemove.displayName;
    const targetId = playerToRemove.id;
    setPlayerToRemove(null);

    if (isLiveMode) {
      const res = await removeLivePlayer(room.code, targetId);
      if (!res.ok) {
        pushToast({ title: res.message, tone: 'red' });
        return;
      }
      await syncFromSource();
      pushToast({ title: `${targetName} removed from room`, tone: 'neutral' });
      return;
    }

    const result = removeMockPlayer({
      roomCode: room.code,
      actorId: currentPlayerId,
      targetPlayerId: targetId,
    });

    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    setRoom(result.data);
    pushToast({ title: `${targetName} removed from room`, tone: 'neutral' });
  };

  const handleStartGame = async () => {
    if (!room || !currentPlayerId) return;
    if (isLiveMode) {
      const res = await startLiveGame(room.code);
      if (!res.ok) {
        pushToast({ title: res.message, tone: 'red' });
        return;
      }
      pushToast({ title: 'Investigation starting...', tone: 'lime' });
      navigate(ROUTES.game(room.code));
      return;
    }
    const result = startMockGame({ roomCode: room.code, actorId: currentPlayerId });
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    pushToast({
      title: 'Investigation starting...',
      description: 'Entering local mock game arena.',
      tone: 'lime',
    });
    navigate(ROUTES.game(room.code));
  };

  const handleConfirmLeave = async () => {
    setLeaveConfirmOpen(false);
    if (isLiveMode && room) {
      await leaveLiveRoom(room.code);
    } else if (room && currentPlayerId) {
      leaveMockRoom({ roomCode: room.code, playerId: currentPlayerId });
    }
    pushToast({ title: 'Left room', tone: 'neutral' });
    navigate(ROUTES.HOME);
  };

  const handleAddDemoPlayer = () => {
    if (!room) return;
    const result = addMockDemoPlayer(room.code);
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    setRoom(result.data.room);
    pushToast({
      title: `${result.data.player.displayName} entered the room`,
      tone: 'purple',
    });
  };

  const handleSwitchViewer = (playerId: string) => {
    if (!room) return;
    const result = switchMockSessionPlayer({ roomCode: room.code, playerId });
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    setCurrentPlayerId(result.data.playerId);
    pushToast({
      title: `Viewing lobby as ${result.data.displayName}`,
      tone: 'purple',
    });
  };

  const openSlots = room ? Math.max(0, room.maxPlayers - room.players.length) : 0;
  const fillPct = room && room.maxPlayers > 0
    ? Math.round((room.players.length / room.maxPlayers) * 100)
    : 0;
  const isViewerHost = Boolean(room && currentPlayerId && currentPlayerId === room.hostId);

  const statusLabel = expiredMessage
    ? 'Room Expired'
    : !room
      ? 'No Active Session'
      : isLiveMode
        ? connectionStatus === 'connected'
          ? 'Live Connected'
          : `Realtime ${connectionStatus}`
        : 'Local Mock Room';

  const statusDotClass = expiredMessage
    ? 'bg-red-alert'
    : !room
      ? 'bg-white/30'
      : isLiveMode && connectionStatus === 'connected'
        ? 'bg-lime-neon shadow-[0_0_8px_rgba(200,255,0,0.65)]'
        : isLiveMode
          ? 'bg-red-alert reticle-pulse'
          : 'bg-purple-electric';

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-void text-ink">
      <NoirAtmosphere intensity="stage" showGrid showScanline />

      {/* Minimal Interrogation Room Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-void/88 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <Link
              to={ROUTES.HOME}
              className="shrink-0 rounded-[3px] py-1 focus-visible:outline-2 focus-visible:outline-lime-neon"
              aria-label="TRUST ISSUES Home"
            >
              <BrandMark />
            </Link>

            <span className="hidden h-5 w-px bg-white/12 sm:block" aria-hidden="true" />

            <span className="hidden min-w-0 items-center gap-2 truncate font-display text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase sm:inline-flex">
              <span className={cn('h-2 w-2 shrink-0 rounded-full', statusDotClass)} aria-hidden="true" />
              {statusLabel}
            </span>
          </div>

          {room ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setLeaveConfirmOpen(true)}
              className="min-h-[40px] shrink-0 font-display text-xs tracking-[0.1em] uppercase"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Leave
            </Button>
          ) : (
            <Link
              to={ROUTES.HOME}
              className={buttonClassName({
                variant: 'secondary',
                size: 'sm',
                className: 'min-h-[40px] shrink-0 font-display text-xs tracking-[0.1em] uppercase',
              })}
            >
              Exit
            </Link>
          )}
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8"
      >
        {/* Mobile compact status line */}
        <div className="mb-4 flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase sm:hidden">
          <span className={cn('h-2 w-2 shrink-0 rounded-full', statusDotClass)} aria-hidden="true" />
          <span>{statusLabel}</span>
        </div>

        {/* Dramatic Interrogation Room Code Centerpiece */}
        <section className="relative overflow-hidden rounded-[4px] border border-white/14 border-t-2 border-t-red-alert bg-surface/92 px-5 py-6 sm:px-8 sm:py-8">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-red-alert/75"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 select-none font-noir text-[7rem] font-extrabold leading-none text-white/[0.028] lg:block"
          >
            {roomCode}
          </span>

          <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-display text-[11px] font-bold tracking-[0.2em] text-red-soft uppercase">
                The Interrogation Room
              </p>
              <h1 className="mt-1.5 font-noir text-[clamp(3rem,13vw,5.25rem)] font-extrabold leading-[0.88] tracking-[0.14em] text-ink">
                {roomCode}
              </h1>

              {room && (
                <div className="mt-4 flex max-w-xs items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden bg-white/10">
                    <div
                      className="h-full bg-red-alert transition-[width] duration-300"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <span className="shrink-0 font-display text-xs font-bold tabular-nums text-ink-muted">
                    {room.players.length} / {room.maxPlayers}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <Button
                variant="secondary"
                size="md"
                onClick={() => handleCopy(roomCode, 'code')}
                className="min-h-[46px] px-4 font-display text-xs tracking-[0.08em] uppercase"
              >
                {copiedType === 'code' ? (
                  <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedType === 'code' ? 'Copied' : 'Copy Code'}
              </Button>

              <Button
                variant="secondary"
                size="md"
                onClick={() => handleCopy(inviteUrl, 'link')}
                className="min-h-[46px] px-4 font-display text-xs tracking-[0.08em] uppercase"
              >
                {copiedType === 'link' ? (
                  <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                ) : (
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedType === 'link' ? 'Copied' : 'Copy Invite'}
              </Button>
            </div>
          </div>
        </section>

        {/* Body States */}
        {expiredMessage ? (
          <div className="mt-6 rounded-[4px] border border-red-alert/45 border-l-2 border-l-red-alert bg-surface p-6 sm:p-8">
            <h2 className="font-noir text-3xl font-bold tracking-[0.02em] text-ink uppercase">
              Room Expired
            </h2>
            <p className="mt-2 text-sm text-red-bright" role="alert">
              {expiredMessage}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" onClick={() => setCreateModalOpen(true)}>
                Create New Room
              </Button>
              <Link
                to={ROUTES.JOIN}
                className={buttonClassName({ variant: 'secondary', size: 'lg' })}
              >
                Join Another Room
              </Link>
            </div>
          </div>
        ) : room ? (
          <>
            {syncError && (
              <ErrorBanner
                className="mt-5"
                message={syncError}
                onRetry={() => void syncFromSource()}
                retryLabel="Retry Sync"
              />
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Suspect Lineup */}
              <div className="lg:col-span-8">
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="inline-flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-ink uppercase">
                    <Users className="h-4 w-4 text-red-soft" aria-hidden="true" />
                    Suspects in the Room
                  </h2>
                  <span className="font-display text-xs font-semibold tabular-nums text-ink-dim">
                    {room.players.length} / {room.maxPlayers} seated
                  </span>
                </div>

                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <AnimatePresence initial={false}>
                    {room.players.map((player, index) => (
                      <LobbyPlayerCard
                        key={player.id}
                        player={player}
                        slotNumber={index + 1}
                        accent={avatarAccents[index % avatarAccents.length]}
                        isCurrentPlayer={player.id === currentPlayerId}
                        isOnline={
                          isLiveMode &&
                          connectionStatus === 'connected' &&
                          onlinePlayerIds.length > 0
                            ? onlinePlayerIds.includes(player.id)
                            : undefined
                        }
                        canRemove={isViewerHost && !player.isHost}
                        onToggleReady={() =>
                          handleToggleReady(player.id, !player.isReady)
                        }
                        onRequestRemove={() => setPlayerToRemove(player)}
                      />
                    ))}
                  </AnimatePresence>
                </ul>

                {openSlots > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-dashed border-white/14 bg-stage/55 px-4 py-3.5">
                    <span className="font-display text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase tabular-nums">
                      {openSlots} open suspect slot{openSlots === 1 ? '' : 's'}
                    </span>
                    <span className="text-xs text-ink-dim">
                      Share <strong className="text-ink">{roomCode}</strong> to summon friends
                    </span>
                  </div>
                )}
              </div>

              {/* Host Controls & START INVESTIGATION */}
              <div className="lg:col-span-4">
                <LobbyControlsPanel
                  room={room}
                  currentPlayerId={currentPlayerId}
                  onStartGame={handleStartGame}
                  onChangeCapacity={handleChangeCapacity}
                  onAddDemoPlayer={handleAddDemoPlayer}
                  onSwitchViewer={handleSwitchViewer}
                  showDemoTools={!isLiveMode}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="mt-6 rounded-[4px] border border-white/14 border-l-2 border-l-purple-electric bg-surface p-6 sm:p-8">
            <h2 className="font-noir text-3xl font-bold tracking-[0.03em] text-ink uppercase">
              No Room Active for {roomCode}
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-ink-muted">
              Create a new room or join with a valid code to gather suspects inside the
              interrogation room.
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button size="lg" onClick={() => setCreateModalOpen(true)}>
                Create Room
              </Button>
              <Link
                to={ROUTES.JOIN}
                className={buttonClassName({ variant: 'secondary', size: 'lg' })}
              >
                Join Room
              </Link>
              <Link
                to={ROUTES.game(roomCode)}
                className={buttonClassName({ variant: 'ghost', size: 'lg' })}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Preview Arena
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />

      <LobbyConfirmModal
        open={playerToRemove !== null}
        title={`Remove ${playerToRemove?.displayName ?? 'player'}?`}
        description="They will be removed from this room immediately and will need to rejoin with the room code."
        confirmLabel="Remove Player"
        onConfirm={handleConfirmRemove}
        onCancel={() => setPlayerToRemove(null)}
      />

      <LobbyConfirmModal
        open={leaveConfirmOpen}
        title="Leave this room?"
        description={
          isViewerHost && room && room.players.length > 1
            ? 'Host privileges will transfer to the next player in the room, and your local session will be cleared.'
            : 'Your local session for this room will be cleared and you will return to the landing page.'
        }
        confirmLabel="Leave Room"
        onConfirm={handleConfirmLeave}
        onCancel={() => setLeaveConfirmOpen(false)}
      />
    </div>
  );
}
