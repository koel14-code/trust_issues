import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  buildCorsHeaders,
  DEFAULT_ALLOWED_ORIGINS,
  parseAllowedOrigins,
} from '../shared/supabase/cors.ts';
import {
  isValidAlibi,
  isValidDisplayName,
  isValidRoomCode,
} from '../shared/validation/room.ts';
import { PHASE_SCHEDULE, ROUND_DURATION_SECONDS } from '../shared/game-engine/phases.ts';
import {
  assertPublicPayloadSafe,
  assignServerRoles,
  getServerPhaseFromTimestamps,
} from '../shared/game-engine/serverEngine.ts';

const backendRoot = resolve(import.meta.dirname, '..');

describe('CORS allowlist configuration', () => {
  it('allows localhost:5173 by default and reflects matching Origin', () => {
    const headers = buildCorsHeaders('http://localhost:5173');
    assert.equal(headers['Access-Control-Allow-Origin'], 'http://localhost:5173');
    assert.equal(headers.Vary, 'Origin');
    assert.ok(DEFAULT_ALLOWED_ORIGINS.includes('http://localhost:5173'));
  });

  it('supports configurable ALLOWED_ORIGINS and ignores wildcards', () => {
    const allowed = parseAllowedOrigins('https://trust-issues.vercel.app/, *, https://preview.example.com');
    assert.ok(allowed.includes('https://trust-issues.vercel.app'));
    assert.ok(allowed.includes('https://preview.example.com'));
    assert.equal(allowed.includes('*'), false);

    const allowedHeaders = buildCorsHeaders(
      'https://trust-issues.vercel.app',
      'https://trust-issues.vercel.app',
    );
    assert.equal(allowedHeaders['Access-Control-Allow-Origin'], 'https://trust-issues.vercel.app');

    const deniedHeaders = buildCorsHeaders(
      'https://evil.example.com',
      'https://trust-issues.vercel.app',
    );
    assert.equal('Access-Control-Allow-Origin' in deniedHeaders, false);
  });

  it('removes wildcard Access-Control-Allow-Origin from admin.ts and uses request-aware helpers', () => {
    const adminCode = readFileSync(resolve(backendRoot, 'shared/supabase/admin.ts'), 'utf8');
    assert.equal(adminCode.includes("'*'"), false);

    const fns = [
      'create-room',
      'join-room',
      'room-action',
      'start-game',
      'submit-alibi',
      'submit-vote',
      'reveal-results',
    ];
    for (const fn of fns) {
      const code = readFileSync(resolve(backendRoot, `functions/${fn}/index.ts`), 'utf8');
      assert.match(code, /handleCors\(req\)/);
      assert.match(code, /jsonResponse\(req,|errorResponse\(req,/);
      assert.equal(code.includes('Access-Control-Allow-Origin'), false);
    }
  });
});

describe('backend shared validation & engine checks', () => {
  it('validates room codes, display names, and alibis consistently', () => {
    assert.equal(isValidRoomCode('DEMO60'), true);
    assert.equal(isValidRoomCode('AB12'), false);
    assert.equal(isValidDisplayName('Maya'), true);
    assert.equal(isValidDisplayName('A'), false);
    assert.equal(isValidDisplayName('A'.repeat(17)), false);
    assert.equal(isValidAlibi('Valid alibi.'), true);
    assert.equal(isValidAlibi('   '), false);
    assert.equal(isValidAlibi('x'.repeat(201)), false);
  });

  it('keeps exact 60s schedule, role assignment, and public payload safety', () => {
    const total = PHASE_SCHEDULE.reduce((sum, p) => sum + p.durationSeconds, 0);
    assert.equal(total, ROUND_DURATION_SECONDS);

    const roles = assignServerRoles(['a', 'b', 'c', 'd'], () => 0.3);
    const values = Object.values(roles);
    assert.equal(values.filter((r) => r === 'culprit').length, 1);
    assert.equal(values.filter((r) => r === 'detective').length, 1);

    const phase = getServerPhaseFromTimestamps('2026-12-20T06:00:00.000Z', Date.parse('2026-12-20T06:00:48.000Z'));
    assert.equal(phase.phase, 'voting');

    assert.throws(() => assertPublicPayloadSafe({ role: 'culprit' }));
  });
});
