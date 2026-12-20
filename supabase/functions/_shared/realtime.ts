import type {
  RealtimeBroadcastEventMap,
  RealtimeEventName,
} from '../_shared_domain/types/game.ts';

/**
 * Publishes a PUBLIC, non-sensitive Broadcast event to `room:<ROOM_CODE>` via
 * Supabase Realtime's HTTP Broadcast endpoint (no hanging WebSocket connections
 * inside stateless Edge Functions).
 *
 * SECURITY INVARIANT: Never pass roles, Detective clues (before final-reveal),
 * session tokens, or unrevealed votes into this helper.
 */
export async function broadcastPublicRoomEvent<K extends RealtimeEventName>(
  roomCode: string,
  event: K,
  payload: RealtimeBroadcastEventMap[K],
): Promise<void> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    console.warn('[trust-issues] skipping broadcast — missing Supabase env vars.');
    return;
  }

  const topic = `room:${roomCode.toUpperCase()}`;
  const url = `${supabaseUrl.replace(/\/$/, '')}/realtime/v1/api/broadcast`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        messages: [
          {
            topic,
            event,
            payload,
          },
        ],
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => '');
      console.error(
        `[trust-issues] Realtime broadcast failed (${response.status}) for ${topic}:${event}`,
        details,
      );
    }
  } catch (err) {
    console.error(`[trust-issues] Realtime broadcast exception for ${topic}:${event}`, err);
  }
}
