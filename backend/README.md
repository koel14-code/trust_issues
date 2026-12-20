# TRUST ISSUES — Backend Architecture (Supabase Edge Functions)

This directory houses the **server-side authoritative backend** for **TRUST ISSUES**, built on **Supabase Edge Functions** (TypeScript on Deno) backed by **PostgreSQL with strict Row Level Security (RLS)** and **Supabase Realtime** (Presence + public Broadcast).

## Directory Structure

```text
backend/
├── deno.json                         # Deno import map & strict TS config
├── .env.example                      # Server-only env template (never copy to frontend/)
├── functions/
│   ├── _shared/                      # Shared server-only utilities
│   │   ├── auth.ts                   # Room lookup & hashed session token verification
│   │   ├── cors.ts                   # Configurable CORS headers & OPTIONS preflight
│   │   ├── crypto.ts                 # CSPRNG token/room code generator & SHA-256 hashing
│   │   ├── http.ts                   # JSON envelopes, error mapping & token extraction
│   │   ├── realtime.ts               # Public HTTP Broadcast publisher (never sends secrets)
│   │   ├── roomState.ts              # Lazy phase advancement, snapshots & result finalizer
│   │   └── supabase.ts               # Server-only service_role client
│   ├── create-room/index.ts          # POST — create temporary room + host session
│   ├── join-room/index.ts            # POST — join waiting room by code/invite
│   ├── get-room-state/index.ts       # POST — public snapshot + caller's own secret role/clue
│   ├── leave-room/index.ts           # POST — leave room / mark disconnected / transfer host
│   ├── start-game/index.ts           # POST — host starts round & assigns secret roles (CSPRNG)
│   ├── submit-alibi/index.ts         # POST — validate deadline & save alibi (1–180 chars)
│   ├── submit-vote/index.ts          # POST — validate no self-vote / no duplicate vote
│   ├── reveal-results/index.ts       # POST — idempotent vote tally & verdict reveal
│   ├── play-again/index.ts           # POST — host resets finished room back to lobby
│   ├── cleanup-rooms/index.ts        # POST — secret/service_role protected TTL purge
│   └── README.md                     # Endpoint contract table
├── shared/                           # Pure runtime-agnostic TS (Deno, Node 24, Vite)
│   ├── game-engine/
│   │   ├── index.ts
│   │   ├── phases.ts                 # 60s schedule, phase resolution & visibility gates
│   │   ├── roles.ts                  # CSPRNG Fisher-Yates role assignment
│   │   └── results.ts                # Authoritative vote tally & tie handling
│   ├── types/
│   │   └── game.ts                   # Domain, API, and Realtime DTO contracts
│   └── validation/
│       └── room.ts                   # Input sanitizers, validators & TTL constants
└── tests/
    └── game-engine.test.ts           # Node.js built-in test suite for pure engine logic
```

## Persistence & Stateless Design Limitations

- **Zero permanent accounts:** Temporary players are authenticated via 192-bit random `sessionToken` values whose SHA-256 hashes live in `public.room_players`. If a player clears browser `sessionStorage` or closes a tab permanently, they cannot reclaim that seat.
- **Stateless phase transitions:** Edge Functions cannot hold a long-running 60-second `setTimeout` loop. Instead, every `get-room-state`, `submit-alibi`, `submit-vote`, and `reveal-results` call executes `syncAndAdvanceRoomPhase()` against `rooms.round_started_at` and server `Date.now()`. Clients should schedule a single refresh call right when their local countdown hits `phaseEndsAt` so transitions occur promptly even when nobody submits an action.
- **Cleanup cadence:** `cleanup_expired_rooms()` runs opportunistically inside `create-room`/`join-room`. Enable `pg_cron` (commented snippet in `20261220000002_enable_rls_policies.sql`) or trigger `cleanup-rooms` on a schedule for unattended background purges.

## Deploying to Supabase

1. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) and link your project (`supabase link --project-ref <ref>`).
2. Apply migrations & seeds:
   ```bash
   supabase db push
   psql "$DATABASE_URL" -f database/seeds/incidents.sql
   ```
3. Set Edge Function secrets:
   ```bash
   supabase secrets set CORS_ORIGIN=https://your-frontend.vercel.app CLEANUP_SECRET=<random-secret>
   ```
   (`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by Supabase.)
4. Deploy all Edge Functions (with `--no-verify-jwt` because TRUST ISSUES uses zero-login custom room session tokens instead of Supabase Auth JWTs):
   ```bash
   supabase functions deploy create-room --no-verify-jwt
   supabase functions deploy join-room --no-verify-jwt
   supabase functions deploy get-room-state --no-verify-jwt
   supabase functions deploy leave-room --no-verify-jwt
   supabase functions deploy start-game --no-verify-jwt
   supabase functions deploy submit-alibi --no-verify-jwt
   supabase functions deploy submit-vote --no-verify-jwt
   supabase functions deploy reveal-results --no-verify-jwt
   supabase functions deploy play-again --no-verify-jwt
   supabase functions deploy cleanup-rooms --no-verify-jwt
   ```
5. Copy `frontend/.env.example` to `frontend/.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Running Unit Tests Locally

Requires Node.js 22+ (zero extra dependencies):

```bash
node --test backend/tests/game-engine.test.ts
```
