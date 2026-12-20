import {
  createAdminClient,
  errorResponse,
  generateSessionToken,
  handleCors,
  hashSessionToken,
  jsonResponse,
} from '../../shared/supabase/admin.ts';
import {
  generateServerRoomCode,
  SERVER_MAX_MAX_PLAYERS,
  SERVER_MIN_MAX_PLAYERS,
} from '../../shared/game-engine/serverEngine.ts';
import { isValidDisplayName, sanitizeDisplayName } from '../../shared/validation/room.ts';

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== 'POST') {
    return errorResponse(req, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', 405);
  }

  try {
    const body = await req.json() as { displayName?: string; maxPlayers?: number };
    const displayName = sanitizeDisplayName(String(body.displayName ?? ''));
    const maxPlayers = Number(body.maxPlayers ?? 6);

    if (!isValidDisplayName(displayName)) {
      return errorResponse(req, 'INVALID_NAME', 'Display name must be 2 to 16 characters.');
    }
    if (
      !Number.isInteger(maxPlayers) ||
      maxPlayers < SERVER_MIN_MAX_PLAYERS ||
      maxPlayers > SERVER_MAX_MAX_PLAYERS
    ) {
      return errorResponse(
        req,
        'INVALID_MAX_PLAYERS',
        `Max players must be a whole number between ${SERVER_MIN_MAX_PLAYERS} and ${SERVER_MAX_MAX_PLAYERS}.`,
      );
    }

    const admin = createAdminClient();
    await admin.rpc('purge_expired_rooms');

    const { data: existingRooms } = await admin.from('rooms').select('code');
    const code = generateServerRoomCode((existingRooms ?? []).map((r) => r.code));
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const { data: room, error: roomError } = await admin
      .from('rooms')
      .insert({
        code,
        mode: 'WHO DID IT?',
        status: 'waiting',
        max_players: maxPlayers,
        expires_at: expiresAt,
      })
      .select('id, code, mode, status, max_players, created_at, expires_at')
      .single();

    if (roomError || !room) {
      return errorResponse(req, 'DB_ERROR', roomError?.message ?? 'Failed to create room.', 500);
    }

    const rawToken = generateSessionToken();
    const tokenHash = await hashSessionToken(rawToken);

    const { data: player, error: playerError } = await admin
      .from('room_players')
      .insert({
        room_id: room.id,
        display_name: displayName,
        is_host: true,
        is_ready: false,
        avatar_variant: 0,
        session_token_hash: tokenHash,
      })
      .select('id, display_name, is_host, is_ready, avatar_variant, joined_at')
      .single();

    if (playerError || !player) {
      await admin.from('rooms').delete().eq('id', room.id);
      return errorResponse(req, 'DB_ERROR', playerError?.message ?? 'Failed to create host player.', 500);
    }

    await admin
      .from('rooms')
      .update({ host_player_id: player.id })
      .eq('id', room.id);

    const mappedPlayer = {
      id: player.id,
      displayName: player.display_name,
      isHost: player.is_host,
      isReady: player.is_ready,
      avatarVariant: player.avatar_variant,
      joinedAt: player.joined_at,
    };

    return jsonResponse(req, {
      ok: true,
      data: {
        sessionToken: rawToken,
        room: {
          code: room.code,
          mode: room.mode,
          status: room.status,
          hostId: player.id,
          maxPlayers: room.max_players,
          createdAt: room.created_at,
          expiresAt: room.expires_at,
          players: [mappedPlayer],
        },
        player: mappedPlayer,
      },
    }, 201);
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
