import {
  authenticatePlayer,
  createAdminClient,
  errorResponse,
  extractPlayerToken,
  handleCors,
  jsonResponse,
} from '../../shared/supabase/admin.ts';
import { broadcastPublicEvent } from '../../shared/realtime/broadcast.ts';
import {
  getServerPhaseFromTimestamps,
  SERVER_MAX_MAX_PLAYERS,
  SERVER_MIN_MAX_PLAYERS,
} from '../../shared/game-engine/serverEngine.ts';

type RoomAction =
  | { action: 'heartbeat'; roomCode: string }
  | { action: 'get-snapshot'; roomCode: string }
  | { action: 'set-ready'; roomCode: string; isReady: boolean }
  | { action: 'update-capacity'; roomCode: string; maxPlayers: number }
  | { action: 'remove-player'; roomCode: string; targetPlayerId: string }
  | { action: 'claim-host-if-disconnected'; roomCode: string }
  | { action: 'leave'; roomCode: string };

const HOST_DISCONNECT_GRACE_MS = 30_000;

async function isRoundActive(
  admin: ReturnType<typeof createAdminClient>,
  roomId: string,
  roomStatus: string,
): Promise<boolean> {
  if (roomStatus === 'in-round') return true;
  const { data } = await admin
    .from('game_sessions')
    .select('id')
    .eq('room_id', roomId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();
  return Boolean(data);
}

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

    const body = await req.json() as RoomAction;
    const admin = createAdminClient();
    const auth = await authenticatePlayer(admin, token, body.roomCode);
    if (!auth.ok) {
      return errorResponse(req, auth.code, auth.message, auth.status);
    }

    const { player, room } = auth;

    // FIX 3: Lightweight authenticated heartbeat. `authenticatePlayer` already performed
    // the single `last_seen_at` update for this token — zero extra writes, zero broadcasts.
    if (body.action === 'heartbeat') {
      return jsonResponse(req, {
        ok: true,
        data: { alive: true, serverTime: new Date().toISOString() },
      });
    }

    if (body.action === 'set-ready') {
      await admin
        .from('room_players')
        .update({ is_ready: Boolean(body.isReady) })
        .eq('id', player.id);

      await broadcastPublicEvent(admin, room.code, {
        type: 'room_updated',
        reason: 'ready_changed',
      });
      return jsonResponse(req, { ok: true, data: { isReady: Boolean(body.isReady) } });
    }

    if (body.action === 'update-capacity') {
      if (room.host_player_id !== player.id) {
        return errorResponse(req, 'NOT_HOST', 'Only the host can change room capacity.', 403);
      }
      const nextMax = Number(body.maxPlayers);
      if (
        !Number.isInteger(nextMax) ||
        nextMax < SERVER_MIN_MAX_PLAYERS ||
        nextMax > SERVER_MAX_MAX_PLAYERS
      ) {
        return errorResponse(req, 'INVALID_MAX_PLAYERS', 'Max players must be between 3 and 10.');
      }

      const { count } = await admin
        .from('room_players')
        .select('id', { count: 'exact', head: true })
        .eq('room_id', room.id);

      if ((count ?? 0) > nextMax) {
        return errorResponse(
          req,
          'CAPACITY_BELOW_COUNT',
          `Cannot set capacity below current player count (${count}).`,
          409,
        );
      }

      await admin.from('rooms').update({ max_players: nextMax }).eq('id', room.id);
      await broadcastPublicEvent(admin, room.code, {
        type: 'room_updated',
        reason: 'capacity_changed',
      });
      return jsonResponse(req, { ok: true, data: { maxPlayers: nextMax } });
    }

    // FIX 4: Prevent destructive mid-game player deletion to preserve roles, clues,
    // alibis, votes, and round scores.
    if (body.action === 'remove-player') {
      if (room.host_player_id !== player.id) {
        return errorResponse(req, 'NOT_HOST', 'Only the host can remove players.', 403);
      }
      if (body.targetPlayerId === room.host_player_id) {
        return errorResponse(req, 'CANNOT_REMOVE_HOST', 'Host cannot remove themselves.', 400);
      }
      if (await isRoundActive(admin, room.id, room.status)) {
        return errorResponse(
          req,
          'ROUND_IN_PROGRESS',
          'Cannot remove players during an active round. Wait until Final Reveal finishes.',
          409,
        );
      }

      const { error: deleteError } = await admin
        .from('room_players')
        .delete()
        .eq('room_id', room.id)
        .eq('id', body.targetPlayerId);

      if (deleteError) {
        return errorResponse(req, 'DB_ERROR', deleteError.message, 500);
      }

      await broadcastPublicEvent(admin, room.code, {
        type: 'room_updated',
        reason: 'player_removed',
      });
      return jsonResponse(req, { ok: true, data: { removedPlayerId: body.targetPlayerId } });
    }

    if (body.action === 'claim-host-if-disconnected') {
      const { data: currentHost } = room.host_player_id
        ? await admin
            .from('room_players')
            .select('id, last_seen_at')
            .eq('id', room.host_player_id)
            .maybeSingle()
        : { data: null };

      const hostStale =
        !currentHost ||
        Date.now() - Date.parse(currentHost.last_seen_at) >= HOST_DISCONNECT_GRACE_MS;

      if (!hostStale) {
        return jsonResponse(req, {
          ok: true,
          data: { transferred: false, hostId: room.host_player_id },
        });
      }

      const { data: candidates } = await admin
        .from('room_players')
        .select('id, joined_at, last_seen_at')
        .eq('room_id', room.id)
        .order('joined_at', { ascending: true });

      const activeCandidate = (candidates ?? []).find(
        (p) => Date.now() - Date.parse(p.last_seen_at) < HOST_DISCONNECT_GRACE_MS,
      );

      if (!activeCandidate) {
        return jsonResponse(req, {
          ok: true,
          data: { transferred: false, hostId: room.host_player_id },
        });
      }

      await admin.from('room_players').update({ is_host: false }).eq('room_id', room.id);
      await admin.from('room_players').update({ is_host: true }).eq('id', activeCandidate.id);
      await admin.from('rooms').update({ host_player_id: activeCandidate.id }).eq('id', room.id);

      await broadcastPublicEvent(admin, room.code, {
        type: 'room_updated',
        reason: 'player_left',
      });

      return jsonResponse(req, {
        ok: true,
        data: { transferred: true, hostId: activeCandidate.id },
      });
    }

    // FIX 4: Protect active rounds from destructive deletion on `leave`.
    if (body.action === 'leave') {
      if (await isRoundActive(admin, room.id, room.status)) {
        return errorResponse(
          req,
          'ROUND_IN_PROGRESS',
          'You cannot leave and delete your player record during an active round. Your role, alibi, and vote are preserved if you reconnect.',
          409,
        );
      }

      await admin.from('room_players').delete().eq('id', player.id);

      const { data: remaining } = await admin
        .from('room_players')
        .select('id')
        .eq('room_id', room.id)
        .order('joined_at', { ascending: true });

      if (!remaining || remaining.length === 0) {
        await admin.from('rooms').delete().eq('id', room.id);
      } else if (room.host_player_id === player.id) {
        const nextHostId = remaining[0].id;
        await admin.from('room_players').update({ is_host: false }).eq('room_id', room.id);
        await admin.from('room_players').update({ is_host: true }).eq('id', nextHostId);
        await admin.from('rooms').update({ host_player_id: nextHostId }).eq('id', room.id);
      }

      await broadcastPublicEvent(admin, room.code, {
        type: 'room_updated',
        reason: 'player_left',
      });
      return jsonResponse(req, { ok: true, data: { left: true } });
    }

    // Default: `get-snapshot` (authoritative lobby + round + caller-ONLY secret role/clue)
    const { data: players } = await admin
      .from('room_players')
      .select('id, display_name, is_host, is_ready, avatar_variant, joined_at')
      .eq('room_id', room.id)
      .order('joined_at', { ascending: true });

    const { data: latestSession } = await admin
      .from('game_sessions')
      .select('id, incident_id, round_number, status, started_at, ends_at, revealed_culprit_player_id, winning_team, total_votes')
      .eq('room_id', room.id)
      .order('round_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    let gamePayload: Record<string, unknown> | null = null;
    if (latestSession) {
      const clock = getServerPhaseFromTimestamps(latestSession.started_at);
      const { data: incident } = await admin
        .from('incidents')
        .select('id, slug, case_number, headline, context, location, reported_at_label')
        .eq('id', latestSession.incident_id)
        .single();

      const { data: myRoleRow } = await admin
        .from('player_roles')
        .select('role, private_clue')
        .eq('game_session_id', latestSession.id)
        .eq('player_id', player.id)
        .maybeSingle();

      const { count: alibiCount } = await admin
        .from('alibis')
        .select('id', { count: 'exact', head: true })
        .eq('game_session_id', latestSession.id);

      const { count: voteCount } = await admin
        .from('votes')
        .select('id', { count: 'exact', head: true })
        .eq('game_session_id', latestSession.id);

      const { data: myAlibi } = await admin
        .from('alibis')
        .select('body')
        .eq('game_session_id', latestSession.id)
        .eq('player_id', player.id)
        .maybeSingle();

      const { data: myVote } = await admin
        .from('votes')
        .select('target_player_id')
        .eq('game_session_id', latestSession.id)
        .eq('voter_id', player.id)
        .maybeSingle();

      const exposeAlibis =
        clock.phase === 'investigation' || clock.phase === 'voting' || clock.phase === 'final-reveal';

      let publicAlibis: Record<string, string> | null = null;
      if (exposeAlibis) {
        const { data: rows } = await admin
          .from('alibis')
          .select('player_id, body')
          .eq('game_session_id', latestSession.id);
        publicAlibis = {};
        for (const row of rows ?? []) {
          publicAlibis[row.player_id] = row.body;
        }
      }

      let reveal: Record<string, unknown> | null = null;
      if (latestSession.status === 'finished') {
        const { data: allRoles } = await admin
          .from('player_roles')
          .select('player_id, role')
          .eq('game_session_id', latestSession.id);
        const { data: allVotes } = await admin
          .from('votes')
          .select('target_player_id')
          .eq('game_session_id', latestSession.id);
        const { data: allScores } = await admin
          .from('round_scores')
          .select('player_id, base_points, bonus_points, total_points')
          .eq('game_session_id', latestSession.id);

        const rolesMap: Record<string, string> = {};
        for (const r of allRoles ?? []) rolesMap[r.player_id] = r.role;

        const voteCounts: Record<string, number> = {};
        for (const v of allVotes ?? []) {
          voteCounts[v.target_player_id] = (voteCounts[v.target_player_id] ?? 0) + 1;
        }

        const scoresMap: Record<string, { base: number; bonus: number; total: number }> = {};
        for (const s of allScores ?? []) {
          scoresMap[s.player_id] = {
            base: s.base_points,
            bonus: s.bonus_points,
            total: s.total_points,
          };
        }

        reveal = {
          status: latestSession.status,
          culpritId: latestSession.revealed_culprit_player_id,
          winningTeam: latestSession.winning_team,
          totalVotes: latestSession.total_votes ?? (allVotes?.length ?? 0),
          roles: rolesMap,
          voteCounts,
          scores: scoresMap,
        };
      }

      gamePayload = {
        sessionId: latestSession.id,
        roundNumber: latestSession.round_number,
        status: latestSession.status,
        startedAt: latestSession.started_at,
        endsAt: latestSession.ends_at,
        phase: clock.phase,
        phaseEndsAt: clock.phaseEndsAt,
        incident: incident
          ? {
              id: incident.slug,
              caseNumber: incident.case_number,
              headline: incident.headline,
              context: incident.context,
              location: incident.location,
              timestamp: incident.reported_at_label,
            }
          : null,
        alibiCount: alibiCount ?? 0,
        voteCount: voteCount ?? 0,
        alibis: publicAlibis,
        myAlibi: myAlibi?.body ?? null,
        myVoteTargetId: myVote?.target_player_id ?? null,
        myPrivateRole: myRoleRow
          ? {
              playerId: player.id,
              role: myRoleRow.role,
              privateClue: myRoleRow.role === 'detective' ? myRoleRow.private_clue : null,
            }
          : null,
        reveal,
      };
    }

    // FIX 5: Include `createdAt` to stay 100% compatible with `MockRoom` & create/join responses.
    return jsonResponse(req, {
      ok: true,
      data: {
        viewerPlayerId: player.id,
        room: {
          code: room.code,
          mode: 'WHO DID IT?',
          status: room.status,
          hostId: room.host_player_id,
          maxPlayers: room.max_players,
          createdAt: room.created_at,
          expiresAt: room.expires_at,
          players: (players ?? []).map((p) => ({
            id: p.id,
            displayName: p.display_name,
            isHost: p.is_host,
            isReady: p.is_ready,
            avatarVariant: p.avatar_variant,
            joinedAt: p.joined_at,
          })),
        },
        game: gamePayload,
      },
    });
  } catch (err) {
    return errorResponse(
      req,
      'SERVER_ERROR',
      err instanceof Error ? err.message : 'Unexpected server error.',
      500,
    );
  }
});
