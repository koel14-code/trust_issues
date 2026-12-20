-- TRUST ISSUES — Initial Minimal Schema (Zero-login, Temporary Rooms)
-- Migration: 20261220120000_create_initial_schema.sql

create extension if not exists pgcrypto;

-- 1. Reusable incident scenarios & private Detective clues
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  case_number text not null,
  headline text not null,
  context text not null,
  location text not null,
  reported_at_label text not null,
  detective_clue text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Temporary game rooms (no user accounts)
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  mode text not null default 'WHO DID IT?',
  status text not null default 'waiting',
  host_player_id uuid null,
  max_players integer not null default 6,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '2 hours'),
  constraint rooms_code_format check (code ~ '^[A-Z0-9]{6}$'),
  constraint rooms_status_valid check (status in ('waiting', 'in-round', 'finished', 'expired')),
  constraint rooms_max_players_range check (max_players between 3 and 10)
);

-- 3. Ephemeral room participants (identified by hashed per-room session token)
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  display_name text not null,
  is_host boolean not null default false,
  is_ready boolean not null default false,
  avatar_variant smallint not null default 0,
  session_token_hash text not null unique,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  constraint room_players_name_length check (char_length(btrim(display_name)) between 2 and 16),
  constraint room_players_avatar_range check (avatar_variant between 0 and 4)
);

create unique index if not exists room_players_unique_name_per_room
  on public.room_players (room_id, lower(display_name));

-- Add rooms.host_player_id FK after room_players exists
alter table public.rooms
  drop constraint if exists rooms_host_player_fk;

alter table public.rooms
  add constraint rooms_host_player_fk
  foreign key (host_player_id)
  references public.room_players (id)
  on delete set null;

-- 4. Game sessions (one row per round inside a room)
create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  incident_id uuid not null references public.incidents (id) on delete restrict,
  round_number integer not null,
  status text not null default 'active',
  started_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '60 seconds'),
  revealed_culprit_player_id uuid null references public.room_players (id) on delete set null,
  winning_team text null,
  total_votes integer null,
  constraint game_sessions_round_unique unique (room_id, round_number),
  constraint game_sessions_round_positive check (round_number >= 1),
  constraint game_sessions_status_valid check (status in ('active', 'finished')),
  constraint game_sessions_winning_team_valid check (
    winning_team is null or winning_team in ('innocents', 'culprit')
  )
);

-- 5. Public game state (non-sensitive summary — never holds roles or private clues)
create table if not exists public.public_game_state (
  game_session_id uuid primary key references public.game_sessions (id) on delete cascade,
  room_id uuid not null references public.rooms (id) on delete cascade,
  current_phase text not null default 'role-reveal',
  phase_ends_at timestamptz not null,
  alibi_count integer not null default 0,
  vote_count integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint public_game_state_phase_valid check (
    current_phase in (
      'role-reveal',
      'incident-reveal',
      'alibi-submission',
      'investigation',
      'voting',
      'final-reveal'
    )
  )
);

-- 6. Secret player roles (STRICTLY SERVER-ONLY — never broadcast publicly)
create table if not exists public.player_roles (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references public.game_sessions (id) on delete cascade,
  player_id uuid not null references public.room_players (id) on delete cascade,
  role text not null,
  private_clue text null,
  constraint player_roles_unique_per_round unique (game_session_id, player_id),
  constraint player_roles_role_valid check (role in ('innocent', 'detective', 'culprit'))
);

-- 7. Submitted alibis (max 200 chars, one per player per round)
create table if not exists public.alibis (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references public.game_sessions (id) on delete cascade,
  player_id uuid not null references public.room_players (id) on delete cascade,
  body text not null,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint alibis_unique_per_round unique (game_session_id, player_id),
  constraint alibis_body_length check (char_length(btrim(body)) between 1 and 200)
);

-- 8. Votes (one vote per player per round, no self-voting)
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references public.game_sessions (id) on delete cascade,
  voter_id uuid not null references public.room_players (id) on delete cascade,
  target_player_id uuid not null references public.room_players (id) on delete cascade,
  submitted_at timestamptz not null default now(),
  constraint votes_unique_per_voter unique (game_session_id, voter_id),
  constraint votes_no_self_vote check (voter_id <> target_player_id)
);

-- 9. Round scores (calculated exclusively server-side on reveal)
create table if not exists public.round_scores (
  id uuid primary key default gen_random_uuid(),
  game_session_id uuid not null references public.game_sessions (id) on delete cascade,
  player_id uuid not null references public.room_players (id) on delete cascade,
  base_points integer not null default 0,
  bonus_points integer not null default 0,
  total_points integer not null default 0,
  constraint round_scores_unique_per_round unique (game_session_id, player_id)
);

-- Indexes for common lookup & cleanup paths
create index if not exists idx_rooms_expires_at on public.rooms (expires_at);
create index if not exists idx_room_players_room_id on public.room_players (room_id);
create index if not exists idx_room_players_token_hash on public.room_players (session_token_hash);
create index if not exists idx_game_sessions_room_round on public.game_sessions (room_id, round_number desc);
create index if not exists idx_public_game_state_room_id on public.public_game_state (room_id);
create index if not exists idx_player_roles_session_id on public.player_roles (game_session_id);
create index if not exists idx_alibis_session_id on public.alibis (game_session_id);
create index if not exists idx_votes_session_id on public.votes (game_session_id);
create index if not exists idx_round_scores_session_id on public.round_scores (game_session_id);
