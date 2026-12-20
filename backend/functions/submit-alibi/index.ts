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
import { isValidAlibi, sanitizeAlibi } from '../../shared/validation/room.ts';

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

    const body = await req.json() as { roomCode?: string; text?: string };
    const text = sanitizeAlibi(String(body.text ?? ''));
    if (!isValidAlibi(text)) {
      return errorResponse(req, 'INVALID_ALIBI', 'Alibi must be between 1 and 200 characters.');
    }

    const admin = createAdminClient();
    const auth = await authenticatePlayer(admin, token, body.roomCode);
    if (!auth.ok) {
      return errorResponse(req, auth.code, auth.message, auth.status);
    }

    const { data: session } = await admin
      .from('game_sessions')
      .select('id, started_at, status')
      .eq('room_id', auth.room.id)
      .order('round_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!session || session.status !== 'active') {
      return errorResponse(req, 'NO_ACTIVE_ROUND', 'No active round is accepting alibis.', 409);
    }

    const clock = getServerPhaseFromTimestamps(session.started_at);
    if (clock.phase !== 'alibi-submission') {
      return errorResponse(req, 'PHASE_CLOSED', 'Alibi submission window is not open.', 409);
    }

    const { error: upsertError } = await admin
      .from('alibis')
      .upsert(
        {
          game_session_id: session.id,
          player_id: auth.player.id,
          body: text,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'game_session_id,player_id' },
      );

    if (upsertError) {
      return errorResponse(req, 'DB_ERROR', upsertError.message, 500);
    }

    const { count: alibiCount } = await admin
      .from('alibis')
      .select('id', { count: 'exact', head: true })
      .eq('game_session_id', session.id);

    const { count: totalPlayers } = await admin
      .from('room_players')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', auth.room.id);

    await admin
      .from('public_game_state')
      .update({ alibi_count: alibiCount ?? 0, updated_at: new Date().toISOString() })
      .eq('game_session_id', session.id);

    await broadcastPublicEvent(admin, auth.room.code, {
      type: 'alibi_count_updated',
      alibiCount: alibiCount ?? 0,
      totalPlayers: totalPlayers ?? 0,
    });

    return jsonResponse(req, { ok: true, data: { text, alibiCount: alibiCount ?? 0 } });
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
