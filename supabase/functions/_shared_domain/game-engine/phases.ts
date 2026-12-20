import type { GamePhaseId } from '../types/game.ts';

export interface PhaseTiming {
  id: GamePhaseId;
  startSecond: number;
  endSecond: number;
  durationSeconds: number;
}

/**
 * Authoritative round schedule for the `WHO DID IT?` game mode.
 * Incident reading finishes before alibis open, and alibi writing lasts 60 seconds.
 * Phases advance only when this clock expires — never because everyone submitted early.
 */
export const PHASE_SCHEDULE: readonly PhaseTiming[] = [
  { id: 'role-reveal', startSecond: 0, endSecond: 15, durationSeconds: 15 },
  { id: 'incident-reveal', startSecond: 15, endSecond: 45, durationSeconds: 30 },
  { id: 'alibi-submission', startSecond: 45, endSecond: 105, durationSeconds: 60 },
  { id: 'investigation', startSecond: 105, endSecond: 150, durationSeconds: 45 },
  { id: 'voting', startSecond: 150, endSecond: 180, durationSeconds: 30 },
  { id: 'final-reveal', startSecond: 180, endSecond: 200, durationSeconds: 20 },
] as const;

export const ROUND_DURATION_SECONDS = PHASE_SCHEDULE[PHASE_SCHEDULE.length - 1].endSecond;

export interface ResolvedPhase {
  phase: GamePhaseId;
  phaseIndex: number;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
  roundEnded: boolean;
}

export function getPhaseTiming(phaseId: GamePhaseId): PhaseTiming | undefined {
  return PHASE_SCHEDULE.find((phase) => phase.id === phaseId);
}

export function getPhaseIndex(phaseId: GamePhaseId): number {
  return PHASE_SCHEDULE.findIndex((phase) => phase.id === phaseId);
}

export function getPhaseByIndex(index: number): PhaseTiming | undefined {
  if (index < 0 || index >= PHASE_SCHEDULE.length) return undefined;
  return PHASE_SCHEDULE[index];
}

export function getNextPhase(phaseId: GamePhaseId): PhaseTiming | undefined {
  const index = getPhaseIndex(phaseId);
  if (index === -1 || index >= PHASE_SCHEDULE.length - 1) return undefined;
  return PHASE_SCHEDULE[index + 1];
}

export function getPhaseDeadlineMs(roundStartedAtMs: number, phaseId: GamePhaseId): number {
  const timing = getPhaseTiming(phaseId);
  if (!timing) {
    throw new Error(`Unknown game phase: ${phaseId}`);
  }
  return roundStartedAtMs + timing.endSecond * 1000;
}

export function getPhaseStartMs(roundStartedAtMs: number, phaseId: GamePhaseId): number {
  const timing = getPhaseTiming(phaseId);
  if (!timing) {
    throw new Error(`Unknown game phase: ${phaseId}`);
  }
  return roundStartedAtMs + timing.startSecond * 1000;
}

/**
 * Computes the authoritative phase for a round given its start timestamp and server `nowMs`.
 * Because Edge Functions are stateless, every request invokes this function to keep
 * phase transitions exact without requiring a long-lived background timer process.
 */
export function resolveCurrentPhase(roundStartedAtMs: number, nowMs: number): ResolvedPhase {
  const elapsedSeconds = Math.max(0, (nowMs - roundStartedAtMs) / 1000);

  for (let i = 0; i < PHASE_SCHEDULE.length; i += 1) {
    const phase = PHASE_SCHEDULE[i];
    if (elapsedSeconds < phase.endSecond) {
      return {
        phase: phase.id,
        phaseIndex: i,
        phaseStartedAtMs: roundStartedAtMs + phase.startSecond * 1000,
        phaseEndsAtMs: roundStartedAtMs + phase.endSecond * 1000,
        roundEnded: false,
      };
    }
  }

  const finalPhase = PHASE_SCHEDULE[PHASE_SCHEDULE.length - 1];
  return {
    phase: finalPhase.id,
    phaseIndex: PHASE_SCHEDULE.length - 1,
    phaseStartedAtMs: roundStartedAtMs + finalPhase.startSecond * 1000,
    phaseEndsAtMs: roundStartedAtMs + finalPhase.endSecond * 1000,
    roundEnded: true,
  };
}

/**
 * Checks whether an earlier phase has progressed past `alibi-submission` so alibis are public.
 */
export function areAlibisPublicInPhase(phase: GamePhaseId | null): boolean {
  if (!phase) return false;
  const idx = getPhaseIndex(phase);
  return idx >= getPhaseIndex('investigation');
}

/**
 * Checks whether the incident headline/context should be visible to players.
 */
export function isIncidentPublicInPhase(phase: GamePhaseId | null): boolean {
  if (!phase) return false;
  const idx = getPhaseIndex(phase);
  return idx >= getPhaseIndex('incident-reveal');
}

/**
 * Checks whether an action deadline has not yet elapsed (with optional tiny network grace).
 */
export function isWithinDeadline(deadlineMs: number, nowMs: number, graceMs = 0): boolean {
  return nowMs <= deadlineMs + Math.max(0, graceMs);
}
