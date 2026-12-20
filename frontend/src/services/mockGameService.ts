import { INCIDENTS, type IncidentItem } from '../constants/incidents.ts';
import {
  ARENA_PHASES,
  assignRoles,
  calculateRoundResults,
  castVote,
  selectRandomIncident,
  validateAlibi,
  type RoundResults,
} from '../lib/gameEngine.ts';
import { getMockRoom, type StorageLike } from './mockRoomService.ts';
import type { GamePhaseId, RoleId } from '../types/game.ts';
import type { MockRoomPlayer } from '../types/room.ts';

/**
 * FRONTEND-ONLY MOCK GAME STATE (`sessionStorage`).
 *
 * Strictly separates public room snapshots (`getPublicGameSnapshot`) from private
 * per-player role views (`getPrivateRoleView`). Secret roles are NEVER placed inside
 * the public snapshot before `final-reveal`.
 *
 * Will be replaced by server-authoritative Edge Functions in `backend/functions/`.
 */

const MOCK_GAME_STORAGE_PREFIX = 'trust_issues_mock_game_v1_';

export interface MockGameState {
  roomCode: string;
  roundNumber: number;
  players: MockRoomPlayer[];
  /** Private server-style map — NEVER read directly by public UI components. */
  roles: Record<string, RoleId>;
  incident: IncidentItem;
  recentIncidentIds: string[];
  alibis: Record<string, string>;
  votes: Record<string, string>;
  startedAtMs: number;
  pausedAtMs: number | null;
  pausedAccumulatedMs: number;
  isDemoRoster: boolean;
}

export interface PublicGameSnapshot {
  roomCode: string;
  roundNumber: number;
  players: MockRoomPlayer[];
  incident: Omit<IncidentItem, 'detectiveClue' | 'sampleAlibis'>;
  alibiCount: number;
  voteCount: number;
  totalPlayers: number;
  /** Revealed only during `investigation`, `voting`, and `final-reveal`. */
  alibis: Record<string, string> | null;
  isDemoRoster: boolean;
}

export interface PrivateRoleView {
  playerId: string;
  role: RoleId;
  privateClue: string | null;
}

export const DEMO_FALLBACK_PLAYERS: MockRoomPlayer[] = [
  {
    id: 'demo-koel',
    displayName: 'Koel',
    isHost: true,
    isReady: true,
    joinedAt: '2026-12-20T06:00:00.000Z',
    avatarVariant: 0,
  },
  {
    id: 'demo-dev',
    displayName: 'Dev',
    isHost: false,
    isReady: true,
    joinedAt: '2026-12-20T06:00:05.000Z',
    avatarVariant: 1,
  },
  {
    id: 'demo-maya',
    displayName: 'Maya',
    isHost: false,
    isReady: true,
    joinedAt: '2026-12-20T06:00:10.000Z',
    avatarVariant: 2,
  },
  {
    id: 'demo-kabir',
    displayName: 'Kabir',
    isHost: false,
    isReady: true,
    joinedAt: '2026-12-20T06:00:15.000Z',
    avatarVariant: 3,
  },
];

const memoryFallback = new Map<string, string>();
const fallbackStorage: StorageLike = {
  getItem: (key) => memoryFallback.get(key) ?? null,
  setItem: (key, value) => {
    memoryFallback.set(key, value);
  },
  removeItem: (key) => {
    memoryFallback.delete(key);
  },
};

function getStorage(custom?: StorageLike): StorageLike {
  if (custom) return custom;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    // Fallback cleanly.
  }
  return fallbackStorage;
}

function keyFor(roomCode: string): string {
  return `${MOCK_GAME_STORAGE_PREFIX}${roomCode.toUpperCase()}`;
}

export function saveMockGame(state: MockGameState, storage?: StorageLike): void {
  getStorage(storage).setItem(keyFor(state.roomCode), JSON.stringify(state));
}

export function loadMockGame(roomCode: string, storage?: StorageLike): MockGameState | null {
  try {
    const raw = getStorage(storage).getItem(keyFor(roomCode));
    if (!raw) return null;
    return JSON.parse(raw) as MockGameState;
  } catch {
    return null;
  }
}

export function createMockRound(input: {
  roomCode: string;
  players: MockRoomPlayer[];
  roundNumber?: number;
  recentIncidentIds?: string[];
  isDemoRoster?: boolean;
  nowMs?: number;
  randomFn?: () => number;
}): MockGameState {
  const randomFn = input.randomFn ?? Math.random;
  const nowMs = input.nowMs ?? Date.now();
  const playerIds = input.players.map((p) => p.id);
  const roles = assignRoles(playerIds, randomFn);
  const incident = selectRandomIncident(INCIDENTS, input.recentIncidentIds ?? [], randomFn);
  const nextRecent = [...(input.recentIncidentIds ?? []).slice(-4), incident.id];

  return {
    roomCode: input.roomCode.toUpperCase(),
    roundNumber: input.roundNumber ?? 1,
    players: input.players,
    roles,
    incident,
    recentIncidentIds: nextRecent,
    alibis: {},
    votes: {},
    startedAtMs: nowMs,
    pausedAtMs: null,
    pausedAccumulatedMs: 0,
    isDemoRoster: Boolean(input.isDemoRoster),
  };
}

export function getOrCreateMockGame(roomCode: string, storage?: StorageLike): MockGameState {
  const existing = loadMockGame(roomCode, storage);
  if (existing) return existing;

  const roomResult = getMockRoom(roomCode);
  const useRoomPlayers = roomResult.ok && roomResult.data.players.length >= 3;
  const players = useRoomPlayers ? roomResult.data.players : DEMO_FALLBACK_PLAYERS;

  const created = createMockRound({
    roomCode,
    players,
    isDemoRoster: !useRoomPlayers,
  });
  saveMockGame(created, storage);
  return created;
}

/**
 * Returns ONLY public, non-secret information for the given phase.
 * Never includes player roles, detective clues, or individual unrevealed votes.
 */
export function getPublicGameSnapshot(
  state: MockGameState,
  phaseId: GamePhaseId,
): PublicGameSnapshot {
  const showAlibis =
    phaseId === 'investigation' || phaseId === 'voting' || phaseId === 'final-reveal';

  return {
    roomCode: state.roomCode,
    roundNumber: state.roundNumber,
    players: state.players,
    incident: {
      id: state.incident.id,
      caseNumber: state.incident.caseNumber,
      headline: state.incident.headline,
      context: state.incident.context,
      location: state.incident.location,
      timestamp: state.incident.timestamp,
    },
    alibiCount: Object.keys(state.alibis).length,
    voteCount: Object.keys(state.votes).length,
    totalPlayers: state.players.length,
    alibis: showAlibis ? { ...state.alibis } : null,
    isDemoRoster: state.isDemoRoster,
  };
}

/**
 * Returns ONLY the secret role & private clue belonging to `viewerId`.
 */
export function getPrivateRoleView(
  state: MockGameState,
  viewerId: string,
): PrivateRoleView {
  const role: RoleId = state.roles[viewerId] ?? 'innocent';
  return {
    playerId: viewerId,
    role,
    privateClue: role === 'detective' ? state.incident.detectiveClue : null,
  };
}

export function submitMockAlibi(
  state: MockGameState,
  playerId: string,
  rawText: string,
): { ok: true; state: MockGameState } | { ok: false; message: string } {
  const valid = validateAlibi(rawText);
  if (!valid.ok) return valid;

  const updated: MockGameState = {
    ...state,
    alibis: {
      ...state.alibis,
      [playerId]: valid.value,
    },
  };
  return { ok: true, state: updated };
}

export function submitMockVote(
  state: MockGameState,
  voterId: string,
  targetId: string,
): { ok: true; state: MockGameState } | { ok: false; message: string } {
  const res = castVote({
    votes: state.votes,
    voterId,
    targetId,
    validPlayerIds: state.players.map((p) => p.id),
  });
  if (!res.ok) return { ok: false, message: res.message };

  return {
    ok: true,
    state: {
      ...state,
      votes: res.votes,
    },
  };
}

/**
 * Fills sample alibis for non-viewer players who have not submitted yet
 * so a solo evaluator sees a lively investigation board.
 */
export function populateDemoAlibis(state: MockGameState, viewerId: string): MockGameState {
  const nextAlibis = { ...state.alibis };
  let sampleIdx = 0;

  for (const player of state.players) {
    if (player.id === viewerId || nextAlibis[player.id]) continue;
    nextAlibis[player.id] =
      state.incident.sampleAlibis[sampleIdx % state.incident.sampleAlibis.length] ??
      'I was definitely debugging somewhere else.';
    sampleIdx += 1;
  }

  return { ...state, alibis: nextAlibis };
}

/**
 * Fills random valid non-self votes for non-viewer players who have not voted yet
 * so a solo evaluator sees realistic final vote tallies.
 */
export function populateDemoVotes(
  state: MockGameState,
  viewerId: string,
  randomFn: () => number = Math.random,
): MockGameState {
  const nextVotes = { ...state.votes };
  const playerIds = state.players.map((p) => p.id);

  for (const player of state.players) {
    if (player.id === viewerId || nextVotes[player.id]) continue;
    const candidates = playerIds.filter((id) => id !== player.id);
    if (candidates.length === 0) continue;
    const target = candidates[Math.floor(randomFn() * candidates.length) % candidates.length];
    nextVotes[player.id] = target;
  }

  return { ...state, votes: nextVotes };
}

export function getFinalRoundResults(state: MockGameState): RoundResults {
  return calculateRoundResults({
    playerIds: state.players.map((p) => p.id),
    roles: state.roles,
    votes: state.votes,
  });
}

export function jumpToPhaseStart(
  state: MockGameState,
  phaseId: GamePhaseId,
  nowMs: number = Date.now(),
): MockGameState {
  const target = ARENA_PHASES.find((phase) => phase.id === phaseId);
  if (!target) return state;

  return {
    ...state,
    startedAtMs: nowMs - target.startSecond * 1000,
    pausedAtMs: null,
    pausedAccumulatedMs: 0,
  };
}
