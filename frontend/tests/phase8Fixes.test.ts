import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEdgeFunctionError } from '../src/lib/edgeError.ts';
import {
  DEFAULT_HEARTBEAT_INTERVAL_MS,
  startRoomHeartbeat,
  type IntervalHandle,
} from '../src/lib/heartbeat.ts';

const repoRoot = resolve(import.meta.dirname, '../..');

describe('Fix 1: parseEdgeFunctionError preserves backend error codes', () => {
  const codes = [
    'ROOM_EXPIRED',
    'ROOM_FULL',
    'DUPLICATE_PLAYER',
    'NOT_HOST',
    'SELF_VOTE',
    'PHASE_CLOSED',
  ];

  it('extracts structured JSON codes from FunctionsHttpError Response context', async () => {
    for (const code of codes) {
      const response = new Response(
        JSON.stringify({ ok: false, code, message: `Server rejected: ${code}` }),
        { status: 409, headers: { 'Content-Type': 'application/json' } },
      );

      const parsed = await parseEdgeFunctionError({
        message: 'Edge Function returned a non-2xx status code',
        context: response,
      });

      assert.equal(parsed.ok, false);
      assert.equal(parsed.code, code);
      assert.equal(parsed.message, `Server rejected: ${code}`);
    }
  });

  it('handles pre-parsed object context', async () => {
    const parsed = await parseEdgeFunctionError({
      message: 'Generic error',
      context: { ok: false, code: 'ROOM_FULL', message: 'Lobby is at capacity.' },
    });
    assert.deepEqual(parsed, {
      ok: false,
      code: 'ROOM_FULL',
      message: 'Lobby is at capacity.',
    });
  });

  it('handles malformed JSON and missing context safely', async () => {
    const badJsonResponse = new Response('not valid json {{{', {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
    const parsedBad = await parseEdgeFunctionError({
      message: 'HTTP 500 failure',
      context: badJsonResponse,
    });
    assert.deepEqual(parsedBad, {
      ok: false,
      code: 'EDGE_FUNCTION_ERROR',
      message: 'HTTP 500 failure',
    });

    const parsedEmpty = await parseEdgeFunctionError({ message: 'Network offline' });
    assert.deepEqual(parsedEmpty, {
      ok: false,
      code: 'EDGE_FUNCTION_ERROR',
      message: 'Network offline',
    });
  });
});

describe('Fixes 2–5: static compatibility & security regressions', () => {
  it('Fix 2: defines atomic join_room_atomic RPC with FOR UPDATE and service_role-only grant', () => {
    const sql = readFileSync(
      resolve(repoRoot, 'database/migrations/20261220120300_join_room_atomic_rpc.sql'),
      'utf8',
    );
    const joinFn = readFileSync(
      resolve(repoRoot, 'backend/functions/join-room/index.ts'),
      'utf8',
    );

    assert.match(sql, /create or replace function public\.join_room_atomic/i);
    assert.match(sql, /for update/i);
    assert.match(sql, /ROOM_FULL/);
    assert.match(sql, /DUPLICATE_PLAYER/);
    assert.match(sql, /ROOM_EXPIRED/);
    assert.match(sql, /avatar_variant/);
    assert.match(sql, /revoke all on function public\.join_room_atomic\(text, text, text\) from public, anon, authenticated/i);
    assert.match(sql, /grant execute on function public\.join_room_atomic\(text, text, text\) to service_role/i);
    assert.match(joinFn, /admin\.rpc\('join_room_atomic'/);
  });

  it('Fix 3: wires authenticated heartbeat without logging tokens', () => {
    const roomAction = readFileSync(
      resolve(repoRoot, 'backend/functions/room-action/index.ts'),
      'utf8',
    );
    const lobbyPage = readFileSync(
      resolve(repoRoot, 'frontend/src/pages/RoomLobbyPage.tsx'),
      'utf8',
    );
    const realtimeSvc = readFileSync(
      resolve(repoRoot, 'frontend/src/services/realtimeRoomService.ts'),
      'utf8',
    );

    assert.match(roomAction, /action: 'heartbeat'/);
    assert.match(roomAction, /body\.action === 'heartbeat'/);
    assert.equal(roomAction.includes('console.log(token'), false);
    assert.match(realtimeSvc, /startRoomHeartbeat/);
    assert.match(lobbyPage, /startRoomHeartbeat/);
    assert.match(lobbyPage, /sendLiveHeartbeat/);
  });

  it('Fix 4: blocks mid-game leave and remove-player deletions', () => {
    const roomAction = readFileSync(
      resolve(repoRoot, 'backend/functions/room-action/index.ts'),
      'utf8',
    );
    const matches = roomAction.match(/await isRoundActive\(admin, room\.id, room\.status\)/g) ?? [];
    assert.equal(matches.length, 2);
  });

  it('Fix 5: includes createdAt in get-snapshot room payload', () => {
    const admin = readFileSync(
      resolve(repoRoot, 'backend/shared/supabase/admin.ts'),
      'utf8',
    );
    const roomAction = readFileSync(
      resolve(repoRoot, 'backend/functions/room-action/index.ts'),
      'utf8',
    );
    assert.match(admin, /created_at, expires_at/);
    assert.match(roomAction, /createdAt: room\.created_at/);
  });

  it('ensures frontend gameApiService delegates errors to parseEdgeFunctionError', () => {
    const apiSvc = readFileSync(
      resolve(repoRoot, 'frontend/src/services/gameApiService.ts'),
      'utf8',
    );
    assert.match(apiSvc, /parseEdgeFunctionError\(error\)/);
  });
});

describe('Fix 3 runtime: startRoomHeartbeat scheduling, overlap guard & cleanup', () => {
  it('fires immediately, skips overlapping in-flight beats, handles errors, and stops cleanly', async () => {
    let scheduledHandler: (() => void) | null = null;
    let cleared = false;
    let scheduledInterval = 0;
    let calls = 0;
    let resolveFirst: (() => void) | null = null;

    const fakeHandle = 42 as unknown as IntervalHandle;
    const stop = startRoomHeartbeat({
      onBeat: () => {
        calls += 1;
        if (calls === 1) {
          return new Promise<void>((resolve) => {
            resolveFirst = resolve;
          });
        }
        return Promise.reject(new Error('transient network blip'));
      },
      setIntervalFn: (handler, timeout) => {
        scheduledHandler = handler;
        scheduledInterval = timeout;
        return fakeHandle;
      },
      clearIntervalFn: (handle) => {
        assert.equal(handle, fakeHandle);
        cleared = true;
      },
    });

    assert.equal(scheduledInterval, DEFAULT_HEARTBEAT_INTERVAL_MS);
    assert.equal(calls, 1);

    // While first beat is still pending, another tick must NOT start an overlapping request
    scheduledHandler?.();
    assert.equal(calls, 1);

    // Finish first beat and allow microtasks to flush
    resolveFirst?.();
    await new Promise((r) => setTimeout(r, 10));

    // Next tick fires even though second beat rejects — must not throw
    scheduledHandler?.();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(calls, 2);

    // Cleanup clears interval and blocks any subsequent tick
    stop();
    assert.equal(cleared, true);
    scheduledHandler?.();
    assert.equal(calls, 2);
  });
});
