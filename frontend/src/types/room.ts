export type RoomStatus = 'preview' | 'waiting' | 'in-round' | 'finished' | 'expired';

export interface RoomPlaceholderMeta {
  code: string;
  status: RoomStatus;
  mode: 'WHO DID IT?';
}

export interface MockRoomPlayer {
  id: string;
  displayName: string;
  isHost: boolean;
  isReady: boolean;
  joinedAt: string;
  avatarVariant: 0 | 1 | 2 | 3 | 4;
}

export interface MockRoom {
  code: string;
  mode: 'WHO DID IT?';
  status: Exclude<RoomStatus, 'preview'>;
  hostId: string;
  maxPlayers: number;
  players: MockRoomPlayer[];
  createdAt: string;
  expiresAt: string;
}

export interface MockRoomSession {
  roomCode: string;
  playerId: string;
  displayName: string;
}

export type RoomOperationErrorCode =
  | 'INVALID_NAME'
  | 'INVALID_CODE'
  | 'INVALID_MAX_PLAYERS'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_EXPIRED'
  | 'ROOM_FULL'
  | 'DUPLICATE_PLAYER'
  | 'NOT_HOST'
  | 'PLAYER_NOT_FOUND'
  | 'CANNOT_REMOVE_HOST'
  | 'CAPACITY_BELOW_COUNT'
  | 'NOT_ENOUGH_PLAYERS'
  | 'PLAYERS_NOT_READY'
  | 'UNAUTHORIZED_ACTION';

export type RoomOperationResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: RoomOperationErrorCode; message: string };

export interface StartGameReadiness {
  canStart: boolean;
  isHost: boolean;
  hasMinPlayers: boolean;
  allPlayersReady: boolean;
  readyCount: number;
  reason: string | null;
}
