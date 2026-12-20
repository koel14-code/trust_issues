import { useEffect, useState } from 'react';
import {
  getPhaseAtElapsed,
  getRoundElapsedSeconds,
  type PhaseClockSnapshot,
} from '../lib/gameEngine';

/**
 * Computes round phase & remaining seconds from wall-clock timestamps.
 * `setInterval` only schedules re-renders; elapsed time always derives from
 * `now - startedAtMs - pausedAccumulatedMs`, preventing drift on tab throttling.
 */
export function useGameClock(input: {
  startedAtMs: number;
  pausedAtMs: number | null;
  pausedAccumulatedMs: number;
}): PhaseClockSnapshot {
  const { startedAtMs, pausedAtMs, pausedAccumulatedMs } = input;
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    setNowMs(Date.now());
    if (pausedAtMs !== null) return;

    const tick = window.setInterval(() => {
      setNowMs(Date.now());
    }, 150);

    return () => window.clearInterval(tick);
  }, [startedAtMs, pausedAtMs, pausedAccumulatedMs]);

  const effectiveNow = pausedAtMs ?? nowMs;
  const elapsed = getRoundElapsedSeconds(startedAtMs, effectiveNow, pausedAccumulatedMs);
  return getPhaseAtElapsed(elapsed);
}
