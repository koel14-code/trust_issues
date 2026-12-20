import { BACKEND_FUNCTIONS, type BackendFunctionName } from './apiClient';
import { isSupabaseConfigured, supabaseClient } from './supabaseClient';
import { parseEdgeFunctionError } from '../lib/edgeError';
import type { GamePhaseId, RoleId } from '../types/game';
import type { MockRoom, MockRoomPlayer } from '../types/room';

const LIVE_TOKEN_STORAGE_KEY = 'trust_issues_live_tokens_v1';

export interface LiveApiError {
  ok: false;
  code: string;
  message: string;
}

export type LiveApiResult<T> = { ok: true; data: T } | LiveApiError;

export interface LiveGameSnapshot {
  sessionId: string;
  roundNumber: number;
  status: 'active' | 'finished';
  startedAt: string;
  endsAt: string;
  phase: GamePhaseId;
  phaseEndsAt: string;
  incident: {
    id: string;
    caseNumber: string;
    headline: string;
    context: string;
    location: string;
    timestamp: string;
  } | null;
  alibiCount: number;
  voteCount: number;
  alibis: Record<string, string> | null;
  myAlibi: string | null;
  myVoteTargetId: string | null;
  myPrivateRole: {
    playerId: string;
    role: RoleId;
    privateClue: string | null;
  } | null;
  reveal: {
    status: 'active' | 'finished';
    culpritId: string | null;
    winningTeam: 'innocents' | 'culprit' | null;
    totalVotes: number;
    roles: Record<string, RoleId>;
    voteCounts: Record<string, number>;
    scores: Record<string, { base: number; bonus: number; total: number }>;
  } | null;
}

export interface LiveRoomSnapshotResponse {
  viewerPlayerId: string;
  room: MockRoom;
  game: LiveGameSnapshot | null;
}

function readTokenMap(): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(LIVE_TOKEN_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, string>;
  } catch {
    return {};
  }
}

function writeTokenMap(map: Record<string, string>): void {
  try {
    window.sessionStorage.setItem(LIVE_TOKEN_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore restricted storage errors.
  }
}

export function getLivePlayerToken(roomCode: string): string | null {
  return readTokenMap()[roomCode.toUpperCase()] ?? null;
}

export function saveLivePlayerToken(roomCode: string, token: string): void {
  const map = readTokenMap();
  map[roomCode.toUpperCase()] = token;
  writeTokenMap(map);
}

export function clearLivePlayerToken(roomCode: string): void {
  const map = readTokenMap();
  delete map[roomCode.toUpperCase()];
  writeTokenMap(map);
}

async function invokeFunction<T>(
  name: BackendFunctionName,
  body: Record<string, unknown>,
  roomCodeForAuth?: string,
): Promise<LiveApiResult<T>> {
  if (!isSupabaseConfigured || !supabaseClient) {
    return {
      ok: false,
      code: 'SUPABASE_NOT_CONFIGURED',
      message: 'Supabase environment variables are not configured.',
    };
  }

  const headers: Record<string, string> = {};
  if (roomCodeForAuth) {
    const token = getLivePlayerToken(roomCodeForAuth);
    if (!token) {
      return {
        ok: false,
        code: 'UNAUTHORIZED',
        message: 'No active session token found for this room.',
      };
    }
    headers['x-player-token'] = token;
  }

  try {
    const { data, error } = await supabaseClient.functions.invoke<LiveApiResult<T>>(name, {
      body,
      headers,
    });

    if (error) {
      return parseEdgeFunctionError(error);
    }

    if (!data) {
      return {
        ok: false,
        code: 'EMPTY_RESPONSE',
        message: 'Empty response received from server.',
      };
    }

    return data;
  } catch (err) {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: err instanceof Error ? err.message : 'Network request failed.',
    };
  }
}

export async function createLiveRoom(input: {
  displayName: string;
  maxPlayers: number;
}): Promise<LiveApiResult<{ room: MockRoom; player: MockRoomPlayer }>> {
  const res = await invokeFunction<{
    sessionToken: string;
    room: MockRoom;
    player: MockRoomPlayer;
  }>(BACKEND_FUNCTIONS.CREATE_ROOM, input);

  if (!res.ok) return res;
  saveLivePlayerToken(res.data.room.code, res.data.sessionToken);
  return { ok: true, data: { room: res.data.room, player: res.data.player } };
}

export async function joinLiveRoom(input: {
  roomCode: string;
  displayName: string;
}): Promise<LiveApiResult<{ room: MockRoom; player: MockRoomPlayer }>> {
  const res = await invokeFunction<{
    sessionToken: string;
    room: MockRoom;
    player: MockRoomPlayer;
  }>(BACKEND_FUNCTIONS.JOIN_ROOM, input);

  if (!res.ok) return res;
  saveLivePlayerToken(res.data.room.code, res.data.sessionToken);
  return { ok: true, data: { room: res.data.room, player: res.data.player } };
}

export function fetchLiveRoomSnapshot(
  roomCode: string,
): Promise<LiveApiResult<LiveRoomSnapshotResponse>> {
  return invokeFunction<LiveRoomSnapshotResponse>(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'get-snapshot', roomCode },
    roomCode,
  );
}

export function setLivePlayerReady(
  roomCode: string,
  isReady: boolean,
): Promise<LiveApiResult<{ isReady: boolean }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'set-ready', roomCode, isReady },
    roomCode,
  );
}

export function updateLiveRoomCapacity(
  roomCode: string,
  maxPlayers: number,
): Promise<LiveApiResult<{ maxPlayers: number }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'update-capacity', roomCode, maxPlayers },
    roomCode,
  );
}

export function removeLivePlayer(
  roomCode: string,
  targetPlayerId: string,
): Promise<LiveApiResult<{ removedPlayerId: string }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'remove-player', roomCode, targetPlayerId },
    roomCode,
  );
}

export async function leaveLiveRoom(
  roomCode: string,
): Promise<LiveApiResult<{ left: boolean }>> {
  const res = await invokeFunction<{ left: boolean }>(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'leave', roomCode },
    roomCode,
  );
  clearLivePlayerToken(roomCode);
  return res;
}

export function startLiveGame(
  roomCode: string,
): Promise<LiveApiResult<{ game_session_id: string; round_number: number }>> {
  return invokeFunction(BACKEND_FUNCTIONS.START_GAME, { roomCode }, roomCode);
}

export function submitLiveAlibi(
  roomCode: string,
  text: string,
): Promise<LiveApiResult<{ text: string; alibiCount: number }>> {
  return invokeFunction(BACKEND_FUNCTIONS.SUBMIT_ALIBI, { roomCode, text }, roomCode);
}

export function submitLiveVote(
  roomCode: string,
  targetPlayerId: string,
): Promise<LiveApiResult<{ targetPlayerId: string; voteCount: number }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.SUBMIT_VOTE,
    { roomCode, targetPlayerId },
    roomCode,
  );
}

export function revealLiveResults(
  roomCode: string,
): Promise<LiveApiResult<{ already_finished: boolean; winning_team: string }>> {
  return invokeFunction(BACKEND_FUNCTIONS.REVEAL_RESULTS, { roomCode }, roomCode);
}

export function claimHostIfDisconnected(
  roomCode: string,
): Promise<LiveApiResult<{ transferred: boolean; hostId: string | null }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'claim-host-if-disconnected', roomCode },
    roomCode,
  );
}

/**
 * Lightweight authenticated heartbeat updating `last_seen_at` server-side
 * so an active idle host is never mistakenly treated as disconnected.
 */
export function sendLiveHeartbeat(
  roomCode: string,
): Promise<LiveApiResult<{ alive: boolean; serverTime: string }>> {
  return invokeFunction(
    BACKEND_FUNCTIONS.ROOM_ACTION,
    { action: 'heartbeat', roomCode },
    roomCode,
  );
}
