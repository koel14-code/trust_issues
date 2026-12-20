-- TRUST ISSUES — Atomic Transaction-Safe Room Join RPC
-- Migration: 20261220120300_join_room_atomic_rpc.sql
--
-- Fixes concurrent join race conditions:
-- - Locks the room row (`FOR UPDATE`) before checking status, expiry, duplicates, and capacity.
-- - Picks an available/least-used avatar variant atomically inside the same transaction.
-- - Inserts the player and returns structured JSON success or error codes.
-- - Restricted strictly to `service_role` (called only by `join-room` Edge Function).

create or replace function public.join_room_atomic(
  p_room_code text,
  p_display_name text,
  p_session_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(btrim(coalesce(p_room_code, '')));
  v_name text := regexp_replace(btrim(coalesce(p_display_name, '')), '\s+', ' ', 'g');
  v_room public.rooms%rowtype;
  v_player_count integer := 0;
  v_duplicate_exists boolean := false;
  v_avatar_variant smallint := 0;
  v_inserted public.room_players%rowtype;
  v_players jsonb;
begin
  if char_length(v_name) < 2 or char_length(v_name) > 16 then
    raise exception 'INVALID_NAME';
  end if;

  if v_code !~ '^[A-Z0-9]{6}$' then
    raise exception 'INVALID_CODE';
  end if;

  -- Lock the room row for the duration of this transaction so concurrent joins serialize safely.
  select * into v_room
  from public.rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  if v_room.expires_at <= now() then
    raise exception 'ROOM_EXPIRED';
  end if;

  if v_room.status = 'in-round' then
    raise exception 'ROUND_IN_PROGRESS';
  end if;

  select count(*)::int,
         coalesce(bool_or(lower(display_name) = lower(v_name)), false)
  into v_player_count, v_duplicate_exists
  from public.room_players
  where room_id = v_room.id;

  if v_duplicate_exists then
    raise exception 'DUPLICATE_PLAYER';
  end if;

  if v_player_count >= v_room.max_players then
    raise exception 'ROOM_FULL';
  end if;

  -- Select the least-used avatar variant (0..4) deterministically, so the first 5 players
  -- always receive unique variants with zero race conditions.
  select gs.variant::smallint into v_avatar_variant
  from generate_series(0, 4) as gs(variant)
  left join public.room_players rp
    on rp.room_id = v_room.id
   and rp.avatar_variant = gs.variant
  group by gs.variant
  order by count(rp.id) asc, gs.variant asc
  limit 1;

  insert into public.room_players (
    room_id,
    display_name,
    is_host,
    is_ready,
    avatar_variant,
    session_token_hash
  )
  values (
    v_room.id,
    v_name,
    false,
    false,
    coalesce(v_avatar_variant, 0),
    p_session_token_hash
  )
  returning * into v_inserted;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', rp.id,
        'displayName', rp.display_name,
        'isHost', rp.is_host,
        'isReady', rp.is_ready,
        'avatarVariant', rp.avatar_variant,
        'joinedAt', rp.joined_at
      )
      order by rp.joined_at asc
    ),
    '[]'::jsonb
  )
  into v_players
  from public.room_players rp
  where rp.room_id = v_room.id;

  return jsonb_build_object(
    'room', jsonb_build_object(
      'code', v_room.code,
      'mode', v_room.mode,
      'status', v_room.status,
      'hostId', v_room.host_player_id,
      'maxPlayers', v_room.max_players,
      'createdAt', v_room.created_at,
      'expiresAt', v_room.expires_at,
      'players', v_players
    ),
    'player', jsonb_build_object(
      'id', v_inserted.id,
      'displayName', v_inserted.display_name,
      'isHost', v_inserted.is_host,
      'isReady', v_inserted.is_ready,
      'avatarVariant', v_inserted.avatar_variant,
      'joinedAt', v_inserted.joined_at
    )
  );
end;
$$;

revoke all on function public.join_room_atomic(text, text, text) from public, anon, authenticated;
grant execute on function public.join_room_atomic(text, text, text) to service_role;
