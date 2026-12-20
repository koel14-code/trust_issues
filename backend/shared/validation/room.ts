export const ROOM_CODE_PATTERN = /^[A-Z0-9]{4,8}$/;
export const ROOM_CODE_LENGTH = 6;
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const MIN_DISPLAY_NAME_LENGTH = 2;
export const MAX_DISPLAY_NAME_LENGTH = 24;
export const MAX_ALIBI_LENGTH = 180;

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;

export const SESSION_TOKEN_MIN_LENGTH = 20;

// Temporary room lifecycle TTL constants (milliseconds)
export const ROOM_TTL_WAITING_MS = 15 * 60 * 1000; // 15 minutes idle lobby
export const ROOM_TTL_IN_ROUND_MS = 5 * 60 * 1000; // 5 minutes buffer for active round
export const ROOM_TTL_FINISHED_MS = 10 * 60 * 1000; // 10 minutes after round ends
export const ROOM_MAX_LIFETIME_MS = 45 * 60 * 1000; // 45 minutes absolute ceiling
export const PHASE_DEADLINE_GRACE_MS = 500; // Small network jitter allowance

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function stripControlChars(input: string): string {
  // Remove ASCII control characters (0x00–0x1F, 0x7F) to prevent UI/log breakage.
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0x20 && code !== 0x7f) {
      out += input[i];
    }
  }
  return out;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidRoomCode(raw: string): boolean {
  return typeof raw === 'string' && ROOM_CODE_PATTERN.test(normalizeRoomCode(raw));
}

export function sanitizeDisplayName(raw: string): string {
  return stripControlChars(raw).trim().replace(/\s+/g, ' ').slice(0, MAX_DISPLAY_NAME_LENGTH);
}

export function isValidDisplayName(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  const cleaned = stripControlChars(raw).trim().replace(/\s+/g, ' ');
  return cleaned.length >= MIN_DISPLAY_NAME_LENGTH && cleaned.length <= MAX_DISPLAY_NAME_LENGTH;
}

export function sanitizeAlibi(raw: string): string {
  return stripControlChars(raw).trim().replace(/\s+/g, ' ').slice(0, MAX_ALIBI_LENGTH);
}

export function isValidAlibi(raw: string): boolean {
  if (typeof raw !== 'string') return false;
  const cleaned = stripControlChars(raw).trim().replace(/\s+/g, ' ');
  return cleaned.length > 0 && cleaned.length <= MAX_ALIBI_LENGTH;
}

export function isValidSessionToken(raw: unknown): raw is string {
  return typeof raw === 'string' && raw.trim().length >= SESSION_TOKEN_MIN_LENGTH;
}

export function isValidUuid(raw: unknown): raw is string {
  return typeof raw === 'string' && UUID_PATTERN.test(raw);
}

export function validateRoomCode(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof raw !== 'string') {
    return { ok: false, message: 'Room code is required.' };
  }
  const normalized = normalizeRoomCode(raw);
  if (!ROOM_CODE_PATTERN.test(normalized)) {
    return { ok: false, message: 'Room code must be 4 to 8 letters or numbers.' };
  }
  return { ok: true, value: normalized };
}

export function validateDisplayName(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof raw !== 'string') {
    return { ok: false, message: 'Display name is required.' };
  }
  const cleaned = stripControlChars(raw).trim().replace(/\s+/g, ' ');
  if (cleaned.length < MIN_DISPLAY_NAME_LENGTH) {
    return {
      ok: false,
      message: `Display name must be at least ${MIN_DISPLAY_NAME_LENGTH} characters.`,
    };
  }
  if (cleaned.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      ok: false,
      message: `Display name cannot exceed ${MAX_DISPLAY_NAME_LENGTH} characters.`,
    };
  }
  return { ok: true, value: cleaned };
}

export function validateAlibi(raw: unknown): { ok: true; value: string } | { ok: false; message: string } {
  if (typeof raw !== 'string') {
    return { ok: false, message: 'Alibi text is required.' };
  }
  const cleaned = stripControlChars(raw).trim().replace(/\s+/g, ' ');
  if (cleaned.length === 0) {
    return { ok: false, message: 'Alibi cannot be empty.' };
  }
  if (cleaned.length > MAX_ALIBI_LENGTH) {
    return {
      ok: false,
      message: `Alibi must be ${MAX_ALIBI_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: cleaned };
}
