import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  assertPublicPayloadSafe,
  assignServerRoles,
  generateServerRoomCode,
  getServerPhaseFromTimestamps,
  SERVER_ROOM_CODE_LENGTH,
} from '../../backend/shared/game-engine/serverEngine.ts';

const repoRoot = resolve(import.meta.dirname, '../..');

describe('backend server engine invariants', () => {
  it('assigns exactly 1 culprit, 1 detective, and remaining innocents for sizes 3–10', () => {
    for (let size = 3; size <= 10; size += 1) {
      const ids = Array.from({ length: size }, (_, i) => `player-${i}`);
      const roles = assignServerRoles(ids, () => 0.42);
      const values = Object.values(roles);

      assert.equal(values.length, size);
      assert.equal(values.filter((r) => r === 'culprit').length, 1);
      assert.equal(values.filter((r) => r === 'detective').length, 1);
      assert.equal(values.filter((r) => r === 'innocent').length, size - 2);
    }
  });

  it('computes authoritative phase for reconnecting players from server started_at', () => {
    const startMs = Date.parse('2026-12-20T06:00:00.000Z');
    const startIso = new Date(startMs).toISOString();

    const p1 = getServerPhaseFromTimestamps(startIso, startMs + 2_000);
    assert.equal(p1.phase, 'role-reveal');
    assert.equal(p1.isComplete, false);

    const p3 = getServerPhaseFromTimestamps(startIso, startMs + 20_000);
    assert.equal(p3.phase, 'alibi-submission');

    const p4 = getServerPhaseFromTimestamps(startIso, startMs + 34_000);
    assert.equal(p4.phase, 'investigation');

    const p5 = getServerPhaseFromTimestamps(startIso, startMs + 49_000);
    assert.equal(p5.phase, 'voting');

    const p6 = getServerPhaseFromTimestamps(startIso, startMs + 57_000);
    assert.equal(p6.phase, 'final-reveal');

    const done = getServerPhaseFromTimestamps(startIso, startMs + 75_000);
    assert.equal(done.phase, 'final-reveal');
    assert.equal(done.isComplete, true);
  });

  it('generates 6-char uppercase server room codes without collisions', () => {
    const code = generateServerRoomCode([], () => 0.1);
    assert.equal(code.length, SERVER_ROOM_CODE_LENGTH);
    assert.match(code, /^[A-Z0-9]{6}$/);
  });

  it('rejects sensitive keys in public Broadcast payloads', () => {
    assert.doesNotThrow(() =>
      assertPublicPayloadSafe({
        type: 'phase_changed',
        phase: 'role-reveal',
        roundNumber: 1,
        startedAt: '2026-12-20T06:00:00.000Z',
        phaseEndsAt: '2026-12-20T06:00:05.000Z',
      }),
    );

    assert.throws(() => assertPublicPayloadSafe({ type: 'leak', role: 'culprit' }));
    assert.throws(() => assertPublicPayloadSafe({ nested: { private_clue: 'secret' } }));
    assert.throws(() => assertPublicPayloadSafe({ nested: { target_player_id: 'p2' } }));
    assert.throws(() => assertPublicPayloadSafe({ session_token_hash: 'abc' }));
  });
});

describe('database migration & RLS security audit', () => {
  const schemaSql = readFileSync(
    resolve(repoRoot, 'database/migrations/20261220120000_create_initial_schema.sql'),
    'utf8',
  );
  const rlsSql = readFileSync(
    resolve(repoRoot, 'database/migrations/20261220120100_enable_rls_and_security.sql'),
    'utf8',
  );
  const rpcSql = readFileSync(
    resolve(repoRoot, 'database/migrations/20261220120200_server_game_rpcs.sql'),
    'utf8',
  );

  it('enables RLS and revokes direct browser access on every table', () => {
    const tables = [
      'incidents',
      'rooms',
      'room_players',
      'game_sessions',
      'public_game_state',
      'player_roles',
      'alibis',
      'votes',
      'round_scores',
    ];

    for (const table of tables) {
      assert.match(rlsSql, new RegExp(`alter table public\\.${table} enable row level security`));
      assert.match(rlsSql, new RegExp(`revoke all on table public\\.${table} from anon, authenticated`));
      assert.match(rlsSql, new RegExp(`create policy deny_all_${table}`));
    }
  });

  it('enforces uniqueness and no-self-vote constraints in PostgreSQL', () => {
    assert.match(schemaSql, /constraint votes_unique_per_voter unique \(game_session_id, voter_id\)/);
    assert.match(schemaSql, /constraint votes_no_self_vote check \(voter_id <> target_player_id\)/);
    assert.match(schemaSql, /constraint player_roles_unique_per_round unique \(game_session_id, player_id\)/);
    assert.match(schemaSql, /constraint alibis_unique_per_round unique \(game_session_id, player_id\)/);
    assert.match(schemaSql, /constraint alibis_body_length check \(char_length\(btrim\(body\)\) between 1 and 200\)/);
  });

  it('restricts authoritative RPC execution strictly to service_role', () => {
    assert.match(rpcSql, /revoke all on function public\.start_game_atomic\(uuid, uuid\) from public, anon, authenticated/);
    assert.match(rpcSql, /grant execute on function public\.start_game_atomic\(uuid, uuid\) to service_role/);
    assert.match(rpcSql, /revoke all on function public\.finalize_round_atomic\(uuid\) from public, anon, authenticated/);
    assert.match(rpcSql, /grant execute on function public\.finalize_round_atomic\(uuid\) to service_role/);
  });
});

describe('frontend env safety audit', () => {
  it('ensures frontend source never references SUPABASE_SERVICE_ROLE_KEY as an env read', () => {
    const clientCode = readFileSync(
      resolve(repoRoot, 'frontend/src/services/supabaseClient.ts'),
      'utf8',
    );
    const apiCode = readFileSync(
      resolve(repoRoot, 'frontend/src/services/gameApiService.ts'),
      'utf8',
    );
    assert.equal(clientCode.includes('SERVICE_ROLE'), false);
    assert.equal(apiCode.includes('SERVICE_ROLE'), false);
  });
});

describe('Phase 7 hardening regressions', () => {
  it('gates final-reveal roles/votes strictly on status === finished', () => {
    const roomActionCode = readFileSync(
      resolve(repoRoot, 'backend/functions/room-action/index.ts'),
      'utf8',
    );
    assert.match(roomActionCode, /if \(latestSession\.status === 'finished'\)/);
    assert.equal(
      roomActionCode.includes("if (clock.phase === 'final-reveal' || latestSession.status === 'finished')"),
      false,
    );
  });

  it('implements server-authoritative disconnected-host transfer with grace window', () => {
    const roomActionCode = readFileSync(
      resolve(repoRoot, 'backend/functions/room-action/index.ts'),
      'utf8',
    );
    assert.match(roomActionCode, /claim-host-if-disconnected/);
    assert.match(roomActionCode, /HOST_DISCONNECT_GRACE_MS/);
  });

  it('avoids Realtime subscription churn and enables React.lazy route splitting', () => {
    const lobbyCode = readFileSync(
      resolve(repoRoot, 'frontend/src/pages/RoomLobbyPage.tsx'),
      'utf8',
    );
    const gameCode = readFileSync(
      resolve(repoRoot, 'frontend/src/pages/GamePage.tsx'),
      'utf8',
    );
    const appCode = readFileSync(resolve(repoRoot, 'frontend/src/App.tsx'), 'utf8');

    assert.match(lobbyCode, /onlinePlayerIds/);
    assert.equal(
      lobbyCode.includes('[isLiveMode, roomCode, currentPlayerId, room?.players, navigate, syncFromSource]'),
      false,
    );
    assert.match(gameCode, /finalizingRef/);
    assert.match(appCode, /lazy\(/);
  });
});
