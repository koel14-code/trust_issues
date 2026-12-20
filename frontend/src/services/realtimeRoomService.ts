import { isSupabaseConfigured, supabaseClient } from './supabaseClient';
import type { GamePhaseId } from '../types/game';

export type RealtimeConnectionStatus =
  | 'offline'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export type PublicRoomBroadcastEvent =
  | { type: 'room_updated'; reason: string }
  | { type: 'phase_changed'; phase: GamePhaseId; roundNumber: number; startedAt: string; phaseEndsAt: string }
  | { type: 'alibi_count_updated'; alibiCount: number; totalPlayers: number }
  | { type: 'vote_count_updated'; voteCount: number; totalPlayers: number }
  | { type: 'results_revealed'; roundNumber: number };

interface SubscriptionCallbacks {
  roomCode: string;
  playerId: string | null;
  displayName?: string;
  onStatusChange: (status: RealtimeConnectionStatus) => void;
  onPresenceChange: (onlinePlayerIds: string[]) => void;
  onPublicEvent: (event: PublicRoomBroadcastEvent) => void;
}

/**
 * Subscribes to a Supabase Realtime room channel for:
 * 1. Presence — live online player IDs (ephemeral, zero DB writes).
 * 2. Public Broadcast — non-sensitive event nudges prompting HTTPS snapshot refreshes.
 *
 * Secret roles and unrevealed votes NEVER travel through this channel.
 */
export function subscribeToRoomChannel({
  roomCode,
  playerId,
  displayName,
  onStatusChange,
  onPresenceChange,
  onPublicEvent,
}: SubscriptionCallbacks): () => void {
  if (!isSupabaseConfigured || !supabaseClient) {
    onStatusChange('offline');
    return () => {};
  }

  onStatusChange('connecting');

  const channel = supabaseClient.channel(`room:${roomCode.toUpperCase()}`, {
    config: {
      presence: {
        key: playerId ?? `anon-${Date.now()}`,
      },
    },
  });

  const emitPresence = () => {
    const state = channel.presenceState();
    const onlineIds = Object.keys(state);
    onPresenceChange(onlineIds);
  };

  channel
    .on('presence', { event: 'sync' }, emitPresence)
    .on('presence', { event: 'join' }, emitPresence)
    .on('presence', { event: 'leave' }, emitPresence)
    .on('broadcast', { event: 'room_updated' }, ({ payload }) =>
      onPublicEvent(payload as PublicRoomBroadcastEvent),
    )
    .on('broadcast', { event: 'phase_changed' }, ({ payload }) =>
      onPublicEvent(payload as PublicRoomBroadcastEvent),
    )
    .on('broadcast', { event: 'alibi_count_updated' }, ({ payload }) =>
      onPublicEvent(payload as PublicRoomBroadcastEvent),
    )
    .on('broadcast', { event: 'vote_count_updated' }, ({ payload }) =>
      onPublicEvent(payload as PublicRoomBroadcastEvent),
    )
    .on('broadcast', { event: 'results_revealed' }, ({ payload }) =>
      onPublicEvent(payload as PublicRoomBroadcastEvent),
    )
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        onStatusChange('connected');
        if (playerId) {
          await channel.track({
            playerId,
            displayName: displayName ?? 'Player',
            onlineAt: new Date().toISOString(),
          });
        }
      } else if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR') {
        onStatusChange('reconnecting');
      } else if (status === 'CLOSED') {
        onStatusChange('disconnected');
      }
    });

  return () => {
    void supabaseClient?.removeChannel(channel);
  };
}

export {
  DEFAULT_HEARTBEAT_INTERVAL_MS,
  startRoomHeartbeat,
  type RoomHeartbeatOptions,
} from '../lib/heartbeat';
