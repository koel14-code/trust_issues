import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  Play,
  Radio,
  Shield,
  Users,
} from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';
import { PreviewBanner } from '../components/common/PreviewBanner';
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
import { BRAND } from '../constants/brand';
import { ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';
import type { MockRoom, MockRoomPlayer } from '../types/room';

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['lime', 'purple', 'red'];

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
      pushToast({ title: 'Round starting...', tone: 'lime' });
      navigate(ROUTES.game(room.code));
      return;
    }
    const result = startMockGame({ roomCode: room.code, actorId: currentPlayerId });
    if (!result.ok) {
      pushToast({ title: result.message, tone: 'red' });
      return;
    }
    pushToast({
      title: 'Round starting...',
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
      title: `${result.data.player.displayName} joined (demo)`,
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
  const isViewerHost = Boolean(room && currentPlayerId && currentPlayerId === room.hostId);

  return (
    <PageShell>
      {({ openCreateRoomModal }) => (
        <section className="relative overflow-hidden bg-void py-10 sm:py-14">
          {/* Subtle investigation-room grid & horizontal sweep */}
          <div
            className="pointer-events-none absolute inset-0 stage-grid opacity-45"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-28 scanline-sweep"
            style={{
              background:
                'linear-gradient(to bottom, transparent, rgba(200, 255, 0, 0.06), transparent)',
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <Link
                to={ROUTES.HOME}
                className="inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to home
              </Link>

              <span className="inline-flex items-center gap-1.5 text-xs text-ink-dim">
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                {isLiveMode
                  ? `Realtime: ${connectionStatus}`
                  : room
                    ? 'Local mock room (sessionStorage)'
                    : 'Realtime offline'}
              </span>
            </div>

            {/* Room Identity Header */}
            <div className="rounded-2xl border border-white/12 bg-surface/95 p-5 sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={room ? 'lime' : expiredMessage ? 'red' : 'purple'}>
                      <Shield className="h-3 w-3" aria-hidden="true" />
                      {room
                        ? 'Investigation Lobby'
                        : expiredMessage
                          ? 'Room Expired'
                          : 'Lobby Placeholder'}
                    </Badge>
                    <Badge tone="neutral">{BRAND.modeName}</Badge>
                  </div>

                  <p className="mt-4 text-xs font-medium text-ink-muted">Room code</p>
                  <h1 className="mt-0.5 font-display text-3xl font-bold tracking-[0.16em] text-lime-neon sm:text-5xl">
                    {roomCode}
                  </h1>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(roomCode, 'code')}
                  >
                    {copiedType === 'code' ? (
                      <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copiedType === 'code' ? 'Code Copied' : 'Copy Code'}
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleCopy(inviteUrl, 'link')}
                  >
                    {copiedType === 'link' ? (
                      <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                    ) : (
                      <Link2 className="h-4 w-4" aria-hidden="true" />
                    )}
                    {copiedType === 'link' ? 'Link Copied' : 'Copy Invite Link'}
                  </Button>
                </div>
              </div>
            </div>

            {/* Body States */}
            {expiredMessage ? (
              <div className="mt-6 rounded-2xl border border-red-alert/40 bg-red-alert/10 p-6 sm:p-8">
                <h2 className="font-display text-xl font-bold text-ink">
                  This room has expired
                </h2>
                <p className="mt-2 text-sm text-red-soft" role="alert">
                  {expiredMessage}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button onClick={openCreateRoomModal}>Create New Room</Button>
                  <Link
                    to={ROUTES.JOIN}
                    className={buttonClassName({ variant: 'secondary', size: 'md' })}
                  >
                    Join Another Room
                  </Link>
                </div>
              </div>
            ) : room ? (
              <>
                <PreviewBanner className="mt-6">
                  {isLiveMode
                    ? 'Live Supabase lobby active. Disconnected players appear dimmed via Presence.'
                    : (
                      <>
                        <strong>Local mock room only.</strong> Players and ready statuses live in{' '}
                        <code>sessionStorage</code> inside this browser tab — no real multiplayer
                        sync is active yet.
                      </>
                    )}
                </PreviewBanner>

                {syncError && (
                  <div
                    role="alert"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-alert/40 bg-red-alert/10 px-4 py-3 text-sm text-red-soft"
                  >
                    <span>{syncError}</span>
                    <Button variant="secondary" size="sm" onClick={() => void syncFromSource()}>
                      Retry Sync
                    </Button>
                  </div>
                )}

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                  {/* Player Dossier Grid */}
                  <div className="lg:col-span-8">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                        <Users className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                        Suspect Roster
                      </h2>
                      <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
                        {room.players.length} / {room.maxPlayers} slots filled
                      </span>
                    </div>

                    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <AnimatePresence initial={false}>
                        {room.players.map((player, index) => (
                          <LobbyPlayerCard
                            key={player.id}
                            player={player}
                            accent={avatarAccents[index % avatarAccents.length]}
                            isCurrentPlayer={player.id === currentPlayerId}
                            isOnline={
                              isLiveMode && connectionStatus === 'connected' && onlinePlayerIds.length > 0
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

                      {/* Empty visual slots */}
                      {Array.from({ length: openSlots }).map((_, slotIdx) => (
                        <li
                          key={`empty-${slotIdx}`}
                          className="flex min-h-[126px] flex-col items-center justify-center rounded-xl border border-dashed border-white/12 bg-stage/60 px-4 py-5 text-center"
                        >
                          <span className="font-display text-xs font-semibold tracking-wider text-ink-dim uppercase">
                            Slot {String(room.players.length + slotIdx + 1).padStart(2, '0')}
                          </span>
                          <span className="mt-1 text-xs text-ink-dim">
                            Open for suspect
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Command Sidebar */}
                  <div className="lg:col-span-4">
                    <LobbyControlsPanel
                      room={room}
                      currentPlayerId={currentPlayerId}
                      onStartGame={handleStartGame}
                      onChangeCapacity={handleChangeCapacity}
                      onRequestLeave={() => setLeaveConfirmOpen(true)}
                      onAddDemoPlayer={handleAddDemoPlayer}
                      onSwitchViewer={handleSwitchViewer}
                      showDemoTools={!isLiveMode}
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-6 rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
                <PreviewBanner>
                  No local mock room exists for <strong>{roomCode}</strong> in this tab.
                  Create a room or join an existing mock room to open the interactive lobby.
                </PreviewBanner>

                <div className="mt-6 rounded-xl border border-dashed border-white/15 bg-void p-8 text-center">
                  <p className="font-display text-base font-semibold text-ink">
                    Investigation room waiting for suspects
                  </p>
                  <p className="mt-1.5 text-sm text-ink-muted">
                    Start a mock session to test ready toggles, host controls, and capacity
                    management.
                  </p>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <Button variant="primary" size="md" onClick={openCreateRoomModal}>
                    Create Mock Room
                  </Button>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={ROUTES.game(roomCode)}
                      className={buttonClassName({ variant: 'secondary', size: 'md' })}
                    >
                      <Play className="h-4 w-4" aria-hidden="true" />
                      Preview Game Route
                    </Link>
                    <Link
                      to={ROUTES.JOIN}
                      className={buttonClassName({ variant: 'ghost', size: 'md' })}
                    >
                      Join Room
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Remove Player confirmation */}
          <LobbyConfirmModal
            open={playerToRemove !== null}
            title={`Remove ${playerToRemove?.displayName ?? 'player'}?`}
            description="They will be removed from this room immediately and will need to rejoin with the room code."
            confirmLabel="REMOVE PLAYER"
            onConfirm={handleConfirmRemove}
            onCancel={() => setPlayerToRemove(null)}
          />

          {/* Leave Room confirmation */}
          <LobbyConfirmModal
            open={leaveConfirmOpen}
            title="Leave this room?"
            description={
              isViewerHost && room && room.players.length > 1
                ? 'Host privileges will transfer to the next player in the room, and your local session will be cleared.'
                : 'Your local session for this room will be cleared and you will return to the landing page.'
            }
            confirmLabel="LEAVE ROOM"
            onConfirm={handleConfirmLeave}
            onCancel={() => setLeaveConfirmOpen(false)}
          />
        </section>
      )}
    </PageShell>
  );
}
