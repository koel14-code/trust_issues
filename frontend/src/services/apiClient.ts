import type {
  ApiErrorBody,
  ApiResponse,
  CreateRoomRequest,
  CreateRoomResponse,
  GetRoomStateRequest,
  GetRoomStateResponse,
  JoinRoomRequest,
  JoinRoomResponse,
  LeaveRoomRequest,
  LeaveRoomResponse,
  PlayAgainRequest,
  PlayAgainResponse,
  RevealResultsRequest,
  RevealResultsResponse,
  StartGameRequest,
  StartGameResponse,
  SubmitAlibiRequest,
  SubmitAlibiResponse,
  SubmitVoteRequest,
  SubmitVoteResponse,
} from '../../../backend/shared/types/game.ts';
import { isSupabaseConfigured, supabaseClient } from './supabaseClient';

/**
 * Preserved existing export for backward compatibility with earlier scaffolding.
 */
export const PLANNED_BACKEND_FUNCTIONS = {
  CREATE_ROOM: 'create-room',
  JOIN_ROOM: 'join-room',
  START_GAME: 'start-game',
  SUBMIT_ALIBI: 'submit-alibi',
  SUBMIT_VOTE: 'submit-vote',
  REVEAL_RESULTS: 'reveal-results',
} as const;

export type PlannedBackendFunctionName =
  (typeof PLANNED_BACKEND_FUNCTIONS)[keyof typeof PLANNED_BACKEND_FUNCTIONS];

/**
 * Complete registry of implemented Supabase Edge Functions in `backend/functions/`.
 */
export const BACKEND_FUNCTIONS = {
  ...PLANNED_BACKEND_FUNCTIONS,
  GET_ROOM_STATE: 'get-room-state',
  LEAVE_ROOM: 'leave-room',
  PLAY_AGAIN: 'play-again',
  CLEANUP_ROOMS: 'cleanup-rooms',
} as const;

export type BackendFunctionName =
  (typeof BACKEND_FUNCTIONS)[keyof typeof BACKEND_FUNCTIONS];

export class ApiClientError extends Error {
  readonly code: ApiErrorBody['code'];
  readonly status?: number;

  constructor(code: ApiErrorBody['code'], message: string, status?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

export interface ApiCallResult<T> {
  data: T;
  serverTime: string;
  /** Server clock minus local clock (`Date.parse(serverTime) - Date.now()`). */
  serverOffsetMs: number;
}

export interface StoredRoomSession {
  roomCode: string;
  playerId: string;
  sessionToken: string;
  displayName: string;
}

const SESSION_KEY_PREFIX = 'trust_issues_session_';

function sessionKey(roomCode: string): string {
  return `${SESSION_KEY_PREFIX}${roomCode.toUpperCase()}`;
}

/**
 * Stores the caller's temporary per-room session token in `sessionStorage`
 * (tab-scoped, NOT an authoritative game database).
 */
export function saveRoomSession(session: StoredRoomSession): void {
  try {
    window.sessionStorage.setItem(
      sessionKey(session.roomCode),
      JSON.stringify({
        ...session,
        roomCode: session.roomCode.toUpperCase(),
      }),
    );
  } catch {
    // Ignore storage quota / private-mode errors gracefully.
  }
}

export function loadRoomSession(roomCode: string): StoredRoomSession | null {
  try {
    const raw = window.sessionStorage.getItem(sessionKey(roomCode));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredRoomSession>;
    if (
      typeof parsed.roomCode === 'string' &&
      typeof parsed.playerId === 'string' &&
      typeof parsed.sessionToken === 'string' &&
      typeof parsed.displayName === 'string'
    ) {
      return parsed as StoredRoomSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearRoomSession(roomCode: string): void {
  try {
    window.sessionStorage.removeItem(sessionKey(roomCode));
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Computes remaining countdown seconds using server clock offset.
 */
export function computeSecondsRemaining(
  phaseEndsAtIso: string | null,
  serverOffsetMs = 0,
): number {
  if (!phaseEndsAtIso) return 0;
  const endsAtMs = Date.parse(phaseEndsAtIso);
  if (Number.isNaN(endsAtMs)) return 0;
  const adjustedNowMs = Date.now() + serverOffsetMs;
  return Math.max(0, Math.ceil((endsAtMs - adjustedNowMs) / 1000));
}

async function invokeFunction<TResponse>(
  functionName: BackendFunctionName,
  body: object,
  sessionToken?: string,
): Promise<ApiCallResult<TResponse>> {
  if (!isSupabaseConfigured || !supabaseClient) {
    throw new ApiClientError(
      'CONFIG_ERROR',
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local.',
    );
  }

  const headers: Record<string, string> = {};
  if (sessionToken) {
    headers['x-session-token'] = sessionToken;
  }

  const { data, error } = await supabaseClient.functions.invoke<ApiResponse<TResponse>>(
    functionName,
    {
      body,
      headers,
    },
  );

  if (error) {
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try {
        const parsed = (await context.json()) as ApiResponse<TResponse>;
        if (parsed && parsed.ok === false) {
          throw new ApiClientError(
            parsed.error.code,
            parsed.error.message,
            context.status,
          );
        }
      } catch (innerErr) {
        if (innerErr instanceof ApiClientError) throw innerErr;
      }
    }
    throw new ApiClientError(
      'INTERNAL_ERROR',
      error.message || `Request to ${functionName} failed.`,
    );
  }

  if (!data) {
    throw new ApiClientError('INTERNAL_ERROR', `Empty response from ${functionName}.`);
  }

  if (data.ok === false) {
    throw new ApiClientError(data.error.code, data.error.message);
  }

  const serverTimeMs = Date.parse(data.serverTime);
  const serverOffsetMs = Number.isNaN(serverTimeMs) ? 0 : serverTimeMs - Date.now();

  return {
    data: data.data,
    serverTime: data.serverTime,
    serverOffsetMs,
  };
}

// ---------------------------------------------------------------------------
// Typed Edge Function Client Methods
// ---------------------------------------------------------------------------

export async function createRoom(
  req: CreateRoomRequest,
): Promise<ApiCallResult<CreateRoomResponse>> {
  const result = await invokeFunction<CreateRoomResponse>(
    BACKEND_FUNCTIONS.CREATE_ROOM,
    req,
  );
  saveRoomSession({
    roomCode: result.data.roomCode,
    playerId: result.data.playerId,
    sessionToken: result.data.sessionToken,
    displayName: req.displayName.trim(),
  });
  return result;
}

export async function joinRoom(
  req: JoinRoomRequest,
): Promise<ApiCallResult<JoinRoomResponse>> {
  const result = await invokeFunction<JoinRoomResponse>(
    BACKEND_FUNCTIONS.JOIN_ROOM,
    req,
  );
  saveRoomSession({
    roomCode: result.data.roomCode,
    playerId: result.data.playerId,
    sessionToken: result.data.sessionToken,
    displayName: req.displayName.trim(),
  });
  return result;
}

export async function getRoomState(
  req: GetRoomStateRequest,
): Promise<ApiCallResult<GetRoomStateResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<GetRoomStateResponse>(
    BACKEND_FUNCTIONS.GET_ROOM_STATE,
    { roomCode: req.roomCode },
    token,
  );
}

export async function leaveRoom(
  req: LeaveRoomRequest,
): Promise<ApiCallResult<LeaveRoomResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  const result = await invokeFunction<LeaveRoomResponse>(
    BACKEND_FUNCTIONS.LEAVE_ROOM,
    { roomCode: req.roomCode },
    token,
  );
  clearRoomSession(req.roomCode);
  return result;
}

export async function startGame(
  req: StartGameRequest,
): Promise<ApiCallResult<StartGameResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<StartGameResponse>(
    BACKEND_FUNCTIONS.START_GAME,
    { roomCode: req.roomCode },
    token,
  );
}

export async function submitAlibi(
  req: SubmitAlibiRequest,
): Promise<ApiCallResult<SubmitAlibiResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<SubmitAlibiResponse>(
    BACKEND_FUNCTIONS.SUBMIT_ALIBI,
    { roomCode: req.roomCode, text: req.text },
    token,
  );
}

export async function submitVote(
  req: SubmitVoteRequest,
): Promise<ApiCallResult<SubmitVoteResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<SubmitVoteResponse>(
    BACKEND_FUNCTIONS.SUBMIT_VOTE,
    { roomCode: req.roomCode, targetPlayerId: req.targetPlayerId },
    token,
  );
}

export async function revealResults(
  req: RevealResultsRequest,
): Promise<ApiCallResult<RevealResultsResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<RevealResultsResponse>(
    BACKEND_FUNCTIONS.REVEAL_RESULTS,
    { roomCode: req.roomCode },
    token,
  );
}

export async function playAgain(
  req: PlayAgainRequest,
): Promise<ApiCallResult<PlayAgainResponse>> {
  const token = req.sessionToken ?? loadRoomSession(req.roomCode)?.sessionToken;
  return invokeFunction<PlayAgainResponse>(
    BACKEND_FUNCTIONS.PLAY_AGAIN,
    { roomCode: req.roomCode },
    token,
  );
}
