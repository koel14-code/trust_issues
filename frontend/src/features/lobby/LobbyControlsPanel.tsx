import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  LogOut,
  Minus,
  Play,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { Button, buttonClassName } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { MAX_MAX_PLAYERS, MIN_MAX_PLAYERS } from '../../lib/roomCode';
import { MIN_START_PLAYERS, getStartGameReadiness } from '../../services/mockRoomService';
import { ROUTES } from '../../constants/routes';
import { cn } from '../../lib/cn';
import type { MockRoom } from '../../types/room';

interface LobbyControlsPanelProps {
  room: MockRoom;
  currentPlayerId: string | null;
  onStartGame: () => void;
  onChangeCapacity: (nextMax: number) => void;
  onRequestLeave: () => void;
  onAddDemoPlayer: () => void;
  onSwitchViewer: (playerId: string) => void;
  showDemoTools?: boolean;
}

export function LobbyControlsPanel({
  room,
  currentPlayerId,
  onStartGame,
  onChangeCapacity,
  onRequestLeave,
  onAddDemoPlayer,
  onSwitchViewer,
  showDemoTools = true,
}: LobbyControlsPanelProps) {
  const readiness = getStartGameReadiness(room, currentPlayerId);
  const host = room.players.find((player) => player.id === room.hostId);
  const minAllowedCapacity = Math.max(MIN_MAX_PLAYERS, room.players.length);

  return (
    <aside className="space-y-4">
      {/* Primary room command panel */}
      <div className="rounded-2xl border border-white/12 bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-xs font-bold tracking-[0.16em] text-purple-soft uppercase">
            Room Control
          </span>
          <Badge tone="neutral">{room.mode}</Badge>
        </div>

        {/* Waiting indicator */}
        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/10 bg-void px-3.5 py-2.5">
          <span
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              readiness.hasMinPlayers && readiness.allPlayersReady
                ? 'bg-lime-neon'
                : 'bg-purple-electric reticle-pulse',
            )}
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-ink">
            {readiness.hasMinPlayers && readiness.allPlayersReady
              ? 'All suspects ready to begin'
              : 'Waiting for players to ready up...'}
          </span>
        </div>

        {/* Readiness checklist */}
        <ul className="mt-5 space-y-2.5 text-xs">
          <li className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-ink-muted">
              {readiness.hasMinPlayers ? (
                <CheckCircle2 className="h-4 w-4 text-lime-neon" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 text-ink-dim" aria-hidden="true" />
              )}
              Minimum {MIN_START_PLAYERS} players
            </span>
            <span className="font-display font-bold tabular-nums text-ink">
              {room.players.length}/{room.maxPlayers}
            </span>
          </li>

          <li className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-ink-muted">
              {readiness.allPlayersReady ? (
                <CheckCircle2 className="h-4 w-4 text-lime-neon" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 text-ink-dim" aria-hidden="true" />
              )}
              All players ready
            </span>
            <span className="font-display font-bold tabular-nums text-ink">
              {readiness.readyCount}/{room.players.length}
            </span>
          </li>
        </ul>

        {/* Host-only capacity control */}
        {readiness.isHost && (
          <div className="mt-5 border-t border-white/10 pt-5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-ink-muted">Room capacity</span>
              <span className="text-[11px] text-ink-dim">
                {minAllowedCapacity}–{MAX_MAX_PLAYERS}
              </span>
            </div>

            <div
              className="flex items-center justify-between rounded-xl border border-white/12 bg-void p-1"
              role="group"
              aria-label="Adjust room capacity"
            >
              <button
                type="button"
                onClick={() => onChangeCapacity(room.maxPlayers - 1)}
                disabled={room.maxPlayers <= minAllowedCapacity}
                aria-label="Decrease maximum players"
                className="pressable inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface text-ink hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="font-display text-lg font-bold tabular-nums text-ink">
                <Users className="mr-1.5 inline h-4 w-4 text-lime-neon" aria-hidden="true" />
                {room.maxPlayers}
              </span>

              <button
                type="button"
                onClick={() => onChangeCapacity(room.maxPlayers + 1)}
                disabled={room.maxPlayers >= MAX_MAX_PLAYERS}
                aria-label="Increase maximum players"
                className="pressable inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-surface text-ink hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Start Game action (Host only) */}
        <div className="mt-5 border-t border-white/10 pt-5">
          {readiness.isHost ? (
            <>
              <Button
                size="lg"
                onClick={onStartGame}
                disabled={!readiness.canStart}
                className="w-full font-display tracking-wide"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                START GAME
              </Button>
              {readiness.reason && (
                <p className="mt-2.5 text-center text-xs text-ink-dim">
                  {readiness.reason}
                </p>
              )}
            </>
          ) : (
            <div className="rounded-xl border border-white/10 bg-void px-4 py-3 text-center text-xs text-ink-muted">
              Waiting for{' '}
              <span className="font-semibold text-ink">
                {host?.displayName ?? 'the host'}
              </span>{' '}
              to start the round.
            </div>
          )}
        </div>

        {/* Leave Room destructive action */}
        <div className="mt-4">
          <Button
            variant="danger"
            size="md"
            onClick={onRequestLeave}
            className="w-full font-display tracking-wide"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            LEAVE ROOM
          </Button>
        </div>
      </div>

      {/* Clearly labeled single-tab demo testing controls */}
      {showDemoTools && (
        <div className="rounded-2xl border border-purple-electric/25 bg-purple-electric/6 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-[11px] font-bold tracking-wider text-purple-soft uppercase">
            Local Demo Tools
          </span>
          <span className="text-[11px] text-ink-dim">Single tab</span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-ink-muted">
          Add mock players or switch your active view to test ready checks, host-only
          controls, and player removal.
        </p>

        <div className="mt-3 flex flex-col gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onAddDemoPlayer}
            disabled={room.players.length >= room.maxPlayers}
            className="w-full"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Mock Player
          </Button>

          <Link
            to={`${ROUTES.JOIN}?code=${encodeURIComponent(room.code)}`}
            className={buttonClassName({
              variant: 'ghost',
              size: 'sm',
              className: 'w-full text-purple-soft hover:text-purple-bright',
            })}
          >
            Open Join Form (?code={room.code})
          </Link>
        </div>

        {room.players.length > 1 && (
          <div className="mt-3 border-t border-white/10 pt-3">
            <label
              htmlFor="demo-viewer-select"
              className="mb-1.5 block text-[11px] font-medium text-ink-muted"
            >
              Viewing lobby as
            </label>
            <select
              id="demo-viewer-select"
              value={currentPlayerId ?? ''}
              onChange={(event) => onSwitchViewer(event.target.value)}
              className="h-9 w-full rounded-lg border border-white/15 bg-void px-3 text-xs font-medium text-ink focus:border-lime-neon focus:outline-none"
            >
              {room.players.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.displayName} {player.isHost ? '(Host)' : '(Player)'}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      )}
    </aside>
  );
}
