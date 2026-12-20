import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Public client-side Supabase configuration check.
 * Only `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_ANON_KEY` may be used here.
 * Privileged service-role keys belong strictly in `backend/`.
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-public-anon-key'),
);

/**
 * Lazily created browser Supabase client reserved for Realtime (Presence & public Broadcast)
 * and calling backend Edge Functions. Returns `null` when env vars are not configured yet.
 */
export const supabaseClient: SupabaseClient | null =
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseAnonKey.includes('your-public-anon-key')
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          // Zero-login architecture: no persistent user account sessions in localStorage.
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      })
    : null;
