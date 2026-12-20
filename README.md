<div align="center">

# TRUST ISSUES

### *60 seconds. Zero trust. Maximum chaos.*

A fast-paced, zero-login, browser-based multiplayer social deduction game where friends enter a shared room, receive secret roles, investigate absurd incidents, submit alibis, accuse one another, and vote out the culprit — all in roughly one minute.

<p>
  <img src="https://img.shields.io/badge/Status-Frontend%20Foundation%20%7C%203--Layer%20Architecture-a855f7?style=for-the-badge" alt="Status: Frontend Foundation | 3-Layer Architecture" />
  <img src="https://img.shields.io/badge/Mode-WHO%20DID%20IT%3F-84cc16?style=for-the-badge&labelColor=111111" alt="Game Mode: WHO DID IT?" />
  <img src="https://img.shields.io/badge/Round%20Target-~60%20Seconds-ef4444?style=for-the-badge&labelColor=111111" alt="Round Target: ~60 Seconds" />
  <a href="https://github.com/koel14-code/trust_issues">
    <img src="https://img.shields.io/badge/GitHub-Repository-18181b?style=for-the-badge&logo=github&logoColor=84cc16" alt="GitHub Repository" />
  </a>
</p>

> **Repository Status Notice**
> This repository uses a strict three-layer separation: **`frontend/`** (runnable React + TypeScript + Vite landing page and placeholder routes), **`backend/`** (architected Supabase Edge Functions + shared pure TypeScript utilities — no deployed HTTP handlers yet), and **`database/`** (designed minimal PostgreSQL schema & lifecycle documentation — no SQL migrations applied yet). All unimplemented multiplayer gameplay features remain clearly marked as **Planned**.

</div>

---

## Table of Contents

- [Introduction](#introduction)
- [Problem Statement](#problem-statement)
- [Our Solution](#our-solution)
- [Key Features](#key-features)
- [How to Play](#how-to-play)
- [The 60-Second Game Timeline](#the-60-second-game-timeline)
- [Screenshots & Visual Documentation](#screenshots--visual-documentation)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Application Workflow](#application-workflow)
- [Multiplayer and Real-Time Communication](#multiplayer-and-real-time-communication)
- [Project Folder Structure](#project-folder-structure)
- [Installation and Local Setup](#installation-and-local-setup)
- [Environment Variables](#environment-variables)
- [Running and Building the Project](#running-and-building-the-project)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Security and Privacy](#security-and-privacy)
- [Deployment Guide](#deployment-guide)
- [Team Contributions](#team-contributions)
- [Development Roadmap](#development-roadmap)
- [Known Limitations](#known-limitations)
- [Future Scope](#future-scope)
- [Contributing](#contributing)
- [License](#license)
- [Acknowledgements](#acknowledgements)

---

## Introduction

**TRUST ISSUES** is a hackathon project concept for a real-time multiplayer social deduction web game designed for instant browser play.

In each round of the primary mode (**WHO DID IT?**), a group of friends joins a temporary shared room, receives secret roles, confronts an absurd incident, invents a quick alibi, interrogates each other's stories, and votes on who caused the chaos — all aimed at fitting inside a punchy **60-second** loop.

| Aspect | Overview |
| --- | --- |
| **Category** | Real-time multiplayer social deduction web game |
| **Audience** | Friends, hackathon demos, casual party gamers, online communities, and remote teams looking for a fast icebreaker |
| **Core Appeal** | Zero-account entry, short high-energy rounds, humor, bluffing, and instant replayability |
| **Visual Direction** | Cyberpunk, high-contrast dark UI with neon lime (`#84cc16`), electric purple (`#a855f7`), and alert red (`#ef4444`) accents *(planned)* |
| **Why ~60 Seconds?** | Short rounds eliminate downtime, encourage bold bluffing, keep eliminated or busy players engaged, and make spontaneous rematches effortless |

---

## Problem Statement

Social deduction and party games are fun, but conventional setups often introduce friction that kills spontaneous play:

- **Account & Registration Barriers** — Requiring sign-ups, emails, or app installs slows down casual groups who just want to start a quick game.
- **Lengthy Onboarding** — Multi-screen tutorials, dense rulebooks, and complex role matrices make first-time play intimidating.
- **Clunky Room Joining** — Finding friends through friend-lists, server browsers, or platform accounts adds unnecessary steps compared to sharing a single link or code.
- **Long Session Commitments** — Many social deduction games run 15–45+ minutes per match, making them difficult to squeeze into breaks, hangouts, or live demos.
- **Low Spontaneity** — When setup takes longer than the joke itself, groups abandon the game before round one starts.

*(These limitations apply to many traditional multiplayer setups rather than every competing game universally.)*

---

## Our Solution

**TRUST ISSUES** strips social deduction down to its sharpest loop: open a link, pick a name, bluff fast, vote together, laugh at the reveal, and hit play again.

| Design Pillar | Approach | Current Status |
| --- | --- | --- |
| Zero-login entry | Play directly in the browser without creating an account | Planned |
| Temporary rooms | Spin up short-lived game rooms per session | Planned |
| Shareable invites | Join via shareable URL or short room code | Planned |
| Real-time sync | Live lobby presence, phase transitions, alibis, and votes | Planned |
| Secret roles | Asymmetric roles (`Innocent`, `Culprit`, `Detective`) | Planned |
| Incident-driven prompts | Absurd, quick-to-read scenarios that spark immediate humor | Planned |
| Alibi submission | Fast, creative explanations players use to defend themselves | Planned |
| Rapid voting & reveal | Simultaneous suspect voting followed by an instant culprit reveal | Planned |
| ~60-second round loop | Tight pacing engineered for instant rematches | Planned |

---

## Key Features

> **Honesty Check:** No application source files exist in the repository yet. Every gameplay and UI feature below is **Planned** and awaiting implementation.

| # | Feature | Category | Status |
| --- | --- | --- | --- |
| 1 | Zero-login gameplay (display name only) | Access | Planned |
| 2 | Temporary room creation | Lobby | Planned |
| 3 | Room joining via code or invite link | Lobby | Planned |
| 4 | Shareable invitation copy/link flow | Lobby | Planned |
| 5 | Real-time multiplayer lobby | Lobby | Planned |
| 6 | Live player presence tracking | Realtime | Planned |
| 7 | Secret role assignment (`Innocent`, `Culprit`, `Detective`) | Core Logic | Planned |
| 8 | Absurd incident selection | Core Logic | Planned |
| 9 | Private clue delivery for the Detective | Core Logic | Planned |
| 10 | Timed alibi submission | Gameplay | Planned |
| 11 | Alibi review & investigation phase | Gameplay | Planned |
| 12 | Suspect voting with duplicate-vote guard | Gameplay | Planned |
| 13 | Automated result & culprit calculation | Core Logic | Planned |
| 14 | Phase countdown timer (~60s round target) | Gameplay | Planned |
| 15 | Temporary room cleanup / expiry | Lifecycle | Planned |
| 16 | Responsive dark cyberpunk UI (desktop & mobile) | UI/UX | Planned |
| 17 | Expressive reveal & transition animations | UI/UX | Planned |

---

## How to Play

*The rules below describe the intended **WHO DID IT?** game mode (planned — not yet implemented).*

### Game Mode: `WHO DID IT?`

One absurd incident has just occurred. Everyone claims innocence. One player is lying. The room has roughly **60 seconds** to figure out who did it before the reveal locks in.

### Roles

| Role | Alignment | Objective | Key Actions |
| --- | --- | --- | --- |
| **Innocent** | Town / Group | Expose the Culprit | Read the incident, submit a believable alibi, examine other players' alibis, and vote for the suspect |
| **Culprit** | Solo Chaos | Escape detection | Cause the incident secretly, craft a convincing alibi under pressure, deflect suspicion, and survive the vote |
| **Detective** | Town / Group | Guide the group to the truth | Receive an extra private clue, analyze alibis against the clue, and help Innocent players identify the Culprit |

### Role Assignment by Player Count

Role-distribution rules for different player counts (minimum player threshold, maximum room size, scaling of `Innocent` / `Culprit` / `Detective` counts) have **not yet been implemented or finalized** in source code.

Once implemented, document exact player-count thresholds and edge cases (e.g., whether a Detective is always assigned in small rooms, or if multiple Culprits are possible in larger rooms) here.

---

## The 60-Second Game Timeline

> **Important:** These durations represent the **intended gameplay design specification**. No timer code exists in the repository yet, so these exact phase windows are not currently enforced by software.

| Time Window | Phase | Intended Description |
| --- | --- | --- |
| `0–5s` | **Role Reveal** | Each player privately sees their secret role (and the Detective receives a private clue). |
| `5–15s` | **Incident Reveal** | The absurd incident is presented to the entire room. |
| `15–30s` | **Alibi Submission** | Every player submits a short explanation defending their actions. |
| `30–45s` | **Investigation** | Players scan submitted alibis, spot contradictions, and debate suspects. |
| `45–55s` | **Voting** | Players lock in their vote for who caused the incident. |
| `55–60s` | **Final Reveal** | Votes are tallied, the Culprit is exposed, and round results appear. |

---

## Screenshots & Visual Documentation

No screenshots or visual media assets exist in the repository yet.

| # | Screen | Planned Asset Path | Status |
| --- | --- | --- | --- |
| 1 | Landing Page | `docs/screenshots/01-landing-page.png` | Pending |
| 2 | Room Lobby | `docs/screenshots/02-room-lobby.png` | Pending |
| 3 | Secret Role Reveal | `docs/screenshots/03-role-reveal.png` | Pending |
| 4 | Incident Screen | `docs/screenshots/04-incident-screen.png` | Pending |
| 5 | Voting Screen | `docs/screenshots/05-voting-screen.png` | Pending |
| 6 | Final Results | `docs/screenshots/06-final-results.png` | Pending |

### How to Add Real Screenshots Later

1. Capture clean screenshots of the running application (desktop and/or mobile viewports).
2. Save them under `docs/screenshots/` using the filenames above (or update the paths accordingly).
3. Replace this table with standard Markdown image embeds, e.g.:
   ```markdown
   ![Landing Page](docs/screenshots/01-landing-page.png)
   ```
4. Verify relative paths render correctly on GitHub before submitting.

---

## Technology Stack

| Technology | Layer | Purpose | Repo Status |
| --- | --- | --- | --- |
| **React** (`^19.1.0`) | `frontend/` | Component-based UI for landing page and upcoming game screens | Installed in `frontend/package.json` |
| **TypeScript** (`^5.8.0`) | `frontend/`, `backend/shared/` | Strict typing for UI, room codes, phase schedules, and payload boundaries | Installed in `frontend/package.json` |
| **Vite** (`^6.3.0`) | `frontend/` | Local dev server and optimized production bundle | Installed in `frontend/package.json` |
| **Tailwind CSS** (`^4.1.0`) | `frontend/` | Utility-first styling (`@tailwindcss/vite`) for the dark cyberpunk design system | Installed in `frontend/package.json` |
| **React Router** (`^7.6.0`) | `frontend/` | Client-side routing (`/`, `/join`, `/room/:roomCode`, `/game/:roomCode`) | Installed in `frontend/package.json` |
| **Framer Motion** (`^12.0.0`) | `frontend/` | Reduced-motion-safe reveals, tab transitions, and modal choreography | Installed in `frontend/package.json` |
| **Lucide React** (`^0.511.0`) | `frontend/` | Crisp, consistent UI icons | Installed in `frontend/package.json` |
| **`@supabase/supabase-js`** (`^2.120.1`) | `frontend/` | Browser client boundary for future Realtime (Presence & public Broadcast) and Edge Function calls | Installed in `frontend/package.json` (not connected yet) |
| **Supabase Edge Functions (Deno/TS)** | `backend/` | Authoritative room ops, role secrecy, alibi/vote validation, and result calculation | Architected & documented (no deployed functions yet) |
| **Supabase PostgreSQL** | `database/` | Minimal temporary room/round storage, constraints, RLS, and incident deck | Schema designed in `database/schemas/` (no migrations applied yet) |
| **Vercel** | Hosting | Static frontend hosting target for `frontend/` | Planned (not yet configured) |

---

## System Architecture

TRUST ISSUES enforces strict separation between **`frontend/`**, **`backend/`**, and **`database/`**. Full layer contracts live in [docs/architecture.md](docs/architecture.md), [backend/README.md](backend/README.md), and [database/README.md](database/README.md).

```mermaid
flowchart TB
    Frontend["frontend/<br/>React + TypeScript + Vite<br/>(Public anon key only)"]
    Backend["backend/<br/>Supabase Edge Functions (Deno/TS)<br/>(Service-role key, server-only)"]
    Database["database/<br/>Supabase PostgreSQL<br/>(RLS enabled, deny direct anon access)"]
    Realtime["Supabase Realtime<br/>(Presence + Public Broadcast)"]

    Frontend -->|"HTTPS requests<br/>(create/join/start/alibi/vote/reveal)"| Backend
    Backend -->|"Validated database operations<br/>(unique constraints + secret roles)"| Database
    Backend -.->|"Public non-sensitive events<br/>(phase_changed, vote_count)"| Realtime
    Frontend <-->|"Presence (online roster)<br/>+ Public Broadcast events"| Realtime
```

> **Security Invariant:** Secret roles and Detective clues are **never** sent over a public Supabase Realtime Broadcast channel. Clients fetch private role state over HTTPS from `backend/functions/` using their temporary per-room session token.

### Planned Responsibility Breakdown

- **Frontend Application** — Renders screens for room entry, lobby, secret role reveal, incident prompt, alibi input, investigation board, voting, and final reveal.
- **Room Management** — Generates/validates temporary room identifiers and shareable join links.
- **Player Management** — Handles display names, host identification, and active roster updates.
- **Real-Time Communication** — Synchronizes room membership, game phase changes, alibis, and votes across connected browsers.
- **Game-State Management** — Coordinates transitions through the round phases and keeps clients aligned on the countdown timer.
- **Role Assignment** — Assigns `Innocent`, `Culprit`, and `Detective` roles plus the Detective's private clue *(security note: see [Multiplayer and Real-Time Communication](#multiplayer-and-real-time-communication) and [Security and Privacy](#security-and-privacy))*.
- **Incident Management** — Selects the absurd incident scenario for each round.
- **Voting System** — Collects one vote per player within the voting window and prevents duplicate UI submissions.
- **Result Calculation** — Tallies votes, handles ties (policy TBD), reveals the Culprit, and prepares the next round.

---

## Application Workflow

> **Planned Flow:** The flowchart below represents the **intended player journey**, not yet backed by implemented routes or components.

```mermaid
flowchart TD
    A["Open Website"] --> B["Create or Join Room"]
    B --> C["Enter Display Name"]
    C --> D["Join Lobby"]
    D --> E["Wait for Players"]
    E --> F["Host Starts Game"]
    F --> G["Private Role Assignment"]
    G --> H["Incident Reveal"]
    H --> I["Alibi Submission"]
    I --> J["Investigation"]
    J --> K["Voting"]
    K --> L["Culprit Reveal"]
    L --> M["Results"]
    M --> N{"Play Again or Exit?"}
    N -->|Play Again| D
    N -->|Exit| A
```

---

## Multiplayer and Real-Time Communication

No multiplayer code, WebSocket client, or Supabase Realtime channel is implemented in this repository yet. The notes below document the intended design considerations and critical technical caveats.

### Intended Mechanics

| Topic | Planned Design Question / Approach |
| --- | --- |
| **Room Identification** | Unique short room code mapped to a channel topic and shareable URL |
| **Joining a Room** | Players enter via link or room code, provide a display name, and subscribe to the room channel |
| **Player Presence** | Track currently connected clients in the lobby and active round |
| **Room Updates** | Publish phase changes, incident selection, submitted alibis, votes, and final results |
| **State Synchronization** | Coordinate a consistent room state and countdown anchor across all clients |
| **Late Joiners / Sync** | Define how newly joined clients request or receive the current room snapshot (and whether joining mid-round is locked) |
| **Disconnects & Reconnects** | Define grace periods, host-migration behavior if the host drops, and cleanup of abandoned rooms |
| **Public vs. Private Data** | Separate public room data (roster, incident, alibis, revealed results) from private data (secret roles, Detective clue, unrevealed votes if hidden) |

### Supabase Realtime: Broadcast vs. Presence *(If Adopted)*

- **Broadcast** sends ephemeral pub/sub JSON messages between clients subscribed to the same channel. It is fast and low-friction for live game events, **but it is not automatically a secure or authoritative game server**.
- **Presence** tracks shared client metadata (such as who is currently online in a room) and automatically notifies peers when a connection leaves or times out.

### Important Architectural Caveat

In a pure client-to-client **Broadcast** model (without a trusted backend or Edge Function acting as authority):

- Any client subscribed to a shared broadcast channel can potentially inspect payloads sent to that channel via browser developer tools.
- Client-side host logic cannot cryptographically guarantee secret role privacy, cheat-proof voting, or tamper-proof timers.
- If strong anti-cheat or strict role secrecy is required beyond casual trust among friends, private role assignment, vote storage, and tallying should be moved behind a trusted server-side layer (e.g., server-validated RPCs, Edge Functions, or a dedicated game server).

---

## Project Folder Structure

Actual repository structure at the repository root (excluding `.git/`, `frontend/node_modules/`, and `frontend/dist/`):

```text
trust_issues/
├── frontend/                  # Independent React + TypeScript + Vite web app
│   ├── public/                # Static favicon & public assets
│   ├── src/
│   │   ├── assets/            # Reserved for static visual/audio assets
│   │   ├── components/        # common/, layout/, ui/
│   │   ├── constants/         # Brand, routes, sample preview data
│   │   ├── features/          # gameplay/, lobby/, players/
│   │   ├── hooks/             # Custom hooks (e.g., useDemoCountdown)
│   │   ├── lib/               # Small client helpers (cn, roomCode)
│   │   ├── pages/             # Route views (Landing, Join, Room, Game, 404)
│   │   ├── services/          # supabaseClient.ts & apiClient.ts boundary
│   │   ├── styles/            # Tailwind v4 tokens & base styles
│   │   ├── types/             # Frontend TypeScript types
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example           # Public client-safe env template
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── backend/                   # Server-side Supabase Edge Functions architecture
│   ├── functions/             # 6 planned function folders + endpoint contract README
│   ├── shared/                # types/, validation/, game-engine/
│   ├── .env.example           # Server-only local CLI env template
│   └── README.md
├── database/                  # PostgreSQL schema design & future migrations
│   ├── migrations/            # Ordered SQL migrations (none applied yet)
│   ├── schemas/               # proposed-schema.md (ER diagram + constraints)
│   ├── seeds/                 # Future incident seed SQL
│   ├── types/                 # Future generated DB types
│   └── README.md
├── docs/
│   ├── screenshots/           # Reserved for real product screenshots
│   └── architecture.md        # Layer communication contract
├── .gitattributes
├── .gitignore
└── README.md
```

**Not yet present in the repository:** deployed Edge Function handlers, SQL migration files, automated test suites, real screenshots, `vercel.json`, and `LICENSE`.

---

## Installation and Local Setup

### Frontend (Runnable Now)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/koel14-code/trust_issues.git
   cd trust_issues
   ```
2. **Install frontend dependencies:**
   ```bash
   cd frontend
   npm install
   ```
3. **Optional environment setup** (only needed once a Supabase project is linked — the landing page and placeholder routes run cleanly without `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
4. **Start the frontend dev server:**
   ```bash
   npm run dev
   ```
5. Open the local URL printed by Vite (typically `http://localhost:5173/`).

### Backend & Database (Pending Supabase Link)

See [backend/README.md](backend/README.md) and [database/README.md](database/README.md) for planned Supabase CLI steps once the project is linked.

---

## Environment Variables

Frontend and backend environment files are strictly separated.

### Frontend (`frontend/.env.example`)

| Variable Name | Purpose | Required Now? | Security Scope |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Public Supabase project URL | No (preview runs without it) | Client-safe public |
| `VITE_SUPABASE_ANON_KEY` | Public Supabase anon/publishable key | No (preview runs without it) | Client-safe public (guarded by RLS) |

### Backend (`backend/.env.example`)

| Variable Name | Purpose | Required Now? | Security Scope |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Project URL for local Edge Function testing | No (no functions deployed yet) | Server-side |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged key for validated server DB ops | No (no functions deployed yet) | **Server-only — NEVER expose in `frontend/`** |

> **Security Rule:** Never commit real `.env` or `.env.local` files to Git. Any variable prefixed with `VITE_` is compiled into public browser JavaScript.

---

## Running and Building the Project

Run these commands from inside `frontend/` (or prefix with `npm --prefix frontend`):

| Task | Command | Status |
| --- | --- | --- |
| Development server | `npm run dev` | Verified |
| Type checking | `npm run typecheck` | Verified |
| Production build | `npm run build` | Verified |
| Preview production build | `npm run preview` | Available via `frontend/package.json` |
| Linting | *Not configured yet* | Pending |
| Automated tests | *Not configured yet* | Pending |

---

## Testing and Quality Assurance

- **Automated Test Suites:** None exist in the repository yet.
- **Test Results:** No tests have been executed and no passing metrics are claimed.
- **Coverage:** 0% (no application code present).

### Recommended Manual Multiplayer Test Plan (Once Implemented)

Test every session with **at least three separate browser sessions or devices** (e.g., normal window, incognito window, and a second browser or mobile device):

| # | Scenario | Verification Goal | Status |
| --- | --- | --- | --- |
| 1 | Create a room | Host receives a unique room code / shareable link and enters the lobby | Pending |
| 2 | Join a room | Another player joins successfully using the code or link | Pending |
| 3 | Multiple players joining | 3+ players appear consistently in every client's lobby roster | Pending |
| 4 | Player disconnection | Leaving or closing a tab updates presence across remaining clients cleanly | Pending |
| 5 | Start game | Host starting the round transitions all connected players into Role Reveal | Pending |
| 6 | Secret role visibility | Each player sees only their own intended role (and Detective sees the clue) | Pending |
| 7 | Alibi submission | Submitted alibis appear accurately and within the submission window | Pending |
| 8 | Duplicate vote prevention | A player cannot submit multiple conflicting votes for the same round | Pending |
| 9 | Voting completion | Round advances when all players vote or when the voting timer expires | Pending |
| 10 | Result consistency | Every client displays the exact same culprit, vote tally, and outcome | Pending |
| 11 | Room cleanup | Empty, finished, or abandoned rooms stop holding stale state | Pending |

---

## Security and Privacy

### Verified Current State

- Separate environment templates exist for `frontend/.env.example` (public `VITE_*` placeholders only) and `backend/.env.example` (server-side placeholders only).
- No real secrets, API keys, service-role keys, tokens, or private configuration values are present in tracked files.
- `frontend/src/services/supabaseClient.ts` disables persistent auth sessions (`persistSession: false`) to match the zero-login design.
- No live backend endpoints or database tables exist yet.

### Security & Privacy Considerations for Planned Implementation

| Area | Consideration |
| --- | --- |
| **Account-free access** | Zero-login design avoids collecting emails, passwords, or persistent personal profiles |
| **Minimal player data** | Collect only temporary display names needed for the active session |
| **Temporary room state** | Keep room data ephemeral so sessions expire or clear after play |
| **Secret role privacy** | Client-side Broadcast alone does **not** securely hide secrets from someone inspecting network traffic; evaluate trusted server-side delivery if strict secrecy is needed |
| **Vote validation** | Client-side UI guards prevent accidental double-clicks, but they are **not** sufficient security against tampered clients without server-side validation |
| **Environment-variable hygiene** | Keep `.env` files out of version control and commit only sanitized `.env.example` templates |
| **Supabase key restrictions** | Use only public anon/publishable keys on the frontend (with strict policies if using DB/RPC); never ship `service_role` keys to the browser |
| **Input validation** | Sanitize and length-limit display names, room codes, and alibi text to prevent UI breakage or XSS |
| **Room access restrictions** | Use unpredictable room codes/tokens and consider locking rooms once a round begins |
| **Abuse & cheating limits** | Plan for basic rate limiting, profanity/spam awareness, and documented trust assumptions (casual friend-group play vs. competitive security) |

---

## Deployment Guide

No deployment configuration (`vercel.json`, build pipeline, or CI/CD workflow) and no live deployment URL exist in this repository yet.

### Planned Vercel Deployment Workflow *(After the App Is Built)*

1. **Connect Repository** — Import `koel14-code/trust_issues` into Vercel.
2. **Select Project Root** — Confirm the directory containing `package.json` (root if the app is placed at the repo root).
3. **Configure Environment Variables** — Add only the frontend-safe environment variables actually required by the finished app (never privileged secrets/service-role keys).
4. **Verify Build Settings** — Confirm Vercel detects the real framework, install command, build command, and output directory from the committed `package.json`.
5. **Deploy** — Trigger a production build and resolve any build or routing issues (e.g., SPA fallback rewrites if client-side routing is used).
6. **Smoke Test Live Site** — Open the deployed URL across multiple devices and browsers.
7. **Verify Real-Time Multiplayer** — Run the [manual multiplayer test plan](#testing-and-quality-assurance) online across separate networks to confirm live presence, state sync, and voting work outside localhost.

---

## Team Contributions

Team member names have not been supplied yet. Below is the planned 3-role responsibility split:

| Role | Member | Planned Responsibilities |
| --- | --- | --- |
| **Frontend Developer** | *TBD* | UI design, pages, components, animations, responsive layouts |
| **Backend / Realtime Developer** | *TBD* | Room management, Supabase setup, player presence, real-time synchronization |
| **Game Logic / Integration Developer** | *TBD* | Roles, incidents, timers, voting, result calculation, testing, and integration |

---

## Development Roadmap

### Completed

- [x] Repository initialized on GitHub (`koel14-code/trust_issues`) with `.gitattributes` and baseline `README.md`
- [x] Clean three-layer architecture separated into `frontend/`, `backend/`, `database/`, and `docs/`
- [x] Independent `frontend/` app scaffolded with React, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion, Lucide React, and `@supabase/supabase-js`
- [x] Landing page with interactive Interrogation Stage preview, How to Play section, WHO DID IT? role preview, and placeholder routes (`/`, `/join`, `/room/:roomCode`, `/game/:roomCode`)
- [x] Backend architecture, pure shared helpers (`types`, `validation`, `phases`), and database schema design documented in `backend/README.md`, `database/README.md`, and `docs/architecture.md`
- [x] Separated `frontend/.env.example` and `backend/.env.example` placeholder templates

### In Progress

- [ ] Linking a Supabase project and finalizing exact gameplay rules (player counts, tie-breaking, room TTL)

### Planned — Core MVP

- [ ] Author & apply SQL migrations and incident seeds in `database/`
- [ ] Implement and deploy Supabase Edge Functions in `backend/functions/`
- [ ] Connect `frontend/src/services/` to live Edge Functions, Realtime Presence, and public Broadcast
- [ ] Build live Lobby with player presence, host start trigger, and private role fetch
- [ ] Build live `WHO DID IT?` rounds (roles, incident, alibi submission, investigation, voting, reveal)
- [ ] Add automated tests, run 3+ session multiplayer QA, and deploy live
- [ ] Add real screenshots to `docs/screenshots/` and choose a project `LICENSE`

### Planned — Post-MVP Enhancements

- [ ] Additional game modes
- [ ] More incident packs
- [ ] Advanced scoring & round streaks
- [ ] Custom room settings (round duration, player cap, incident category)
- [ ] Sound effects & audio cues
- [ ] Improved host migration
- [ ] Better reconnection handling
- [ ] Server-authoritative / anti-cheat validation
- [ ] Optional in-game chat
- [ ] Further mobile UX polish

---

## Known Limitations

Verified limitations based on the current repository state:

1. **No Live Backend Endpoints Yet** — `backend/functions/` defines planned contracts only; no Edge Function HTTP handlers are implemented or deployed yet.
2. **No Applied Database Schema Yet** — `database/schemas/proposed-schema.md` is a design spec; no SQL migrations, seeds, or RLS policies exist or have been applied yet.
3. **Multiplayer Is Not Wired Yet** — `frontend/src/services/supabaseClient.ts` safely initializes to `null` until `frontend/.env.local` is configured and live backend functions exist. Room creation/joining and game screens are preview placeholders.
4. **No Automated Tests or Linter Configured Yet** — No test runner, CI pipeline, or ESLint configuration exists in `frontend/`, `backend/`, or `database/`.
5. **No Screenshots or License File** — Product screenshots and a `LICENSE` file have not been added yet.
6. **Unverified Gameplay Parameters** — Exact min/max player counts, tie-breaking rules, role-scaling formulas, disconnect grace periods, and server-enforced timer transitions are not yet finalized.

---

## Future Scope

*Ideas beyond the initial hackathon MVP — none of these exist today:*

- Additional social deduction game modes beyond `WHO DID IT?`
- Custom user-authored incident and clue packs
- Multi-language support / localization
- Player avatars, titles, and light visual customization
- More resilient multiplayer recovery across mobile tab switches and flaky networks
- Support for larger party rooms and spectator mode
- Optional match history and party statistics
- Private party enhancements (room passwords, moderation/kick controls, host transfer)

---

## Contributing

Contributions are welcome once the core codebase is initialized (and welcome now for documentation or design discussion).

1. **Fork** the repository on GitHub: `https://github.com/koel14-code/trust_issues`
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/trust_issues.git
   cd trust_issues
   ```
3. **Create a feature branch:**
   ```bash
   git checkout -b feat/short-description
   ```
4. **Make your changes** and keep commits focused and clear.
5. **Test your changes** (once test/build scripts are added, run them and verify multiplayer flows where relevant).
6. **Commit and push:**
   ```bash
   git add .
   git commit -m "docs: describe your change"
   git push origin feat/short-description
   ```
7. **Open a Pull Request** targeting `main` with a clear summary of what changed and how you verified it.

---

## License

**No license has been specified yet.** No `LICENSE` file currently exists in this repository.

Until the project authors add a `LICENSE` file, standard copyright applies by default — do not assume open-source reuse permissions until licensing terms are formally published.

---

## Acknowledgements

This documentation baseline acknowledges the hackathon project concept for **TRUST ISSUES** and the broader open-source ecosystem commonly considered for modern browser-based multiplayer apps (including React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide, React Router, Supabase, Vercel, and Mermaid for documentation diagrams).

*No external sponsors, mentors, or additional contributors are claimed at this time.*
