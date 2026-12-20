import { getPhaseDeadlineMs } from '../_shared_domain/game-engine/phases.ts';
import { assignRoles, secureRandomInt } from '../_shared_domain/game-engine/roles.ts';
import type { PrivatePlayerState, StartGameResponse } from '../_shared_domain/types/game.ts';
import {
  MAX_PLAYERS,
  MIN_PLAYERS,
  ROOM_TTL_IN_ROUND_MS,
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
import { buildPublicRoomSnapshot } from '../_shared/roomState.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);
    const body = await parseJsonBody(req);
    const sessionToken = readSessionToken(req, body);

    const supabase = getSupabaseAdminClient();
    const { room, player } = await authenticatePlayer(
      supabase,
      body.roomCode,
      sessionToken,
    );

    if (!player.is_host || room.host_player_id !== player.id) {
      throw new HttpError(403, 'NOT_HOST', 'Only the room host can start the round.');
    }

    if (room.status !== 'waiting' && room.status !== 'finished') {
      throw new HttpError(409, 'INVALID_STATE', 'A round is already in progress.');
    }

    const { data: playerRows, error: playersErr } = await supabase
      .from('room_players')
      .select('id, display_name, joined_at')
      .eq('room_id', room.id)
      .order('joined_at', { ascending: true });

    if (playersErr) {
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to load players.');
    }

    const participants = playerRows ?? [];
    if (participants.length < MIN_PLAYERS) {
      throw new HttpError(
        409,
        'NOT_ENOUGH_PLAYERS',
        `At least ${MIN_PLAYERS} players are required to start a round.`,
      );
    }
    if (participants.length > MAX_PLAYERS) {
      throw new HttpError(
        409,
        'ROOM_FULL',
        `A maximum of ${MAX_PLAYERS} players can play in a single round.`,
      );
    }

    const { data: incidents, error: incidentErr } = await supabase
      .from('incidents')
      .select('id, headline, context, location, detective_clue')
      .eq('is_active', true);

    if (incidentErr || !incidents || incidents.length === 0) {
      console.error('[trust-issues] start-game incident load error:', incidentErr);
      throw new HttpError(
        500,
        'INTERNAL_ERROR',
        'No active incidents are seeded in the database yet.',
      );
    }

    const selectedIncident = incidents[secureRandomInt(incidents.length)];
    const roundNumber = room.round_number + 1;
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const roleRevealEndsAtIso = new Date(
      getPhaseDeadlineMs(nowMs, 'role-reveal'),
    ).toISOString();
    const expiresAtIso = new Date(nowMs + ROOM_TTL_IN_ROUND_MS).toISOString();

    const { data: createdRound, error: roundErr } = await supabase
      .from('rounds')
      .insert({
        room_id: room.id,
        incident_id: selectedIncident.id,
        round_number: roundNumber,
        status: 'in-round',
        started_at: nowIso,
      })
      .select('id')
      .single();

    if (roundErr || !createdRound) {
      console.error('[trust-issues] start-game insert round error:', roundErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to initialize round.');
    }

    const roundId = createdRound.id as string;
    const participantIds = participants.map((p) => p.id as string);
    const assignedRoles = assignRoles(
      participantIds,
      selectedIncident.detective_clue as string,
    );

    const { error: partInsertErr } = await supabase
      .from('round_participants')
      .insert(
        participants.map((p) => ({
          round_id: roundId,
          player_id: p.id as string,
          display_name: p.display_name as string,
        })),
      );

    if (partInsertErr) {
      await supabase.from('rounds').delete().eq('id', roundId);
      console.error('[trust-issues] start-game insert participants error:', partInsertErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to lock round participants.');
    }

    const { error: roleInsertErr } = await supabase.from('round_roles').insert(
      assignedRoles.map((r) => ({
        round_id: roundId,
        player_id: r.playerId,
        role: r.role,
        private_clue: r.privateClue,
      })),
    );

    if (roleInsertErr) {
      await supabase.from('rounds').delete().eq('id', roundId);
      console.error('[trust-issues] start-game insert roles error:', roleInsertErr);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to assign secret roles.');
    }

    const roomPatch = {
      status: 'in-round' as const,
      current_round_id: roundId,
      current_phase: 'role-reveal' as const,
      round_started_at: nowIso,
      phase_ends_at: roleRevealEndsAtIso,
      round_number: roundNumber,
      last_activity_at: nowIso,
      expires_at: expiresAtIso,
    };

    const { error: roomUpdateErr } = await supabase
      .from('rooms')
      .update(roomPatch)
      .eq('id', room.id);

    if (roomUpdateErr) {
      await supabase.from('rounds').delete().eq('id', roundId);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to transition room state.');
    }

    const updatedRoom = { ...room, ...roomPatch };
    const snapshot = await buildPublicRoomSnapshot(supabase, updatedRoom);

    // Broadcast ONLY the phase transition signal — NEVER roles or Detective clues!
    // Each non-host client responds to `phase_changed` by calling `get-room-state`
    // with its own session token to retrieve its private role.
    await broadcastPublicRoomEvent(room.code, 'phase_changed', {
      roomCode: room.code,
      roundId,
      phase: 'role-reveal',
      roundStartedAt: nowIso,
      phaseEndsAt: roleRevealEndsAtIso,
      incident: null,
      alibis: null,
      serverTime: nowIso,
    });

    const hostAssignment = assignedRoles.find((r) => r.playerId === player.id);
    if (!hostAssignment) {
      throw new HttpError(500, 'INTERNAL_ERROR', 'Host role assignment missing.');
    }

    const privateState: PrivatePlayerState = {
      playerId: hostAssignment.playerId,
      role: hostAssignment.role,
      privateClue: hostAssignment.privateClue,
    };

    const response: StartGameResponse = {
      roundId,
      roundNumber,
      snapshot,
      privateState,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
