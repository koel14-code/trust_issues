import type { RevealResultsResponse } from '../_shared_domain/types/game.ts';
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
import {
  buildPublicRoomSnapshot,
  countRoundParticipants,
  countRoundVotes,
  finalizeRoundIfNeeded,
  syncAndAdvanceRoomPhase,
} from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);
    const body = await parseJsonBody(req);
    const sessionToken = readSessionToken(req, body);

    const supabase = getSupabaseAdminClient();
    const { room: initialRoom } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    const room = await syncAndAdvanceRoomPhase(supabase, initialRoom);

    if (!room.current_round_id) {
      throw new HttpError(409, 'INVALID_STATE', 'This room has no round to reveal.');
    }

    if (room.status === 'in-round') {
      const [voteCount, totalPlayers] = await Promise.all([
        countRoundVotes(supabase, room.current_round_id),
        countRoundParticipants(supabase, room.current_round_id),
      ]);

      const votingDeadlineMs =
        room.current_phase === 'voting' && room.phase_ends_at
          ? new Date(room.phase_ends_at).getTime()
          : Number.POSITIVE_INFINITY;
      const votingExpired = Date.now() >= votingDeadlineMs;
      const everyoneVoted = totalPlayers > 0 && voteCount >= totalPlayers;

      if (room.current_phase !== 'final-reveal' && !votingExpired && !everyoneVoted) {
        throw new HttpError(
          409,
          'WRONG_PHASE',
          'Results cannot be revealed until voting closes or every player has voted.',
        );
      }
    }

    const { room: finalizedRoom, results } = await finalizeRoundIfNeeded(supabase, room);
    const snapshot = await buildPublicRoomSnapshot(supabase, finalizedRoom);

    const response: RevealResultsResponse = {
      results,
      snapshot,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
