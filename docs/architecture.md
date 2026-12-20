# TRUST ISSUES — Layer Communication Architecture

> **Status:** Architectural contract. Only `frontend/` is currently runnable; `backend/` Edge Functions and `database/` tables are not yet deployed or linked.

## Communication Diagram

```mermaid
flowchart TB
    Frontend["frontend/<br/>React + TypeScript + Vite<br/>(Public anon key only)"]
    Backend["backend/<br/>Supabase Edge Functions (Deno/TS)<br/>(Service-role key, server-only)"]
    Database["database/<br/>Supabase PostgreSQL<br/>(RLS enabled, deny direct anon access)"]
    Realtime["Supabase Realtime<br/>(Presence + Public Broadcast)"]

    Frontend -->|"HTTPS JSON requests<br/>(create/join/start/alibi/vote/reveal)"| Backend
    Backend -->|"Validated DB operations<br/>(unique constraints + secret roles)"| Database
    Backend -.->|"Public non-sensitive events<br/>(phase_changed, vote_count)"| Realtime
    Frontend <-->|"Presence (online roster)<br/>+ Public Broadcast events"| Realtime
```

## Channel Responsibilities

### 1. Frontend -> Backend Functions (HTTPS)
Used for every operation that creates state, enforces rules, handles secrets, or mutates records:

- `create-room` / `join-room` — Returns a room snapshot + a private per-player session token.
- `start-game` — Validates host token & min players, assigns secret roles & Detective clue server-side.
- `submit-alibi` — Validates phase window and text bounds.
- `submit-vote` — Enforces one vote per player via DB unique constraint.
- `reveal-results` — Tallies votes authoritatively and exposes the culprit.
- *(Reconnect / Role Fetch)* — Returns the public room snapshot **plus only the caller's own secret role/clue**, authenticated via the player's session token.

### 2. Frontend <-> Supabase Realtime (Presence)
Tracks **ephemeral online status** inside a room channel:

- Who is currently connected in the lobby or round.
- Automatic leave/timeout updates when a player closes a tab.
- Zero database writes.

### 3. Backend / Frontend <-> Supabase Realtime (Public Broadcast)
Broadcast carries **fast, non-sensitive notifications only**:

- `player_joined` (display name / roster refresh nudge)
- `phase_changed` (new phase name + authoritative `phase_ends_at`)
- `alibi_count_updated` / `vote_count_updated` (counts only — never unrevealed vote targets)
- `results_revealed` (public verdict after voting closes)

### 4. Secret Role Privacy Rule
**Never broadcast secret roles or Detective clues on a public room channel.**
Any client subscribed to a public Broadcast channel can inspect its payloads in DevTools. Secret roles are stored server-side and fetched privately over HTTPS using each player's session token (or delivered only over an explicitly authorized private per-player channel once configured).

### 5. Reconnecting Players
If a player refreshes mid-round or rejoins from a temporary drop:

1. Client re-sends its stored temporary room session token (kept in session memory / `sessionStorage`, not a persistent account) over HTTPS to the backend snapshot endpoint.
2. Backend returns the authoritative public room state (`current_phase`, `phase_ends_at`, public players, revealed alibis if applicable) **plus only that player's secret role/clue**.
3. Client re-subscribes to Supabase Realtime Presence and public Broadcast for subsequent ticks.
