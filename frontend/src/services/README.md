# Frontend Services

This layer isolates the React UI from backend and database implementation details.

- `supabaseClient.ts` — Initializes the browser Supabase client only when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured in `frontend/.env.local` (returns `null` safely otherwise). Zero-login mode disables persistent auth sessions.
- `apiClient.ts` — Declares the planned HTTPS boundary to Supabase Edge Functions inside `backend/functions/`. No live calls are implemented yet.

**Security rule:** Never import or expose `SUPABASE_SERVICE_ROLE_KEY` or direct database table mutations for secret game state in this folder.
