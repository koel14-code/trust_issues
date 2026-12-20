export const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_REGEX = /^[A-Z0-9]{4,8}$/;

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidRoomCodeFormat(raw: string): boolean {
  return ROOM_CODE_REGEX.test(normalizeRoomCode(raw));
}
