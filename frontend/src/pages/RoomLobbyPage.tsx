import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  Check,
  Copy,
  Crown,
  Link2,
  Loader2,
  LogOut,
  Play,
  Users,
} from 'lucide-react';
import type {
  PublicRoomSnapshot,
  RoomPresencePayload,
} from '../../../backend/shared/types/game.ts';
import { useAudio } from '../components/common/AudioProvider';
import { BrandMark } from '../components/common/BrandMark';
import { CrimeBoardBackdrop } from '../components/common/CrimeBoardBackdrop';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { SoundToggle } from '../components/common/SoundToggle';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClassName } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { SuspectAvatar } from '../features/players/SuspectAvatar';
import { BRAND } from '../constants/brand';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';
import { EASE_OUT_EXPO } from '../lib/motion';
import { normalizeRoomCode } from '../lib/roomCode';
import { cn } from '../lib/cn';
import {
  ApiClientError,
  getRoomState,
  leaveRoom,
  loadRoomSession,
  startGame,
} from '../services/apiClient';
import { subscribeToRoomRealtime } from '../services/realtimeClient';

const avatarAccents: Array<'lime' | 'purple' | 'red'> = ['red', 'purple', 'lime'];

export function RoomLobbyPage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || PREVIEW_ROOM_CODE;
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { play, setAmbience } = useAudio();
  const shouldReduceMotion = useReducedMotion();
  const session = useMemo(() => loadRoomSession(roomCode), [roomCode]);
  const seenPlayerIdsRef = useRef<Set<string>>(new Set());
  const rosterInitializedRef = useRef(false);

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

  useEffect(() => {
    setAmbience('lobby');
  }, [setAmbience]);

  useEffect(() => {
    seenPlayerIdsRef.current = new Set();
    rosterInitializedRef.current = false;
  }, [roomCode]);

  const refreshState = useCallback(async () => {
    if (!session) return;
    try {
      const { data } = await getRoomState({
        roomCode,
        sessionToken: session.sessionToken,
      });

      const incomingPlayers = data.snapshot.players ?? [];
      if (!rosterInitializedRef.current) {
        seenPlayerIdsRef.current = new Set(incomingPlayers.map((p) => p.id));
        rosterInitializedRef.current = true;
      } else {
        let joinedSomeoneNew = false;
        for (const p of incomingPlayers) {
          if (!seenPlayerIdsRef.current.has(p.id)) {
            seenPlayerIdsRef.current.add(p.id);
            if (p.id !== session.playerId) {
              joinedSomeoneNew = true;
            }
          }
        }
        if (joinedSomeoneNew) {
          play('player-join');
        }
      }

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
  }, [navigate, play, roomCode, session]);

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
      play('copy-confirm');
      setCopiedCode(true);
      pushToast({ title: `Room code ${roomCode} copied`, tone: 'lime' });
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
      pushToast({ title: 'Copy failed', description: `Code: ${roomCode}`, tone: 'red' });
    }
  };

  const handleCopyInvite = async () => {
    const inviteUrl = `${window.location.origin}${ROUTES.JOIN}?code=${encodeURIComponent(roomCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      play('copy-confirm');
      setCopiedLink(true);
      pushToast({ title: 'Invite link copied', tone: 'lime' });
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
      pushToast({ title: 'Copy failed', description: inviteUrl, tone: 'red' });
    }
  };

  const handleStart = async () => {
    if (!session) return;
    setError(null);
    setStarting(true);
    try {
      await startGame({ roomCode, sessionToken: session.sessionToken });
      play('start-investigation');
      navigate(ROUTES.game(roomCode));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Failed to start game.');
    } finally {
      setStarting(false);
    }
  };

  const handleLeave = async () => {
    play('leave-room');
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
  const fillPct = Math.min(100, Math.round((players.length / 10) * 100));
  const openSlots = Math.max(0, 10 - players.length);

  const statusLabel = isDemoPreview
    ? 'Demo Preview'
    : realtimeStatus === 'SUBSCRIBED'
      ? 'Live Connected'
      : 'Connecting...';

  const statusDotClass = isDemoPreview
    ? 'bg-purple-electric'
    : realtimeStatus === 'SUBSCRIBED'
      ? 'bg-lime-neon shadow-[0_0_8px_rgba(200,255,0,0.65)]'
      : 'bg-red-alert reticle-pulse';

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-[#060608] text-ink">
      <CrimeBoardBackdrop className="fixed inset-0" />

      {/* Minimal Interrogation Room header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#060608]/85 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Link
              to={ROUTES.HOME}
              className="shrink-0 rounded-[3px] py-1 focus-visible:outline-2 focus-visible:outline-lime-neon"
              aria-label="TRUST ISSUES Home"
            >
              <BrandMark compact className="sm:hidden" />
              <BrandMark className="hidden sm:inline-flex" />
            </Link>

            <span className="hidden h-5 w-px bg-white/12 sm:block" aria-hidden="true" />

            <span className="hidden items-center gap-2 font-display text-[11px] font-semibold tracking-[0.12em] text-ink-muted uppercase sm:inline-flex">
              <span className={cn('h-2 w-2 rounded-full', statusDotClass)} aria-hidden="true" />
              {statusLabel}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SoundToggle />
            <Button
              variant="danger"
              size="sm"
              onClick={handleLeave}
              disabled={leaving}
              className="min-h-[40px] shrink-0 font-display text-xs tracking-[0.1em] uppercase"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              {leaving ? 'Leaving...' : session ? 'Leave' : 'Exit'}
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="relative z-20 mx-auto w-full max-w-5xl flex-1 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-8 sm:px-6 sm:py-12 lg:px-8"
      >
        {/* Mobile status line */}
        <div className="mb-4 flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase sm:hidden">
          <span className={cn('h-2 w-2 rounded-full', statusDotClass)} aria-hidden="true" />
          <span>{statusLabel}</span>
        </div>

        {/* Open floating Room Code centerpiece (no bulky opaque card) */}
        <section className="border-b border-white/12 pb-7 sm:pb-9">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-display text-[11px] font-bold tracking-[0.22em] text-red-soft uppercase">
                The Interrogation Room
              </p>
              <h1 className="mt-2 break-all font-noir text-[clamp(2.4rem,13vw,5.5rem)] font-extrabold leading-[0.86] tracking-[0.1em] text-ink sm:tracking-[0.16em]">
                {roomCode}
              </h1>

              {!isDemoPreview && session && (
                <div className="mt-4 flex max-w-xs items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden bg-white/12">
                    <div
                      className="h-full bg-red-alert transition-[width] duration-300"
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                  <span className="shrink-0 font-display text-xs font-bold tabular-nums text-ink-muted">
                    {players.length} / 10
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
              <Button
                variant="secondary"
                size="md"
                onClick={handleCopyCode}
                className="min-h-[46px] bg-black/35 px-4 font-display text-xs tracking-[0.08em] uppercase"
              >
                {copiedCode ? (
                  <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedCode ? 'Copied' : 'Copy Code'}
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={handleCopyInvite}
                className="min-h-[46px] bg-black/35 px-4 font-display text-xs tracking-[0.08em] uppercase"
              >
                {copiedLink ? (
                  <Check className="h-4 w-4 text-lime-neon" aria-hidden="true" />
                ) : (
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                )}
                {copiedLink ? 'Copied' : 'Copy Invite'}
              </Button>
            </div>
          </div>
        </section>

        {/* Body States */}
        {isDemoPreview ? (
          <div className="mt-8 space-y-6">
            <PreviewBanner>
              This is a preview of the <strong>{BRAND.modeName}</strong> lobby. Create a
              live room from the home page or join with a real code to play.
            </PreviewBanner>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                to={ROUTES.game(roomCode)}
                className={buttonClassName({
                  variant: 'primary',
                  size: 'lg',
                  className: 'font-display text-sm tracking-[0.1em] uppercase',
                })}
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Preview Game Route
              </Link>
              <Link
                to={ROUTES.JOIN}
                className={buttonClassName({
                  variant: 'secondary',
                  size: 'lg',
                  className: 'bg-black/35 font-display text-sm tracking-[0.1em] uppercase',
                })}
              >
                Join a Live Room
              </Link>
            </div>
          </div>
        ) : !session ? (
          <div className="mt-10 max-w-md space-y-4">
            <h2 className="font-noir text-4xl font-bold leading-none text-ink uppercase">
              Enter Room {roomCode}
            </h2>
            <p className="text-sm leading-relaxed text-ink-muted">
              Pick a temporary display name to join this live interrogation — no login required.
            </p>
            <Link
              to={`${ROUTES.JOIN}?code=${encodeURIComponent(roomCode)}`}
              className={buttonClassName({
                variant: 'primary',
                size: 'lg',
                className: 'font-display text-sm tracking-[0.12em] uppercase',
              })}
            >
              Enter Display Name
            </Link>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center gap-4 py-20 text-center" role="status">
            <span className="font-noir text-2xl font-bold tracking-[0.06em] text-ink uppercase">
              Gathering Suspects
            </span>
            <div className="h-[2px] w-48 overflow-hidden bg-white/12">
              <div className="noir-scan-bar h-full w-1/3 bg-red-alert" />
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left: Suspect Lineup (card-less hairline rows) */}
            <div className="lg:col-span-8">
              {error && (
                <ErrorBanner
                  className="mb-5"
                  message={error}
                  onRetry={() => void refreshState()}
                  retryLabel="Retry Sync"
                />
              )}

              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="inline-flex items-center gap-2 font-display text-xs font-bold tracking-[0.14em] text-ink uppercase">
                  <Users className="h-4 w-4 text-red-soft" aria-hidden="true" />
                  Suspects in the Room
                </h2>
                <span className="font-display text-xs font-semibold tabular-nums text-ink-dim">
                  3 min · 10 max
                </span>
              </div>

              <ul className="divide-y divide-white/10 border-y border-white/10">
                <AnimatePresence initial={false}>
                  {players.map((player, index) => {
                    const online = onlineIds.size === 0 ? true : onlineIds.has(player.id);
                    const isMe = player.id === session.playerId;
                    const variant = (index % 5) as 0 | 1 | 2 | 3 | 4;
                    const accent = avatarAccents[index % avatarAccents.length];

                    return (
                      <motion.li
                        key={player.id}
                        layout="position"
                        initial={
                          shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                        transition={{
                          duration: shouldReduceMotion ? 0.14 : 0.24,
                          ease: EASE_OUT_EXPO,
                        }}
                        className={cn(
                          'flex items-center justify-between gap-3 bg-black/28 px-3.5 py-3.5 transition-colors sm:px-4',
                          player.isHost && 'border-l-2 border-l-red-alert',
                          !online && 'opacity-55',
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <SuspectAvatar
                            variant={variant}
                            accent={player.isHost ? 'red' : isMe ? 'lime' : accent}
                            selected={player.isHost || isMe}
                            className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
                          />
                          <div className="min-w-0">
                            <span className="block font-display text-[11px] font-semibold tracking-[0.12em] text-ink-dim uppercase tabular-nums sm:text-[10px] sm:tracking-[0.14em]">
                              Suspect {String(index + 1).padStart(2, '0')}
                            </span>
                            <p className="truncate font-display text-base font-bold text-ink">
                              {player.displayName}
                              {isMe && (
                                <span className="ml-2 text-xs font-medium text-lime-neon">
                                  (You)
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2.5">
                          {player.isHost && (
                            <Badge tone="red" className="px-2 py-0.5 text-[10px]">
                              <Crown className="h-3 w-3" aria-hidden="true" />
                              Host
                            </Badge>
                          )}
                          <span
                            className={cn(
                              'inline-flex items-center gap-1.5 font-display text-[10px] font-bold tracking-[0.1em] uppercase',
                              online ? 'text-lime-neon' : 'text-ink-dim',
                            )}
                          >
                            <span
                              className={cn(
                                'h-2 w-2 rounded-full',
                                online ? 'bg-lime-neon' : 'bg-white/25',
                              )}
                              aria-hidden="true"
                            />
                            <span className="hidden sm:inline">
                              {online ? 'Online' : 'Away'}
                            </span>
                          </span>
                        </div>
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ul>

              {openSlots > 0 && (
                <p className="mt-3.5 text-xs text-ink-dim tabular-nums">
                  {openSlots} open slot{openSlots === 1 ? '' : 's'} — share{' '}
                  <strong className="text-ink-muted">{roomCode}</strong> to invite friends.
                </p>
              )}
            </div>

            {/* Right: Minimal floating host control rail */}
            <aside className="border-t border-white/12 pt-6 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <p className="font-display text-[11px] font-bold tracking-[0.18em] text-red-soft uppercase">
                Round Control
              </p>

              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {players.length < 3
                  ? `Waiting for ${3 - players.length} more suspect${3 - players.length === 1 ? '' : 's'} before the 60-second investigation can begin.`
                  : 'Enough suspects have gathered. Ready to start the 60-second round.'}
              </p>

              <div className="mt-6">
                {isHost ? (
                  <>
                    <Button
                      size="lg"
                      onClick={handleStart}
                      disabled={!canStart || starting}
                      className="h-14 w-full font-noir text-2xl font-bold tracking-[0.06em] uppercase"
                    >
                      {starting ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Play className="h-5 w-5" aria-hidden="true" />
                          Start Game
                        </>
                      )}
                    </Button>

                    {!canStart && (
                      <p
                        role="status"
                        className="mt-3 flex items-start gap-1.5 text-xs text-red-soft"
                      >
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {players.length < 3
                            ? `Need ${3 - players.length} more player${3 - players.length === 1 ? '' : 's'} (3 minimum).`
                            : 'Maximum 10 players allowed.'}
                        </span>
                      </p>
                    )}
                  </>
                ) : (
                  <div className="border-l-2 border-red-alert/65 bg-black/30 px-4 py-3.5">
                    <p className="font-display text-xs font-bold tracking-[0.1em] text-ink uppercase">
                      Awaiting Host
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      The host will launch the round when everyone is in.
                    </p>
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
