import type { RoleId, RoundOutcome, RoundResults, VoteEntry } from '../types/game.ts';

export interface ParticipantSummary {
  playerId: string;
  displayName: string;
}

export interface RoleRecord {
  playerId: string;
  role: RoleId;
  privateClue: string | null;
}

export interface CalculateRoundResultsInput {
  roundId: string;
  participants: readonly ParticipantSummary[];
  roles: readonly RoleRecord[];
  votes: readonly VoteEntry[];
  fallbackDetectiveClue?: string;
}

/**
 * Pure, authoritative vote tally & verdict calculation.
 *
 * Rules:
 * - Only valid votes from round participants targeting a different round participant count.
 * - Duplicate votes from the same voter keep only the first valid submission.
 * - Zero votes or a tie at the top => `tie-culprit-escapes` (Culprit survives).
 * - Unique top-voted player === Culprit => `group-wins`.
 * - Unique top-voted player !== Culprit => `culprit-wins`.
 */
export function calculateRoundResults(input: CalculateRoundResultsInput): RoundResults {
  const { roundId, participants, roles, votes, fallbackDetectiveClue = '' } = input;

  const participantMap = new Map<string, string>();
  for (const participant of participants) {
    participantMap.set(participant.playerId, participant.displayName);
  }

  const culpritRole = roles.find((r) => r.role === 'culprit');
  const detectiveRole = roles.find((r) => r.role === 'detective');

  if (!culpritRole) {
    throw new Error('Cannot calculate results: round has no assigned culprit.');
  }
  if (!detectiveRole) {
    throw new Error('Cannot calculate results: round has no assigned detective.');
  }

  const culpritName = participantMap.get(culpritRole.playerId) ?? 'Unknown';
  const detectiveName = participantMap.get(detectiveRole.playerId) ?? 'Unknown';

  const voteCounts: Record<string, number> = {};
  for (const participant of participants) {
    voteCounts[participant.playerId] = 0;
  }

  const seenVoters = new Set<string>();
  const validVotes: VoteEntry[] = [];

  for (const vote of votes) {
    if (seenVoters.has(vote.voterId)) continue;
    if (!participantMap.has(vote.voterId)) continue;
    if (!participantMap.has(vote.targetPlayerId)) continue;
    if (vote.voterId === vote.targetPlayerId) continue;

    seenVoters.add(vote.voterId);
    validVotes.push({ voterId: vote.voterId, targetPlayerId: vote.targetPlayerId });
    voteCounts[vote.targetPlayerId] = (voteCounts[vote.targetPlayerId] ?? 0) + 1;
  }

  let maxVotes = 0;
  for (const count of Object.values(voteCounts)) {
    if (count > maxVotes) maxVotes = count;
  }

  const topVotedPlayerIds =
    maxVotes > 0
      ? Object.entries(voteCounts)
          .filter(([, count]) => count === maxVotes)
          .map(([playerId]) => playerId)
      : [];

  let outcome: RoundOutcome;
  let reason: string;

  if (maxVotes === 0) {
    outcome = 'tie-culprit-escapes';
    reason = `Nobody locked in a vote in time. ${culpritName} escaped unscathed.`;
  } else if (topVotedPlayerIds.length > 1) {
    const tiedNames = topVotedPlayerIds
      .map((id) => participantMap.get(id) ?? 'Unknown')
      .join(', ');
    outcome = 'tie-culprit-escapes';
    reason = `Votes tied between ${tiedNames} (${maxVotes} each). ${culpritName} slipped away.`;
  } else if (topVotedPlayerIds[0] === culpritRole.playerId) {
    outcome = 'group-wins';
    reason = `Case closed! The room caught ${culpritName} with ${maxVotes} vote${maxVotes === 1 ? '' : 's'}.`;
  } else {
    const accusedName = participantMap.get(topVotedPlayerIds[0]) ?? 'an innocent player';
    outcome = 'culprit-wins';
    reason = `Wrong suspect! The room voted out ${accusedName}. ${culpritName} got away with it.`;
  }

  return {
    roundId,
    culpritPlayerId: culpritRole.playerId,
    culpritName,
    detectivePlayerId: detectiveRole.playerId,
    detectiveName,
    detectiveClue: detectiveRole.privateClue ?? fallbackDetectiveClue,
    voteCounts,
    votes: validVotes,
    topVotedPlayerIds,
    outcome,
    reason,
  };
}

/** Culprit team wins on a wrong conviction and on any tie or missed vote. */
export function culpritTeamWon(outcome: RoundOutcome): boolean {
  return outcome === 'culprit-wins' || outcome === 'tie-culprit-escapes';
}

/**
 * Personal result from the locked server outcome.
 * The culprit wins only when the culprit team wins; everyone else wins only on `group-wins`.
 */
export function didPlayerWinRound(playerId: string, results: RoundResults): boolean {
  if (playerId === results.culpritPlayerId) {
    return culpritTeamWon(results.outcome);
  }
  return results.outcome === 'group-wins';
}
