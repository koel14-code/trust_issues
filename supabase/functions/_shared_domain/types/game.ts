export type RoleId = 'innocent' | 'detective' | 'culprit';

export type RoomStatus = 'waiting' | 'in-round' | 'finished' | 'expired';

export type GamePhaseId =
  | 'role-reveal'
  | 'incident-reveal'
  | 'alibi-submission'
  | 'investigation'
  | 'voting'
  | 'final-reveal';

export type RoundOutcome =
  | 'group-wins'
  | 'culprit-wins'
  | 'tie-culprit-escapes';

export interface PublicPlayerView {
  id: string;
  displayName: string;
  isHost: boolean;
  isConnected?: boolean;
  joinedAt: string;
}

export interface PrivatePlayerState {
  playerId: string;
  role: RoleId;
  /** Present only for the Detective role. Never include in public room snapshots. */
  privateClue: string | null;
}

export interface IncidentPublicView {
  id: string;
  headline: string;
  context: string;
  location: string;
}

export interface AlibiView {
  playerId: string;
  displayName?: string;
  text: string;
  submittedAt?: string;
}

export interface VoteEntry {
  voterId: string;
  targetPlayerId: string;
}

export interface RoundResults {
  roundId: string;
  culpritPlayerId: string;
  culpritName: string;
  detectivePlayerId: string;
  detectiveName: string;
  detectiveClue: string;
  voteCounts: Record<string, number>;
  votes: VoteEntry[];
  topVotedPlayerIds: string[];
  outcome: RoundOutcome;
  reason: string;
}

export interface PublicRoomSnapshot {
  roomId?: string;
  roomCode: string;
  status: RoomStatus;
  hostPlayerId?: string | null;
  currentRoundId?: string | null;
  roundNumber?: number;
  currentPhase: GamePhaseId | null;
  roundStartedAt?: string | null;
  phaseEndsAt: string | null;
  expiresAt?: string;
  serverTime?: string;
  players: PublicPlayerView[];
  incidentHeadline: string | null;
  incident?: IncidentPublicView | null;
  /** Revealed only after the Alibi Submission phase ends. */
  alibis: AlibiView[] | null;
  alibiCount?: number;
  voteCount: number;
  totalPlayers: number;
  results?: RoundResults | null;
}

// ---------------------------------------------------------------------------
// API Envelope & Error Codes
// ---------------------------------------------------------------------------

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_HOST'
  | 'NOT_FOUND'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_EXPIRED'
  | 'ROOM_FULL'
  | 'GAME_ALREADY_STARTED'
  | 'INVALID_ROOM_CODE'
  | 'INVALID_NAME'
  | 'NAME_TAKEN'
  | 'INVALID_ALIBI'
  | 'INVALID_STATE'
  | 'NOT_ENOUGH_PLAYERS'
  | 'WRONG_PHASE'
  | 'DEADLINE_PASSED'
  | 'ALREADY_SUBMITTED'
  | 'DUPLICATE_VOTE'
  | 'SELF_VOTE_NOT_ALLOWED'
  | 'INVALID_TARGET'
  | 'CONFIG_ERROR'
  | 'INTERNAL_ERROR';

export interface ApiErrorBody {
  code: ApiErrorCode;
  message: string;
}

export interface ApiSuccessResponse<T> {
  ok: true;
  data: T;
  serverTime: string;
}

export interface ApiErrorResponse {
  ok: false;
  error: ApiErrorBody;
  serverTime: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// ---------------------------------------------------------------------------
// Edge Function Request / Response Contracts
// ---------------------------------------------------------------------------

export interface CreateRoomRequest {
  displayName: string;
}

export interface CreateRoomResponse {
  roomId: string;
  roomCode: string;
  playerId: string;
  /** One-time per-room session token. Keep in sessionStorage; never logged or shared. */
  sessionToken: string;
  snapshot: PublicRoomSnapshot;
}

export interface JoinRoomRequest {
  roomCode: string;
  displayName: string;
}

export interface JoinRoomResponse {
  roomId: string;
  roomCode: string;
  playerId: string;
  /** One-time per-room session token. Keep in sessionStorage; never logged or shared. */
  sessionToken: string;
  snapshot: PublicRoomSnapshot;
}

export interface GetRoomStateRequest {
  roomCode: string;
  sessionToken?: string;
}

export interface GetRoomStateResponse {
  snapshot: PublicRoomSnapshot;
  privateState: PrivatePlayerState | null;
  hasSubmittedAlibi: boolean;
  myVoteTargetId: string | null;
}

export interface LeaveRoomRequest {
  roomCode: string;
  sessionToken?: string;
}

export interface LeaveRoomResponse {
  roomCode: string;
  removedPlayerId: string;
  roomDeleted: boolean;
  newHostPlayerId: string | null;
}

export interface StartGameRequest {
  roomCode: string;
  sessionToken?: string;
}

export interface StartGameResponse {
  roundId: string;
  roundNumber: number;
  snapshot: PublicRoomSnapshot;
  /** Only the host's own secret role/clue — other players fetch theirs via get-room-state. */
  privateState: PrivatePlayerState;
}

export interface SubmitAlibiRequest {
  roomCode: string;
  text: string;
  sessionToken?: string;
}

export interface SubmitAlibiResponse {
  submittedAt: string;
  alibiCount: number;
  totalPlayers: number;
  phaseAdvanced: boolean;
  currentPhase: GamePhaseId;
  phaseEndsAt: string | null;
}

export interface SubmitVoteRequest {
  roomCode: string;
  targetPlayerId: string;
  sessionToken?: string;
}

export interface SubmitVoteResponse {
  submittedAt: string;
  voteCount: number;
  totalPlayers: number;
  roundFinalized: boolean;
  results: RoundResults | null;
}

export interface RevealResultsRequest {
  roomCode: string;
  sessionToken?: string;
}

export interface RevealResultsResponse {
  results: RoundResults;
  snapshot: PublicRoomSnapshot;
}

export interface PlayAgainRequest {
  roomCode: string;
  sessionToken?: string;
}

export interface PlayAgainResponse {
  snapshot: PublicRoomSnapshot;
}

export interface CleanupRoomsResponse {
  deletedRooms: number;
}

// ---------------------------------------------------------------------------
// Supabase Realtime Public Broadcast & Presence Contracts
// ---------------------------------------------------------------------------

/** Ephemeral online roster tracked via Supabase Realtime Presence (no DB writes). */
export interface RoomPresencePayload {
  playerId: string;
  displayName: string;
  isHost: boolean;
  joinedAt: string;
}

/**
 * Public Broadcast payloads only!
 * SECURITY INVARIANT: Never add `role`, `privateClue`, `sessionToken`, or
 * unrevealed vote targets to any event in this map.
 */
export interface RealtimeBroadcastEventMap {
  player_joined: {
    roomCode: string;
    player: PublicPlayerView;
    playerCount: number;
    serverTime: string;
  };
  player_left: {
    roomCode: string;
    playerId: string;
    playerCount: number;
    newHostPlayerId: string | null;
    serverTime: string;
  };
  host_changed: {
    roomCode: string;
    hostPlayerId: string;
    serverTime: string;
  };
  phase_changed: {
    roomCode: string;
    roundId: string;
    phase: GamePhaseId;
    roundStartedAt: string;
    phaseEndsAt: string;
    incident: IncidentPublicView | null;
    alibis: AlibiView[] | null;
    serverTime: string;
  };
  alibi_count_updated: {
    roomCode: string;
    roundId: string;
    alibiCount: number;
    totalPlayers: number;
    serverTime: string;
  };
  vote_count_updated: {
    roomCode: string;
    roundId: string;
    voteCount: number;
    totalPlayers: number;
    serverTime: string;
  };
  results_revealed: {
    roomCode: string;
    roundId: string;
    results: RoundResults;
    phaseEndsAt: string;
    serverTime: string;
  };
  room_reset: {
    roomCode: string;
    status: RoomStatus;
    serverTime: string;
  };
  room_expired: {
    roomCode: string;
    reason: string;
    serverTime: string;
  };
}

export type RealtimeEventName = keyof RealtimeBroadcastEventMap;
