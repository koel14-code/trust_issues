import type {
  ApiErrorCode,
  ApiErrorResponse,
  ApiSuccessResponse,
} from '../_shared_domain/types/game.ts';
import { getCorsHeaders } from './cors.ts';

export class HttpError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;

  constructor(status: number, code: ApiErrorCode, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function jsonSuccess<T>(req: Request, data: T, status = 200): Response {
  const body: ApiSuccessResponse<T> = {
    ok: true,
    data,
    serverTime: new Date().toISOString(),
  };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function jsonError(
  req: Request,
  status: number,
  code: ApiErrorCode,
  message: string,
): Response {
  const body: ApiErrorResponse = {
    ok: false,
    error: { code, message },
    serverTime: new Date().toISOString(),
  };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function handleFunctionError(req: Request, err: unknown): Response {
  if (err instanceof HttpError) {
    return jsonError(req, err.status, err.code, err.message);
  }
  console.error('[trust-issues] unhandled function error:', err);
  return jsonError(req, 500, 'INTERNAL_ERROR', 'Unexpected server error. Please try again.');
}

export function assertPostMethod(req: Request): void {
  if (req.method !== 'POST') {
    throw new HttpError(405, 'BAD_REQUEST', 'Only POST requests are supported.');
  }
}

export async function parseJsonBody<T extends Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'BAD_REQUEST', 'Request body must be a JSON object.');
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    throw new HttpError(400, 'BAD_REQUEST', 'Invalid JSON payload.');
  }
}

/**
 * Extracts the player's temporary per-room session token from:
 * 1. `x-session-token` header (preferred)
 * 2. Request body `sessionToken` fallback
 */
export function readSessionToken(
  req: Request,
  body?: Record<string, unknown>,
): string | null {
  const headerToken = req.headers.get('x-session-token')?.trim();
  if (headerToken) return headerToken;

  const bodyToken = body && typeof body.sessionToken === 'string'
    ? body.sessionToken.trim()
    : '';
  return bodyToken || null;
}
