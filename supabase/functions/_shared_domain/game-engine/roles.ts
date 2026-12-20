import type { RoleId } from '../types/game.ts';
import { MAX_PLAYERS, MIN_PLAYERS } from '../validation/room.ts';

export interface AssignedPlayerRole {
  playerId: string;
  role: RoleId;
  privateClue: string | null;
}

/**
 * Cryptographically strong random integer in `[0, maxExclusive)` using Web Crypto,
 * compatible with both Deno (Edge Functions) and Node.js 20+.
 */
export function secureRandomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error(`maxExclusive must be a positive integer, got ${maxExclusive}`);
  }
  const range = 0x100000000;
  const limit = range - (range % maxExclusive);
  const buffer = new Uint32Array(1);

  while (true) {
    globalThis.crypto.getRandomValues(buffer);
    const value = buffer[0];
    if (value < limit) {
      return value % maxExclusive;
    }
  }
}

/**
 * Assigns secret roles for a round:
 * - Exactly 1 Culprit
 * - Exactly 1 Detective (receives the round's private clue)
 * - Remaining players are Innocents
 *
 * Uses Fisher-Yates shuffle with rejection-sampled CSPRNG (zero modulo bias).
 */
export function assignRoles(
  playerIds: readonly string[],
  detectiveClue: string,
  randomInt: (maxExclusive: number) => number = secureRandomInt,
): AssignedPlayerRole[] {
  if (playerIds.length < MIN_PLAYERS) {
    throw new Error(`At least ${MIN_PLAYERS} players are required to start a round.`);
  }
  if (playerIds.length > MAX_PLAYERS) {
    throw new Error(`At most ${MAX_PLAYERS} players are allowed in a round.`);
  }
  const uniqueIds = new Set(playerIds);
  if (uniqueIds.size !== playerIds.length) {
    throw new Error('Duplicate player IDs cannot receive multiple roles in the same round.');
  }

  const shuffled = [...playerIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const tmp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = tmp;
  }

  const culpritId = shuffled[0];
  const detectiveId = shuffled[1];

  return playerIds.map((playerId) => {
    if (playerId === culpritId) {
      return { playerId, role: 'culprit', privateClue: null };
    }
    if (playerId === detectiveId) {
      return { playerId, role: 'detective', privateClue: detectiveClue };
    }
    return { playerId, role: 'innocent', privateClue: null };
  });
}
