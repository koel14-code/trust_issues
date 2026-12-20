-- TRUST ISSUES — Row Level Security & Least-Privilege Grants
-- Migration: 20261220120100_enable_rls_and_security.sql
--
-- Security model:
-- 1. Enable RLS on EVERY table.
-- 2. Deny direct access for browser `anon` and `authenticated` roles across all tables.
-- 3. All reads/writes pass through server-side Supabase Edge Functions (`backend/functions/*`)
--    running with `service_role`, after validating the player's hashed session token.
-- 4. This guarantees secret roles, detective clues, unrevealed votes, and scores
--    cannot be queried directly from browser DevTools.

alter table public.incidents enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.game_sessions enable row level security;
alter table public.public_game_state enable row level security;
alter table public.player_roles enable row level security;
alter table public.alibis enable row level security;
alter table public.votes enable row level security;
alter table public.round_scores enable row level security;

-- Force RLS even for table owners when not bypassed by service_role
alter table public.player_roles force row level security;
alter table public.votes force row level security;
alter table public.room_players force row level security;

-- Revoke all default table privileges from browser-facing roles
revoke all on table public.incidents from anon, authenticated;
revoke all on table public.rooms from anon, authenticated;
revoke all on table public.room_players from anon, authenticated;
revoke all on table public.game_sessions from anon, authenticated;
revoke all on table public.public_game_state from anon, authenticated;
revoke all on table public.player_roles from anon, authenticated;
revoke all on table public.alibis from anon, authenticated;
revoke all on table public.votes from anon, authenticated;
revoke all on table public.round_scores from anon, authenticated;

-- Explicit deny-all policies documenting intent clearly in Supabase Studio
drop policy if exists deny_all_incidents on public.incidents;
create policy deny_all_incidents on public.incidents for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_rooms on public.rooms;
create policy deny_all_rooms on public.rooms for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_room_players on public.room_players;
create policy deny_all_room_players on public.room_players for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_game_sessions on public.game_sessions;
create policy deny_all_game_sessions on public.game_sessions for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_public_game_state on public.public_game_state;
create policy deny_all_public_game_state on public.public_game_state for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_player_roles on public.player_roles;
create policy deny_all_player_roles on public.player_roles for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_alibis on public.alibis;
create policy deny_all_alibis on public.alibis for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_votes on public.votes;
create policy deny_all_votes on public.votes for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_round_scores on public.round_scores;
create policy deny_all_round_scores on public.round_scores for all to anon, authenticated using (false) with check (false);
