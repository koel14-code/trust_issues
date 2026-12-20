import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Circle,
  Minus,
  Play,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { Button, buttonClassName } from '../../components/ui/Button';
import { MAX_MAX_PLAYERS, MIN_MAX_PLAYERS } from '../../lib/roomCode';
import { MIN_START_PLAYERS, getStartGameReadiness } from '../../services/mockRoomService';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { ROUTES } from '../../constants/routes';
import { cn } from '../../lib/cn';
import type { MockRoom } from '../../types/room';

interface LobbyControlsPanelProps {
  room: MockRoom;
  currentPlayerId: string | null;
  onStartGame: () => void;
  onChangeCapacity: (nextMax: number) => void;
  onAddDemoPlayer: () => void;
  onSwitchViewer: (playerId: string) => void;
  showDemoTools?: boolean;
}

export function LobbyControlsPanel({
  room,
  currentPlayerId,
  onStartGame,
  onChangeCapacity,
  onAddDemoPlayer,
  onSwitchViewer,
  showDemoTools = true,
}: LobbyControlsPanelProps) {
  const [demoOpen, setDemoOpen] = useState(false);
  const readiness = getStartGameReadiness(room, currentPlayerId);
  const host = room.players.find((player) => player.id === room.hostId);
  const minAllowedCapacity = Math.max(MIN_MAX_PLAYERS, room.players.length);
  const allReadyToStart = readiness.hasMinPlayers && readiness.allPlayersReady;

  return (
    <aside className="space-y-4">
      {/* Primary interrogation command deck */}
      <div className="rounded-[4px] border border-white/14 border-t-2 border-t-red-alert bg-surface/95 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-[11px] font-bold tracking-[0.16em] text-red-soft uppercase">
            Briefing Control
          </span>
          <span className="font-display text-[11px] font-semibold tracking-[0.08em] text-ink-dim uppercase">
            {room.mode}
          </span>
        </div>

        {/* Readiness status summary */}
        <div
          className={cn(
            'mt-4 flex items-center gap-2.5 border-l-2 bg-void-soft px-3.5 py-3',
            allReadyToStart ? 'border-l-lime-neon' : 'border-l-red-alert/75',
          )}
        >
          <span
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              allReadyToStart ? 'bg-lime-neon' : 'bg-red-alert reticle-pulse',
            )}
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-ink">
            {allReadyToStart
              ? 'All suspects cleared. Ready to begin.'
              : 'Waiting for suspects to assemble...'}
          </span>
        </div>

        {/* Compact checklist */}
        <ul className="mt-5 space-y-2.5 text-xs">
          <li className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-ink-muted">
              {readiness.hasMinPlayers ? (
                <CheckCircle2 className="h-4 w-4 text-lime-neon" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 text-ink-dim" aria-hidden="true" />
              )}
              At least {MIN_START_PLAYERS} suspects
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
              All suspects ready
            </span>
            <span className="font-display font-bold tabular-nums text-ink">
              {readiness.readyCount}/{room.players.length}
            </span>
          </li>
        </ul>

        {/* Host-only room capacity stepper */}
        {readiness.isHost && (
          <div className="mt-5 border-t border-white/10 pt-5">
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="font-display text-[11px] font-semibold tracking-[0.1em] text-ink-muted uppercase">
                Max Suspects
              </span>
              <span className="text-[11px] text-ink-dim tabular-nums">
                {minAllowedCapacity}–{MAX_MAX_PLAYERS}
              </span>
            </div>

            <div
              className="flex items-center justify-between rounded-[4px] border border-white/14 bg-void-soft p-1"
              role="group"
              aria-label="Adjust room capacity"
            >
              <button
                type="button"
                onClick={() => onChangeCapacity(room.maxPlayers - 1)}
                disabled={room.maxPlayers <= minAllowedCapacity}
                aria-label="Decrease maximum players"
                className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-white/12 bg-surface text-ink hover:border-red-alert/65 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="inline-flex items-center gap-1.5 font-noir text-3xl font-bold leading-none tabular-nums text-ink">
                <Users className="h-4 w-4 text-red-soft" aria-hidden="true" />
                {room.maxPlayers}
              </span>

              <button
                type="button"
                onClick={() => onChangeCapacity(room.maxPlayers + 1)}
                disabled={room.maxPlayers >= MAX_MAX_PLAYERS}
                aria-label="Increase maximum players"
                className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-white/12 bg-surface text-ink hover:border-red-alert/65 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Dominant START INVESTIGATION CTA */}
        <div className="mt-6 border-t border-white/10 pt-5">
          {readiness.isHost ? (
            <>
              <Button
                size="lg"
                onClick={onStartGame}
                disabled={!readiness.canStart}
                className="h-14 w-full font-noir text-2xl font-bold tracking-[0.06em] uppercase"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                Start Investigation
              </Button>

              {readiness.reason && (
                <p
                  role="status"
                  className="mt-3 flex items-start justify-center gap-1.5 text-center text-xs leading-snug text-red-soft"
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{readiness.reason}</span>
                </p>
              )}
            </>
          ) : (
            <div className="border border-white/10 bg-void-soft px-4 py-4 text-center">
              <p className="font-display text-xs font-bold tracking-[0.1em] text-ink uppercase">
                Awaiting Host
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Waiting for{' '}
                <strong className="text-ink">{host?.displayName ?? 'the host'}</strong> to
                start the investigation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Collapsed-by-default Local Demo Tools drawer */}
      {showDemoTools && (
        <div className="overflow-hidden rounded-[4px] border border-purple-electric/30 bg-purple-electric/[0.05]">
          <button
            type="button"
            onClick={() => setDemoOpen((prev) => !prev)}
            aria-expanded={demoOpen}
            className="pressable flex min-h-[46px] w-full items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer hover:bg-purple-electric/10"
          >
            <span className="font-display text-[11px] font-bold tracking-[0.12em] text-purple-soft uppercase">
              Local Demo Tools
            </span>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-purple-soft transition-transform duration-200',
                demoOpen && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>

          <AnimatePresence initial={false}>
            {demoOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className="overflow-hidden border-t border-purple-electric/20"
              >
                <div className="space-y-3 p-4">
                  <p className="text-xs leading-relaxed text-ink-muted">
                    Add mock suspects or switch viewer perspective inside this single tab.
                  </p>

                  <div className="flex flex-col gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={onAddDemoPlayer}
                      disabled={room.players.length >= room.maxPlayers}
                      className="min-h-[40px] w-full"
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Mock Player
                    </Button>

                    <Link
                      to={`${ROUTES.JOIN}?code=${encodeURIComponent(room.code)}`}
                      className={buttonClassName({
                        variant: 'ghost',
                        size: 'sm',
                        className: 'min-h-[40px] w-full text-purple-soft hover:text-purple-bright',
                      })}
                    >
                      Open Join Form (?code={room.code})
                    </Link>
                  </div>

                  {room.players.length > 1 && (
                    <div className="border-t border-white/10 pt-3">
                      <label
                        htmlFor="demo-viewer-select"
                        className="mb-1.5 block font-display text-[11px] font-semibold tracking-[0.06em] text-ink-muted uppercase"
                      >
                        Viewing lobby as
                      </label>
                      <select
                        id="demo-viewer-select"
                        value={currentPlayerId ?? ''}
                        onChange={(event) => onSwitchViewer(event.target.value)}
                        className="h-10 w-full rounded-[4px] border border-white/16 bg-void-soft px-3 text-xs font-medium text-ink focus:border-red-alert focus:outline-none"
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </aside>
  );
}
