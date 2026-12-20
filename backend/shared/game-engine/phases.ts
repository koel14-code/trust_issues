import type { GamePhaseId } from '../types/game.ts';

export interface PhaseTiming {
  id: GamePhaseId;
  startSecond: number;
  endSecond: number;
  durationSeconds: number;
}

/**
 * Planned 60-second round schedule for the `WHO DID IT?` game mode.
 * Pure specification constants — not yet wired to a live Edge Function clock.
 */
export const ROUND_DURATION_SECONDS = 60;

export const PHASE_SCHEDULE: readonly PhaseTiming[] = [
  { id: 'role-reveal', startSecond: 0, endSecond: 5, durationSeconds: 5 },
  { id: 'incident-reveal', startSecond: 5, endSecond: 15, durationSeconds: 10 },
  { id: 'alibi-submission', startSecond: 15, endSecond: 30, durationSeconds: 15 },
  { id: 'investigation', startSecond: 30, endSecond: 45, durationSeconds: 15 },
  { id: 'voting', startSecond: 45, endSecond: 55, durationSeconds: 10 },
  { id: 'final-reveal', startSecond: 55, endSecond: 60, durationSeconds: 5 },
] as const;

export function getPhaseTiming(phaseId: GamePhaseId): PhaseTiming | undefined {
  return PHASE_SCHEDULE.find((phase) => phase.id === phaseId);
}
