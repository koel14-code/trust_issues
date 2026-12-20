import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { HttpError } from './http.ts';

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Creates a server-only Supabase client using `SUPABASE_SERVICE_ROLE_KEY`.
 * NEVER import or expose this file in `frontend/`.
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (cachedAdminClient) return cachedAdminClient;

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    throw new HttpError(
      500,
      'CONFIG_ERROR',
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY server environment variable.',
    );
  }

  cachedAdminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  return cachedAdminClient;
}
