# TRUST ISSUES — Database Architecture

> **Status:** Architecture and schema **design** only. **No SQL migrations, seeds, RLS policies, or live Supabase tables have been created or applied yet.**

This directory will manage the **PostgreSQL** schema, migrations, seed data, and generated TypeScript database types for **TRUST ISSUES** (via Supabase).

## Architectural Principle: Zero Accounts, Minimal Persistence

TRUST ISSUES uses **zero login** and **temporary multiplayer rooms**. That means:

- **NO** `users`, `profiles`, `emails`, or password tables.
- **NO** persisting high-frequency ephemeral signals (cursor movement, heartbeats, live typing indicators, online/offline ticks).
- **YES** to persisting only the minimal state required for **role secrecy, duplicate-vote prevention, server-calculated results, room expiry, and reconnect snapshots**.

## Persistent Database Data vs. Temporary Realtime State

| Data Item | Where It Lives | Why |
| --- | --- | --- |
| Incident scenarios & Detective clue prompts | **Database** (`incidents` table, planned) | Reusable static content deck managed via seed data |
| Active room metadata (`code`, `status`, `current_phase`, `phase_ends_at`, `expires_at`) | **Database** (`rooms` table, planned) | Reliable join lookup, timer authority, reconnect snapshot, and TTL cleanup |
| Ephemeral room participants (`display_name`, `is_host`, `session_token_hash`) | **Database** (`room_players` table, planned) | Authorizes actions inside a room without user accounts |
| Round secret roles (`innocent` / `detective` / `culprit`) & Detective clue | **Database** (`round_roles` or `round_players`, planned — **server-only**) | Must never be sent through public Realtime Broadcast channels |
| Submitted alibis | **Database** (`round_alibis`, planned) | Validated against phase deadline and served cleanly on reconnect |
| Votes (`unique (round_id, voter_id)`) | **Database** (`round_votes`, planned) | Database constraint guarantees zero duplicate votes even under race conditions |
| Online / offline connection status | **Supabase Realtime Presence** | Ephemeral — automatically clears when a tab closes; no DB writes needed |
| Instant phase-change signals & `"3/5 voted"` counters | **Supabase Realtime Broadcast** | Fast pub/sub fan-out of **non-sensitive** events; clients refresh secrets over HTTPS |
| Visual countdown ticking per second | **Client UI** anchored to server `phase_ends_at` | Smooth 60fps/1s rendering with zero DB traffic |

## Directory Structure

```text
database/
├── migrations/    # Ordered SQL migration files (empty until schema lock & Supabase link)
├── schemas/       # Architectural ER diagram & table rationale (proposed-schema.md)
├── seeds/         # Future SQL seed scripts for incident scenarios & clues
├── types/         # Future Supabase CLI generated TypeScript types
└── README.md
```

## Security Model (Planned RLS Strategy)

- Enable **Row Level Security (RLS)** on every table.
- Default policy for browser `anon` clients: **deny direct reads/writes** on all mutable and secret tables (`rooms`, `room_players`, `round_roles`, `round_alibis`, `round_votes`).
- All mutations and secret reads pass through `backend/functions/*` using `SUPABASE_SERVICE_ROLE_KEY` server-side after validating the caller's per-room session token.
- Clean up expired rooms (`expires_at < now()`) on a scheduled job or lazy purge when rooms are created/joined.
