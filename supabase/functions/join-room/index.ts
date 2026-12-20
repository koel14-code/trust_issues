import type { JoinRoomResponse, PublicPlayerView } from '../_shared_domain/types/game.ts';
import {
  MAX_PLAYERS,
  ROOM_TTL_WAITING_MS,
  validateDisplayName,
} from '../_shared_domain/validation/room.ts';
import { findActiveRoomByCode } from '../_shared/auth.ts';
import { generateSessionToken, sha256Hex } from '../_shared/crypto.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  HttpError,
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
  parseJsonBody,
} from '../_shared/http.ts';
import { broadcastPublicRoomEvent } from '../_shared/realtime.ts';
import {
  buildPublicRoomSnapshot,
  lazyCleanupExpiredRooms,
} from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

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

    const room = await findActiveRoomByCode(supabase, body.roomCode);

    if (room.status !== 'waiting') {
      throw new HttpError(
        409,
        'GAME_ALREADY_STARTED',
        'This room is already in a round or closed. Wait for the next lobby reset.',
      );
    }

    const { count: existingCount, error: countErr } = await supabase
      .from('room_players')
      .select('*', { count: 'exact', head: true })
      .eq('room_id', room.id);

    if (countErr) {
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to verify room capacity.');
    }

    if ((existingCount ?? 0) >= MAX_PLAYERS) {
      throw new HttpError(
        409,
        'ROOM_FULL',
        `Room ${room.code} is full (${MAX_PLAYERS} players max).`,
      );
    }

    const sessionToken = generateSessionToken();
    const sessionTokenHash = await sha256Hex(sessionToken);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const expiresAtIso = new Date(nowMs + ROOM_TTL_WAITING_MS).toISOString();

    const { data: insertedPlayer, error: insertErr } = await supabase
      .from('room_players')
      .insert({
        room_id: room.id,
        display_name: nameCheck.value,
        is_host: false,
        is_connected: true,
        session_token_hash: sessionTokenHash,
        joined_at: nowIso,
        last_seen_at: nowIso,
      })
      .select('id, display_name, is_host, is_connected, joined_at')
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        throw new HttpError(
          409,
          'NAME_TAKEN',
          `The name "${nameCheck.value}" is already taken in this room.`,
        );
      }
      console.error('[trust-issues] join-room insert error:', insertErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to join room.');
    }

    await supabase
      .from('rooms')
      .update({ last_activity_at: nowIso, expires_at: expiresAtIso })
      .eq('id', room.id);

    room.last_activity_at = nowIso;
    room.expires_at = expiresAtIso;

    const publicPlayer: PublicPlayerView = {
      id: insertedPlayer.id as string,
      displayName: insertedPlayer.display_name as string,
      isHost: Boolean(insertedPlayer.is_host),
      isConnected: Boolean(insertedPlayer.is_connected),
      joinedAt: insertedPlayer.joined_at as string,
    };

    const snapshot = await buildPublicRoomSnapshot(supabase, room);

    await broadcastPublicRoomEvent(room.code, 'player_joined', {
      roomCode: room.code,
      player: publicPlayer,
      playerCount: snapshot.players.length,
      serverTime: nowIso,
    });

    const response: JoinRoomResponse = {
      roomId: room.id,
      roomCode: room.code,
      playerId: publicPlayer.id,
      sessionToken,
      snapshot,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
