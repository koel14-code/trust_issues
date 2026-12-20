import { motion } from 'framer-motion';
import { Check, Clock, Crown, UserMinus } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { SuspectAvatar } from '../players/SuspectAvatar';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';
import type { MockRoomPlayer } from '../../types/room';

interface LobbyPlayerCardProps {
  player: MockRoomPlayer;
  accent: 'lime' | 'purple' | 'red';
  isCurrentPlayer: boolean;
  isOnline?: boolean;
  canRemove: boolean;
  onToggleReady: () => void;
  onRequestRemove: () => void;
}

export function LobbyPlayerCard({
  player,
  accent,
  isCurrentPlayer,
  isOnline,
  canRemove,
  onToggleReady,
  onRequestRemove,
}: LobbyPlayerCardProps) {
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
      className={cn(
        'group relative flex flex-col justify-between gap-4 rounded-xl border p-4 transition-colors',
        isOnline === false
          ? 'border-red-alert/35 bg-surface/60 opacity-75'
          : player.isHost
            ? 'border-lime-neon/40 bg-surface shadow-[0_0_24px_rgba(200,255,0,0.06)] hover:border-lime-neon/65'
            : isCurrentPlayer
              ? 'border-purple-electric/45 bg-surface hover:border-purple-electric/70'
              : 'border-white/10 bg-surface/90 hover:border-white/25',
      )}
    >
      {/* Subtle top-left corner tick for investigation dossier feel */}
      <span
        className={cn(
          'pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l border-t',
          player.isHost ? 'border-lime-neon/70' : 'border-white/20',
        )}
        aria-hidden="true"
      />

      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <SuspectAvatar
            variant={player.avatarVariant}
            accent={player.isHost ? 'lime' : accent}
            selected={isCurrentPlayer || player.isHost}
            className="h-12 w-12"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-base font-bold tracking-tight text-ink">
              {player.displayName}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              {player.isHost && (
                <Badge tone="lime" className="px-2 py-0.5 text-[10px]">
                  <Crown className="h-3 w-3" aria-hidden="true" />
                  Host
                </Badge>
              )}
              {isCurrentPlayer && (
                <Badge tone="purple" className="px-2 py-0.5 text-[10px]">
                  You
                </Badge>
              )}
              {!player.isHost && !isCurrentPlayer && (
                <span className="text-[11px] text-ink-dim">Suspect</span>
              )}
              {isOnline === false && (
                <Badge tone="red" className="px-2 py-0.5 text-[10px]">
                  Offline
                </Badge>
              )}
            </div>
          </div>
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={onRequestRemove}
            aria-label={`Remove ${player.displayName} from room`}
            className="pressable inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-ink-dim hover:border-red-alert/50 hover:bg-red-alert/12 hover:text-red-soft cursor-pointer"
          >
            <UserMinus className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Ready status bar / interactive toggle for current player */}
      <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
        <span
          className={cn(
            'inline-flex items-center gap-1.5 font-display text-xs font-semibold tracking-wide',
            player.isReady ? 'text-lime-neon' : 'text-ink-dim',
          )}
        >
          {player.isReady ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {player.isReady ? 'READY' : 'NOT READY'}
        </span>

        {isCurrentPlayer && (
          <button
            type="button"
            onClick={onToggleReady}
            aria-pressed={player.isReady}
            className={cn(
              'pressable rounded-lg border px-3 py-1.5 font-display text-xs font-bold tracking-wide cursor-pointer',
              player.isReady
                ? 'border-white/15 bg-void text-ink-muted hover:border-white/35 hover:text-ink'
                : 'border-lime-neon bg-lime-neon text-void hover:bg-lime-hover',
            )}
          >
            {player.isReady ? 'Cancel Ready' : 'Mark Ready'}
          </button>
        )}
      </div>
    </motion.li>
  );
}
