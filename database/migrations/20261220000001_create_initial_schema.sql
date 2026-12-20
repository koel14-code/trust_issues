-- TRUST ISSUES — Initial Minimal Ephemeral Schema
-- Zero login accounts. Temporary rooms with TTL expiry & cascading cleanup.

create extension if not exists pgcrypto;

-- 1. Static incident deck (reusable scenarios + Detective clues)
create table if not exists public.incidents (
  id uuid primary key default gen_random_uuid(),
  headline text not null unique,
  context text not null,
  location text not null default 'Campus War Room',
  detective_clue text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Temporary game rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{4,8}$'),
  status text not null default 'waiting'
    check (status in ('waiting', 'in-round', 'finished', 'expired')),
  host_player_id uuid null,
  current_round_id uuid null,
  current_phase text null
    check (
      current_phase is null
      or current_phase in (
        'role-reveal',
        'incident-reveal',
        'alibi-submission',
        'investigation',
        'voting',
        'final-reveal'
      )
    ),
  round_started_at timestamptz null,
  phase_ends_at timestamptz null,
  round_number integer not null default 0 check (round_number >= 0),
  created_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  expires_at timestamptz not null
);

-- 3. Temporary per-room players (no permanent user accounts)
create table if not exists public.room_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  is_host boolean not null default false,
  is_connected boolean not null default true,
  session_token_hash text not null unique check (char_length(session_token_hash) = 64),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create unique index if not exists room_players_room_id_lower_name_idx
  on public.room_players (room_id, lower(display_name));

create index if not exists room_players_room_id_joined_at_idx
  on public.room_players (room_id, joined_at);

-- 4. Rounds inside a room (supports instant rematches)
create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  incident_id uuid not null references public.incidents(id) on delete restrict,
  round_number integer not null check (round_number >= 1),
  status text not null default 'in-round'
    check (status in ('in-round', 'finished')),
  started_at timestamptz not null default now(),
  ended_at timestamptz null,
  revealed_culprit_player_id uuid null references public.room_players(id) on delete set null,
  outcome text null
    check (
      outcome is null
      or outcome in ('group-wins', 'culprit-wins', 'tie-culprit-escapes')
    ),
  outcome_reason text null,
  result_summary jsonb null,
  unique (room_id, round_number)
);

-- Deferred circular foreign keys on public.rooms
alter table public.rooms
  drop constraint if exists rooms_host_player_id_fkey,
  add constraint rooms_host_player_id_fkey
    foreign key (host_player_id) references public.room_players(id) on delete set null;

alter table public.rooms
  drop constraint if exists rooms_current_round_id_fkey,
  add constraint rooms_current_round_id_fkey
    foreign key (current_round_id) references public.rounds(id) on delete set null;

-- 5. Snapshot of players locked into a specific round
create table if not exists public.round_participants (
  round_id uuid not null references public.rounds(id) on delete cascade,
  player_id uuid not null references public.room_players(id) on delete cascade,
  display_name text not null,
  primary key (round_id, player_id)
);

-- 6. Secret role assignments (SERVER-ONLY — never broadcast to public channels)
create table if not exists public.round_roles (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  player_id uuid not null references public.room_players(id) on delete cascade,
  role text not null check (role in ('innocent', 'detective', 'culprit')),
  private_clue text null,
  assigned_at timestamptz not null default now(),
  unique (round_id, player_id)
);

-- Enforce at most one culprit and at most one detective per round at DB level
create unique index if not exists round_roles_one_culprit_per_round_idx
  on public.round_roles (round_id)
  where role = 'culprit';

create unique index if not exists round_roles_one_detective_per_round_idx
  on public.round_roles (round_id)
  where role = 'detective';

-- 7. Alibi submissions (one per player per round)
create table if not exists public.round_alibis (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  player_id uuid not null references public.room_players(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 180),
  submitted_at timestamptz not null default now(),
  unique (round_id, player_id)
);

-- 8. Votes (one vote per player per round; self-voting forbidden at DB level)
create table if not exists public.round_votes (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  voter_id uuid not null references public.room_players(id) on delete cascade,
  target_player_id uuid not null references public.room_players(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  unique (round_id, voter_id),
  check (voter_id <> target_player_id)
);

-- Operational indexes for fast lookups & cheap TTL sweeps
create index if not exists rooms_expires_at_idx
  on public.rooms (expires_at);

create index if not exists rooms_status_last_activity_idx
  on public.rooms (status, last_activity_at);

create index if not exists rounds_room_id_idx
  on public.rounds (room_id);

create index if not exists round_roles_round_id_idx
  on public.round_roles (round_id);

create index if not exists round_alibis_round_id_idx
  on public.round_alibis (round_id);

create index if not exists round_votes_round_id_idx
  on public.round_votes (round_id);

-- Automatic cleanup routine for expired / abandoned temporary rooms.
-- Cascades cleanly into room_players, rounds, round_participants,
-- round_roles, round_alibis, and round_votes.
create or replace function public.cleanup_expired_rooms(
  finished_idle_minutes integer default 10,
  waiting_idle_minutes integer default 15
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer;
begin
  delete from public.rooms
  where expires_at < now()
     or status = 'expired'
     or (
       status = 'finished'
       and last_activity_at < now() - make_interval(mins => greatest(finished_idle_minutes, 1))
     )
     or (
       status = 'waiting'
       and last_activity_at < now() - make_interval(mins => greatest(waiting_idle_minutes, 1))
     );

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;
