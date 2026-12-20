import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../_shared_domain/validation/room.ts';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Generates a 192-bit cryptographically random temporary room session token.
 * Returned to the player ONCE on room creation/join; only its SHA-256 hash is persisted.
 */
export function generateSessionToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

/**
 * Computes lowercase hex SHA-256 digest of a raw token string.
 */
export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashBytes = new Uint8Array(hashBuffer);
  let hex = '';
  for (let i = 0; i < hashBytes.length; i += 1) {
    hex += hashBytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/**
 * Constant-time string comparison for secret/token verification.
 */
export function timingSafeEqualStrings(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) return false;
  let diff = 0;
  for (let i = 0; i < bufA.length; i += 1) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

/**
 * Generates an unambiguous uppercase alphanumeric room code (omits 0/O/1/I).
 */
export function generateRoomCode(length = ROOM_CODE_LENGTH): string {
  const alphabetLength = ROOM_CODE_ALPHABET.length;
  const maxValid = 256 - (256 % alphabetLength);
  const buf = new Uint8Array(1);
  let code = '';

  while (code.length < length) {
    crypto.getRandomValues(buf);
    const val = buf[0];
    if (val < maxValid) {
      code += ROOM_CODE_ALPHABET[val % alphabetLength];
    }
  }
  return code;
}
