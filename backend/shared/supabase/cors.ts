/**
 * Pure, dependency-free CORS allowlist resolver shared by all Edge Functions
 * (and directly unit-testable in Node without Deno/esm.sh).
 */

export const DEFAULT_ALLOWED_ORIGINS: readonly string[] = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
] as const;

export const ALLOWED_CORS_HEADERS =
  'authorization, x-client-info, apikey, content-type, x-player-token';
export const ALLOWED_CORS_METHODS = 'POST, OPTIONS';

export function parseAllowedOrigins(envValue?: string | null): string[] {
  const origins = new Set<string>(DEFAULT_ALLOWED_ORIGINS);

  if (envValue && envValue.trim()) {
    for (const part of envValue.split(',')) {
      const trimmed = part.trim().replace(/\/+$/, '');
      if (trimmed && trimmed !== '*') {
        origins.add(trimmed);
      }
    }
  }

  return Array.from(origins);
}

export function buildCorsHeaders(
  requestOrigin: string | null | undefined,
  envAllowedOrigins?: string | null,
): Record<string, string> {
  const allowedList = parseAllowedOrigins(envAllowedOrigins);
  const normalizedRequestOrigin = requestOrigin?.trim().replace(/\/+$/, '') ?? '';
  const isAllowed =
    normalizedRequestOrigin.length > 0 && allowedList.includes(normalizedRequestOrigin);

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': ALLOWED_CORS_HEADERS,
    'Access-Control-Allow-Methods': ALLOWED_CORS_METHODS,
    Vary: 'Origin',
  };

  if (isAllowed) {
    headers['Access-Control-Allow-Origin'] = normalizedRequestOrigin;
  }

  return headers;
}
