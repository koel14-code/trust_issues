import type { GamePhaseId, RoleId } from '../types/game.ts';
import type { IncidentItem } from '../constants/incidents.ts';

export interface ArenaPhaseDefinition {
  id: GamePhaseId;
  label: string;
  shortLabel: string;
  startSecond: number;
  endSecond: number;
  durationSeconds: number;
  accent: 'lime' | 'purple' | 'red';
}

export const ARENA_PHASES: readonly ArenaPhaseDefinition[] = [
  {
    id: 'role-reveal',
    label: 'Role Reveal',
    shortLabel: 'Role',
    startSecond: 0,
    endSecond: 5,
    durationSeconds: 5,
    accent: 'purple',
  },
  {
    id: 'incident-reveal',
    label: 'Incident Reveal',
    shortLabel: 'Incident',
    startSecond: 5,
    endSecond: 15,
    durationSeconds: 10,
    accent: 'red',
  },
  {
    id: 'alibi-submission',
    label: 'Alibi Submission',
    shortLabel: 'Alibi',
    startSecond: 15,
    endSecond: 30,
    durationSeconds: 15,
    accent: 'lime',
  },
  {
    id: 'investigation',
    label: 'Investigation',
    shortLabel: 'Investigate',
    startSecond: 30,
    endSecond: 45,
    durationSeconds: 15,
    accent: 'purple',
  },
  {
    id: 'voting',
    label: 'Voting',
    shortLabel: 'Vote',
    startSecond: 45,
    endSecond: 55,
    durationSeconds: 10,
    accent: 'red',
  },
  {
    id: 'final-reveal',
    label: 'Final Reveal',
    shortLabel: 'Reveal',
    startSecond: 55,
    endSecond: 60,
    durationSeconds: 5,
    accent: 'lime',
  },
] as const;

export const TOTAL_ROUND_SECONDS = 60;
export const ALIBI_MAX_LENGTH = 200;

export const SCORE_INNOCENT_WIN = 100;
export const SCORE_DETECTIVE_BONUS = 50;
export const SCORE_CULPRIT_WIN = 200;

export interface PhaseClockSnapshot {
  phase: ArenaPhaseDefinition;
  phaseIndex: number;
  elapsedSeconds: number;
  totalSecondsLeft: number;
  phaseSecondsLeft: number;
  phaseElapsedSeconds: number;
  isComplete: boolean;
}

/**
 * Computes elapsed seconds from wall-clock timestamps rather than counting ticks,
 * preventing timer drift when tabs throttle or re-render.
 */
export function getRoundElapsedSeconds(
  startedAtMs: number,
  nowMs: number,
  pausedAccumulatedMs = 0,
): number {
  if (!Number.isFinite(startedAtMs) || !Number.isFinite(nowMs)) return 0;
  const elapsedMs = Math.max(0, nowMs - startedAtMs - Math.max(0, pausedAccumulatedMs));
  return Math.min(TOTAL_ROUND_SECONDS, elapsedMs / 1000);
}

export function getPhaseAtElapsed(elapsedSeconds: number): PhaseClockSnapshot {
  const clamped = Number.isFinite(elapsedSeconds)
    ? Math.max(0, Math.min(TOTAL_ROUND_SECONDS, elapsedSeconds))
    : 0;

  const isComplete = clamped >= TOTAL_ROUND_SECONDS;
  const lastIndex = ARENA_PHASES.length - 1;

  let phaseIndex = lastIndex;
  for (let i = 0; i < ARENA_PHASES.length; i += 1) {
    if (clamped < ARENA_PHASES[i].endSecond) {
      phaseIndex = i;
      break;
    }
  }

  const phase = ARENA_PHASES[phaseIndex];
  const phaseElapsedSeconds = Math.max(0, Math.min(phase.durationSeconds, clamped - phase.startSecond));
  const phaseSecondsLeft = isComplete
    ? 0
    : Math.max(0, Math.ceil(phase.endSecond - clamped));
  const totalSecondsLeft = isComplete
    ? 0
    : Math.max(0, Math.ceil(TOTAL_ROUND_SECONDS - clamped));

  return {
    phase,
    phaseIndex,
    elapsedSeconds: clamped,
    totalSecondsLeft,
    phaseSecondsLeft,
    phaseElapsedSeconds,
    isComplete,
  };
}

/**
 * Assigns exactly one culprit and one detective; remaining players are innocents.
 */
export function assignRoles(
  playerIds: readonly string[],
  randomFn: () => number = Math.random,
): Record<string, RoleId> {
  if (playerIds.length < 3) {
    throw new Error('At least 3 players are required to assign roles.');
  }

  const shuffled = [...playerIds];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(randomFn() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const roles: Record<string, RoleId> = {};
  shuffled.forEach((playerId, index) => {
    if (index === 0) {
      roles[playerId] = 'culprit';
    } else if (index === 1) {
      roles[playerId] = 'detective';
    } else {
      roles[playerId] = 'innocent';
    }
  });

  return roles;
}

export function selectRandomIncident(
  incidents: readonly IncidentItem[],
  excludeIds: readonly string[] = [],
  randomFn: () => number = Math.random,
): IncidentItem {
  if (incidents.length === 0) {
    throw new Error('Incident pool cannot be empty.');
  }

  const excluded = new Set(excludeIds);
  const available = incidents.filter((item) => !excluded.has(item.id));
  const pool = available.length > 0 ? available : incidents;
  const idx = Math.floor(randomFn() * pool.length) % pool.length;
  return pool[Math.abs(idx)];
}

export function sanitizeAlibi(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function validateAlibi(
  raw: string,
): { ok: true; value: string } | { ok: false; message: string } {
  const cleaned = sanitizeAlibi(raw);
  if (cleaned.length === 0) {
    return { ok: false, message: 'Write a short alibi before submitting.' };
  }
  if (cleaned.length > ALIBI_MAX_LENGTH) {
    return {
      ok: false,
      message: `Alibi must be ${ALIBI_MAX_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: cleaned };
}

export type VoteErrorCode = 'SELF_VOTE' | 'INVALID_PLAYER';

/**
 * Records or replaces a single vote per player, rejecting self-votes and unknown players.
 */
export function castVote(input: {
  votes: Record<string, string>;
  voterId: string;
  targetId: string;
  validPlayerIds: readonly string[];
}): { ok: true; votes: Record<string, string> } | { ok: false; code: VoteErrorCode; message: string } {
  const validSet = new Set(input.validPlayerIds);
  if (!validSet.has(input.voterId) || !validSet.has(input.targetId)) {
    return {
      ok: false,
      code: 'INVALID_PLAYER',
      message: 'Selected suspect is not active in this round.',
    };
  }

  if (input.voterId === input.targetId) {
    return {
      ok: false,
      code: 'SELF_VOTE',
      message: 'You cannot vote for yourself.',
    };
  }

  return {
    ok: true,
    votes: {
      ...input.votes,
      [input.voterId]: input.targetId,
    },
  };
}

export interface VoteTally {
  counts: Record<string, number>;
  totalVotes: number;
  topVoteCount: number;
  mostVotedIds: string[];
}

export function tallyVotes(
  votes: Record<string, string>,
  validPlayerIds: readonly string[],
): VoteTally {
  const validSet = new Set(validPlayerIds);
  const counts: Record<string, number> = {};

  for (const id of validPlayerIds) {
    counts[id] = 0;
  }

  let totalVotes = 0;
  for (const [voterId, targetId] of Object.entries(votes)) {
    if (!validSet.has(voterId) || !validSet.has(targetId) || voterId === targetId) {
      continue;
    }
    counts[targetId] = (counts[targetId] ?? 0) + 1;
    totalVotes += 1;
  }

  let topVoteCount = 0;
  for (const count of Object.values(counts)) {
    if (count > topVoteCount) topVoteCount = count;
  }

  const mostVotedIds =
    topVoteCount > 0
      ? validPlayerIds.filter((id) => counts[id] === topVoteCount)
      : [];

  return { counts, totalVotes, topVoteCount, mostVotedIds };
}

export interface RoundResults {
  culpritId: string;
  detectiveId: string;
  winningTeam: 'innocents' | 'culprit';
  culpritCaught: boolean;
  mostVotedIds: string[];
  topVoteCount: number;
  totalVotes: number;
  voteCounts: Record<string, number>;
  scores: Record<string, { base: number; bonus: number; total: number }>;
}

/**
 * Calculates final verdict & scores:
 * - Innocents win only if the culprit is uniquely the most-voted suspect.
 * - Culprit wins on wrong conviction, tie, or zero votes.
 * - Detective receives an extra +50 bonus when the culprit is caught.
 */
export function calculateRoundResults(input: {
  playerIds: readonly string[];
  roles: Record<string, RoleId>;
  votes: Record<string, string>;
}): RoundResults {
  const culpritId =
    input.playerIds.find((id) => input.roles[id] === 'culprit') ?? '';
  const detectiveId =
    input.playerIds.find((id) => input.roles[id] === 'detective') ?? '';

  const tally = tallyVotes(input.votes, input.playerIds);
  const culpritCaught =
    Boolean(culpritId) &&
    tally.mostVotedIds.length === 1 &&
    tally.mostVotedIds[0] === culpritId;
  const winningTeam: 'innocents' | 'culprit' = culpritCaught ? 'innocents' : 'culprit';

  const scores: Record<string, { base: number; bonus: number; total: number }> = {};
  for (const playerId of input.playerIds) {
    const role = input.roles[playerId] ?? 'innocent';
    if (winningTeam === 'innocents') {
      if (role === 'culprit') {
        scores[playerId] = { base: 0, bonus: 0, total: 0 };
      } else if (role === 'detective') {
        scores[playerId] = {
          base: SCORE_INNOCENT_WIN,
          bonus: SCORE_DETECTIVE_BONUS,
          total: SCORE_INNOCENT_WIN + SCORE_DETECTIVE_BONUS,
        };
      } else {
        scores[playerId] = { base: SCORE_INNOCENT_WIN, bonus: 0, total: SCORE_INNOCENT_WIN };
      }
    } else {
      if (role === 'culprit') {
        scores[playerId] = { base: SCORE_CULPRIT_WIN, bonus: 0, total: SCORE_CULPRIT_WIN };
      } else {
        scores[playerId] = { base: 0, bonus: 0, total: 0 };
      }
    }
  }

  return {
    culpritId,
    detectiveId,
    winningTeam,
    culpritCaught,
    mostVotedIds: tally.mostVotedIds,
    topVoteCount: tally.topVoteCount,
    totalVotes: tally.totalVotes,
    voteCounts: tally.counts,
    scores,
  };
}
