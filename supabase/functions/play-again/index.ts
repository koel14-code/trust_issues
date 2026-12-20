import type { PlayAgainResponse } from '../_shared_domain/types/game.ts';
import { ROOM_TTL_WAITING_MS } from '../_shared_domain/validation/room.ts';
import { authenticatePlayer } from '../_shared/auth.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  HttpError,
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
  parseJsonBody,
  readSessionToken,
} from '../_shared/http.ts';
import { broadcastPublicRoomEvent } from '../_shared/realtime.ts';
import { buildPublicRoomSnapshot } from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);
    const body = await parseJsonBody(req);
    const sessionToken = readSessionToken(req, body);

    const supabase = getSupabaseAdminClient();
    const { room, player } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    if (!player.is_host || room.host_player_id !== player.id) {
      throw new HttpError(403, 'NOT_HOST', 'Only the room host can reset the lobby.');
    }

    if (room.status !== 'finished') {
      throw new HttpError(
        409,
        'INVALID_STATE',
        'You can return to the lobby only after the current round finishes.',
      );
    }

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + ROOM_TTL_WAITING_MS).toISOString();

    const patch = {
      status: 'waiting' as const,
      current_round_id: null,
      current_phase: null,
      round_started_at: null,
      phase_ends_at: null,
      last_activity_at: nowIso,
      expires_at: expiresAtIso,
    };

    const { error } = await supabase.from('rooms').update(patch).eq('id', room.id);
    if (error) {
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to reset room to lobby.');
    }

    const nextRoom = { ...room, ...patch };
    const snapshot = await buildPublicRoomSnapshot(supabase, nextRoom);

    await broadcastPublicRoomEvent(room.code, 'room_reset', {
      roomCode: room.code,
      status: 'waiting',
      serverTime: nowIso,
    });

    const response: PlayAgainResponse = { snapshot };
    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
