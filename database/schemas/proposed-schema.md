# Proposed Minimal Schema (Design Spec — Not Yet Applied)

> **Status:** Design document only. **No SQL migrations exist or have been applied yet.** Finalize exact column types, min/max player counts, and tie-breaking rules before writing the first migration.

## Entity Relationship Diagram (Planned)

```mermaid
erDiagram
    INCIDENTS ||--o{ ROUNDS : "used in"
    ROOMS ||--o{ ROOM_PLAYERS : "contains"
    ROOMS ||--o{ ROUNDS : "runs"
    ROUNDS ||--o{ ROUND_ROLES : "assigns"
    ROOM_PLAYERS ||--o{ ROUND_ROLES : "receives"
    ROUNDS ||--o{ ROUND_ALIBIS : "collects"
    ROOM_PLAYERS ||--o{ ROUND_ALIBIS : "submits"
    ROUNDS ||--o{ ROUND_VOTES : "collects"
    ROOM_PLAYERS ||--o{ ROUND_VOTES : "casts"

    INCIDENTS {
        uuid id PK
        text headline
        text context
        text detective_clue
        boolean is_active
    }

    ROOMS {
        uuid id PK
        text code UK
        text status
        uuid host_player_id
        text current_phase
        timestamptz phase_ends_at
        timestamptz created_at
        timestamptz expires_at
    }

    ROOM_PLAYERS {
        uuid id PK
        uuid room_id FK
        text display_name
        boolean is_host
        text session_token_hash
        timestamptz joined_at
    }

    ROUNDS {
        uuid id PK
        uuid room_id FK
        uuid incident_id FK
        int round_number
        text status
        uuid revealed_culprit_player_id
        timestamptz started_at
        timestamptz ended_at
    }

    ROUND_ROLES {
        uuid id PK
        uuid round_id FK
        uuid player_id FK
        text role
        text private_clue
    }

    ROUND_ALIBIS {
        uuid id PK
        uuid round_id FK
        uuid player_id FK
        text body
        timestamptz submitted_at
    }

    ROUND_VOTES {
        uuid id PK
        uuid round_id FK
        uuid voter_id FK
        uuid target_player_id FK
        timestamptz submitted_at
    }
```

## Key Constraints & Indexes (Planned)

- `rooms.code` — `UNIQUE` index for fast join lookups; short uppercase alphanumeric code (4–8 chars).
- `rooms.expires_at` — Index to support cheap TTL cleanup of abandoned temporary rooms.
- `round_roles (round_id, player_id)` — `UNIQUE` so each player gets exactly one role per round.
- `round_alibis (round_id, player_id)` — `UNIQUE` so each player submits at most one alibi per round.
- `round_votes (round_id, voter_id)` — `UNIQUE` to guarantee duplicate-vote prevention at the database layer.
- `session_token_hash` — Store only a cryptographic hash of the player's temporary room token (never raw tokens).
- `RLS` — Enabled on all tables; `anon` denied direct access so secret roles and unrevealed votes cannot be queried from the browser.

## Deliberate Omissions

To stay lean for a 6-hour hackathon:

- No `users` or `profiles` tables (zero-login requirement).
- No chat message history table (chat is out of MVP scope).
- No match analytics / leaderboard tables in MVP.
- No per-second timer tick table (countdowns render client-side from `rooms.phase_ends_at`).
