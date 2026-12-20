import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  areAlibisPublicInPhase,
  getPhaseDeadlineMs,
  isIncidentPublicInPhase,
  resolveCurrentPhase,
} from '../_shared_domain/game-engine/phases.ts';
import { calculateRoundResults } from '../_shared_domain/game-engine/results.ts';
import type {
  AlibiView,
  GamePhaseId,
  IncidentPublicView,
  PrivatePlayerState,
  PublicPlayerView,
  PublicRoomSnapshot,
  RoleId,
  RoundResults,
} from '../_shared_domain/types/game.ts';
import {
  ROOM_TTL_FINISHED_MS,
  ROOM_TTL_WAITING_MS,
} from '../_shared_domain/validation/room.ts';
import type { AuthenticatedPlayer, AuthenticatedRoom } from './auth.ts';
import { HttpError } from './http.ts';
import { broadcastPublicRoomEvent } from './realtime.ts';

interface RoundRecordDb {
  id: string;
  room_id: string;
  incident_id: string;
  round_number: number;
  status: 'in-round' | 'finished';
  started_at: string;
  ended_at: string | null;
  revealed_culprit_player_id: string | null;
  outcome: 'group-wins' | 'culprit-wins' | 'tie-culprit-escapes' | null;
  outcome_reason: string | null;
  result_summary: RoundResults | null;
}

interface IncidentRecordDb {
  id: string;
  headline: string;
  context: string;
  location: string;
  detective_clue: string;
}

/**
 * Best-effort lazy sweep of expired rooms so cleanup works even when `pg_cron`
 * is not enabled on the Supabase project.
 */
export async function lazyCleanupExpiredRooms(supabase: SupabaseClient): Promise<void> {
  try {
    await supabase.rpc('cleanup_expired_rooms', {
      finished_idle_minutes: Math.round(ROOM_TTL_FINISHED_MS / 60000),
      waiting_idle_minutes: Math.round(ROOM_TTL_WAITING_MS / 60000),
    });
  } catch (err) {
    console.warn('[trust-issues] lazyCleanupExpiredRooms skipped:', err);
  }
}

export async function fetchRoomPlayersPublic(
  supabase: SupabaseClient,
  roomId: string,
): Promise<PublicPlayerView[]> {
  const { data, error } = await supabase
    .from('room_players')
    .select('id, display_name, is_host, is_connected, joined_at')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true });

  if (error) {
    console.error('[trust-issues] fetchRoomPlayersPublic error:', error);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to load room players.');
  }

  return (data ?? []).map((row) => ({
    id: row.id as string,
    displayName: row.display_name as string,
    isHost: Boolean(row.is_host),
    isConnected: Boolean(row.is_connected),
    joinedAt: row.joined_at as string,
  }));
}

async function fetchRoundIncident(
  supabase: SupabaseClient,
  incidentId: string,
): Promise<IncidentRecordDb | null> {
  const { data, error } = await supabase
    .from('incidents')
    .select('id, headline, context, location, detective_clue')
    .eq('id', incidentId)
    .maybeSingle();

  if (error) {
    console.error('[trust-issues] fetchRoundIncident error:', error);
    return null;
  }

  return (data as IncidentRecordDb | null) ?? null;
}

export async function fetchRevealedAlibis(
  supabase: SupabaseClient,
  roundId: string,
): Promise<AlibiView[]> {
  const [{ data: alibiRows, error: alibiErr }, { data: participantRows }] = await Promise.all([
    supabase
      .from('round_alibis')
      .select('player_id, body, submitted_at')
      .eq('round_id', roundId)
      .order('submitted_at', { ascending: true }),
    supabase
      .from('round_participants')
      .select('player_id, display_name')
      .eq('round_id', roundId),
  ]);

  if (alibiErr) {
    console.error('[trust-issues] fetchRevealedAlibis error:', alibiErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to load alibis.');
  }

  const nameMap = new Map<string, string>();
  for (const p of participantRows ?? []) {
    nameMap.set(p.player_id as string, p.display_name as string);
  }

  return (alibiRows ?? []).map((row) => ({
    playerId: row.player_id as string,
    displayName: nameMap.get(row.player_id as string) ?? 'Unknown',
    text: row.body as string,
    submittedAt: row.submitted_at as string,
  }));
}

export async function countRoundParticipants(
  supabase: SupabaseClient,
  roundId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from('round_participants')
    .select('*', { count: 'exact', head: true })
    .eq('round_id', roundId);

  if (error) return 0;
  return count ?? 0;
}

export async function countRoundAlibis(
  supabase: SupabaseClient,
  roundId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from('round_alibis')
    .select('*', { count: 'exact', head: true })
    .eq('round_id', roundId);

  if (error) return 0;
  return count ?? 0;
}

export async function countRoundVotes(
  supabase: SupabaseClient,
  roundId: string,
): Promise<number> {
  const { count, error } = await supabase
    .from('round_votes')
    .select('*', { count: 'exact', head: true })
    .eq('round_id', roundId);

  if (error) return 0;
  return count ?? 0;
}

export async function isPlayerRoundParticipant(
  supabase: SupabaseClient,
  roundId: string,
  playerId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from('round_participants')
    .select('player_id')
    .eq('round_id', roundId)
    .eq('player_id', playerId)
    .maybeSingle();
  return Boolean(data);
}

async function fetchAuthoritativeRoomOrThrow(
  supabase: SupabaseClient,
  roomId: string,
): Promise<AuthenticatedRoom> {
  const { data: freshRoom, error: freshRoomErr } = await supabase
    .from('rooms')
    .select('*')
    .eq('id', roomId)
    .maybeSingle();

  if (freshRoomErr) {
    console.error('[trust-issues] finalizeRound re-fetch room error:', freshRoomErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to refresh room state.');
  }

  if (!freshRoom) {
    throw new HttpError(410, 'ROOM_EXPIRED', 'This room is no longer available.');
  }

  return freshRoom as AuthenticatedRoom;
}

async function completeRoomTransitionIfOwned(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
  typedRound: RoundRecordDb,
  results: RoundResults,
  nowMs: number,
): Promise<AuthenticatedRoom> {
  const nowIso = new Date(nowMs).toISOString();
  const roundStartedAtMs = room.round_started_at
    ? new Date(room.round_started_at).getTime()
    : new Date(typedRound.started_at).getTime();
  const finalEndsAtIso = new Date(
    Math.max(
      nowMs + 5000,
      getPhaseDeadlineMs(roundStartedAtMs, 'final-reveal'),
    ),
  ).toISOString();
  const expiresAtIso = new Date(nowMs + ROOM_TTL_FINISHED_MS).toISOString();

  const updatedRoomPatch = {
    status: 'finished' as const,
    current_phase: 'final-reveal' as GamePhaseId,
    phase_ends_at: finalEndsAtIso,
    last_activity_at: nowIso,
    expires_at: expiresAtIso,
  };

  const { data: updatedRoom, error: roomUpdateErr } = await supabase
    .from('rooms')
    .update(updatedRoomPatch)
    .eq('id', room.id)
    .eq('status', 'in-round')
    .eq('current_round_id', typedRound.id)
    .select('*')
    .maybeSingle();

  if (roomUpdateErr) {
    console.error('[trust-issues] finalizeRound update room error:', roomUpdateErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to transition room to final reveal.');
  }

  if (updatedRoom) {
    await broadcastPublicRoomEvent(room.code, 'results_revealed', {
      roomCode: room.code,
      roundId: typedRound.id,
      results,
      phaseEndsAt: finalEndsAtIso,
      serverTime: nowIso,
    });
    return updatedRoom as AuthenticatedRoom;
  }

  // Room already transitioned away (e.g., reset by Play Again or started a newer round).
  return await fetchAuthoritativeRoomOrThrow(supabase, room.id);
}

/**
 * Idempotent, server-authoritative round finalization.
 * Tallies votes, persists `result_summary` on `rounds`, transitions `rooms` to
 * `finished` / `final-reveal`, and broadcasts `results_revealed` exactly once.
 */
export async function finalizeRoundIfNeeded(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
): Promise<{ room: AuthenticatedRoom; results: RoundResults }> {
  if (!room.current_round_id) {
    throw new HttpError(409, 'INVALID_STATE', 'This room has no active round to reveal.');
  }

  const { data: roundRow, error: roundErr } = await supabase
    .from('rounds')
    .select('*')
    .eq('id', room.current_round_id)
    .maybeSingle();

  if (roundErr || !roundRow) {
    throw new HttpError(404, 'NOT_FOUND', 'Round record not found.');
  }

  const typedRound = roundRow as RoundRecordDb;

  // Already finalized: recover any partial failure where `rooms` is still stuck on this round.
  if (typedRound.status === 'finished' && typedRound.result_summary) {
    if (room.status === 'in-round' && room.current_round_id === typedRound.id) {
      const recoveredRoom = await completeRoomTransitionIfOwned(
        supabase,
        room,
        typedRound,
        typedRound.result_summary,
        Date.now(),
      );
      return { room: recoveredRoom, results: typedRound.result_summary };
    }
    return { room, results: typedRound.result_summary };
  }

  const [
    { data: participants, error: partErr },
    { data: roles, error: rolesErr },
    { data: votes, error: votesErr },
    incident,
  ] = await Promise.all([
    supabase
      .from('round_participants')
      .select('player_id, display_name')
      .eq('round_id', typedRound.id),
    supabase
      .from('round_roles')
      .select('player_id, role, private_clue')
      .eq('round_id', typedRound.id),
    supabase
      .from('round_votes')
      .select('voter_id, target_player_id')
      .eq('round_id', typedRound.id)
      .order('submitted_at', { ascending: true }),
    fetchRoundIncident(supabase, typedRound.incident_id),
  ]);

  if (partErr || rolesErr || votesErr) {
    console.error('[trust-issues] finalizeRound data load error:', partErr ?? rolesErr ?? votesErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to load round data for tally.');
  }

  const results = calculateRoundResults({
    roundId: typedRound.id,
    participants: (participants ?? []).map((p) => ({
      playerId: p.player_id as string,
      displayName: p.display_name as string,
    })),
    roles: (roles ?? []).map((r) => ({
      playerId: r.player_id as string,
      role: r.role as RoleId,
      privateClue: (r.private_clue as string | null) ?? null,
    })),
    votes: (votes ?? []).map((v) => ({
      voterId: v.voter_id as string,
      targetPlayerId: v.target_player_id as string,
    })),
    fallbackDetectiveClue: incident?.detective_clue ?? '',
  });

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Conditional update ensures only one concurrent caller persists & broadcasts first.
  const { data: updatedRound, error: roundUpdateErr } = await supabase
    .from('rounds')
    .update({
      status: 'finished',
      ended_at: nowIso,
      revealed_culprit_player_id: results.culpritPlayerId,
      outcome: results.outcome,
      outcome_reason: results.reason,
      result_summary: results,
    })
    .eq('id', typedRound.id)
    .eq('status', 'in-round')
    .select('result_summary')
    .maybeSingle();

  if (roundUpdateErr) {
    console.error('[trust-issues] finalizeRound update round error:', roundUpdateErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to finalize round results.');
  }

  if (updatedRound) {
    const nextRoom = await completeRoomTransitionIfOwned(
      supabase,
      room,
      typedRound,
      results,
      nowMs,
    );
    return { room: nextRoom, results };
  }

  // Another concurrent call already finalized this round — never overwrite `rooms` or re-broadcast.
  const [{ data: freshRound, error: freshRoundErr }, freshRoom] = await Promise.all([
    supabase
      .from('rounds')
      .select('result_summary')
      .eq('id', typedRound.id)
      .maybeSingle(),
    fetchAuthoritativeRoomOrThrow(supabase, room.id),
  ]);

  if (freshRoundErr) {
    console.error('[trust-issues] finalizeRound re-fetch round error:', freshRoundErr);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to refresh round results.');
  }

  if (!freshRound?.result_summary) {
    throw new HttpError(500, 'INTERNAL_ERROR', 'Finalized round results are unavailable.');
  }

  return {
    room: freshRoom,
    results: freshRound.result_summary as RoundResults,
  };
}

/**
 * Authoritatively advances `room.current_phase` based on server clock and
 * `rooms.round_started_at`. Keeps Edge Functions synchronized without requiring
 * a persistent timer loop.
 */
export async function syncAndAdvanceRoomPhase(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
): Promise<AuthenticatedRoom> {
  if (room.status !== 'in-round' || !room.current_round_id || !room.round_started_at) {
    return room;
  }

  const nowMs = Date.now();
  const roundStartedAtMs = new Date(room.round_started_at).getTime();
  const resolved = resolveCurrentPhase(roundStartedAtMs, nowMs);

  // If the round clock has reached final-reveal, compute & lock final results.
  if (resolved.phase === 'final-reveal') {
    const finalized = await finalizeRoundIfNeeded(supabase, room);
    return finalized.room;
  }

  // Do not regress a phase that was explicitly advanced early (e.g., all alibis in).
  const currentPhaseEndsAtMs = room.phase_ends_at ? new Date(room.phase_ends_at).getTime() : 0;
  if (room.current_phase && currentPhaseEndsAtMs > nowMs) {
    return room;
  }

  if (room.current_phase === resolved.phase && room.phase_ends_at) {
    return room;
  }

  const nowIso = new Date(nowMs).toISOString();
  const phaseEndsAtIso = new Date(resolved.phaseEndsAtMs).toISOString();

  const { data: updated } = await supabase
    .from('rooms')
    .update({
      current_phase: resolved.phase,
      phase_ends_at: phaseEndsAtIso,
      last_activity_at: nowIso,
    })
    .eq('id', room.id)
    .eq('status', 'in-round')
    .select('*')
    .maybeSingle();

  const nextRoom: AuthenticatedRoom = (updated as AuthenticatedRoom | null) ?? {
    ...room,
    current_phase: resolved.phase,
    phase_ends_at: phaseEndsAtIso,
    last_activity_at: nowIso,
  };

  if (room.current_phase !== resolved.phase) {
    const { data: roundRow } = await supabase
      .from('rounds')
      .select('incident_id')
      .eq('id', room.current_round_id)
      .maybeSingle();

    let incidentPayload: IncidentPublicView | null = null;
    if (isIncidentPublicInPhase(resolved.phase) && roundRow?.incident_id) {
      const incident = await fetchRoundIncident(supabase, roundRow.incident_id as string);
      if (incident) {
        incidentPayload = {
          id: incident.id,
          headline: incident.headline,
          context: incident.context,
          location: incident.location,
        };
      }
    }

    const alibisPayload = areAlibisPublicInPhase(resolved.phase)
      ? await fetchRevealedAlibis(supabase, room.current_round_id)
      : null;

    await broadcastPublicRoomEvent(room.code, 'phase_changed', {
      roomCode: room.code,
      roundId: room.current_round_id,
      phase: resolved.phase,
      roundStartedAt: room.round_started_at,
      phaseEndsAt: phaseEndsAtIso,
      incident: incidentPayload,
      alibis: alibisPayload,
      serverTime: nowIso,
    });
  }

  return nextRoom;
}

/**
 * Forces an immediate advance to the next phase (e.g., all players submitted alibis early).
 */
export async function forceAdvanceToPhase(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
  targetPhase: GamePhaseId,
  durationSeconds: number,
): Promise<AuthenticatedRoom> {
  if (!room.current_round_id) return room;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const phaseEndsAtIso = new Date(nowMs + durationSeconds * 1000).toISOString();

  await supabase
    .from('rooms')
    .update({
      current_phase: targetPhase,
      phase_ends_at: phaseEndsAtIso,
      last_activity_at: nowIso,
    })
    .eq('id', room.id)
    .eq('status', 'in-round');

  const nextRoom: AuthenticatedRoom = {
    ...room,
    current_phase: targetPhase,
    phase_ends_at: phaseEndsAtIso,
    last_activity_at: nowIso,
  };

  const { data: roundRow } = await supabase
    .from('rounds')
    .select('incident_id')
    .eq('id', room.current_round_id)
    .maybeSingle();

  let incidentPayload: IncidentPublicView | null = null;
  if (isIncidentPublicInPhase(targetPhase) && roundRow?.incident_id) {
    const incident = await fetchRoundIncident(supabase, roundRow.incident_id as string);
    if (incident) {
      incidentPayload = {
        id: incident.id,
        headline: incident.headline,
        context: incident.context,
        location: incident.location,
      };
    }
  }

  const alibisPayload = areAlibisPublicInPhase(targetPhase)
    ? await fetchRevealedAlibis(supabase, room.current_round_id)
    : null;

  await broadcastPublicRoomEvent(room.code, 'phase_changed', {
    roomCode: room.code,
    roundId: room.current_round_id,
    phase: targetPhase,
    roundStartedAt: room.round_started_at ?? nowIso,
    phaseEndsAt: phaseEndsAtIso,
    incident: incidentPayload,
    alibis: alibisPayload,
    serverTime: nowIso,
  });

  return nextRoom;
}

/**
 * Builds the public room snapshot safe to return to any member of the room.
 * NEVER exposes `session_token_hash`, `round_roles`, or unrevealed Detective clues / votes.
 */
export async function buildPublicRoomSnapshot(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
): Promise<PublicRoomSnapshot> {
  const players = await fetchRoomPlayersPublic(supabase, room.id);

  let incidentHeadline: string | null = null;
  let incident: IncidentPublicView | null = null;
  let alibis: AlibiView[] | null = null;
  let alibiCount = 0;
  let voteCount = 0;
  let totalPlayers = players.length;
  let results: RoundResults | null = null;

  if (room.current_round_id) {
    const [
      { data: roundRow },
      participantCount,
      roundAlibiCount,
      roundVoteCount,
    ] = await Promise.all([
      supabase
        .from('rounds')
        .select('id, incident_id, status, result_summary')
        .eq('id', room.current_round_id)
        .maybeSingle(),
      countRoundParticipants(supabase, room.current_round_id),
      countRoundAlibis(supabase, room.current_round_id),
      countRoundVotes(supabase, room.current_round_id),
    ]);

    totalPlayers = participantCount > 0 ? participantCount : players.length;
    alibiCount = roundAlibiCount;
    voteCount = roundVoteCount;

    if (roundRow?.incident_id && isIncidentPublicInPhase(room.current_phase)) {
      const incidentRow = await fetchRoundIncident(supabase, roundRow.incident_id as string);
      if (incidentRow) {
        incidentHeadline = incidentRow.headline;
        incident = {
          id: incidentRow.id,
          headline: incidentRow.headline,
          context: incidentRow.context,
          location: incidentRow.location,
        };
      }
    }

    if (areAlibisPublicInPhase(room.current_phase)) {
      alibis = await fetchRevealedAlibis(supabase, room.current_round_id);
    }

    if (
      room.status === 'finished' &&
      room.current_phase === 'final-reveal' &&
      roundRow?.result_summary
    ) {
      results = roundRow.result_summary as RoundResults;
    }
  }

  return {
    roomId: room.id,
    roomCode: room.code,
    status: room.status,
    hostPlayerId: room.host_player_id,
    currentRoundId: room.current_round_id,
    roundNumber: room.round_number,
    currentPhase: room.current_phase,
    roundStartedAt: room.round_started_at,
    phaseEndsAt: room.phase_ends_at,
    expiresAt: room.expires_at,
    serverTime: new Date().toISOString(),
    players,
    incidentHeadline,
    incident,
    alibis,
    alibiCount,
    voteCount,
    totalPlayers,
    results,
  };
}

/**
 * Fetches ONLY the authenticated player's own secret role & private clue.
 */
export async function buildPrivatePlayerState(
  supabase: SupabaseClient,
  room: AuthenticatedRoom,
  player: AuthenticatedPlayer,
): Promise<{
  privateState: PrivatePlayerState | null;
  hasSubmittedAlibi: boolean;
  myVoteTargetId: string | null;
}> {
  if (!room.current_round_id) {
    return {
      privateState: null,
      hasSubmittedAlibi: false,
      myVoteTargetId: null,
    };
  }

  const [{ data: roleRow }, { data: alibiRow }, { data: voteRow }] = await Promise.all([
    supabase
      .from('round_roles')
      .select('player_id, role, private_clue')
      .eq('round_id', room.current_round_id)
      .eq('player_id', player.id)
      .maybeSingle(),
    supabase
      .from('round_alibis')
      .select('id')
      .eq('round_id', room.current_round_id)
      .eq('player_id', player.id)
      .maybeSingle(),
    supabase
      .from('round_votes')
      .select('target_player_id')
      .eq('round_id', room.current_round_id)
      .eq('voter_id', player.id)
      .maybeSingle(),
  ]);

  const privateState: PrivatePlayerState | null = roleRow
    ? {
        playerId: roleRow.player_id as string,
        role: roleRow.role as RoleId,
        privateClue: (roleRow.private_clue as string | null) ?? null,
      }
    : null;

  return {
    privateState,
    hasSubmittedAlibi: Boolean(alibiRow),
    myVoteTargetId: (voteRow?.target_player_id as string | null) ?? null,
  };
}
