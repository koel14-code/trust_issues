import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import type { GamePhaseId } from '../types/game.ts';

/**
 * Strictly typed PUBLIC Broadcast events for Supabase Realtime room channels.
 *
 * SECURITY INVARIANT:
 * Secret roles, Detective private clues, and unrevealed individual vote targets
 * MUST NEVER be added to this union or broadcast over a public room channel.
 */
export type PublicBroadcastEvent =
  | { type: 'room_updated'; reason: 'player_joined' | 'player_left' | 'player_removed' | 'ready_changed' | 'capacity_changed' }
  | { type: 'phase_changed'; phase: GamePhaseId; roundNumber: number; startedAt: string; phaseEndsAt: string }
  | { type: 'alibi_count_updated'; alibiCount: number; totalPlayers: number }
  | { type: 'vote_count_updated'; voteCount: number; totalPlayers: number }
  | { type: 'results_revealed'; roundNumber: number };

export function getRoomChannelName(roomCode: string): string {
  return `room:${roomCode.toUpperCase()}`;
}

export async function broadcastPublicEvent(
  admin: SupabaseClient,
  roomCode: string,
  event: PublicBroadcastEvent,
): Promise<void> {
  const channel = admin.channel(getRoomChannelName(roomCode));

  try {
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(resolve, 1500);
      channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          clearTimeout(timeout);
          resolve();
        }
      });
    });

    await channel.send({
      type: 'broadcast',
      event: event.type,
      payload: event,
    });
  } finally {
    await admin.removeChannel(channel);
  }
}
