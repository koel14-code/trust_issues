import type { LeaveRoomResponse } from '../_shared_domain/types/game.ts';
import { authenticatePlayer } from '../_shared/auth.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
  parseJsonBody,
  readSessionToken,
} from '../_shared/http.ts';
import { broadcastPublicRoomEvent } from '../_shared/realtime.ts';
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

    const nowIso = new Date().toISOString();

    // During an active round, mark disconnected instead of deleting the row so
    // round participant/role/vote foreign keys remain intact and reconnects work.
    if (room.status === 'in-round') {
      await supabase
        .from('room_players')
        .update({ is_connected: false, last_seen_at: nowIso })
        .eq('id', player.id);

      const { data: remaining } = await supabase
        .from('room_players')
        .select('id, is_host, is_connected, joined_at')
        .eq('room_id', room.id)
        .order('joined_at', { ascending: true });

      const connectedRemaining = (remaining ?? []).filter(
        (p) => Boolean(p.is_connected) && p.id !== player.id,
      );

      let newHostPlayerId: string | null = room.host_player_id;
      if (player.is_host && connectedRemaining.length > 0) {
        newHostPlayerId = connectedRemaining[0].id as string;
        await Promise.all([
          supabase.from('room_players').update({ is_host: false }).eq('room_id', room.id),
          supabase.from('room_players').update({ is_host: true }).eq('id', newHostPlayerId),
          supabase.from('rooms').update({ host_player_id: newHostPlayerId }).eq('id', room.id),
        ]);
        await broadcastPublicRoomEvent(room.code, 'host_changed', {
          roomCode: room.code,
          hostPlayerId: newHostPlayerId,
          serverTime: nowIso,
        });
      }

      await broadcastPublicRoomEvent(room.code, 'player_left', {
        roomCode: room.code,
        playerId: player.id,
        playerCount: connectedRemaining.length,
        newHostPlayerId,
        serverTime: nowIso,
      });

      const response: LeaveRoomResponse = {
        roomCode: room.code,
        removedPlayerId: player.id,
        roomDeleted: false,
        newHostPlayerId,
      };
      return jsonSuccess(req, response, 200);
    }

    // In waiting/finished state, remove player row outright.
    await supabase.from('room_players').delete().eq('id', player.id);

    const { data: remainingPlayers } = await supabase
      .from('room_players')
      .select('id, is_host, joined_at')
      .eq('room_id', room.id)
      .order('joined_at', { ascending: true });

    const remaining = remainingPlayers ?? [];

    if (remaining.length === 0) {
      await supabase.from('rooms').delete().eq('id', room.id);
      await broadcastPublicRoomEvent(room.code, 'room_expired', {
        roomCode: room.code,
        reason: 'All players left the room.',
        serverTime: nowIso,
      });

      const response: LeaveRoomResponse = {
        roomCode: room.code,
        removedPlayerId: player.id,
        roomDeleted: true,
        newHostPlayerId: null,
      };
      return jsonSuccess(req, response, 200);
    }

    let newHostPlayerId: string | null = room.host_player_id;
    if (player.is_host || !remaining.some((p) => p.id === room.host_player_id)) {
      newHostPlayerId = remaining[0].id as string;
      await Promise.all([
        supabase.from('room_players').update({ is_host: false }).eq('room_id', room.id),
        supabase.from('room_players').update({ is_host: true }).eq('id', newHostPlayerId),
        supabase
          .from('rooms')
          .update({ host_player_id: newHostPlayerId, last_activity_at: nowIso })
          .eq('id', room.id),
      ]);

      await broadcastPublicRoomEvent(room.code, 'host_changed', {
        roomCode: room.code,
        hostPlayerId: newHostPlayerId,
        serverTime: nowIso,
      });
    } else {
      await supabase
        .from('rooms')
        .update({ last_activity_at: nowIso })
        .eq('id', room.id);
    }

    await broadcastPublicRoomEvent(room.code, 'player_left', {
      roomCode: room.code,
      playerId: player.id,
      playerCount: remaining.length,
      newHostPlayerId,
      serverTime: nowIso,
    });

    const response: LeaveRoomResponse = {
      roomCode: room.code,
      removedPlayerId: player.id,
      roomDeleted: false,
      newHostPlayerId,
    };

    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
