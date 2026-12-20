# Supabase Edge Functions — Implemented Contracts

All Edge Functions validate temporary per-room session tokens against SHA-256 hashes in `public.room_players`, enforce authoritative server timestamps and phase order, and publish **only non-sensitive public events** to Supabase Realtime topic `room:<ROOM_CODE>`.

## Implemented Functions

| Function | Method | Auth / Identity | Primary Responsibility | Public Broadcast Event |
| --- | --- | --- | --- | --- |
| `create-room` | `POST` | None (zero-login) | Lazy cleanup, generate unique room code, create room + host player, return one-time `sessionToken` | None |
| `join-room` | `POST` | None (zero-login) | Validate room code/status (`waiting`)/capacity (`<= 10`)/unique name, add player, return `sessionToken` | `player_joined` |
| `get-room-state` | `POST` | Player session token | Sync & advance phase clock authoritatively; return public snapshot + **only caller's secret role/clue** | `phase_changed` / `results_revealed` (if crossed boundary) |
| `leave-room` | `POST` | Player session token | Remove player (or mark disconnected mid-round), transfer host if needed, delete empty waiting room | `player_left`, `host_changed`, or `room_expired` |
| `start-game` | `POST` | Host session token | Validate `3–10` players, pick random incident, lock participants, CSPRNG-assign roles, start 60s clock | `phase_changed` (`role-reveal`, **no roles**) |
| `submit-alibi` | `POST` | Player session token | Validate phase (`alibi-submission`), deadline, bounds (`1–180`), participant, one-per-player; early-advance when all submitted | `alibi_count_updated` (+ `phase_changed` if all in) |
| `submit-vote` | `POST` | Player session token | Validate phase (`voting`), deadline, no self-vote, no duplicate vote (code + DB constraint); early-finalize when all voted | `vote_count_updated` (+ `results_revealed` if all in) |
| `reveal-results` | `POST` | Player session token | Verify voting finished, idempotently tally votes & persist `result_summary` | `results_revealed` |
| `play-again` | `POST` | Host session token | Reset finished room back to `waiting` lobby (keeps players) | `room_reset` |
| `cleanup-rooms` | `POST` | `x-cleanup-secret` or `service_role` | Run `public.cleanup_expired_rooms()` RPC | None |

## Passing the Session Token

Functions accept the temporary per-room token via either:
- HTTP header `x-session-token: <token>` (preferred — used by `frontend/src/services/apiClient.ts`)
- JSON body field `sessionToken`

## Secret Role Privacy Guarantee

- `round_roles` is never queried for public broadcasts or returned wholesale.
- After `phase_changed` broadcasts `role-reveal`, each non-host client calls `get-room-state` with its own session token to retrieve **only its own** `role` and `privateClue`.
- Detective clues are stripped from `incident` payloads until `results_revealed`.
- Alibi text is withheld until `investigation`.
- Individual votes are withheld until `final-reveal`.
