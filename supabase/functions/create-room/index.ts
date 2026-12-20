import type { CreateRoomResponse } from '../_shared_domain/types/game.ts';
import {
  ROOM_TTL_WAITING_MS,
  validateDisplayName,
} from '../_shared_domain/validation/room.ts';
import { generateRoomCode, generateSessionToken, sha256Hex } from '../_shared/crypto.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  HttpError,
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
  parseJsonBody,
} from '../_shared/http.ts';
import {
  buildPublicRoomSnapshot,
  lazyCleanupExpiredRooms,
} from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';
import type { AuthenticatedRoom } from '../_shared/auth.ts';

const MAX_CODE_GENERATION_ATTEMPTS = 8;

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);
    const body = await parseJsonBody(req);
    const nameCheck = validateDisplayName(body.displayName);
    if (!nameCheck.ok) {
      throw new HttpError(400, 'INVALID_NAME', nameCheck.message);
    }

    const supabase = getSupabaseAdminClient();
    await lazyCleanupExpiredRooms(supabase);

    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + ROOM_TTL_WAITING_MS).toISOString();

    // Generate a unique room code with collision retry.
    let createdRoom: AuthenticatedRoom | null = null;
    for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt += 1) {
      const code = generateRoomCode();
      const { data, error } = await supabase
        .from('rooms')
        .insert({
          code,
          status: 'waiting',
          round_number: 0,
          created_at: nowIso,
          last_activity_at: nowIso,
          expires_at: expiresAtIso,
        })
        .select('*')
        .single();

      if (!error && data) {
        createdRoom = data as AuthenticatedRoom;
        break;
      }

      // Postgres unique violation (`23505`) => retry with a fresh code.
      if (error?.code !== '23505') {
        console.error('[trust-issues] create-room insert room error:', error);
        throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to create room.');
      }
    }

    if (!createdRoom) {
      throw new HttpError(500, 'INTERNAL_ERROR', 'Could not allocate a unique room code.');
    }

    const sessionToken = generateSessionToken();
    const sessionTokenHash = await sha256Hex(sessionToken);

    const { data: hostPlayer, error: playerErr } = await supabase
      .from('room_players')
      .insert({
        room_id: createdRoom.id,
        display_name: nameCheck.value,
        is_host: true,
        is_connected: true,
        session_token_hash: sessionTokenHash,
        joined_at: nowIso,
        last_seen_at: nowIso,
      })
      .select('id')
      .single();

    if (playerErr || !hostPlayer) {
      await supabase.from('rooms').delete().eq('id', createdRoom.id);
      console.error('[trust-issues] create-room insert host error:', playerErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to create host player.');
    }

    const hostPlayerId = hostPlayer.id as string;

    const { error: hostLinkErr } = await supabase
      .from('rooms')
      .update({ host_player_id: hostPlayerId })
      .eq('id', createdRoom.id);

    if (hostLinkErr) {
      await supabase.from('rooms').delete().eq('id', createdRoom.id);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to assign room host.');
    }

    createdRoom.host_player_id = hostPlayerId;
    const snapshot = await buildPublicRoomSnapshot(supabase, createdRoom);

    const response: CreateRoomResponse = {
      roomId: createdRoom.id,
      roomCode: createdRoom.code,
      playerId: hostPlayerId,
      sessionToken,
      snapshot,
    };

    return jsonSuccess(req, response, 201);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
