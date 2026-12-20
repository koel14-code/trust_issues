export const ROOM_CODE_PATTERN = /^[A-Z0-9]{6}$/;
export const MIN_DISPLAY_NAME_LENGTH = 2;
export const MAX_DISPLAY_NAME_LENGTH = 16;
export const MAX_ALIBI_LENGTH = 200;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

export function isValidRoomCode(raw: string): boolean {
  return ROOM_CODE_PATTERN.test(raw.trim().toUpperCase());
}

export function sanitizeDisplayName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function isValidDisplayName(raw: string): boolean {
  const cleaned = sanitizeDisplayName(raw);
  return cleaned.length >= MIN_DISPLAY_NAME_LENGTH && cleaned.length <= MAX_DISPLAY_NAME_LENGTH;
}

export function sanitizeAlibi(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function isValidAlibi(raw: string): boolean {
  const cleaned = sanitizeAlibi(raw);
  return cleaned.length > 0 && cleaned.length <= MAX_ALIBI_LENGTH;
}
