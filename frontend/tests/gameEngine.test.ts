import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { INCIDENTS } from '../src/constants/incidents.ts';
import {
  ALIBI_MAX_LENGTH,
  ARENA_PHASES,
  assignRoles,
  calculateRoundResults,
  castVote,
  getPhaseAtElapsed,
  getRoundElapsedSeconds,
  SCORE_CULPRIT_WIN,
  SCORE_DETECTIVE_BONUS,
  SCORE_INNOCENT_WIN,
  selectRandomIncident,
  tallyVotes,
  TOTAL_ROUND_SECONDS,
  validateAlibi,
} from '../src/lib/gameEngine.ts';
import {
  createMockRound,
  DEMO_FALLBACK_PLAYERS,
  getPrivateRoleView,
  getPublicGameSnapshot,
} from '../src/services/mockGameService.ts';

describe('incident pool & selection', () => {
  it('provides at least 10 college-related incidents with detective clues', () => {
    assert.ok(INCIDENTS.length >= 10);
    for (const item of INCIDENTS) {
      assert.ok(item.headline.length > 0);
      assert.ok(item.detectiveClue.length > 0);
      assert.ok(item.sampleAlibis.length > 0);
    }
  });

  it('excludes recently used incidents when alternatives exist', () => {
    const exclude = INCIDENTS.slice(0, INCIDENTS.length - 1).map((i) => i.id);
    const chosen = selectRandomIncident(INCIDENTS, exclude, () => 0);
    assert.equal(chosen.id, INCIDENTS[INCIDENTS.length - 1].id);
  });
});

describe('secret role assignment', () => {
  it('assigns exactly one culprit, one detective, and remaining innocents', () => {
    const ids = ['p1', 'p2', 'p3', 'p4', 'p5'];
    const roles = assignRoles(ids, () => 0.37);
    const values = Object.values(roles);

    assert.equal(values.filter((r) => r === 'culprit').length, 1);
    assert.equal(values.filter((r) => r === 'detective').length, 1);
    assert.equal(values.filter((r) => r === 'innocent').length, 3);
  });

  it('throws if fewer than 3 players are provided', () => {
    assert.throws(() => assignRoles(['p1', 'p2']));
  });

  it('never leaks secret roles or detective clue in public game snapshots', () => {
    const round = createMockRound({
      roomCode: 'DEMO60',
      players: DEMO_FALLBACK_PLAYERS,
      randomFn: () => 0.25,
    });
    const publicSnap = getPublicGameSnapshot(round, 'investigation');

    assert.equal('roles' in publicSnap, false);
    assert.equal('detectiveClue' in publicSnap.incident, false);
    assert.equal('sampleAlibis' in publicSnap.incident, false);

    const detectiveId = Object.keys(round.roles).find((id) => round.roles[id] === 'detective')!;
    const innocentId = Object.keys(round.roles).find((id) => round.roles[id] === 'innocent')!;

    assert.equal(getPrivateRoleView(round, detectiveId).privateClue, round.incident.detectiveClue);
    assert.equal(getPrivateRoleView(round, innocentId).privateClue, null);
  });
});

describe('alibi validation', () => {
  it('rejects empty/whitespace alibis and enforces 200 character max', () => {
    assert.equal(validateAlibi('').ok, false);
    assert.equal(validateAlibi('    ').ok, false);
    assert.equal(validateAlibi('x'.repeat(ALIBI_MAX_LENGTH)).ok, true);
    assert.equal(validateAlibi('x'.repeat(ALIBI_MAX_LENGTH + 1)).ok, false);
    assert.deepEqual(validateAlibi('  I was   at the lab  '), {
      ok: true,
      value: 'I was at the lab',
    });
  });
});

describe('voting restrictions & tallying', () => {
  it('prevents self-voting and unknown targets, allows changing votes', () => {
    const players = ['p1', 'p2', 'p3'];

    const selfVote = castVote({ votes: {}, voterId: 'p1', targetId: 'p1', validPlayerIds: players });
    assert.equal(selfVote.ok, false);
    if (!selfVote.ok) assert.equal(selfVote.code, 'SELF_VOTE');

    const badTarget = castVote({ votes: {}, voterId: 'p1', targetId: 'ghost', validPlayerIds: players });
    assert.equal(badTarget.ok, false);
    if (!badTarget.ok) assert.equal(badTarget.code, 'INVALID_PLAYER');

    const first = castVote({ votes: {}, voterId: 'p1', targetId: 'p2', validPlayerIds: players });
    assert.equal(first.ok, true);
    if (!first.ok) return;

    const changed = castVote({
      votes: first.votes,
      voterId: 'p1',
      targetId: 'p3',
      validPlayerIds: players,
    });
    assert.equal(changed.ok, true);
    if (!changed.ok) return;

    assert.equal(changed.votes.p1, 'p3');
    const tally = tallyVotes(changed.votes, players);
    assert.equal(tally.totalVotes, 1);
    assert.equal(tally.counts.p2, 0);
    assert.equal(tally.counts.p3, 1);
  });
});

describe('winner & scoring calculation', () => {
  it('awards innocent win and detective bonus when culprit is uniquely caught', () => {
    const playerIds = ['p1', 'p2', 'p3', 'p4'];
    const roles = {
      p1: 'culprit' as const,
      p2: 'detective' as const,
      p3: 'innocent' as const,
      p4: 'innocent' as const,
    };
    const votes = { p2: 'p1', p3: 'p1', p4: 'p3', p1: 'p2' };

    const results = calculateRoundResults({ playerIds, roles, votes });
    assert.equal(results.winningTeam, 'innocents');
    assert.equal(results.culpritCaught, true);
    assert.equal(results.totalVotes, 4);
    assert.deepEqual(results.mostVotedIds, ['p1']);
    assert.equal(results.scores.p1.total, 0);
    assert.equal(results.scores.p2.total, SCORE_INNOCENT_WIN + SCORE_DETECTIVE_BONUS);
    assert.equal(results.scores.p2.bonus, SCORE_DETECTIVE_BONUS);
    assert.equal(results.scores.p3.total, SCORE_INNOCENT_WIN);
  });

  it('awards culprit win on tie vote or wrong conviction', () => {
    const playerIds = ['p1', 'p2', 'p3', 'p4'];
    const roles = {
      p1: 'culprit' as const,
      p2: 'detective' as const,
      p3: 'innocent' as const,
      p4: 'innocent' as const,
    };

    const tieResults = calculateRoundResults({
      playerIds,
      roles,
      votes: { p2: 'p1', p3: 'p4', p1: 'p4', p4: 'p1' },
    });
    assert.equal(tieResults.winningTeam, 'culprit');
    assert.equal(tieResults.culpritCaught, false);
    assert.equal(tieResults.scores.p1.total, SCORE_CULPRIT_WIN);
    assert.equal(tieResults.scores.p2.total, 0);
  });
});

describe('timer & 6-phase transitions', () => {
  it('sums to exactly 60 seconds across all 6 phases', () => {
    const sum = ARENA_PHASES.reduce((acc, p) => acc + p.durationSeconds, 0);
    assert.equal(sum, TOTAL_ROUND_SECONDS);
    assert.equal(ARENA_PHASES.length, 6);
  });

  it('maps elapsed wall-clock seconds to accurate phases & remaining times', () => {
    assert.equal(getPhaseAtElapsed(0).phase.id, 'role-reveal');
    assert.equal(getPhaseAtElapsed(4.9).phase.id, 'role-reveal');
    assert.equal(getPhaseAtElapsed(5).phase.id, 'incident-reveal');
    assert.equal(getPhaseAtElapsed(15).phase.id, 'alibi-submission');
    assert.equal(getPhaseAtElapsed(30).phase.id, 'investigation');
    assert.equal(getPhaseAtElapsed(45).phase.id, 'voting');
    assert.equal(getPhaseAtElapsed(55).phase.id, 'final-reveal');
    assert.equal(getPhaseAtElapsed(60).isComplete, true);
    assert.equal(getPhaseAtElapsed(60).totalSecondsLeft, 0);
  });

  it('accounts for paused time using wall-clock timestamps', () => {
    const start = 1_000_000;
    const now = start + 25_000;
    const pausedMs = 10_000;
    assert.equal(getRoundElapsedSeconds(start, now, pausedMs), 15);
    assert.equal(getRoundElapsedSeconds(start, start + 90_000, 0), 60);
  });
});
