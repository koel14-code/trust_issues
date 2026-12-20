import type { CleanupRoomsResponse } from '../_shared_domain/types/game.ts';
import {
  ROOM_TTL_FINISHED_MS,
  ROOM_TTL_WAITING_MS,
} from '../_shared_domain/validation/room.ts';
import { timingSafeEqualStrings } from '../_shared/crypto.ts';
import { handleCorsPreflight } from '../_shared/cors.ts';
import {
  HttpError,
  assertPostMethod,
  handleFunctionError,
  jsonSuccess,
} from '../_shared/http.ts';
import { getSupabaseAdminClient } from '../_shared/supabase.ts';

/**
 * Scheduled/manual cleanup endpoint for purging expired and inactive rooms.
 * Requires either `x-cleanup-secret` matching `CLEANUP_SECRET` env var, or
 * a valid `Authorization: Bearer <SUPABASE_SERVICE_ROLE_KEY>` header.
 */
Deno.serve(async (req: Request) => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  try {
    assertPostMethod(req);

    const cleanupSecret = Deno.env.get('CLEANUP_SECRET')?.trim() ?? '';
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ?? '';

    const providedSecret = req.headers.get('x-cleanup-secret')?.trim() ?? '';
    const authHeader = req.headers.get('authorization')?.trim() ?? '';
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : '';

    const validSecret =
      Boolean(cleanupSecret) &&
      Boolean(providedSecret) &&
      timingSafeEqualStrings(providedSecret, cleanupSecret);
    const validServiceRole =
      Boolean(serviceRoleKey) &&
      Boolean(bearerToken) &&
      timingSafeEqualStrings(bearerToken, serviceRoleKey);

    if (!validSecret && !validServiceRole) {
      throw new HttpError(401, 'UNAUTHORIZED', 'Unauthorized cleanup invocation.');
    }

    const supabase = getSupabaseAdminClient();
    const { data, error } = await supabase.rpc('cleanup_expired_rooms', {
      finished_idle_minutes: Math.round(ROOM_TTL_FINISHED_MS / 60000),
      waiting_idle_minutes: Math.round(ROOM_TTL_WAITING_MS / 60000),
    });

    if (error) {
      console.error('[trust-issues] cleanup-rooms RPC error:', error);
      throw new HttpError(500, 'INTERNAL_ERROR', 'Cleanup routine failed.');
    }

    const response: CleanupRoomsResponse = {
      deletedRooms: typeof data === 'number' ? data : 0,
    };
    return jsonSuccess(req, response, 200);
  } catch (err) {
    return handleFunctionError(req, err);
  }
});
