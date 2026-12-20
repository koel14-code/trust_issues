import type { RealtimeChannel } from '@supabase/supabase-js';
import type {
  RealtimeBroadcastEventMap,
  RealtimeEventName,
  RoomPresencePayload,
} from '../../../backend/shared/types/game.ts';
import { supabaseClient } from './supabaseClient';

export type RealtimeBroadcastHandlers = {
  [K in RealtimeEventName]?: (payload: RealtimeBroadcastEventMap[K]) => void;
};

export interface RoomRealtimeSubscriptionOptions {
  roomCode: string;
  presence: RoomPresencePayload;
  handlers: RealtimeBroadcastHandlers;
  onPresenceSync?: (onlinePlayers: RoomPresencePayload[]) => void;
  onStatusChange?: (status: 'SUBSCRIBED' | 'TIMED_OUT' | 'CLOSED' | 'CHANNEL_ERROR') => void;
}

export interface RoomRealtimeHandle {
  channel: RealtimeChannel;
  unsubscribe: () => void;
}

/**
 * Formats the canonical Supabase Realtime topic name for a room.
 */
export function getRoomChannelTopic(roomCode: string): string {
  return `room:${roomCode.toUpperCase()}`;
}

/**
 * Subscribes a player to a room's Supabase Realtime channel for:
 * - Ephemeral online Presence (roster online/offline tracking, zero DB writes)
 * - Public non-sensitive Broadcast events emitted by `backend/functions/*`
 *
 * Safe under React 19 StrictMode double-mounting and fast Lobby -> Game transitions:
 * any existing channel for the same topic is removed synchronously before attaching
 * listeners and calling `subscribe()`, preventing Supabase's
 * "cannot add callbacks after subscribe()" runtime crash.
 */
export function subscribeToRoomRealtime(
  options: RoomRealtimeSubscriptionOptions,
): RoomRealtimeHandle | null {
  if (!supabaseClient) return null;

  const client = supabaseClient;
  const topic = getRoomChannelTopic(options.roomCode);
  const fullTopic = `realtime:${topic}`;

  // Synchronously remove any lingering channel with the same topic (e.g., StrictMode
  // remount or instant route switch from /room/:code to /game/:code).
  for (const existing of client.getChannels()) {
    if (existing.topic === fullTopic || existing.topic === topic) {
      void client.removeChannel(existing);
    }
  }

  let disposed = false;

  const channel = client.channel(topic, {
    config: {
      presence: {
        key: options.presence.playerId,
      },
      broadcast: {
        self: false,
      },
    },
  });

  // Wire typed listeners for all public backend broadcast events
  const attachListener = <K extends RealtimeEventName>(eventName: K) => {
    const handler = options.handlers[eventName];
    if (!handler) return;
    channel.on(
      'broadcast',
      { event: eventName },
      (message: { payload: RealtimeBroadcastEventMap[K] }) => {
        if (!disposed) {
          handler(message.payload);
        }
      },
    );
  };

  (Object.keys(options.handlers) as RealtimeEventName[]).forEach(attachListener);

  // Wire Presence sync listener
  if (options.onPresenceSync) {
    const emitPresence = () => {
      if (disposed) return;
      const state = channel.presenceState<RoomPresencePayload>();
      const online: RoomPresencePayload[] = [];
      for (const entries of Object.values(state)) {
        if (entries.length > 0) {
          online.push(entries[0]);
        }
      }
      options.onPresenceSync?.(online);
    };

    channel.on('presence', { event: 'sync' }, emitPresence);
    channel.on('presence', { event: 'join' }, emitPresence);
    channel.on('presence', { event: 'leave' }, emitPresence);
  }

  channel.subscribe((status) => {
    if (disposed) return;
    if (status === 'SUBSCRIBED') {
      void channel.track(options.presence).catch(() => undefined);
    }
    if (
      status === 'SUBSCRIBED' ||
      status === 'TIMED_OUT' ||
      status === 'CLOSED' ||
      status === 'CHANNEL_ERROR'
    ) {
      options.onStatusChange?.(status);
    }
  });

  return {
    channel,
    unsubscribe: () => {
      disposed = true;
      void client.removeChannel(channel);
    },
  };
}
