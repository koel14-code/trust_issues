import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateRoomCode,
  isValidMaxPlayers,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  ROOM_CODE_LENGTH,
  validateDisplayName,
} from '../src/lib/roomCode.ts';
import {
  createMockRoom,
  getCurrentMockSession,
  getMockRoom,
  joinMockRoom,
  MOCK_ROOM_TTL_MS,
  type StorageLike,
} from '../src/services/mockRoomService.ts';

function createMemoryStorage(): StorageLike {
  const data = new Map<string, string>();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

describe('room code utilities', () => {
  it('generates 6-character uppercase codes and avoids collisions', () => {
    const values = [
      // First attempt produces AAAAAA (taken)
      0, 0, 0, 0, 0, 0,
      // Second attempt produces BBBBBB
      0.04, 0.04, 0.04, 0.04, 0.04, 0.04,
    ];
    let cursor = 0;
    const randomFn = () => values[cursor++ % values.length];

    const code = generateRoomCode(['AAAAAA'], randomFn);
    assert.equal(code.length, ROOM_CODE_LENGTH);
    assert.equal(code, 'BBBBBB');
    assert.equal(isValidRoomCodeFormat(code), true);
  });

  it('normalizes and validates room code format strictly (6 alphanumeric chars)', () => {
    assert.equal(normalizeRoomCode('ab-c123xyz'), 'ABC123');
    assert.equal(isValidRoomCodeFormat('DEMO60'), true);
    assert.equal(isValidRoomCodeFormat('demo60'), true);
    assert.equal(isValidRoomCodeFormat('ABC'), false);
    assert.equal(isValidRoomCodeFormat('ABCDEFGH'), false);
    assert.equal(isValidRoomCodeFormat('AB$123'), false);
  });

  it('validates display names between 2 and 16 characters', () => {
    assert.deepEqual(validateDisplayName('  Maya   R  '), { ok: true, value: 'Maya R' });
    assert.equal(validateDisplayName('A').ok, false);
    assert.equal(validateDisplayName('   ').ok, false);
    assert.equal(validateDisplayName('ThisNameIsWayTooLong').ok, false);
  });

  it('validates max players between 3 and 10 integers', () => {
    assert.equal(isValidMaxPlayers(3), true);
    assert.equal(isValidMaxPlayers(10), true);
    assert.equal(isValidMaxPlayers(2), false);
    assert.equal(isValidMaxPlayers(11), false);
    assert.equal(isValidMaxPlayers(4.5), false);
  });
});

describe('mockRoomService', () => {
  it('creates a room, tracks the host, and persists current session', () => {
    const storage = createMemoryStorage();
    const now = () => Date.parse('2026-12-20T06:00:00.000Z');

    const created = createMockRoom(
      { displayName: 'Koel', maxPlayers: 4 },
      { storage, now },
    );

    assert.equal(created.ok, true);
    if (!created.ok) return;

    assert.equal(created.data.room.code.length, 6);
    assert.equal(created.data.room.maxPlayers, 4);
    assert.equal(created.data.room.players.length, 1);
    assert.equal(created.data.player.isHost, true);
    assert.equal(created.data.room.hostId, created.data.player.id);

    const session = getCurrentMockSession({ storage });
    assert.equal(session?.roomCode, created.data.room.code);
    assert.equal(session?.playerId, created.data.player.id);
  });

  it('rejects invalid display name or player count on create', () => {
    const storage = createMemoryStorage();
    const badName = createMockRoom({ displayName: 'X', maxPlayers: 5 }, { storage });
    assert.equal(badName.ok, false);
    if (!badName.ok) assert.equal(badName.code, 'INVALID_NAME');

    const badCount = createMockRoom({ displayName: 'Maya', maxPlayers: 12 }, { storage });
    assert.equal(badCount.ok, false);
    if (!badCount.ok) assert.equal(badCount.code, 'INVALID_MAX_PLAYERS');
  });

  it('allows joining an existing room with case-insensitive room code', () => {
    const storage = createMemoryStorage();
    const created = createMockRoom({ displayName: 'Koel', maxPlayers: 3 }, { storage });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const joined = joinMockRoom(
      {
        roomCode: created.data.room.code.toLowerCase(),
        displayName: 'Dev',
      },
      { storage },
    );

    assert.equal(joined.ok, true);
    if (!joined.ok) return;

    assert.equal(joined.data.room.players.length, 2);
    assert.equal(joined.data.player.isHost, false);
    assert.equal(joined.data.player.displayName, 'Dev');
  });

  it('prevents duplicate player names inside the same room', () => {
    const storage = createMemoryStorage();
    const created = createMockRoom({ displayName: 'Maya', maxPlayers: 4 }, { storage });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const dup = joinMockRoom(
      { roomCode: created.data.room.code, displayName: 'maya' },
      { storage },
    );

    assert.equal(dup.ok, false);
    if (!dup.ok) assert.equal(dup.code, 'DUPLICATE_PLAYER');
  });

  it('rejects joining a full room', () => {
    const storage = createMemoryStorage();
    const created = createMockRoom({ displayName: 'P1', maxPlayers: 3 }, { storage });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const code = created.data.room.code;
    assert.equal(joinMockRoom({ roomCode: code, displayName: 'P2' }, { storage }).ok, true);
    assert.equal(joinMockRoom({ roomCode: code, displayName: 'P3' }, { storage }).ok, true);

    const overflow = joinMockRoom({ roomCode: code, displayName: 'P4' }, { storage });
    assert.equal(overflow.ok, false);
    if (!overflow.ok) assert.equal(overflow.code, 'ROOM_FULL');
  });

  it('handles invalid, missing, and expired rooms cleanly', () => {
    const storage = createMemoryStorage();
    const startMs = Date.parse('2026-12-20T06:00:00.000Z');

    const badFormat = joinMockRoom(
      { roomCode: 'BAD', displayName: 'Dev' },
      { storage, now: () => startMs },
    );
    assert.equal(badFormat.ok, false);
    if (!badFormat.ok) assert.equal(badFormat.code, 'INVALID_CODE');

    const missing = joinMockRoom(
      { roomCode: 'ZZZZZZ', displayName: 'Dev' },
      { storage, now: () => startMs },
    );
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.code, 'ROOM_NOT_FOUND');

    const created = createMockRoom(
      { displayName: 'Host', maxPlayers: 4 },
      { storage, now: () => startMs },
    );
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const afterExpiry = () => startMs + MOCK_ROOM_TTL_MS + 1000;
    const expiredRead = getMockRoom(created.data.room.code, { storage, now: afterExpiry });
    assert.equal(expiredRead.ok, false);
    if (!expiredRead.ok) assert.equal(expiredRead.code, 'ROOM_EXPIRED');

    const expiredJoin = joinMockRoom(
      { roomCode: created.data.room.code, displayName: 'Late' },
      { storage, now: afterExpiry },
    );
    assert.equal(expiredJoin.ok, false);
    if (!expiredJoin.ok) assert.equal(expiredJoin.code, 'ROOM_EXPIRED');
  });
});
