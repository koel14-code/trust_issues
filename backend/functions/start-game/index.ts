import {
  authenticatePlayer,
  createAdminClient,
  errorResponse,
  extractPlayerToken,
  handleCors,
  jsonResponse,
} from '../../shared/supabase/admin.ts';
import { broadcastPublicEvent } from '../../shared/realtime/broadcast.ts';

Deno.serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;
  if (req.method !== 'POST') {
    return errorResponse(req, 'METHOD_NOT_ALLOWED', 'Only POST requests are allowed.', 405);
  }

  try {
    const token = extractPlayerToken(req);
    if (!token) {
      return errorResponse(req, 'UNAUTHORIZED', 'Missing x-player-token header.', 401);
    }

    const body = await req.json() as { roomCode?: string };
    const admin = createAdminClient();
    const auth = await authenticatePlayer(admin, token, body.roomCode);
    if (!auth.ok) {
      return errorResponse(req, auth.code, auth.message, auth.status);
    }

    const { data, error } = await admin.rpc('start_game_atomic', {
      p_room_id: auth.room.id,
      p_actor_id: auth.player.id,
    });

    if (error) {
      const code = error.message || 'START_FAILED';
      const status =
        code === 'NOT_HOST'
          ? 403
          : code === 'NOT_ENOUGH_PLAYERS' || code === 'PLAYERS_NOT_READY'
            ? 409
            : 400;
      return errorResponse(req, code, `Cannot start game: ${code}.`, status);
    }

    // Broadcast ONLY phase metadata — NEVER secret roles or clues!
    await broadcastPublicEvent(admin, auth.room.code, {
      type: 'phase_changed',
      phase: 'role-reveal',
      roundNumber: data.round_number,
      startedAt: data.started_at,
      phaseEndsAt: data.phase_ends_at,
    });

    return jsonResponse(req, { ok: true, data });
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
