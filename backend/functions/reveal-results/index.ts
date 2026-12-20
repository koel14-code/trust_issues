import {
  authenticatePlayer,
  createAdminClient,
  errorResponse,
  extractPlayerToken,
  handleCors,
  jsonResponse,
} from '../../shared/supabase/admin.ts';
import { broadcastPublicEvent } from '../../shared/realtime/broadcast.ts';
import { getServerPhaseFromTimestamps } from '../../shared/game-engine/serverEngine.ts';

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

    const { data: session } = await admin
      .from('game_sessions')
      .select('id, round_number, started_at, status')
      .eq('room_id', auth.room.id)
      .order('round_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!session) {
      return errorResponse(req, 'SESSION_NOT_FOUND', 'No game session found for this room.', 404);
    }

    const clock = getServerPhaseFromTimestamps(session.started_at);
    if (session.status === 'active' && clock.phase !== 'final-reveal') {
      return errorResponse(req, 'TOO_EARLY', 'Results cannot be revealed before voting closes.', 409);
    }

    const { data, error } = await admin.rpc('finalize_round_atomic', {
      p_session_id: session.id,
    });

    if (error) {
      return errorResponse(req, 'DB_ERROR', error.message, 500);
    }

    if (!data?.already_finished) {
      await broadcastPublicEvent(admin, auth.room.code, {
        type: 'results_revealed',
        roundNumber: session.round_number,
      });
    }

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
