export const ROOM_CODE_LENGTH = 6;
/** Excludes ambiguous characters (0, O, 1, I) so codes are easy to read aloud. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;

export const DISPLAY_NAME_MIN_LENGTH = 2;
export const DISPLAY_NAME_MAX_LENGTH = 16;

export const MIN_MAX_PLAYERS = 3;
export const MAX_MAX_PLAYERS = 10;
export const DEFAULT_MAX_PLAYERS = 6;

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, ROOM_CODE_LENGTH);
}

export function isValidRoomCodeFormat(raw: string): boolean {
  const cleaned = raw.trim().toUpperCase();
  return ROOM_CODE_REGEX.test(cleaned);
}

function defaultRandom(): number {
  if (typeof globalThis.crypto !== 'undefined' && 'getRandomValues' in globalThis.crypto) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Generates a unique 6-character uppercase room code, avoiding any collisions
 * in `existingCodes`. Accepts an injectable `randomFn` for deterministic tests.
 */
export function generateRoomCode(
  existingCodes: Iterable<string> = [],
  randomFn: () => number = defaultRandom,
  maxAttempts = 64,
): string {
  const taken = new Set(Array.from(existingCodes, (code) => code.toUpperCase()));

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
      const idx = Math.floor(randomFn() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
      code += ROOM_CODE_ALPHABET[Math.abs(idx)];
    }

    if (!taken.has(code)) {
      return code;
    }
  }

  throw new Error('Could not generate a unique room code after multiple attempts.');
}

export function sanitizeDisplayName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function validateDisplayName(
  raw: string,
): { ok: true; value: string } | { ok: false; message: string } {
  const cleaned = sanitizeDisplayName(raw);

  if (cleaned.length < DISPLAY_NAME_MIN_LENGTH) {
    return {
      ok: false,
      message: `Display name must be at least ${DISPLAY_NAME_MIN_LENGTH} characters.`,
    };
  }

  if (cleaned.length > DISPLAY_NAME_MAX_LENGTH) {
    return {
      ok: false,
      message: `Display name must be ${DISPLAY_NAME_MAX_LENGTH} characters or fewer.`,
    };
  }

  return { ok: true, value: cleaned };
}

export function isValidMaxPlayers(value: number): boolean {
  return Number.isInteger(value) && value >= MIN_MAX_PLAYERS && value <= MAX_MAX_PLAYERS;
}
