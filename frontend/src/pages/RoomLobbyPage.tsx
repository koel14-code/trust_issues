import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogOut,
  Play,
  Radio,
  Users,
} from 'lucide-react';
import type {
  PublicRoomSnapshot,
  RoomPresencePayload,
} from '../../../backend/shared/types/game.ts';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { BRAND } from '../constants/brand';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';
import {
  ApiClientError,
  getRoomState,
  leaveRoom,
  loadRoomSession,
  startGame,
} from '../services/apiClient';
import { subscribeToRoomRealtime } from '../services/realtimeClient';

export function RoomLobbyPage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || PREVIEW_ROOM_CODE;
  const navigate = useNavigate();
  const session = useMemo(() => loadRoomSession(roomCode), [roomCode]);

  const [snapshot, setSnapshot] = useState<PublicRoomSnapshot | null>(null);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set());
  const [realtimeStatus, setRealtimeStatus] = useState<string>('CONNECTING');
  const [loading, setLoading] = useState(Boolean(session));
  const [starting, setStarting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isDemoPreview = !session && roomCode === PREVIEW_ROOM_CODE;

  const refreshState = useCallback(async () => {
    if (!session) return;
    try {
      const { data } = await getRoomState({
        roomCode,
        sessionToken: session.sessionToken,
      });
      setSnapshot(data.snapshot);
      setError(null);
      if (data.snapshot.status === 'in-round') {
        navigate(ROUTES.game(roomCode), { replace: true });
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not load room state.');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, roomCode, session]);

  useEffect(() => {
    if (!session) return;
    void refreshState();

    const handle = subscribeToRoomRealtime({
      roomCode,
      presence: {
        playerId: session.playerId,
        displayName: session.displayName,
        isHost: false,
        joinedAt: new Date().toISOString(),
      },
      onPresenceSync: (online: RoomPresencePayload[]) => {
        setOnlineIds(new Set(online.map((p) => p.playerId)));
      },
      onStatusChange: (status) => setRealtimeStatus(status),
      handlers: {
        player_joined: () => {
          void refreshState();
        },
        player_left: () => {
          void refreshState();
        },
        host_changed: () => {
          void refreshState();
        },
        phase_changed: () => {
          navigate(ROUTES.game(roomCode));
        },
        room_expired: (payload) => {
          setError(payload.reason || 'This room has expired.');
        },
      },
    });

    const pollId = window.setInterval(() => {
      void refreshState();
    }, 3500);

    return () => {
      window.clearInterval(pollId);
      if (handle) handle.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, session?.sessionToken]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  const handleCopyInvite = async () => {
    const inviteUrl = `${window.location.origin}${ROUTES.JOIN}?code=${encodeURIComponent(roomCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleStart = async () => {
    if (!session) return;
    setError(null);
    setStarting(true);
    try {
      await startGame({ roomCode, sessionToken: session.sessionToken });
      navigate(ROUTES.game(roomCode));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to start game.');
    } finally {
      setStarting(false);
    }
  };

  const handleLeave = async () => {
    if (!session) {
      navigate(ROUTES.HOME);
      return;
    }
    setLeaving(true);
    try {
      await leaveRoom({ roomCode, sessionToken: session.sessionToken });
    } catch {
      // Proceed home even if room already expired.
    } finally {
      setLeaving(false);
      navigate(ROUTES.HOME);
    }
  };

  const players = snapshot?.players ?? [];
  const isHost = Boolean(session && snapshot?.hostPlayerId === session.playerId);
  const canStart = isHost && players.length >= 3 && players.length <= 10;

  return (
    <PageShell>
      {() => (
        <section className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-20">
          <Link
            to={ROUTES.HOME}
            className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge tone={isDemoPreview ? 'purple' : realtimeStatus === 'SUBSCRIBED' ? 'lime' : 'neutral'}>
                {isDemoPreview
                  ? 'Demo Preview'
                  : realtimeStatus === 'SUBSCRIBED'
                    ? 'Live Lobby'
                    : 'Connecting...'}
              </Badge>
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-dim">
                <Radio className="h-3.5 w-3.5" />
                {isDemoPreview ? 'Realtime offline' : `${players.length}/10 players`}
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-ink-muted">Room code</p>
                <h1 className="mt-1 font-display text-3xl font-bold tracking-[0.14em] text-lime-neon sm:text-5xl">
                  {roomCode}
                </h1>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={handleCopyCode}>
                  {copiedCode ? <Check className="h-4 w-4 text-lime-neon" /> : <Copy className="h-4 w-4" />}
                  {copiedCode ? 'Copied' : 'Copy Code'}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
                  {copiedLink ? <Check className="h-4 w-4 text-lime-neon" /> : <Link2 className="h-4 w-4" />}
                  {copiedLink ? 'Link Copied' : 'Copy Invite Link'}
                </Button>
              </div>
            </div>

            {isDemoPreview ? (
              <>
                <PreviewBanner className="mt-6">
                  This is a preview of the <strong>{BRAND.modeName}</strong> lobby. Create a
                  live room from the home page or join with a real code to play.
                </PreviewBanner>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to={ROUTES.game(roomCode)}
                    className={buttonClassName({ variant: 'primary', size: 'md' })}
                  >
                    <Play className="h-4 w-4" />
                    Preview Game Route
                  </Link>
                  <Link
                    to={ROUTES.JOIN}
                    className={buttonClassName({ variant: 'secondary', size: 'md' })}
                  >
                    Join a Live Room
                  </Link>
                </div>
              </>
            ) : !session ? (
              <div className="mt-6 space-y-4 rounded-xl border border-white/10 bg-void p-6 text-center">
                <p className="font-display text-lg font-semibold text-white">
                  Join room {roomCode} to enter the lobby
                </p>
                <p className="text-sm text-ink-muted">
                  Pick a temporary display name — no login required.
                </p>
                <Link
                  to={`${ROUTES.JOIN}?code=${encodeURIComponent(roomCode)}`}
                  className={buttonClassName({ variant: 'primary', size: 'md' })}
                >
                  Enter Display Name
                </Link>
              </div>
            ) : loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading lobby...
              </div>
            ) : (
              <>
                {error && (
                  <p className="mt-4 rounded-lg border border-red-alert/35 bg-red-alert/10 px-4 py-2.5 text-sm text-red-alert" role="alert">
                    {error}
                  </p>
                )}

                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <h2 className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                      <Users className="h-4 w-4 text-lime-neon" />
                      Players ({players.length}/10)
                    </h2>
                    <span className="text-xs text-ink-dim">3 minimum to start</span>
                  </div>

                  <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {players.map((player) => {
                      const online = onlineIds.size === 0 ? true : onlineIds.has(player.id);
                      const isMe = player.id === session.playerId;
                      return (
                        <li
                          key={player.id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-void px-4 py-3"
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`h-2.5 w-2.5 rounded-full ${
                                online ? 'bg-lime-neon' : 'bg-white/20'
                              }`}
                            />
                            <span className="text-sm font-medium text-white">
                              {player.displayName}
                              {isMe && (
                                <span className="ml-1.5 text-xs text-ink-dim">(you)</span>
                              )}
                            </span>
                          </div>
                          {player.isHost && (
                            <Badge tone="purple">
                              <Crown className="h-3 w-3" />
                              Host
                            </Badge>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {isHost ? (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={handleStart}
                      disabled={!canStart || starting}
                    >
                      {starting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          {players.length < 3
                            ? `Waiting for ${3 - players.length} more player${3 - players.length === 1 ? '' : 's'}`
                            : 'Start 60s Round'}
                        </>
                      )}
                    </Button>
                  ) : (
                    <p className="text-sm text-ink-muted">
                      Waiting for the host to start the round...
                    </p>
                  )}

                  <Button
                    variant="ghost"
                    size="md"
                    onClick={handleLeave}
                    disabled={leaving}
                  >
                    <LogOut className="h-4 w-4" />
                    Leave Room
                  </Button>
                </div>
              </>
            )}
          </div>
        </section>
      )}
    </PageShell>
  );
}
