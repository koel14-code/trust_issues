import {
  getPhaseTiming,
  isWithinDeadline,
} from '../_shared_domain/game-engine/phases.ts';
import type { SubmitAlibiResponse } from '../_shared_domain/types/game.ts';
import {
  PHASE_DEADLINE_GRACE_MS,
  validateAlibi,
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
  countRoundAlibis,
  countRoundParticipants,
  forceAdvanceToPhase,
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

    const alibiCheck = validateAlibi(body.text);
    if (!alibiCheck.ok) {
      throw new HttpError(400, 'INVALID_ALIBI', alibiCheck.message);
    }

    const supabase = getSupabaseAdminClient();
    const { room: initialRoom, player } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    let room = await syncAndAdvanceRoomPhase(supabase, initialRoom);

    if (room.status !== 'in-round' || !room.current_round_id) {
      throw new HttpError(409, 'INVALID_STATE', 'No active round is accepting alibis.');
    }

    if (room.current_phase !== 'alibi-submission') {
      throw new HttpError(
        409,
        'WRONG_PHASE',
        `Alibis can only be submitted during the alibi-submission phase (current: ${room.current_phase}).`,
      );
    }

    const nowMs = Date.now();
    const deadlineMs = room.phase_ends_at ? new Date(room.phase_ends_at).getTime() : 0;
    if (!isWithinDeadline(deadlineMs, nowMs, PHASE_DEADLINE_GRACE_MS)) {
      throw new HttpError(409, 'DEADLINE_PASSED', 'The alibi submission deadline has passed.');
    }

    const isParticipant = await isPlayerRoundParticipant(
      supabase,
      room.current_round_id,
      player.id,
    );
    if (!isParticipant) {
      throw new HttpError(403, 'FORBIDDEN', 'You are not a participant in this round.');
    }

    const submittedAt = new Date(nowMs).toISOString();
    const { error: insertErr } = await supabase.from('round_alibis').insert({
      round_id: room.current_round_id,
      player_id: player.id,
      body: alibiCheck.value,
      submitted_at: submittedAt,
    });

    if (insertErr) {
      if (insertErr.code === '23505') {
        throw new HttpError(
          409,
          'ALREADY_SUBMITTED',
          'You have already submitted an alibi for this round.',
        );
      }
      console.error('[trust-issues] submit-alibi insert error:', insertErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to save alibi.');
    }

    await supabase
      .from('rooms')
      .update({ last_activity_at: submittedAt })
      .eq('id', room.id);

    const [alibiCount, totalPlayers] = await Promise.all([
      countRoundAlibis(supabase, room.current_round_id),
      countRoundParticipants(supabase, room.current_round_id),
    ]);

    // Broadcast count only so late submitters cannot copy earlier alibis.
    await broadcastPublicRoomEvent(room.code, 'alibi_count_updated', {
      roomCode: room.code,
      roundId: room.current_round_id,
      alibiCount,
      totalPlayers,
      serverTime: submittedAt,
    });

    let phaseAdvanced = false;
    if (totalPlayers > 0 && alibiCount >= totalPlayers) {
      const investigationTiming = getPhaseTiming('investigation');
      room = await forceAdvanceToPhase(
        supabase,
        room,
        'investigation',
        investigationTiming?.durationSeconds ?? 15,
      );
      phaseAdvanced = true;
    }

    const response: SubmitAlibiResponse = {
      submittedAt,
      alibiCount,
      totalPlayers,
      phaseAdvanced,
      currentPhase: room.current_phase ?? 'alibi-submission',
      phaseEndsAt: room.phase_ends_at,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
