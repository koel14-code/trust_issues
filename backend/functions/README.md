# Planned Supabase Edge Functions

> **Notice:** None of these functions are implemented yet. The folders exist to preserve the agreed architecture without adding fake or empty `index.ts` handlers.

## Endpoint Contracts (Planned)

| Function | Caller | Auth / Identity | Primary Responsibility | Broadcast Event (Public Only) |
| --- | --- | --- | --- | --- |
| `create-room` | Host browser | None (zero-login) | Create temporary room + host player record; return room code + private host session token | None (new room) |
| `join-room` | Player browser | None (zero-login) | Validate room code & open status; add player; return room snapshot + private player session token | `player_joined` (non-sensitive display info only) |
| `start-game` | Host browser | Host session token | Validate min players, select incident, create round, assign secret roles & Detective clue, set phase timers | `phase_changed` (`role-reveal`, **no roles included**) |
| `submit-alibi` | Player browser | Player session token | Validate phase window & text length; persist alibi | `alibi_count_updated` (or public alibi text once phase flips) |
| `submit-vote` | Player browser | Player session token | Validate voting phase & target; enforce single vote via DB unique constraint | `vote_count_updated` (`voted / total`, **no target leaked early**) |
| `reveal-results` | Host / timer trigger | Player session token | Verify voting finished, tally votes, expose culprit & full breakdown, update round status | `results_revealed` (public verdict payload) |

### Private Data Delivery (Reconnects & Role Reveal)

Because public Broadcast channels are readable by every player in the room:

- **Never** send `role` or `privateClue` through a public room Broadcast event.
- After `phase_changed` signals `role-reveal`, each client calls a player-authenticated HTTPS endpoint (e.g., an added `get-room-state` or scoped read path) using its own per-room session token to retrieve **only its own** secret role and Detective clue alongside the current public room snapshot.
- That same snapshot endpoint handles **reconnecting players** who refresh mid-round.
