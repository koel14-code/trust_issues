import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { HttpError } from '../functions/_shared/http.ts';
import { finalizeRoundIfNeeded } from '../functions/_shared/roomState.ts';
import type { AuthenticatedRoom } from '../functions/_shared/auth.ts';
import {
  alibiChoicesForPlayer,
  allCatalogAlibiText,
  areAlibisPublicInPhase,
  assignRoles,
  calculateRoundResults,
  composeAlibiStatement,
  culpritTeamWon,
  didPlayerWinRound,
  getPhaseDeadlineMs,
  getPhaseTiming,
  isIncidentPublicInPhase,
  isWithinDeadline,
  PHASE_SCHEDULE,
  resolveCurrentPhase,
  ROUND_DURATION_SECONDS,
} from '../shared/game-engine/index.ts';
import {
  MAX_ALIBI_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  isValidAlibi,
  isValidDisplayName,
  isValidRoomCode,
  isValidUuid,
  normalizeRoomCode,
  validateAlibi,
  validateDisplayName,
  validateRoomCode,
} from '../shared/validation/room.ts';

test('validation: room codes', () => {
  assert.equal(normalizeRoomCode('ab-12!cd'), 'AB12CD');
  assert.equal(isValidRoomCode('DEMO60'), true);
  assert.equal(isValidRoomCode('AB'), false);
  assert.equal(validateRoomCode('  xz99k2  ').ok, true);
  assert.equal(validateRoomCode('12').ok, false);
});

test('validation: display names and control char stripping', () => {
  assert.equal(isValidDisplayName('A'), false);
  assert.equal(isValidDisplayName('Maya'), true);
  assert.equal(isValidDisplayName('x'.repeat(25)), false);
  const cleaned = validateDisplayName('  Maya\u0000  Rao  ');
  assert.deepEqual(cleaned, { ok: true, value: 'Maya Rao' });
});

test('validation: alibi text bounds', () => {
  assert.equal(isValidAlibi('   '), false);
  assert.equal(isValidAlibi('I was grabbing coffee.'), true);
  assert.equal(validateAlibi('a'.repeat(MAX_ALIBI_LENGTH + 1)).ok, false);
  assert.equal(validateAlibi('a'.repeat(MAX_ALIBI_LENGTH)).ok, true);
});

test('validation: uuid helper', () => {
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidUuid('not-a-uuid'), false);
});

test('roles: assigns exactly 1 culprit, 1 detective with clue, and rest innocents (3..10 players)', () => {
  for (let count = MIN_PLAYERS; count <= MAX_PLAYERS; count += 1) {
    const ids = Array.from({ length: count }, (_, idx) => `p-${idx + 1}`);
    const clue = 'Deleted from incognito tab at 22:11.';
    const assigned = assignRoles(ids, clue);

    assert.equal(assigned.length, count);
    const culprits = assigned.filter((r) => r.role === 'culprit');
    const detectives = assigned.filter((r) => r.role === 'detective');
    const innocents = assigned.filter((r) => r.role === 'innocent');

    assert.equal(culprits.length, 1);
    assert.equal(detectives.length, 1);
    assert.equal(innocents.length, count - 2);
    assert.equal(detectives[0].privateClue, clue);
    assert.equal(culprits[0].privateClue, null);
    for (const innocent of innocents) {
      assert.equal(innocent.privateClue, null);
    }
  }
});

test('roles: rejects invalid player counts and duplicates', () => {
  assert.throws(() => assignRoles(['p1', 'p2'], 'clue'));
  assert.throws(() =>
    assignRoles(
      Array.from({ length: 11 }, (_, i) => `p${i}`),
      'clue',
    ),
  );
  assert.throws(() => assignRoles(['p1', 'p1', 'p2'], 'clue'));
});

test('phases: readable schedule and visibility gates', () => {
  assert.equal(ROUND_DURATION_SECONDS, 200);
  assert.equal(getPhaseTiming('alibi-submission')?.durationSeconds, 60);
  for (let i = 0; i < PHASE_SCHEDULE.length; i += 1) {
    const phase = PHASE_SCHEDULE[i];
    assert.equal(phase.endSecond - phase.startSecond, phase.durationSeconds);
    if (i > 0) {
      assert.equal(PHASE_SCHEDULE[i - 1].endSecond, phase.startSecond);
    }
  }
  assert.equal(
    PHASE_SCHEDULE[PHASE_SCHEDULE.length - 1].endSecond,
    ROUND_DURATION_SECONDS,
  );
  assert.equal(
    getPhaseTiming('incident-reveal')?.endSecond,
    getPhaseTiming('alibi-submission')?.startSecond,
  );
  const start = 1_700_000_000_000;

  assert.equal(resolveCurrentPhase(start, start + 0).phase, 'role-reveal');
  assert.equal(resolveCurrentPhase(start, start + 14_999).phase, 'role-reveal');
  assert.equal(resolveCurrentPhase(start, start + 15_000).phase, 'incident-reveal');
  assert.equal(resolveCurrentPhase(start, start + 44_999).phase, 'incident-reveal');
  assert.equal(resolveCurrentPhase(start, start + 45_000).phase, 'alibi-submission');
  assert.equal(resolveCurrentPhase(start, start + 105_000).phase, 'investigation');
  assert.equal(resolveCurrentPhase(start, start + 150_000).phase, 'voting');
  assert.equal(resolveCurrentPhase(start, start + 180_000).phase, 'final-reveal');
  assert.equal(resolveCurrentPhase(start, start + 200_000).roundEnded, true);

  assert.equal(getPhaseDeadlineMs(start, 'alibi-submission'), start + 105_000);
  assert.equal(isWithinDeadline(start + 105_000, start + 105_400, 500), true);
  assert.equal(isWithinDeadline(start + 105_000, start + 105_600, 500), false);

  assert.equal(isIncidentPublicInPhase('role-reveal'), false);
  assert.equal(isIncidentPublicInPhase('incident-reveal'), true);
  assert.equal(areAlibisPublicInPhase('alibi-submission'), false);
  assert.equal(areAlibisPublicInPhase('investigation'), true);
});

test('results: group wins when culprit receives sole majority', () => {
  const participants = [
    { playerId: 'p1', displayName: 'Maya' },
    { playerId: 'p2', displayName: 'Dev' },
    { playerId: 'p3', displayName: 'Ananya' },
    { playerId: 'p4', displayName: 'Kabir' },
  ];
  const roles = [
    { playerId: 'p1', role: 'culprit' as const, privateClue: null },
    { playerId: 'p2', role: 'detective' as const, privateClue: 'Incognito tab' },
    { playerId: 'p3', role: 'innocent' as const, privateClue: null },
    { playerId: 'p4', role: 'innocent' as const, privateClue: null },
  ];
  const votes = [
    { voterId: 'p2', targetPlayerId: 'p1' },
    { voterId: 'p3', targetPlayerId: 'p1' },
    { voterId: 'p4', targetPlayerId: 'p2' },
    { voterId: 'p1', targetPlayerId: 'p3' },
  ];

  const results = calculateRoundResults({ roundId: 'r1', participants, roles, votes });
  assert.equal(results.outcome, 'group-wins');
  assert.equal(results.culpritPlayerId, 'p1');
  assert.equal(results.voteCounts.p1, 2);
  assert.deepEqual(results.topVotedPlayerIds, ['p1']);
});

test('results: ignores duplicate votes and self-votes, handles ties and culprit wins', () => {
  const participants = [
    { playerId: 'p1', displayName: 'Maya' },
    { playerId: 'p2', displayName: 'Dev' },
    { playerId: 'p3', displayName: 'Ananya' },
  ];
  const roles = [
    { playerId: 'p1', role: 'culprit' as const, privateClue: null },
    { playerId: 'p2', role: 'detective' as const, privateClue: 'Warm charger' },
    { playerId: 'p3', role: 'innocent' as const, privateClue: null },
  ];

  // Tie between culprit (p1) and detective (p2); self-vote by p1 ignored; duplicate by p2 ignored
  const tiedVotes = [
    { voterId: 'p2', targetPlayerId: 'p1' },
    { voterId: 'p2', targetPlayerId: 'p3' }, // duplicate — ignored
    { voterId: 'p3', targetPlayerId: 'p2' },
    { voterId: 'p1', targetPlayerId: 'p1' }, // self-vote — ignored
  ];
  const tied = calculateRoundResults({ roundId: 'r2', participants, roles, votes: tiedVotes });
  assert.equal(tied.outcome, 'tie-culprit-escapes');
  assert.equal(tied.votes.length, 2);

  // Innocent voted out => culprit wins
  const wrongVotes = [
    { voterId: 'p1', targetPlayerId: 'p3' },
    { voterId: 'p2', targetPlayerId: 'p3' },
  ];
  const wrong = calculateRoundResults({ roundId: 'r3', participants, roles, votes: wrongVotes });
  assert.equal(wrong.outcome, 'culprit-wins');

  // Zero votes => culprit escapes
  const none = calculateRoundResults({ roundId: 'r4', participants, roles, votes: [] });
  assert.equal(none.outcome, 'tie-culprit-escapes');
});

test('lifecycle simulation: 4-player full round flow', () => {
  const players = [
    { playerId: 'p1', displayName: 'Maya' },
    { playerId: 'p2', displayName: 'Dev' },
    { playerId: 'p3', displayName: 'Ananya' },
    { playerId: 'p4', displayName: 'Kabir' },
  ];
  const startMs = Date.now();
  const roles = assignRoles(
    players.map((p) => p.playerId),
    'Chili flakes on sleeve',
  );

  // Phase 1: Role Reveal
  assert.equal(resolveCurrentPhase(startMs, startMs + 2_000).phase, 'role-reveal');
  assert.equal(isIncidentPublicInPhase('role-reveal'), false);

  // Phase 2: Incident Reveal
  assert.equal(resolveCurrentPhase(startMs, startMs + 20_000).phase, 'incident-reveal');
  assert.equal(isIncidentPublicInPhase('incident-reveal'), true);
  assert.equal(areAlibisPublicInPhase('incident-reveal'), false);

  // Phase 3: Alibi Submission
  assert.equal(resolveCurrentPhase(startMs, startMs + 60_000).phase, 'alibi-submission');
  for (const p of players) {
    assert.equal(validateAlibi(`I was testing backend for ${p.displayName}`).ok, true);
  }

  // Phase 4: Investigation
  assert.equal(resolveCurrentPhase(startMs, startMs + 120_000).phase, 'investigation');
  assert.equal(areAlibisPublicInPhase('investigation'), true);

  // Phase 5: Voting — everyone except culprit votes for culprit
  const culprit = roles.find((r) => r.role === 'culprit')!;
  const otherTarget = players.find((p) => p.playerId !== culprit.playerId)!;
  const votes = players.map((p) => ({
    voterId: p.playerId,
    targetPlayerId: p.playerId === culprit.playerId ? otherTarget.playerId : culprit.playerId,
  }));
  assert.equal(resolveCurrentPhase(startMs, startMs + 160_000).phase, 'voting');

  // Phase 6: Final Reveal
  assert.equal(resolveCurrentPhase(startMs, startMs + 185_000).phase, 'final-reveal');
  const results = calculateRoundResults({
    roundId: 'round-sim-1',
    participants: players,
    roles,
    votes,
  });
  assert.equal(results.outcome, 'group-wins');
  assert.equal(results.culpritPlayerId, culprit.playerId);
  assert.equal(didPlayerWinRound(culprit.playerId, results), false);
  assert.equal(
    didPlayerWinRound(players.find((p) => p.playerId !== culprit.playerId)!.playerId, results),
    true,
  );
});

test('results: personal win follows the locked outcome, including a winning culprit', () => {
  const base = {
    roundId: 'r-personal',
    culpritPlayerId: 'culprit',
    culpritName: 'Maya',
    detectivePlayerId: 'detective',
    detectiveName: 'Dev',
    detectiveClue: 'hidden',
    voteCounts: {},
    votes: [],
    topVotedPlayerIds: [],
    reason: 'locked',
  };

  const culpritWins = { ...base, outcome: 'culprit-wins' as const };
  assert.equal(culpritTeamWon(culpritWins.outcome), true);
  assert.equal(didPlayerWinRound('culprit', culpritWins), true);
  assert.equal(didPlayerWinRound('detective', culpritWins), false);
  assert.equal(didPlayerWinRound('innocent', culpritWins), false);

  const culpritEscapes = { ...base, outcome: 'tie-culprit-escapes' as const };
  assert.equal(didPlayerWinRound('culprit', culpritEscapes), true);
  assert.equal(didPlayerWinRound('innocent', culpritEscapes), false);

  const groupWins = { ...base, outcome: 'group-wins' as const };
  assert.equal(didPlayerWinRound('culprit', groupWins), false);
  assert.equal(didPlayerWinRound('detective', groupWins), true);
});

test('alibis: incident-specific choices vary per player and hide the solution', () => {
  const incident = {
    headline: 'Someone deleted the college fest registration spreadsheet.',
    context: '247 sign-ups vanished.',
    location: 'Organizing Committee War Room',
  };
  const first = alibiChoicesForPlayer(incident, 'player-a');
  const again = alibiChoicesForPlayer(incident, 'player-a');
  const other = alibiChoicesForPlayer(incident, 'player-b');
  assert.deepEqual(first, again);
  assert.equal(first.locations.length, 3);
  assert.equal(first.activities.length, 3);
  assert.notDeepEqual(first.locations, other.locations);

  const leaked = [
    'incognito',
    '22:11',
    'fixx',
    'chili',
    'third-floor',
    'charger',
    'bluetooth',
    'cold coffee',
    '09:04',
    '4%',
    'bathroom',
    'sharpie',
    'autofill',
  ];
  const corpus = allCatalogAlibiText().join('\n').toLowerCase();
  for (const clue of leaked) {
    assert.equal(corpus.includes(clue), false, clue);
  }

  for (const playerId of ['player-a', 'player-b', 'player-c']) {
    const choices = alibiChoicesForPlayer(incident, playerId);
    for (const location of choices.locations) {
      for (const activity of choices.activities) {
        for (const detail of [null, ...choices.details]) {
          const text = composeAlibiStatement(location, activity, detail);
          assert.ok(text.length > 0 && text.length <= MAX_ALIBI_LENGTH);
          assert.equal(text.toLowerCase().includes('spreadsheet') || text.startsWith('I was'), true);
        }
      }
    }
  }

  const unknown = alibiChoicesForPlayer(
    { headline: 'Someone hid the trophy.', context: 'It is missing.', location: 'Gym Office' },
    'player-a',
  );
  assert.ok(unknown.locations.every((location) => location.toLowerCase().includes('gym office')));

  const sql = fs.readFileSync(new URL('../../database/seeds/incidents.sql', import.meta.url), 'utf8');
  const seeded = [...sql.matchAll(/\(\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*true\s*\)/g)];
  assert.equal(seeded.length, 12);
  for (const match of seeded) {
    const seededIncident = {
      headline: match[1].replaceAll("''", "'"),
      context: match[2].replaceAll("''", "'"),
      location: match[3].replaceAll("''", "'"),
    };
    const p1 = alibiChoicesForPlayer(seededIncident, 'player-1');
    const p2 = alibiChoicesForPlayer(seededIncident, 'player-2');
    assert.notEqual(p1.explanation, seededIncident.context, `Missing catalog entry for ${seededIncident.headline}`);
    assert.notDeepEqual(p1.locations, p2.locations, `Missing player variation for ${seededIncident.headline}`);
    for (const loc of p1.locations) {
      for (const act of p1.activities) {
        for (const det of [null, ...p1.details]) {
          const text = composeAlibiStatement(loc, act, det);
          assert.ok(text.length > 0 && text.length <= MAX_ALIBI_LENGTH);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Regression tests for P0 finalizeRoundIfNeeded / Play Again race condition
// ---------------------------------------------------------------------------

interface FakeRow {
  [key: string]: unknown;
}

function createFakeSupabase(tables: Record<string, FakeRow[]>, hooks?: {
  beforeUpdate?: (table: string, filters: Array<[string, unknown]>, patch: FakeRow) => void;
  selectError?: (table: string, filters: Array<[string, unknown]>) => { message: string } | null;
}) {
  const roomUpdateCalls: Array<{ filters: Array<[string, unknown]>; patch: FakeRow; updated: number }> = [];
  const roundUpdateCalls: Array<{ filters: Array<[string, unknown]>; patch: FakeRow; updated: number }> = [];

  function matches(row: FakeRow, filters: Array<[string, unknown]>): boolean {
    return filters.every(([col, val]) => row[col] === val);
  }

  function makeQuery(table: string) {
    const filters: Array<[string, unknown]> = [];
    let pendingPatch: FakeRow | null = null;

    const execute = async () => {
      const rows = tables[table] ?? [];
      if (pendingPatch) {
        hooks?.beforeUpdate?.(table, filters, pendingPatch);
        const matched = rows.filter((r) => matches(r, filters));
        for (const row of matched) {
          Object.assign(row, pendingPatch);
        }
        if (table === 'rooms') {
          roomUpdateCalls.push({ filters: [...filters], patch: pendingPatch, updated: matched.length });
        } else if (table === 'rounds') {
          roundUpdateCalls.push({ filters: [...filters], patch: pendingPatch, updated: matched.length });
        }
        return { data: matched.map((r) => ({ ...r })), error: null };
      }
      const err = hooks?.selectError?.(table, filters) ?? null;
      if (err) {
        return { data: [], error: err };
      }
      return { data: rows.filter((r) => matches(r, filters)).map((r) => ({ ...r })), error: null };
    };

    const builder = {
      select() {
        return builder;
      },
      update(patch: FakeRow) {
        pendingPatch = patch;
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push([col, val]);
        return builder;
      },
      order() {
        return builder;
      },
      async maybeSingle() {
        const res = await execute();
        return { data: res.data[0] ?? null, error: res.error };
      },
      then(
        onFulfilled?: (val: { data: FakeRow[]; error: { message: string } | null }) => unknown,
        onRejected?: (err: unknown) => unknown,
      ) {
        return execute().then(onFulfilled, onRejected);
      },
    };
    return builder;
  }

  return {
    client: { from: (table: string) => makeQuery(table) } as unknown as Parameters<typeof finalizeRoundIfNeeded>[0],
    roomUpdateCalls,
    roundUpdateCalls,
  };
}

function seedRaceFixtures(roundStatus: 'in-round' | 'finished' = 'in-round') {
  const startedAt = new Date(Date.now() - 56_000).toISOString();
  const room: AuthenticatedRoom = {
    id: 'room-1',
    code: 'RACE60',
    status: 'in-round',
    host_player_id: 'p1',
    current_round_id: 'r1',
    current_phase: 'voting',
    round_started_at: startedAt,
    phase_ends_at: new Date(Date.now() - 1_000).toISOString(),
    round_number: 1,
    created_at: startedAt,
    last_activity_at: startedAt,
    expires_at: new Date(Date.now() + 300_000).toISOString(),
  };

  const winningSummary = {
    roundId: 'r1',
    culpritPlayerId: 'p1',
    culpritName: 'Maya',
    detectivePlayerId: 'p2',
    detectiveName: 'Dev',
    detectiveClue: 'Warm charger',
    voteCounts: { p1: 2, p2: 0, p3: 1 },
    votes: [
      { voterId: 'p2', targetPlayerId: 'p1' },
      { voterId: 'p3', targetPlayerId: 'p1' },
      { voterId: 'p1', targetPlayerId: 'p3' },
    ],
    topVotedPlayerIds: ['p1'],
    outcome: 'group-wins',
    reason: 'Case closed!',
  };

  const tables: Record<string, FakeRow[]> = {
    rooms: [{ ...room }],
    rounds: [
      {
        id: 'r1',
        room_id: 'room-1',
        incident_id: 'inc-1',
        round_number: 1,
        status: roundStatus,
        started_at: startedAt,
        ended_at: roundStatus === 'finished' ? startedAt : null,
        revealed_culprit_player_id: roundStatus === 'finished' ? 'p1' : null,
        outcome: roundStatus === 'finished' ? 'group-wins' : null,
        outcome_reason: roundStatus === 'finished' ? 'Case closed!' : null,
        result_summary: roundStatus === 'finished' ? winningSummary : null,
      },
    ],
    incidents: [
      {
        id: 'inc-1',
        headline: 'Test incident',
        context: 'Test context',
        location: 'Lab',
        detective_clue: 'Warm charger',
      },
    ],
    round_participants: [
      { round_id: 'r1', player_id: 'p1', display_name: 'Maya' },
      { round_id: 'r1', player_id: 'p2', display_name: 'Dev' },
      { round_id: 'r1', player_id: 'p3', display_name: 'Ananya' },
    ],
    round_roles: [
      { round_id: 'r1', player_id: 'p1', role: 'culprit', private_clue: null },
      { round_id: 'r1', player_id: 'p2', role: 'detective', private_clue: 'Warm charger' },
      { round_id: 'r1', player_id: 'p3', role: 'innocent', private_clue: null },
    ],
    round_votes: [
      { round_id: 'r1', voter_id: 'p2', target_player_id: 'p1', submitted_at: startedAt },
      { round_id: 'r1', voter_id: 'p3', target_player_id: 'p1', submitted_at: startedAt },
      { round_id: 'r1', voter_id: 'p1', target_player_id: 'p3', submitted_at: startedAt },
    ],
  };

  return { staleRoomSnapshot: room, tables, winningSummary };
}

test('finalizeRoundIfNeeded: stale request after Play Again never overwrites waiting room', async () => {
  const { staleRoomSnapshot, tables, winningSummary } = seedRaceFixtures('in-round');

  // Simulate: stale reveal-results reads round `r1` while `in-round`,
  // then another request finalizes `r1` AND host clicks Play Again before stale caller updates.
  let injectedRace = false;
  const fake = createFakeSupabase(tables, {
    beforeUpdate(table) {
      if (table === 'rounds' && !injectedRace) {
        injectedRace = true;
        // Winner finished r1:
        tables.rounds[0].status = 'finished';
        tables.rounds[0].result_summary = winningSummary;
        // Host clicked Play Again, resetting room to waiting:
        tables.rooms[0].status = 'waiting';
        tables.rooms[0].current_round_id = null;
        tables.rooms[0].current_phase = null;
      }
    },
  });

  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const out = await finalizeRoundIfNeeded(fake.client, staleRoomSnapshot);

    assert.equal(fake.roomUpdateCalls.length, 0, 'stale caller must not update rooms table');
    assert.equal(broadcastCount, 0, 'stale caller must not re-broadcast results_revealed');
    assert.equal(tables.rooms[0].status, 'waiting', 'room must remain in waiting state');
    assert.equal(tables.rooms[0].current_round_id, null);
    assert.equal(out.room.status, 'waiting');
    assert.equal(out.room.current_round_id, null);
    assert.equal(out.results.outcome, 'group-wins');
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: guarded rooms update never overwrites a newer round (r2)', async () => {
  const { staleRoomSnapshot, tables } = seedRaceFixtures('in-round');

  // Even if caller wins rounds(r1) update, room has already moved on to round r2.
  const fake = createFakeSupabase(tables, {
    beforeUpdate(table) {
      if (table === 'rooms') {
        tables.rooms[0].status = 'in-round';
        tables.rooms[0].current_round_id = 'r2';
        tables.rooms[0].current_phase = 'role-reveal';
        tables.rooms[0].round_number = 2;
      }
    },
  });

  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const out = await finalizeRoundIfNeeded(fake.client, staleRoomSnapshot);

    assert.equal(fake.roomUpdateCalls.length, 1);
    assert.equal(fake.roomUpdateCalls[0].updated, 0, 'guarded room update must match 0 rows for r2');
    assert.equal(broadcastCount, 0, 'must not broadcast when room moved to r2');
    assert.equal(tables.rooms[0].current_round_id, 'r2');
    assert.equal(tables.rooms[0].current_phase, 'role-reveal');
    assert.equal(out.room.current_round_id, 'r2');
    assert.equal(out.room.current_phase, 'role-reveal');
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: concurrent callers finalize and broadcast exactly once', async () => {
  const { staleRoomSnapshot, tables } = seedRaceFixtures('in-round');
  const fake = createFakeSupabase(tables);

  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const [a, b] = await Promise.all([
      finalizeRoundIfNeeded(fake.client, staleRoomSnapshot),
      finalizeRoundIfNeeded(fake.client, staleRoomSnapshot),
    ]);

    assert.equal(fake.roomUpdateCalls.length, 1, 'only the winning caller updates rooms');
    assert.equal(fake.roomUpdateCalls[0].updated, 1);
    assert.equal(broadcastCount, 1, 'results_revealed must be broadcast once');
    assert.equal(a.room.status, 'finished');
    assert.equal(b.room.status, 'finished');
    assert.equal(a.results.outcome, 'group-wins');
    assert.equal(b.results.outcome, 'group-wins');
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: recovers partial failure when round is finished but room is still in-round', async () => {
  const { staleRoomSnapshot, tables } = seedRaceFixtures('finished');
  const fake = createFakeSupabase(tables);

  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const out = await finalizeRoundIfNeeded(fake.client, staleRoomSnapshot);

    assert.equal(fake.roomUpdateCalls.length, 1);
    assert.equal(fake.roomUpdateCalls[0].updated, 1);
    assert.equal(broadcastCount, 1);
    assert.equal(tables.rooms[0].status, 'finished');
    assert.equal(tables.rooms[0].current_phase, 'final-reveal');
    assert.equal(out.room.status, 'finished');
    assert.equal(out.results.outcome, 'group-wins');
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: retry after Play Again on finished round never overwrites waiting room', async () => {
  const { staleRoomSnapshot, tables } = seedRaceFixtures('finished');
  // Database room was already reset to waiting by Play Again.
  tables.rooms[0].status = 'waiting';
  tables.rooms[0].current_round_id = null;
  tables.rooms[0].current_phase = null;

  const fake = createFakeSupabase(tables);
  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const out = await finalizeRoundIfNeeded(fake.client, staleRoomSnapshot);

    assert.equal(fake.roomUpdateCalls.length, 1);
    assert.equal(fake.roomUpdateCalls[0].updated, 0);
    assert.equal(broadcastCount, 0);
    assert.equal(tables.rooms[0].status, 'waiting');
    assert.equal(tables.rooms[0].current_round_id, null);
    assert.equal(out.room.status, 'waiting');
    assert.equal(out.room.current_round_id, null);
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: retry on finished round never overwrites a newer Round 2', async () => {
  const { staleRoomSnapshot, tables } = seedRaceFixtures('finished');
  tables.rooms[0].status = 'in-round';
  tables.rooms[0].current_round_id = 'r2';
  tables.rooms[0].current_phase = 'role-reveal';
  tables.rooms[0].round_number = 2;

  const fake = createFakeSupabase(tables);
  const prevDeno = (globalThis as { Deno?: unknown }).Deno;
  const prevFetch = globalThis.fetch;
  let broadcastCount = 0;
  (globalThis as { Deno?: unknown }).Deno = { env: { get: (k: string) => (k === 'SUPABASE_URL' ? 'https://example.test' : 'test-key') } };
  globalThis.fetch = (async () => {
    broadcastCount += 1;
    return new Response('ok', { status: 200 });
  }) as typeof fetch;

  try {
    const out = await finalizeRoundIfNeeded(fake.client, staleRoomSnapshot);

    assert.equal(fake.roomUpdateCalls.length, 1);
    assert.equal(fake.roomUpdateCalls[0].updated, 0);
    assert.equal(broadcastCount, 0);
    assert.equal(tables.rooms[0].current_round_id, 'r2');
    assert.equal(out.room.current_round_id, 'r2');
    assert.equal(out.room.current_phase, 'role-reveal');
  } finally {
    (globalThis as { Deno?: unknown }).Deno = prevDeno;
    globalThis.fetch = prevFetch;
  }
});

test('finalizeRoundIfNeeded: surfaces explicit errors on room/round re-fetch failure and deleted room', async () => {
  // Case 1: room re-fetch DB error on partial recovery fallback
  {
    const { staleRoomSnapshot, tables } = seedRaceFixtures('finished');
    tables.rooms[0].status = 'waiting';
    tables.rooms[0].current_round_id = null;

    const fake = createFakeSupabase(tables, {
      selectError(table) {
        return table === 'rooms' ? { message: 'db timeout' } : null;
      },
    });

    await assert.rejects(
      () => finalizeRoundIfNeeded(fake.client, staleRoomSnapshot),
      (err: unknown) => err instanceof HttpError && err.status === 500 && err.code === 'INTERNAL_ERROR',
    );
  }

  // Case 2: room deleted by cleanup before re-fetch => 410 ROOM_EXPIRED (never recreates)
  {
    const { staleRoomSnapshot, tables } = seedRaceFixtures('finished');
    tables.rooms = [];

    const fake = createFakeSupabase(tables);
    await assert.rejects(
      () => finalizeRoundIfNeeded(fake.client, staleRoomSnapshot),
      (err: unknown) => err instanceof HttpError && err.status === 410 && err.code === 'ROOM_EXPIRED',
    );
    assert.equal(tables.rooms.length, 0);
  }

  // Case 3: round re-fetch DB error after losing conditional update
  {
    const { staleRoomSnapshot, tables, winningSummary } = seedRaceFixtures('in-round');
    let lostRace = false;
    let failedRoundRefetch = false;
    const fake = createFakeSupabase(tables, {
      beforeUpdate(table) {
        if (table === 'rounds' && !lostRace) {
          lostRace = true;
          tables.rounds[0].status = 'finished';
          tables.rounds[0].result_summary = winningSummary;
        }
      },
      selectError(table) {
        if (table === 'rounds' && lostRace && !failedRoundRefetch) {
          failedRoundRefetch = true;
          return { message: 'round read failed' };
        }
        return null;
      },
    });

    await assert.rejects(
      () => finalizeRoundIfNeeded(fake.client, staleRoomSnapshot),
      (err: unknown) => err instanceof HttpError && err.status === 500 && err.code === 'INTERNAL_ERROR',
    );
  }
});
