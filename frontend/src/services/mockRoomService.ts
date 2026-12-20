import {
  generateRoomCode,
  isValidMaxPlayers,
  isValidRoomCodeFormat,
  MAX_MAX_PLAYERS,
  MIN_MAX_PLAYERS,
  normalizeRoomCode,
  validateDisplayName,
} from '../lib/roomCode.ts';
import type {
  MockRoom,
  MockRoomPlayer,
  MockRoomSession,
  RoomOperationResult,
  StartGameReadiness,
} from '../types/room.ts';

/**
 * FRONTEND-ONLY MOCK ROOM STORE (`sessionStorage`).
 *
 * This service exists purely to let users test the Create Room -> Join Room -> Lobby UI
 * flow before the real Supabase Edge Functions (`backend/functions/*`) and PostgreSQL
 * schema (`database/`) are connected.
 *
 * It is NOT real multiplayer and does NOT sync across different devices or browser tabs.
 */

export const MOCK_ROOMS_STORAGE_KEY = 'trust_issues_mock_rooms_v1';
export const MOCK_SESSION_STORAGE_KEY = 'trust_issues_mock_session_v1';
export const MOCK_ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours
export const MIN_START_PLAYERS = 3;

const DEMO_NAMES = ['Dev', 'Maya', 'Ananya', 'Kabir', 'Rohan', 'Zara', 'Vikram', 'Neha', 'Tara'];

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface MockRoomOptions {
  storage?: StorageLike;
  now?: () => number;
  randomFn?: () => number;
}

// Fallback store when sessionStorage is unavailable (e.g., restricted environments or tests).
const memoryFallback = new Map<string, string>();
const fallbackStorage: StorageLike = {
  getItem: (key) => memoryFallback.get(key) ?? null,
  setItem: (key, value) => {
    memoryFallback.set(key, value);
  },
  removeItem: (key) => {
    memoryFallback.delete(key);
  },
};

function resolveStorage(options?: MockRoomOptions): StorageLike {
  if (options?.storage) return options.storage;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Fall back safely if storage access is blocked.
  }
  return fallbackStorage;
}

function resolveNow(options?: MockRoomOptions): number {
  return options?.now ? options.now() : Date.now();
}

function normalizeStoredRoom(room: MockRoom): MockRoom {
  return {
    ...room,
    players: room.players.map((player) => ({
      ...player,
      isReady: Boolean(player.isReady),
    })),
  };
}

function readRoomsMap(storage: StorageLike): Record<string, MockRoom> {
  try {
    const raw = storage.getItem(MOCK_ROOMS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, MockRoom>;
    }
  } catch {
    // Ignore corrupted storage entries.
  }
  return {};
}

function writeRoomsMap(storage: StorageLike, rooms: Record<string, MockRoom>): void {
  storage.setItem(MOCK_ROOMS_STORAGE_KEY, JSON.stringify(rooms));
}

function saveSession(storage: StorageLike, session: MockRoomSession): void {
  storage.setItem(MOCK_SESSION_STORAGE_KEY, JSON.stringify(session));
}

function readSession(storage: StorageLike): MockRoomSession | null {
  try {
    const raw = storage.getItem(MOCK_SESSION_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MockRoomSession;
  } catch {
    return null;
  }
}

function makePlayerId(nowMs: number, playerCount: number): string {
  const randomSuffix = Math.floor(Math.random() * 100000)
    .toString(36)
    .padStart(3, '0');
  return `mock-player-${nowMs.toString(36)}-${playerCount}-${randomSuffix}`;
}

function loadActiveRoom(
  rawCode: string,
  options?: MockRoomOptions,
): RoomOperationResult<{ room: MockRoom; rooms: Record<string, MockRoom>; storage: StorageLike; nowMs: number }> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeFormat(rawCode)) {
    return {
      ok: false,
      code: 'INVALID_CODE',
      message: 'Room code must be exactly 6 letters or numbers.',
    };
  }

  const storage = resolveStorage(options);
  const nowMs = resolveNow(options);
  const rooms = readRoomsMap(storage);
  const stored = rooms[code];

  if (!stored) {
    return {
      ok: false,
      code: 'ROOM_NOT_FOUND',
      message: `No mock room found with code ${code} in this browser session.`,
    };
  }

  const room = normalizeStoredRoom(stored);
  if (isRoomExpired(room, nowMs)) {
    return {
      ok: false,
      code: 'ROOM_EXPIRED',
      message: `Room ${code} has expired. Create a new room to play.`,
    };
  }

  return { ok: true, data: { room, rooms, storage, nowMs } };
}

export function isRoomExpired(room: MockRoom, nowMs: number): boolean {
  const expiryMs = Date.parse(room.expiresAt);
  return Number.isNaN(expiryMs) || nowMs >= expiryMs;
}

export function listMockRooms(options?: MockRoomOptions): MockRoom[] {
  const storage = resolveStorage(options);
  const nowMs = resolveNow(options);
  const rooms = readRoomsMap(storage);

  return Object.values(rooms)
    .map(normalizeStoredRoom)
    .filter((room) => !isRoomExpired(room, nowMs));
}

export function getMockRoom(
  rawCode: string,
  options?: MockRoomOptions,
): RoomOperationResult<MockRoom> {
  const loaded = loadActiveRoom(rawCode, options);
  if (!loaded.ok) return loaded;
  return { ok: true, data: loaded.data.room };
}

export function createMockRoom(
  input: { displayName: string; maxPlayers: number },
  options?: MockRoomOptions,
): RoomOperationResult<{ room: MockRoom; player: MockRoomPlayer }> {
  const nameResult = validateDisplayName(input.displayName);
  if (!nameResult.ok) {
    return { ok: false, code: 'INVALID_NAME', message: nameResult.message };
  }

  if (!isValidMaxPlayers(input.maxPlayers)) {
    return {
      ok: false,
      code: 'INVALID_MAX_PLAYERS',
      message: `Max players must be a whole number between ${MIN_MAX_PLAYERS} and ${MAX_MAX_PLAYERS}.`,
    };
  }

  const storage = resolveStorage(options);
  const nowMs = resolveNow(options);
  const rooms = readRoomsMap(storage);

  for (const [key, existing] of Object.entries(rooms)) {
    if (isRoomExpired(existing, nowMs)) {
      delete rooms[key];
    }
  }

  const code = generateRoomCode(Object.keys(rooms), options?.randomFn);
  const createdAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + MOCK_ROOM_TTL_MS).toISOString();

  const hostPlayer: MockRoomPlayer = {
    id: makePlayerId(nowMs, 0),
    displayName: nameResult.value,
    isHost: true,
    isReady: false,
    joinedAt: createdAt,
    avatarVariant: 0,
  };

  const room: MockRoom = {
    code,
    mode: 'WHO DID IT?',
    status: 'waiting',
    hostId: hostPlayer.id,
    maxPlayers: input.maxPlayers,
    players: [hostPlayer],
    createdAt,
    expiresAt,
  };

  rooms[code] = room;
  writeRoomsMap(storage, rooms);
  saveSession(storage, {
    roomCode: code,
    playerId: hostPlayer.id,
    displayName: hostPlayer.displayName,
  });

  return { ok: true, data: { room, player: hostPlayer } };
}

export function joinMockRoom(
  input: { roomCode: string; displayName: string },
  options?: MockRoomOptions,
): RoomOperationResult<{ room: MockRoom; player: MockRoomPlayer }> {
  const nameResult = validateDisplayName(input.displayName);
  if (!nameResult.ok) {
    return { ok: false, code: 'INVALID_NAME', message: nameResult.message };
  }

  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage, nowMs } = loaded.data;

  const normalizedTargetName = nameResult.value.toLowerCase();
  const duplicate = room.players.some(
    (existing) => existing.displayName.toLowerCase() === normalizedTargetName,
  );
  if (duplicate) {
    return {
      ok: false,
      code: 'DUPLICATE_PLAYER',
      message: `"${nameResult.value}" is already in room ${room.code}. Pick a different display name.`,
    };
  }

  if (room.players.length >= room.maxPlayers) {
    return {
      ok: false,
      code: 'ROOM_FULL',
      message: `Room ${room.code} is full (${room.players.length}/${room.maxPlayers} players).`,
    };
  }

  const player: MockRoomPlayer = {
    id: makePlayerId(nowMs, room.players.length),
    displayName: nameResult.value,
    isHost: false,
    isReady: false,
    joinedAt: new Date(nowMs).toISOString(),
    avatarVariant: (room.players.length % 5) as 0 | 1 | 2 | 3 | 4,
  };

  const updatedRoom: MockRoom = {
    ...room,
    players: [...room.players, player],
  };

  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  saveSession(storage, {
    roomCode: room.code,
    playerId: player.id,
    displayName: player.displayName,
  });

  return { ok: true, data: { room: updatedRoom, player } };
}

/**
 * Toggles a player's ready state. When `actorId` is provided, only that player
 * can toggle their own status.
 */
export function setPlayerReady(
  input: { roomCode: string; playerId: string; isReady: boolean; actorId?: string },
  options?: MockRoomOptions,
): RoomOperationResult<MockRoom> {
  if (input.actorId !== undefined && input.actorId !== input.playerId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED_ACTION',
      message: 'You can only update your own ready status.',
    };
  }

  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage } = loaded.data;
  const targetExists = room.players.some((player) => player.id === input.playerId);
  if (!targetExists) {
    return {
      ok: false,
      code: 'PLAYER_NOT_FOUND',
      message: 'Player not found in this room.',
    };
  }

  const updatedRoom: MockRoom = {
    ...room,
    players: room.players.map((player) =>
      player.id === input.playerId ? { ...player, isReady: input.isReady } : player,
    ),
  };

  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  return { ok: true, data: updatedRoom };
}

export function getStartGameReadiness(room: MockRoom, actorId: string | null): StartGameReadiness {
  const isHost = Boolean(actorId && actorId === room.hostId);
  const readyCount = room.players.filter((player) => player.isReady).length;
  const hasMinPlayers = room.players.length >= MIN_START_PLAYERS;
  const allPlayersReady = room.players.length > 0 && readyCount === room.players.length;

  let reason: string | null = null;
  if (!isHost) {
    reason = 'Only the host can start the game.';
  } else if (!hasMinPlayers) {
    reason = `Need at least ${MIN_START_PLAYERS} players (${room.players.length}/${MIN_START_PLAYERS} joined).`;
  } else if (!allPlayersReady) {
    reason = `Waiting for everyone to ready up (${readyCount}/${room.players.length} ready).`;
  }

  return {
    canStart: isHost && hasMinPlayers && allPlayersReady,
    isHost,
    hasMinPlayers,
    allPlayersReady,
    readyCount,
    reason,
  };
}

export function startMockGame(
  input: { roomCode: string; actorId: string },
  options?: MockRoomOptions,
): RoomOperationResult<MockRoom> {
  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage } = loaded.data;
  const readiness = getStartGameReadiness(room, input.actorId);

  if (!readiness.isHost) {
    return { ok: false, code: 'NOT_HOST', message: 'Only the host can start the game.' };
  }
  if (!readiness.hasMinPlayers) {
    return {
      ok: false,
      code: 'NOT_ENOUGH_PLAYERS',
      message: `At least ${MIN_START_PLAYERS} players are required to start.`,
    };
  }
  if (!readiness.allPlayersReady) {
    return {
      ok: false,
      code: 'PLAYERS_NOT_READY',
      message: 'All players must be marked ready before starting.',
    };
  }

  const updatedRoom: MockRoom = { ...room, status: 'in-round' };
  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  return { ok: true, data: updatedRoom };
}

export function removeMockPlayer(
  input: { roomCode: string; actorId: string; targetPlayerId: string },
  options?: MockRoomOptions,
): RoomOperationResult<MockRoom> {
  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage } = loaded.data;

  if (input.actorId !== room.hostId) {
    return { ok: false, code: 'NOT_HOST', message: 'Only the host can remove players.' };
  }
  if (input.targetPlayerId === room.hostId) {
    return {
      ok: false,
      code: 'CANNOT_REMOVE_HOST',
      message: 'The host cannot remove themselves from the room.',
    };
  }

  const target = room.players.find((player) => player.id === input.targetPlayerId);
  if (!target) {
    return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found in this room.' };
  }

  const updatedRoom: MockRoom = {
    ...room,
    players: room.players.filter((player) => player.id !== input.targetPlayerId),
  };

  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);

  const session = readSession(storage);
  if (session?.roomCode === room.code && session.playerId === input.targetPlayerId) {
    storage.removeItem(MOCK_SESSION_STORAGE_KEY);
  }

  return { ok: true, data: updatedRoom };
}

export function updateMockRoomCapacity(
  input: { roomCode: string; actorId: string; maxPlayers: number },
  options?: MockRoomOptions,
): RoomOperationResult<MockRoom> {
  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage } = loaded.data;

  if (input.actorId !== room.hostId) {
    return {
      ok: false,
      code: 'NOT_HOST',
      message: 'Only the host can change room capacity.',
    };
  }
  if (!isValidMaxPlayers(input.maxPlayers)) {
    return {
      ok: false,
      code: 'INVALID_MAX_PLAYERS',
      message: `Max players must be a whole number between ${MIN_MAX_PLAYERS} and ${MAX_MAX_PLAYERS}.`,
    };
  }
  if (input.maxPlayers < room.players.length) {
    return {
      ok: false,
      code: 'CAPACITY_BELOW_COUNT',
      message: `Cannot set capacity below current player count (${room.players.length}).`,
    };
  }

  const updatedRoom: MockRoom = { ...room, maxPlayers: input.maxPlayers };
  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  return { ok: true, data: updatedRoom };
}

export function leaveMockRoom(
  input: { roomCode: string; playerId: string },
  options?: MockRoomOptions,
): RoomOperationResult<{ room: MockRoom | null }> {
  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) {
    const storage = resolveStorage(options);
    const session = readSession(storage);
    if (session?.roomCode === normalizeRoomCode(input.roomCode)) {
      storage.removeItem(MOCK_SESSION_STORAGE_KEY);
    }
    return loaded;
  }

  const { room, rooms, storage } = loaded.data;
  const remaining = room.players.filter((player) => player.id !== input.playerId);

  if (remaining.length === room.players.length) {
    return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player is not in this room.' };
  }

  const session = readSession(storage);
  if (session?.roomCode === room.code && session.playerId === input.playerId) {
    storage.removeItem(MOCK_SESSION_STORAGE_KEY);
  }

  if (remaining.length === 0) {
    delete rooms[room.code];
    writeRoomsMap(storage, rooms);
    return { ok: true, data: { room: null } };
  }

  const leavingWasHost = input.playerId === room.hostId;
  const nextHostId = leavingWasHost ? remaining[0].id : room.hostId;
  const updatedPlayers = remaining.map((player) => ({
    ...player,
    isHost: player.id === nextHostId,
  }));

  const updatedRoom: MockRoom = {
    ...room,
    hostId: nextHostId,
    players: updatedPlayers,
  };

  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  return { ok: true, data: { room: updatedRoom } };
}

/**
 * DEMO HELPER ONLY: switches the active local viewer to another mock player
 * inside the same tab so evaluators can test host vs. non-host UI states.
 */
export function switchMockSessionPlayer(
  input: { roomCode: string; playerId: string },
  options?: MockRoomOptions,
): RoomOperationResult<MockRoomSession> {
  const loaded = loadActiveRoom(input.roomCode, options);
  if (!loaded.ok) return loaded;

  const { room, storage } = loaded.data;
  const target = room.players.find((player) => player.id === input.playerId);
  if (!target) {
    return { ok: false, code: 'PLAYER_NOT_FOUND', message: 'Player not found in this room.' };
  }

  const nextSession: MockRoomSession = {
    roomCode: room.code,
    playerId: target.id,
    displayName: target.displayName,
  };
  saveSession(storage, nextSession);
  return { ok: true, data: nextSession };
}

/**
 * DEMO HELPER ONLY: adds a mock player directly into a local room (without changing
 * the current viewer session) so one tester can quickly exercise lobby rules.
 */
export function addMockDemoPlayer(
  rawCode: string,
  options?: MockRoomOptions,
): RoomOperationResult<{ room: MockRoom; player: MockRoomPlayer }> {
  const loaded = loadActiveRoom(rawCode, options);
  if (!loaded.ok) return loaded;

  const { room, rooms, storage, nowMs } = loaded.data;
  if (room.players.length >= room.maxPlayers) {
    return {
      ok: false,
      code: 'ROOM_FULL',
      message: `Room ${room.code} is full (${room.players.length}/${room.maxPlayers} players).`,
    };
  }

  const taken = new Set(room.players.map((p) => p.displayName.toLowerCase()));
  const chosenName =
    DEMO_NAMES.find((name) => !taken.has(name.toLowerCase())) ??
    `Guest ${room.players.length + 1}`;

  const player: MockRoomPlayer = {
    id: makePlayerId(nowMs, room.players.length),
    displayName: chosenName,
    isHost: false,
    isReady: false,
    joinedAt: new Date(nowMs).toISOString(),
    avatarVariant: (room.players.length % 5) as 0 | 1 | 2 | 3 | 4,
  };

  const updatedRoom: MockRoom = { ...room, players: [...room.players, player] };
  rooms[room.code] = updatedRoom;
  writeRoomsMap(storage, rooms);
  return { ok: true, data: { room: updatedRoom, player } };
}

export function getCurrentMockSession(options?: MockRoomOptions): MockRoomSession | null {
  return readSession(resolveStorage(options));
}

export function clearCurrentMockSession(options?: MockRoomOptions): void {
  resolveStorage(options).removeItem(MOCK_SESSION_STORAGE_KEY);
}

export function buildInviteUrl(roomCode: string, origin?: string): string {
  const code = normalizeRoomCode(roomCode);
  const baseOrigin =
    origin ?? (typeof window !== 'undefined' ? window.location.origin : '');
  return `${baseOrigin}/join?code=${encodeURIComponent(code)}`;
}
