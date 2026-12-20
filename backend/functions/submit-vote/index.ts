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

    const body = await req.json() as { roomCode?: string; targetPlayerId?: string };
    const targetPlayerId = String(body.targetPlayerId ?? '');
    if (!targetPlayerId) {
      return errorResponse(req, 'INVALID_TARGET', 'Target suspect ID is required.');
    }

    const admin = createAdminClient();
    const auth = await authenticatePlayer(admin, token, body.roomCode);
    if (!auth.ok) {
      return errorResponse(req, auth.code, auth.message, auth.status);
    }

    if (targetPlayerId === auth.player.id) {
      return errorResponse(req, 'SELF_VOTE', 'You cannot vote for yourself.', 400);
    }

    const { data: target } = await admin
      .from('room_players')
      .select('id')
      .eq('room_id', auth.room.id)
      .eq('id', targetPlayerId)
      .maybeSingle();

    if (!target) {
      return errorResponse(req, 'INVALID_TARGET', 'Selected suspect is not in this room.', 404);
    }

    const { data: session } = await admin
      .from('game_sessions')
      .select('id, started_at, status')
      .eq('room_id', auth.room.id)
      .order('round_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!session || session.status !== 'active') {
      return errorResponse(req, 'NO_ACTIVE_ROUND', 'No active round is accepting votes.', 409);
    }

    const clock = getServerPhaseFromTimestamps(session.started_at);
    if (clock.phase !== 'voting') {
      return errorResponse(req, 'PHASE_CLOSED', 'Voting deadline has passed or voting has not started.', 409);
    }

    const { error: upsertError } = await admin
      .from('votes')
      .upsert(
        {
          game_session_id: session.id,
          voter_id: auth.player.id,
          target_player_id: targetPlayerId,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: 'game_session_id,voter_id' },
      );

    if (upsertError) {
      return errorResponse(req, 'DB_ERROR', upsertError.message, 500);
    }

    const { count: voteCount } = await admin
      .from('votes')
      .select('id', { count: 'exact', head: true })
      .eq('game_session_id', session.id);

    const { count: totalPlayers } = await admin
      .from('room_players')
      .select('id', { count: 'exact', head: true })
      .eq('room_id', auth.room.id);

    await admin
      .from('public_game_state')
      .update({ vote_count: voteCount ?? 0, updated_at: new Date().toISOString() })
      .eq('game_session_id', session.id);

    // Broadcast COUNT ONLY — never expose individual vote targets before final reveal!
    await broadcastPublicEvent(admin, auth.room.code, {
      type: 'vote_count_updated',
      voteCount: voteCount ?? 0,
      totalPlayers: totalPlayers ?? 0,
    });

    return jsonResponse(req, { ok: true, data: { targetPlayerId, voteCount: voteCount ?? 0 } });
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
