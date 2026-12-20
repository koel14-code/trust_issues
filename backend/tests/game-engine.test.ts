import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areAlibisPublicInPhase,
  assignRoles,
  calculateRoundResults,
  getPhaseDeadlineMs,
  isIncidentPublicInPhase,
  isWithinDeadline,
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

test('phases: exact 60-second schedule and visibility gates', () => {
  assert.equal(ROUND_DURATION_SECONDS, 60);
  const start = 1_700_000_000_000;

  assert.equal(resolveCurrentPhase(start, start + 0).phase, 'role-reveal');
  assert.equal(resolveCurrentPhase(start, start + 4_999).phase, 'role-reveal');
  assert.equal(resolveCurrentPhase(start, start + 5_000).phase, 'incident-reveal');
  assert.equal(resolveCurrentPhase(start, start + 15_000).phase, 'alibi-submission');
  assert.equal(resolveCurrentPhase(start, start + 30_000).phase, 'investigation');
  assert.equal(resolveCurrentPhase(start, start + 45_000).phase, 'voting');
  assert.equal(resolveCurrentPhase(start, start + 55_000).phase, 'final-reveal');
  assert.equal(resolveCurrentPhase(start, start + 65_000).roundEnded, true);

  assert.equal(getPhaseDeadlineMs(start, 'alibi-submission'), start + 30_000);
  assert.equal(isWithinDeadline(start + 30_000, start + 30_400, 500), true);
  assert.equal(isWithinDeadline(start + 30_000, start + 30_600, 500), false);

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

test('lifecycle simulation: 4-player 60-second round flow', () => {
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
  assert.equal(resolveCurrentPhase(startMs, startMs + 8_000).phase, 'incident-reveal');
  assert.equal(isIncidentPublicInPhase('incident-reveal'), true);
  assert.equal(areAlibisPublicInPhase('incident-reveal'), false);

  // Phase 3: Alibi Submission
  assert.equal(resolveCurrentPhase(startMs, startMs + 20_000).phase, 'alibi-submission');
  for (const p of players) {
    assert.equal(validateAlibi(`I was testing backend for ${p.displayName}`).ok, true);
  }

  // Phase 4: Investigation
  assert.equal(resolveCurrentPhase(startMs, startMs + 35_000).phase, 'investigation');
  assert.equal(areAlibisPublicInPhase('investigation'), true);

  // Phase 5: Voting — everyone except culprit votes for culprit
  const culprit = roles.find((r) => r.role === 'culprit')!;
  const otherTarget = players.find((p) => p.playerId !== culprit.playerId)!;
  const votes = players.map((p) => ({
    voterId: p.playerId,
    targetPlayerId: p.playerId === culprit.playerId ? otherTarget.playerId : culprit.playerId,
  }));
  assert.equal(resolveCurrentPhase(startMs, startMs + 50_000).phase, 'voting');

  // Phase 6: Final Reveal
  assert.equal(resolveCurrentPhase(startMs, startMs + 56_000).phase, 'final-reveal');
  const results = calculateRoundResults({
    roundId: 'round-sim-1',
    participants: players,
    roles,
    votes,
  });
  assert.equal(results.outcome, 'group-wins');
  assert.equal(results.culpritPlayerId, culprit.playerId);
});
