import type { GetRoomStateResponse } from '../_shared_domain/types/game.ts';
import { authenticatePlayer } from '../_shared/auth.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
  parseJsonBody,
  readSessionToken,
} from '../_shared/http.ts';
import {
  buildPrivatePlayerState,
  buildPublicRoomSnapshot,
  syncAndAdvanceRoomPhase,
} from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

/**
 * Authenticated snapshot endpoint for:
 * 1. Secret role & Detective clue delivery (never sent over public Broadcast!).
 * 2. Reconnecting / refreshing players mid-round.
 * 3. Driving stateless server-authoritative phase transitions.
 */
Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);
    const body = await parseJsonBody(req);
    const sessionToken = readSessionToken(req, body);

    const supabase = getSupabaseAdminClient();
    const { room: initialRoom, player } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    const room = await syncAndAdvanceRoomPhase(supabase, initialRoom);
    const [snapshot, privateBundle] = await Promise.all([
      buildPublicRoomSnapshot(supabase, room),
      buildPrivatePlayerState(supabase, room, player),
    ]);

    const response: GetRoomStateResponse = {
      snapshot,
      privateState: privateBundle.privateState,
      hasSubmittedAlibi: privateBundle.hasSubmittedAlibi,
      myVoteTargetId: privateBundle.myVoteTargetId,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
