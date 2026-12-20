import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createMockRoom,
  getCurrentMockSession,
  getMockRoom,
  getStartGameReadiness,
  joinMockRoom,
  leaveMockRoom,
  removeMockPlayer,
  setPlayerReady,
  startMockGame,
  updateMockRoomCapacity,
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

function setupThreePlayerRoom() {
  const storage = createMemoryStorage();
  const created = createMockRoom({ displayName: 'Host', maxPlayers: 5 }, { storage });
  assert.equal(created.ok, true);
  if (!created.ok) throw new Error('setup failed');

  const code = created.data.room.code;
  const hostId = created.data.player.id;

  const p2 = joinMockRoom({ roomCode: code, displayName: 'Dev' }, { storage });
  const p3 = joinMockRoom({ roomCode: code, displayName: 'Maya' }, { storage });
  assert.equal(p2.ok, true);
  assert.equal(p3.ok, true);
  if (!p2.ok || !p3.ok) throw new Error('setup join failed');

  return {
    storage,
    code,
    hostId,
    p2Id: p2.data.player.id,
    p3Id: p3.data.player.id,
  };
}

describe('lobby player ready status', () => {
  it('toggles a player ready status and blocks toggling another player', () => {
    const { storage, code, hostId, p2Id } = setupThreePlayerRoom();

    const updated = setPlayerReady(
      { roomCode: code, playerId: hostId, isReady: true, actorId: hostId },
      { storage },
    );
    assert.equal(updated.ok, true);
    if (updated.ok) {
      assert.equal(updated.data.players.find((p) => p.id === hostId)?.isReady, true);
      assert.equal(updated.data.players.find((p) => p.id === p2Id)?.isReady, false);
    }

    const unauthorized = setPlayerReady(
      { roomCode: code, playerId: p2Id, isReady: true, actorId: hostId },
      { storage },
    );
    assert.equal(unauthorized.ok, false);
    if (!unauthorized.ok) assert.equal(unauthorized.code, 'UNAUTHORIZED_ACTION');
  });
});

describe('lobby game start validation', () => {
  it('rejects non-host start attempts', () => {
    const { storage, code, p2Id } = setupThreePlayerRoom();
    const res = startMockGame({ roomCode: code, actorId: p2Id }, { storage });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'NOT_HOST');
  });

  it('requires at least 3 players before starting', () => {
    const storage = createMemoryStorage();
    const created = createMockRoom({ displayName: 'Host', maxPlayers: 4 }, { storage });
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const code = created.data.room.code;
    const hostId = created.data.player.id;
    const p2 = joinMockRoom({ roomCode: code, displayName: 'Dev' }, { storage });
    assert.equal(p2.ok, true);
    if (!p2.ok) return;

    setPlayerReady({ roomCode: code, playerId: hostId, isReady: true }, { storage });
    setPlayerReady({ roomCode: code, playerId: p2.data.player.id, isReady: true }, { storage });

    const res = startMockGame({ roomCode: code, actorId: hostId }, { storage });
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.code, 'NOT_ENOUGH_PLAYERS');
  });

  it('requires all players to be ready before starting', () => {
    const { storage, code, hostId, p2Id, p3Id } = setupThreePlayerRoom();

    setPlayerReady({ roomCode: code, playerId: hostId, isReady: true }, { storage });
    setPlayerReady({ roomCode: code, playerId: p2Id, isReady: true }, { storage });

    const notReady = startMockGame({ roomCode: code, actorId: hostId }, { storage });
    assert.equal(notReady.ok, false);
    if (!notReady.ok) assert.equal(notReady.code, 'PLAYERS_NOT_READY');

    // Ready final player -> start succeeds
    setPlayerReady({ roomCode: code, playerId: p3Id, isReady: true }, { storage });
    const roomBefore = getMockRoom(code, { storage });
    assert.equal(roomBefore.ok, true);
    if (roomBefore.ok) {
      assert.equal(getStartGameReadiness(roomBefore.data, hostId).canStart, true);
    }

    const started = startMockGame({ roomCode: code, actorId: hostId }, { storage });
    assert.equal(started.ok, true);
    if (started.ok) assert.equal(started.data.status, 'in-round');
  });
});

describe('lobby host player removal', () => {
  it('allows only the host to remove non-host players', () => {
    const { storage, code, hostId, p2Id, p3Id } = setupThreePlayerRoom();

    const nonHostAttempt = removeMockPlayer(
      { roomCode: code, actorId: p2Id, targetPlayerId: p3Id },
      { storage },
    );
    assert.equal(nonHostAttempt.ok, false);
    if (!nonHostAttempt.ok) assert.equal(nonHostAttempt.code, 'NOT_HOST');

    const selfHostAttempt = removeMockPlayer(
      { roomCode: code, actorId: hostId, targetPlayerId: hostId },
      { storage },
    );
    assert.equal(selfHostAttempt.ok, false);
    if (!selfHostAttempt.ok) assert.equal(selfHostAttempt.code, 'CANNOT_REMOVE_HOST');

    const missingAttempt = removeMockPlayer(
      { roomCode: code, actorId: hostId, targetPlayerId: 'nope' },
      { storage },
    );
    assert.equal(missingAttempt.ok, false);
    if (!missingAttempt.ok) assert.equal(missingAttempt.code, 'PLAYER_NOT_FOUND');

    const removed = removeMockPlayer(
      { roomCode: code, actorId: hostId, targetPlayerId: p2Id },
      { storage },
    );
    assert.equal(removed.ok, true);
    if (removed.ok) {
      assert.equal(removed.data.players.length, 2);
      assert.equal(removed.data.players.some((p) => p.id === p2Id), false);
    }
  });
});

describe('lobby host capacity changes', () => {
  it('enforces host-only, range 3-10, and >= current player count', () => {
    const { storage, code, hostId, p2Id } = setupThreePlayerRoom();

    const nonHost = updateMockRoomCapacity(
      { roomCode: code, actorId: p2Id, maxPlayers: 8 },
      { storage },
    );
    assert.equal(nonHost.ok, false);
    if (!nonHost.ok) assert.equal(nonHost.code, 'NOT_HOST');

    const outOfRange = updateMockRoomCapacity(
      { roomCode: code, actorId: hostId, maxPlayers: 12 },
      { storage },
    );
    assert.equal(outOfRange.ok, false);
    if (!outOfRange.ok) assert.equal(outOfRange.code, 'INVALID_MAX_PLAYERS');

    // Join a 4th player so capacity 3 becomes invalid
    const p4 = joinMockRoom({ roomCode: code, displayName: 'Kabir' }, { storage });
    assert.equal(p4.ok, true);

    const belowCount = updateMockRoomCapacity(
      { roomCode: code, actorId: hostId, maxPlayers: 3 },
      { storage },
    );
    assert.equal(belowCount.ok, false);
    if (!belowCount.ok) assert.equal(belowCount.code, 'CAPACITY_BELOW_COUNT');

    const valid = updateMockRoomCapacity(
      { roomCode: code, actorId: hostId, maxPlayers: 10 },
      { storage },
    );
    assert.equal(valid.ok, true);
    if (valid.ok) assert.equal(valid.data.maxPlayers, 10);
  });
});

describe('leaving a room', () => {
  it('transfers host when host leaves, clears session, and removes empty room', () => {
    const { storage, code, hostId, p2Id, p3Id } = setupThreePlayerRoom();

    // Currently session belongs to p3 (last joined)
    assert.equal(getCurrentMockSession({ storage })?.playerId, p3Id);
    const p3Left = leaveMockRoom({ roomCode: code, playerId: p3Id }, { storage });
    assert.equal(p3Left.ok, true);
    assert.equal(getCurrentMockSession({ storage }), null);

    // Host leaves -> p2 promoted to host
    const hostLeft = leaveMockRoom({ roomCode: code, playerId: hostId }, { storage });
    assert.equal(hostLeft.ok, true);
    if (hostLeft.ok && hostLeft.data.room) {
      assert.equal(hostLeft.data.room.hostId, p2Id);
      assert.equal(hostLeft.data.room.players.find((p) => p.id === p2Id)?.isHost, true);
    }

    // Last player leaves -> room deleted
    const lastLeft = leaveMockRoom({ roomCode: code, playerId: p2Id }, { storage });
    assert.equal(lastLeft.ok, true);
    if (lastLeft.ok) assert.equal(lastLeft.data.room, null);

    const lookup = getMockRoom(code, { storage });
    assert.equal(lookup.ok, false);
    if (!lookup.ok) assert.equal(lookup.code, 'ROOM_NOT_FOUND');
  });
});
