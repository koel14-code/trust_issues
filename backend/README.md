# TRUST ISSUES — Backend Architecture

> **Status:** Architected and documented only. **No Edge Functions are deployed or implemented yet.** No empty/fake `index.ts` handlers have been created.

This directory houses the **server-side authoritative layer** for TRUST ISSUES, designed for **Supabase Edge Functions** (TypeScript running on Deno).

## Why a Separate Backend Layer?

In a social deduction game, the browser cannot be trusted with secrets or authoritative results:

- Public **Supabase Realtime Broadcast** messages are visible to every subscribed client in the room.
- Client-side host logic cannot reliably prevent role snooping, duplicate voting, or forged vote tallies.
- Privileged database operations require `SUPABASE_SERVICE_ROLE_KEY`, which must **never** exist in `frontend/`.

All secret-handling and state-mutating game actions therefore belong inside `backend/functions/`.

## Directory Structure

```text
backend/
├── functions/
│   ├── create-room/       # Planned Edge Function (not yet implemented)
│   ├── join-room/         # Planned Edge Function (not yet implemented)
│   ├── start-game/        # Planned Edge Function (not yet implemented)
│   ├── submit-alibi/      # Planned Edge Function (not yet implemented)
│   ├── submit-vote/       # Planned Edge Function (not yet implemented)
│   ├── reveal-results/    # Planned Edge Function (not yet implemented)
│   └── README.md          # Endpoint contracts & security invariants
├── shared/
│   ├── game-engine/
│   │   └── phases.ts      # Pure 60-second phase schedule (implemented pure constants)
│   ├── types/
│   │   └── game.ts        # Shared domain & public/private view types
│   └── validation/
│       └── room.ts        # Pure input validation helpers (room code, name, alibi)
├── .env.example           # Local CLI placeholders only (never commit real secrets)
└── README.md
```

## Responsibilities

| Area | Backend Responsibility |
| --- | --- |
| Room lifecycle | Generate unpredictable room codes, enforce expiry, reject joins once locked |
| Session identity | Issue a random per-player session token on `create-room`/`join-room`; store only its hash in DB |
| Role assignment | Randomly assign `innocent`, `detective`, and `culprit` server-side |
| Role secrecy | Return each player's secret role & Detective clue privately over HTTPS — **never** on a public Broadcast channel |
| Alibi validation | Check phase window, length bounds, and player membership before saving/revealing |
| Vote integrity | Reject duplicate votes (paired with a DB unique constraint), self-votes if disallowed, and votes outside the voting window |
| Phase transitions | Compute authoritative `phase_ends_at` timestamps and validate transition order |
| Result calculation | Tally votes server-side, apply tie-breaking rule, return culprit reveal payload |

## What Is Actually Implemented Right Now

- **Implemented (pure TypeScript utilities, zero network/DB side effects):**
  - `backend/shared/types/game.ts` — Core domain types separating public room snapshots from private player views
  - `backend/shared/validation/room.ts` — Pure validators for room codes, display names, and alibi text
  - `backend/shared/game-engine/phases.ts` — Pure 60-second timeline definition and helper lookup
- **Planned (not yet implemented):**
  - All 6 Edge Function HTTP handlers inside `backend/functions/*`
  - Supabase client instantiation with `SUPABASE_SERVICE_ROLE_KEY`
  - Cryptographic session token generation & hashing
  - Rate limiting / CORS configuration / error envelopes
  - Database queries against `database/` schema once migrations exist

## Next Steps (When Linking Supabase)

1. Install the Supabase CLI and initialize/link a Supabase project.
2. Author and apply the minimal schema in `database/migrations/`.
3. Implement Edge Functions one at a time in `backend/functions/<name>/index.ts`, importing helpers from `backend/shared/`.
4. Test each function locally with `supabase functions serve` before deploying.
5. Configure frontend-safe `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `frontend/.env.local`.
