-- TRUST ISSUES — Row Level Security & Least-Privilege Grants
-- Browser clients (`anon` / `authenticated`) have NO direct access to any table.
-- All reads/writes of mutable or secret game data run strictly through
-- Supabase Edge Functions using SUPABASE_SERVICE_ROLE_KEY after validating
-- the caller's temporary per-room session token.

alter table public.incidents enable row level security;
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.rounds enable row level security;
alter table public.round_participants enable row level security;
alter table public.round_roles enable row level security;
alter table public.round_alibis enable row level security;
alter table public.round_votes enable row level security;

-- Revoke direct privileges from browser roles
revoke all on table public.incidents from anon, authenticated;
revoke all on table public.rooms from anon, authenticated;
revoke all on table public.room_players from anon, authenticated;
revoke all on table public.rounds from anon, authenticated;
revoke all on table public.round_participants from anon, authenticated;
revoke all on table public.round_roles from anon, authenticated;
revoke all on table public.round_alibis from anon, authenticated;
revoke all on table public.round_votes from anon, authenticated;

-- Explicitly grant privileges to server-side service_role only
grant all on table public.incidents to service_role;
grant all on table public.rooms to service_role;
grant all on table public.room_players to service_role;
grant all on table public.rounds to service_role;
grant all on table public.round_participants to service_role;
grant all on table public.round_roles to service_role;
grant all on table public.round_alibis to service_role;
grant all on table public.round_votes to service_role;

-- Explicit deny-all RLS policies for anon/authenticated (defense in depth)
drop policy if exists deny_all_incidents on public.incidents;
create policy deny_all_incidents on public.incidents
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_rooms on public.rooms;
create policy deny_all_rooms on public.rooms
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_room_players on public.room_players;
create policy deny_all_room_players on public.room_players
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_rounds on public.rounds;
create policy deny_all_rounds on public.rounds
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_round_participants on public.round_participants;
create policy deny_all_round_participants on public.round_participants
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_round_roles on public.round_roles;
create policy deny_all_round_roles on public.round_roles
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_round_alibis on public.round_alibis;
create policy deny_all_round_alibis on public.round_alibis
  for all to anon, authenticated using (false) with check (false);

drop policy if exists deny_all_round_votes on public.round_votes;
create policy deny_all_round_votes on public.round_votes
  for all to anon, authenticated using (false) with check (false);

-- Lock down cleanup RPC so only service_role can invoke it
revoke execute on function public.cleanup_expired_rooms(integer, integer) from public, anon, authenticated;
grant execute on function public.cleanup_expired_rooms(integer, integer) to service_role;

-- Optional scheduled cleanup via pg_cron (enable pg_cron extension in Supabase Dashboard first):
-- select cron.schedule(
--   'trust-issues-cleanup-rooms',
--   '*/5 * * * *',
--   $$select public.cleanup_expired_rooms(10, 15);$$
-- );
