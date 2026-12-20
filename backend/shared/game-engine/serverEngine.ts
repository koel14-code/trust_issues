import { PHASE_SCHEDULE, ROUND_DURATION_SECONDS } from '../game-engine/phases.ts';
import type { GamePhaseId, RoleId } from '../types/game.ts';

export const SERVER_ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const SERVER_ROOM_CODE_LENGTH = 6;
export const SERVER_MIN_START_PLAYERS = 3;
export const SERVER_MIN_MAX_PLAYERS = 3;
export const SERVER_MAX_MAX_PLAYERS = 10;
export const SERVER_ALIBI_MAX_LENGTH = 200;

export function generateServerRoomCode(
  existingCodes: Iterable<string> = [],
  randomFn: () => number = () => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] / 0x100000000;
  },
): string {
  const taken = new Set(Array.from(existingCodes, (code) => code.toUpperCase()));
  for (let attempt = 0; attempt < 64; attempt += 1) {
    let code = '';
    for (let i = 0; i < SERVER_ROOM_CODE_LENGTH; i += 1) {
      const idx = Math.floor(randomFn() * SERVER_ROOM_CODE_ALPHABET.length) % SERVER_ROOM_CODE_ALPHABET.length;
      code += SERVER_ROOM_CODE_ALPHABET[Math.abs(idx)];
    }
    if (!taken.has(code)) return code;
  }
  throw new Error('Could not generate a unique room code.');
}

/**
 * Authoritative phase calculation from server `started_at` timestamp.
 * Late joiners and reconnecting players always land in the exact current phase.
 */
export function getServerPhaseFromTimestamps(
  startedAtIso: string,
  nowMs: number = Date.now(),
): {
  phase: GamePhaseId;
  phaseIndex: number;
  phaseEndsAt: string;
  elapsedSeconds: number;
  isComplete: boolean;
} {
  const startMs = Date.parse(startedAtIso);
  const elapsedSeconds = Number.isNaN(startMs)
    ? 0
    : Math.max(0, Math.min(ROUND_DURATION_SECONDS, (nowMs - startMs) / 1000));

  let phaseIndex = PHASE_SCHEDULE.length - 1;
  for (let i = 0; i < PHASE_SCHEDULE.length; i += 1) {
    if (elapsedSeconds < PHASE_SCHEDULE[i].endSecond) {
      phaseIndex = i;
      break;
    }
  }

  const timing = PHASE_SCHEDULE[phaseIndex];
  const phaseEndsMs = (Number.isNaN(startMs) ? nowMs : startMs) + timing.endSecond * 1000;

  return {
    phase: timing.id,
    phaseIndex,
    phaseEndsAt: new Date(phaseEndsMs).toISOString(),
    elapsedSeconds,
    isComplete: elapsedSeconds >= ROUND_DURATION_SECONDS,
  };
}

/**
 * Server-side role distribution guard (mirrors `start_game_atomic` SQL RPC).
 * Assigns exactly 1 culprit, 1 detective, remaining innocents.
 */
export function assignServerRoles(
  playerIds: readonly string[],
  randomFn: () => number = Math.random,
): Record<string, RoleId> {
  if (playerIds.length < SERVER_MIN_START_PLAYERS) {
    throw new Error('At least 3 players are required.');
  }

  const shuffled = [...playerIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const result: Record<string, RoleId> = {};
  shuffled.forEach((id, idx) => {
    result[id] = idx === 0 ? 'culprit' : idx === 1 ? 'detective' : 'innocent';
  });
  return result;
}

/**
 * Runtime guard asserting a public broadcast payload never contains sensitive keys.
 */
export function assertPublicPayloadSafe(payload: unknown): void {
  const forbidden = new Set(['role', 'roles', 'privateClue', 'private_clue', 'detectiveClue', 'detective_clue', 'targetId', 'target_player_id', 'votes', 'sessionToken', 'session_token', 'session_token_hash']);

  const stack: unknown[] = [payload];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || typeof current !== 'object') continue;
    for (const [key, value] of Object.entries(current as Record<string, unknown>)) {
      if (forbidden.has(key)) {
        throw new Error(`SECURITY VIOLATION: Forbidden sensitive field "${key}" in public broadcast payload.`);
      }
      if (value && typeof value === 'object') {
        stack.push(value);
      }
    }
  }
}
