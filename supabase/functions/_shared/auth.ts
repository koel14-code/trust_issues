import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import {
  isValidSessionToken,
  validateRoomCode,
} from '../_shared_domain/validation/room.ts';
import { sha256Hex, timingSafeEqualStrings } from './crypto.ts';
import { HttpError } from './http.ts';

export interface AuthenticatedRoom {
  id: string;
  code: string;
  status: 'waiting' | 'in-round' | 'finished' | 'expired';
  host_player_id: string | null;
  current_round_id: string | null;
  current_phase:
    | 'role-reveal'
    | 'incident-reveal'
    | 'alibi-submission'
    | 'investigation'
    | 'voting'
    | 'final-reveal'
    | null;
  round_started_at: string | null;
  phase_ends_at: string | null;
  round_number: number;
  created_at: string;
  last_activity_at: string;
  expires_at: string;
}

export interface AuthenticatedPlayer {
  id: string;
  room_id: string;
  display_name: string;
  is_host: boolean;
  is_connected: boolean;
  session_token_hash: string;
  joined_at: string;
  last_seen_at: string;
}

export function isRoomExpired(room: Pick<AuthenticatedRoom, 'status' | 'expires_at'>): boolean {
  return room.status === 'expired' || new Date(room.expires_at).getTime() <= Date.now();
}

export async function findActiveRoomByCode(
  supabase: SupabaseClient,
  rawRoomCode: unknown,
): Promise<AuthenticatedRoom> {
  const codeCheck = validateRoomCode(rawRoomCode);
  if (!codeCheck.ok) {
    throw new HttpError(400, 'INVALID_ROOM_CODE', codeCheck.message);
  }

  const { data: room, error } = await supabase
    .from('rooms')
    .select('*')
    .eq('code', codeCheck.value)
    .maybeSingle();

  if (error) {
    console.error('[trust-issues] findActiveRoomByCode error:', error);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to look up room.');
  }

  if (!room) {
    throw new HttpError(404, 'ROOM_NOT_FOUND', `Room ${codeCheck.value} was not found.`);
  }

  const typedRoom = room as AuthenticatedRoom;
  if (isRoomExpired(typedRoom)) {
    throw new HttpError(410, 'ROOM_EXPIRED', `Room ${codeCheck.value} has expired.`);
  }

  return typedRoom;
}

/**
 * Validates room membership and player identity via hashed temporary session token.
 * Touches `last_seen_at` and restores `is_connected = true` on valid reconnects.
 */
export async function authenticatePlayer(
  supabase: SupabaseClient,
  rawRoomCode: unknown,
  rawSessionToken: unknown,
): Promise<{ room: AuthenticatedRoom; player: AuthenticatedPlayer }> {
  if (!isValidSessionToken(rawSessionToken)) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Missing or invalid session token.');
  }

  const room = await findActiveRoomByCode(supabase, rawRoomCode);
  const tokenHash = await sha256Hex(rawSessionToken);

  const { data: player, error } = await supabase
    .from('room_players')
    .select('*')
    .eq('room_id', room.id)
    .eq('session_token_hash', tokenHash)
    .maybeSingle();

  if (error) {
    console.error('[trust-issues] authenticatePlayer error:', error);
    throw new HttpError(500, 'INTERNAL_ERROR', 'Failed to verify player session.');
  }

  if (!player) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Player session is not valid for this room.');
  }

  const typedPlayer = player as AuthenticatedPlayer;
  if (!timingSafeEqualStrings(typedPlayer.session_token_hash, tokenHash)) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Player session verification failed.');
  }

  const nowIso = new Date().toISOString();
  await supabase
    .from('room_players')
    .update({ last_seen_at: nowIso, is_connected: true })
    .eq('id', typedPlayer.id);

  typedPlayer.last_seen_at = nowIso;
  typedPlayer.is_connected = true;

  return { room, player: typedPlayer };
}
