import { isWithinDeadline } from '../_shared_domain/game-engine/phases.ts';
import type { RoundResults, SubmitVoteResponse } from '../_shared_domain/types/game.ts';
import {
  PHASE_DEADLINE_GRACE_MS,
  isValidUuid,
} from '../_shared_domain/validation/room.ts';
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
import { broadcastPublicRoomEvent } from '../_shared/realtime.ts';
import {
  countRoundParticipants,
  countRoundVotes,
  finalizeRoundIfNeeded,
  isPlayerRoundParticipant,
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

    const targetPlayerId = body.targetPlayerId;
    if (!isValidUuid(targetPlayerId)) {
      throw new HttpError(400, 'INVALID_TARGET', 'A valid suspect playerId is required.');
    }

    const supabase = getSupabaseAdminClient();
    const { room: initialRoom, player } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    const room = await syncAndAdvanceRoomPhase(supabase, initialRoom);

    if (room.status !== 'in-round' || !room.current_round_id) {
      throw new HttpError(409, 'INVALID_STATE', 'No active round is accepting votes.');
    }

    if (room.current_phase !== 'voting') {
      throw new HttpError(
        409,
        'WRONG_PHASE',
        `Votes can only be cast during the voting phase (current: ${room.current_phase}).`,
      );
    }

    const nowMs = Date.now();
    const deadlineMs = room.phase_ends_at ? new Date(room.phase_ends_at).getTime() : 0;
    if (!isWithinDeadline(deadlineMs, nowMs, PHASE_DEADLINE_GRACE_MS)) {
      throw new HttpError(409, 'DEADLINE_PASSED', 'The voting deadline has passed.');
    }

    if (targetPlayerId === player.id) {
      throw new HttpError(
        400,
        'SELF_VOTE_NOT_ALLOWED',
        'You cannot vote for yourself.',
      );
    }

    const [voterValid, targetValid] = await Promise.all([
      isPlayerRoundParticipant(supabase, room.current_round_id, player.id),
      isPlayerRoundParticipant(supabase, room.current_round_id, targetPlayerId),
    ]);

    if (!voterValid) {
      throw new HttpError(403, 'FORBIDDEN', 'You are not a participant in this round.');
    }
    if (!targetValid) {
      throw new HttpError(400, 'INVALID_TARGET', 'Selected suspect is not in this round.');
    }

    const submittedAt = new Date(nowMs).toISOString();
    const { error: insertErr } = await supabase.from('round_votes').insert({
      round_id: room.current_round_id,
      voter_id: player.id,
      target_player_id: targetPlayerId,
      submitted_at: submittedAt,
    });

    if (insertErr) {
      if (insertErr.code === '23505') {
        throw new HttpError(
          409,
          'DUPLICATE_VOTE',
          'You have already cast your vote for this round.',
        );
      }
      if (insertErr.code === '23514') {
        throw new HttpError(400, 'SELF_VOTE_NOT_ALLOWED', 'You cannot vote for yourself.');
      }
      console.error('[trust-issues] submit-vote insert error:', insertErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to record vote.');
    }

    await supabase
      .from('rooms')
      .update({ last_activity_at: submittedAt })
      .eq('id', room.id);

    const [voteCount, totalPlayers] = await Promise.all([
      countRoundVotes(supabase, room.current_round_id),
      countRoundParticipants(supabase, room.current_round_id),
    ]);

    // Broadcast vote COUNT only — never leak who voted for whom before reveal.
    await broadcastPublicRoomEvent(room.code, 'vote_count_updated', {
      roomCode: room.code,
      roundId: room.current_round_id,
      voteCount,
      totalPlayers,
      serverTime: submittedAt,
    });

    let roundFinalized = false;
    let results: RoundResults | null = null;
    if (totalPlayers > 0 && voteCount >= totalPlayers) {
      const finalized = await finalizeRoundIfNeeded(supabase, room);
      roundFinalized = true;
      results = finalized.results;
    }

    const response: SubmitVoteResponse = {
      submittedAt,
      voteCount,
      totalPlayers,
      roundFinalized,
      results,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
