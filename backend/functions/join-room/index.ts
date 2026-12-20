import {
  createAdminClient,
  errorResponse,
  generateSessionToken,
  handleCors,
  hashSessionToken,
  jsonResponse,
} from '../../shared/supabase/admin.ts';
import { broadcastPublicEvent } from '../../shared/realtime/broadcast.ts';
import {
  isValidDisplayName,
  isValidRoomCode,
  normalizeRoomCode,
  sanitizeDisplayName,
} from '../../shared/validation/room.ts';

function mapJoinRpcError(rawMessage: string): { status: number; code: string; message: string } {
  if (rawMessage.includes('INVALID_NAME')) {
    return { status: 400, code: 'INVALID_NAME', message: 'Display name must be 2 to 16 characters.' };
  }
  if (rawMessage.includes('INVALID_CODE')) {
    return { status: 400, code: 'INVALID_CODE', message: 'Room code must be exactly 6 letters or numbers.' };
  }
  if (rawMessage.includes('ROOM_NOT_FOUND')) {
    return { status: 404, code: 'ROOM_NOT_FOUND', message: 'Room was not found.' };
  }
  if (rawMessage.includes('ROOM_EXPIRED')) {
    return { status: 410, code: 'ROOM_EXPIRED', message: 'This room has expired.' };
  }
  if (rawMessage.includes('ROUND_IN_PROGRESS')) {
    return {
      status: 409,
      code: 'ROUND_IN_PROGRESS',
      message: 'Cannot join while a round is actively in progress.',
    };
  }
  if (rawMessage.includes('DUPLICATE_PLAYER')) {
    return {
      status: 409,
      code: 'DUPLICATE_PLAYER',
      message: 'That display name is already taken in this room. Pick a different name.',
    };
  }
  if (rawMessage.includes('ROOM_FULL')) {
    return { status: 409, code: 'ROOM_FULL', message: 'This room is already full.' };
  }
  return { status: 500, code: 'DB_ERROR', message: rawMessage || 'Could not join room.' };
}

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== 'POST') {
    return errorResponse(req, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', 405);
  }

  try {
    const body = await req.json() as { roomCode?: string; displayName?: string };
    const code = normalizeRoomCode(String(body.roomCode ?? ''));
    const displayName = sanitizeDisplayName(String(body.displayName ?? ''));

    if (!isValidDisplayName(displayName)) {
      return errorResponse(req, 'INVALID_NAME', 'Display name must be 2 to 16 characters.');
    }
    if (!isValidRoomCode(code)) {
      return errorResponse(req, 'INVALID_CODE', 'Room code must be exactly 6 letters or numbers.');
    }

    const admin = createAdminClient();
    const rawToken = generateSessionToken();
    const tokenHash = await hashSessionToken(rawToken);

    // Atomic PostgreSQL RPC: locks room row (`FOR UPDATE`), validates expiry/status/duplicate/
    // capacity, selects an available avatar variant, and inserts the player in one transaction.
    const { data, error } = await admin.rpc('join_room_atomic', {
      p_room_code: code,
      p_display_name: displayName,
      p_session_token_hash: tokenHash,
    });

    if (error || !data) {
      const mapped = mapJoinRpcError(error?.message ?? '');
      return errorResponse(req, mapped.code, mapped.message, mapped.status);
    }

    await broadcastPublicEvent(admin, code, {
      type: 'room_updated',
      reason: 'player_joined',
    });

    return jsonResponse(req, {
      ok: true,
      data: {
        sessionToken: rawToken,
        room: data.room,
        player: data.player,
      },
    });
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
