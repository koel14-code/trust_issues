-- TRUST ISSUES — Transaction-Safe Server-Only RPCs
-- Migration: 20261220120200_server_game_rpcs.sql
--
-- All RPCs below are strictly revoked from PUBLIC, anon, and authenticated.
-- Only `service_role` (used by Supabase Edge Functions) may execute them.

-- 1. Atomic start-game: locks room row, verifies host/players/readiness, picks incident,
--    assigns exact 1 culprit + 1 detective + remaining innocents, creates session & public state.
create or replace function public.start_game_atomic(
  p_room_id uuid,
  p_actor_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
  v_player_ids uuid[];
  v_shuffled uuid[];
  v_player_count integer;
  v_unready_count integer;
  v_next_round integer;
  v_incident public.incidents%rowtype;
  v_session_id uuid;
  v_started_at timestamptz := now();
  v_idx integer;
  v_role text;
  v_clue text;
begin
  select * into v_room
  from public.rooms
  where id = p_room_id
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_room.expires_at <= now() then
    raise exception 'ROOM_EXPIRED';
  end if;

  if v_room.host_player_id is distinct from p_actor_id then
    raise exception 'NOT_HOST';
  end if;

  select array_agg(id order by joined_at asc), count(*)::int,
         count(*) filter (where not is_ready)::int
  into v_player_ids, v_player_count, v_unready_count
  from public.room_players
  where room_id = p_room_id;

  if v_player_count < 3 then
    raise exception 'NOT_ENOUGH_PLAYERS';
  end if;

  if v_unready_count > 0 then
    raise exception 'PLAYERS_NOT_READY';
  end if;

  select coalesce(max(round_number), 0) + 1 into v_next_round
  from public.game_sessions
  where room_id = p_room_id;

  -- Pick a random active incident, avoiding the most recently used one if alternatives exist.
  select * into v_incident
  from public.incidents i
  where i.is_active = true
    and i.id <> coalesce(
      (select incident_id from public.game_sessions where room_id = p_room_id order by round_number desc limit 1),
      '00000000-0000-0000-0000-000000000000'::uuid
    )
  order by random()
  limit 1;

  if not found then
    select * into v_incident
    from public.incidents
    where is_active = true
    order by random()
    limit 1;
  end if;

  if not found then
    raise exception 'NO_INCIDENTS_AVAILABLE';
  end if;

  -- Shuffle player IDs in Postgres so role assignment is fully server-authoritative.
  select array_agg(pid order by random())
  into v_shuffled
  from unnest(v_player_ids) as pid;

  insert into public.game_sessions (
    room_id,
    incident_id,
    round_number,
    status,
    started_at,
    ends_at
  )
  values (
    p_room_id,
    v_incident.id,
    v_next_round,
    'active',
    v_started_at,
    v_started_at + interval '60 seconds'
  )
  returning id into v_session_id;

  for v_idx in 1..array_length(v_shuffled, 1) loop
    if v_idx = 1 then
      v_role := 'culprit';
      v_clue := null;
    elsif v_idx = 2 then
      v_role := 'detective';
      v_clue := v_incident.detective_clue;
    else
      v_role := 'innocent';
      v_clue := null;
    end if;

    insert into public.player_roles (game_session_id, player_id, role, private_clue)
    values (v_session_id, v_shuffled[v_idx], v_role, v_clue);
  end loop;

  insert into public.public_game_state (
    game_session_id,
    room_id,
    current_phase,
    phase_ends_at,
    alibi_count,
    vote_count,
    updated_at
  )
  values (
    v_session_id,
    p_room_id,
    'role-reveal',
    v_started_at + interval '5 seconds',
    0,
    0,
    v_started_at
  );

  update public.rooms
  set status = 'in-round'
  where id = p_room_id;

  return jsonb_build_object(
    'game_session_id', v_session_id,
    'round_number', v_next_round,
    'started_at', v_started_at,
    'ends_at', v_started_at + interval '60 seconds',
    'phase', 'role-reveal',
    'phase_ends_at', v_started_at + interval '5 seconds'
  );
end;
$$;

-- 2. Atomic, idempotent finalize-round: tallies votes, calculates scores (+50 detective bonus),
--    marks session finished, and returns public reveal summary.
create or replace function public.finalize_round_atomic(
  p_session_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_session public.game_sessions%rowtype;
  v_culprit_id uuid;
  v_detective_id uuid;
  v_top_votes integer := 0;
  v_top_count integer := 0;
  v_top_player_id uuid;
  v_total_votes integer := 0;
  v_culprit_caught boolean := false;
  v_winning_team text := 'culprit';
begin
  select * into v_session
  from public.game_sessions
  where id = p_session_id
  for update;

  if not found then
    raise exception 'SESSION_NOT_FOUND';
  end if;

  select player_id into v_culprit_id
  from public.player_roles
  where game_session_id = p_session_id and role = 'culprit'
  limit 1;

  select player_id into v_detective_id
  from public.player_roles
  where game_session_id = p_session_id and role = 'detective'
  limit 1;

  if v_session.status = 'finished' then
    return jsonb_build_object(
      'already_finished', true,
      'culprit_id', v_session.revealed_culprit_player_id,
      'winning_team', v_session.winning_team,
      'total_votes', coalesce(v_session.total_votes, 0)
    );
  end if;

  select count(*)::int into v_total_votes
  from public.votes
  where game_session_id = p_session_id;

  select coalesce(max(cnt), 0)::int into v_top_votes
  from (
    select count(*)::int as cnt
    from public.votes
    where game_session_id = p_session_id
    group by target_player_id
  ) t;

  if v_top_votes > 0 then
    select count(*)::int, min(target_player_id::text)::uuid
    into v_top_count, v_top_player_id
    from (
      select target_player_id
      from public.votes
      where game_session_id = p_session_id
      group by target_player_id
      having count(*) = v_top_votes
    ) winners;
  end if;

  v_culprit_caught := (v_top_count = 1 and v_top_player_id = v_culprit_id);
  v_winning_team := case when v_culprit_caught then 'innocents' else 'culprit' end;

  -- Persist authoritative scores per player
  insert into public.round_scores (game_session_id, player_id, base_points, bonus_points, total_points)
  select
    p_session_id,
    pr.player_id,
    case
      when v_winning_team = 'innocents' and pr.role <> 'culprit' then 100
      when v_winning_team = 'culprit' and pr.role = 'culprit' then 200
      else 0
    end as base_points,
    case
      when v_winning_team = 'innocents' and pr.role = 'detective' then 50
      else 0
    end as bonus_points,
    case
      when v_winning_team = 'innocents' and pr.role = 'detective' then 150
      when v_winning_team = 'innocents' and pr.role = 'innocent' then 100
      when v_winning_team = 'culprit' and pr.role = 'culprit' then 200
      else 0
    end as total_points
  from public.player_roles pr
  where pr.game_session_id = p_session_id
  on conflict (game_session_id, player_id) do update
  set base_points = excluded.base_points,
      bonus_points = excluded.bonus_points,
      total_points = excluded.total_points;

  update public.game_sessions
  set status = 'finished',
      revealed_culprit_player_id = v_culprit_id,
      winning_team = v_winning_team,
      total_votes = v_total_votes
  where id = p_session_id;

  update public.public_game_state
  set current_phase = 'final-reveal',
      phase_ends_at = v_session.ends_at,
      vote_count = v_total_votes,
      updated_at = now()
  where game_session_id = p_session_id;

  update public.rooms
  set status = 'finished'
  where id = v_session.room_id;

  return jsonb_build_object(
    'already_finished', false,
    'culprit_id', v_culprit_id,
    'detective_id', v_detective_id,
    'winning_team', v_winning_team,
    'culprit_caught', v_culprit_caught,
    'total_votes', v_total_votes
  );
end;
$$;

-- 3. Cleanup helper for expired temporary rooms
create or replace function public.purge_expired_rooms()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.rooms where expires_at <= now();
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke all on function public.start_game_atomic(uuid, uuid) from public, anon, authenticated;
revoke all on function public.finalize_round_atomic(uuid) from public, anon, authenticated;
revoke all on function public.purge_expired_rooms() from public, anon, authenticated;

grant execute on function public.start_game_atomic(uuid, uuid) to service_role;
grant execute on function public.finalize_round_atomic(uuid) to service_role;
grant execute on function public.purge_expired_rooms() to service_role;
