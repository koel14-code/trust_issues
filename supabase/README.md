# Supabase CLI Deployment Bundle

This folder holds the **generated deployment structure** for the Supabase CLI.

> **Single Source of Truth:** Always edit Edge Functions and shared modules inside `backend/functions/` and `backend/shared/`, never inside `supabase/functions/`. Re-run the preparation script to refresh `supabase/functions/`:
>
> ```powershell
> powershell -ExecutionPolicy Bypass -File backend/scripts/prepare-supabase-deploy.ps1
> ```

## Deployment Order (Manual — After Linking a Project)

1. Link project:
   ```powershell
   supabase login
   supabase link --project-ref <YOUR_PROJECT_REF>
   ```
2. Apply the 4 migrations from `database/migrations/` in exact chronological order:
   1. `database/migrations/20261220120000_create_initial_schema.sql`
   2. `database/migrations/20261220120100_enable_rls_and_security.sql`
   3. `database/migrations/20261220120200_server_game_rpcs.sql`
   4. `database/migrations/20261220120300_join_room_atomic_rpc.sql`
3. Seed incident scenarios:
   - `database/seeds/incidents.sql`
4. Set server-only `ALLOWED_ORIGINS` secret (optional in local dev — `http://localhost:5173` is allowed by default):
   ```powershell
   supabase secrets set ALLOWED_ORIGINS=https://your-deployed-frontend.example
   ```
5. Rebuild bundle and deploy all 7 Edge Functions (`verify_jwt = false` in `supabase/config.toml`; custom `x-player-token` auth remains enforced server-side):
   ```powershell
   powershell -ExecutionPolicy Bypass -File backend/scripts/prepare-supabase-deploy.ps1
   supabase functions deploy create-room --no-verify-jwt
   supabase functions deploy join-room --no-verify-jwt
   supabase functions deploy room-action --no-verify-jwt
   supabase functions deploy start-game --no-verify-jwt
   supabase functions deploy submit-alibi --no-verify-jwt
   supabase functions deploy submit-vote --no-verify-jwt
   supabase functions deploy reveal-results --no-verify-jwt
   ```
