/**
 * Reusable countdown formatting & progress helpers.
 * Fixes the `00:60` bug by always normalizing seconds into `MM:SS`.
 */

/**
 * Formats a non-negative duration in seconds as `MM:SS`.
 * - `60` -> `"01:00"`
 * - `59` -> `"00:59"`
 * - `0`  -> `"00:00"`
 * - Negative or non-finite values clamp safely to `"00:00"`.
 */
export function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.floor(totalSeconds))
    : 0;

  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Returns remaining progress clamped to `[0, 1]` for radial rings and bars.
 */
export function getCountdownProgress(secondsLeft: number, totalSeconds: number): number {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return 0;
  if (!Number.isFinite(secondsLeft)) return 0;

  return Math.min(1, Math.max(0, secondsLeft / totalSeconds));
}

/**
 * Returns true when the remaining time enters the urgent alert window.
 */
export function isCountdownUrgent(secondsLeft: number, threshold = 15): boolean {
  if (!Number.isFinite(secondsLeft)) return true;
  return secondsLeft <= threshold;
}
