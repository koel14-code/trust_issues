import { motion, useReducedMotion } from 'framer-motion';
import { Check, Clock, Crown, UserMinus } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { SuspectAvatar } from '../players/SuspectAvatar';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';
import type { MockRoomPlayer } from '../../types/room';

interface LobbyPlayerCardProps {
  player: MockRoomPlayer;
  slotNumber: number;
  accent: 'lime' | 'purple' | 'red';
  isCurrentPlayer: boolean;
  isOnline?: boolean;
  canRemove: boolean;
  onToggleReady: () => void;
  onRequestRemove: () => void;
}

export function LobbyPlayerCard({
  player,
  slotNumber,
  accent,
  isCurrentPlayer,
  isOnline,
  canRemove,
  onToggleReady,
  onRequestRemove,
}: LobbyPlayerCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const suspectIndex = String(slotNumber).padStart(2, '0');

  return (
    <motion.li
      layout="position"
      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: shouldReduceMotion ? 0.14 : 0.26, ease: EASE_OUT_EXPO }}
      className={cn(
        'group relative flex flex-col justify-between gap-4 overflow-hidden rounded-[4px] border bg-surface/95 p-4 transition-colors',
        isOnline === false
          ? 'border-red-alert/40 bg-surface/55 opacity-65'
          : player.isHost
            ? 'border-white/18 border-l-2 border-l-red-alert hover:border-white/32'
            : player.isReady
              ? 'border-white/16 border-t-2 border-t-lime-neon/75 hover:border-white/30'
              : 'border-white/10 hover:border-white/24',
      )}
    >
      {/* Top suspect case-file index + remove action */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <SuspectAvatar
            variant={player.avatarVariant}
            accent={player.isHost ? 'red' : player.isReady ? 'lime' : accent}
            selected={isCurrentPlayer || player.isHost || player.isReady}
            className="h-13 w-13 shrink-0"
          />

          <div className="min-w-0">
            <span className="block font-display text-[10px] font-semibold tracking-[0.14em] text-ink-dim uppercase tabular-nums">
              Suspect {suspectIndex}
            </span>
            <p className="mt-0.5 truncate font-display text-base font-bold tracking-tight text-ink">
              {player.displayName}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {player.isHost && (
                <Badge tone="red" className="px-2 py-0.5 text-[10px]">
                  <Crown className="h-3 w-3" aria-hidden="true" />
                  Host
                </Badge>
              )}
              {isCurrentPlayer && (
                <Badge tone="neutral" className="px-2 py-0.5 text-[10px] text-ink">
                  You
                </Badge>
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
            className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-white/12 text-ink-dim hover:border-red-alert/65 hover:bg-red-alert/12 hover:text-red-soft cursor-pointer"
          >
            <UserMinus className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Clear READY / NOT READY status footer */}
      <div className="flex items-center justify-between gap-2 border-t border-white/8 pt-3">
        <span
          className={cn(
            'inline-flex items-center gap-2 font-display text-[11px] font-bold tracking-[0.12em] uppercase',
            player.isReady ? 'text-lime-neon' : 'text-ink-dim',
          )}
        >
          <span
            className={cn(
              'h-2 w-2 rounded-full',
              player.isReady ? 'bg-lime-neon shadow-[0_0_8px_rgba(200,255,0,0.65)]' : 'bg-white/25',
            )}
            aria-hidden="true"
          />
          {player.isReady ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Ready
            </>
          ) : (
            <>
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Not Ready
            </>
          )}
        </span>

        {isCurrentPlayer && (
          <button
            type="button"
            onClick={onToggleReady}
            aria-pressed={player.isReady}
            className={cn(
              'pressable min-h-[42px] rounded-[3px] border px-4 py-2 font-display text-xs font-bold tracking-[0.08em] uppercase cursor-pointer',
              player.isReady
                ? 'border-white/18 bg-void-soft text-ink-muted hover:border-white/40 hover:text-ink'
                : 'border-lime-neon bg-lime-neon text-void hover:bg-lime-hover',
            )}
          >
            {player.isReady ? 'Cancel' : 'Ready Up'}
          </button>
        )}
      </div>
    </motion.li>
  );
}
