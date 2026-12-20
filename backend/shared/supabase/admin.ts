import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { buildCorsHeaders } from './cors.ts';

/**
 * Shared server-only utilities for TRUST ISSUES Supabase Edge Functions.
 * NEVER import this module inside `frontend/`.
 */

export function getCorsHeaders(req: Request): Record<string, string> {
  const allowedOriginsEnv = Deno.env.get('ALLOWED_ORIGINS');
  return buildCorsHeaders(req.headers.get('origin'), allowedOriginsEnv);
}

export function handleCors(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  return null;
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}

export function errorResponse(
  req: Request,
  code: string,
  message: string,
  status = 400,
): Response {
  return jsonResponse(req, { ok: false, code, message }, status);
}

export function createAdminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in Edge Function environment.');
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashSessionToken(token: string): Promise<string> {
  const encoded = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function extractPlayerToken(req: Request): string | null {
  const headerToken = req.headers.get('x-player-token')?.trim();
  if (headerToken && headerToken.length >= 32) {
    return headerToken;
  }
  return null;
}

export interface AuthenticatedPlayer {
  id: string;
  room_id: string;
  display_name: string;
  is_host: boolean;
  is_ready: boolean;
}

export interface AuthenticatedRoom {
  id: string;
  code: string;
  status: string;
  host_player_id: string | null;
  max_players: number;
  created_at: string;
  expires_at: string;
}

export async function authenticatePlayer(
  admin: SupabaseClient,
  token: string,
  roomCode?: string,
): Promise<
  | { ok: true; player: AuthenticatedPlayer; room: AuthenticatedRoom }
  | { ok: false; status: number; code: string; message: string }
> {
  const tokenHash = await hashSessionToken(token);

  const { data: player, error: playerError } = await admin
    .from('room_players')
    .select('id, room_id, display_name, is_host, is_ready')
    .eq('session_token_hash', tokenHash)
    .maybeSingle();

  if (playerError || !player) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      message: 'Invalid or expired player session token.',
    };
  }

  const { data: room, error: roomError } = await admin
    .from('rooms')
    .select('id, code, status, host_player_id, max_players, created_at, expires_at')
    .eq('id', player.room_id)
    .maybeSingle();

  if (roomError || !room) {
    return { ok: false, status: 404, code: 'ROOM_NOT_FOUND', message: 'Room no longer exists.' };
  }

  if (roomCode && room.code !== roomCode.toUpperCase()) {
    return {
      ok: false,
      status: 403,
      code: 'ROOM_MISMATCH',
      message: 'Session token does not belong to this room.',
    };
  }

  if (Date.parse(room.expires_at) <= Date.now()) {
    return { ok: false, status: 410, code: 'ROOM_EXPIRED', message: 'This room has expired.' };
  }

  // Update last_seen_at once per authenticated request for accurate disconnect tracking.
  // Never log the raw player token or hash.
  await admin
    .from('room_players')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', player.id);

  return { ok: true, player, room };
}
