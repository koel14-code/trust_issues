export const DEFAULT_HEARTBEAT_INTERVAL_MS = 12_000;

export type IntervalHandle = ReturnType<typeof setInterval>;

export interface RoomHeartbeatOptions {
  intervalMs?: number;
  onBeat: () => Promise<unknown>;
  setIntervalFn?: (handler: () => void, timeout: number) => IntervalHandle;
  clearIntervalFn?: (handle: IntervalHandle) => void;
}

/**
 * Runs a lightweight authenticated heartbeat periodically while connected to a room.
 * - Fires an immediate initial beat so `last_seen_at` refreshes right on connect.
 * - Guards against overlapping in-flight requests.
 * - Swallows transient errors and retries on the next interval.
 * - Stops cleanly when the returned cleanup function is invoked (unmount/leave).
 */
export function startRoomHeartbeat(options: RoomHeartbeatOptions): () => void {
  const intervalMs = options.intervalMs ?? DEFAULT_HEARTBEAT_INTERVAL_MS;
  const setTimer = options.setIntervalFn ?? setInterval;
  const clearTimer = options.clearIntervalFn ?? clearInterval;

  let stopped = false;
  let inFlight = false;

  const fire = () => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      Promise.resolve(options.onBeat())
        .catch(() => {
          // Transient heartbeat failures are ignored; next interval retries safely.
        })
        .finally(() => {
          inFlight = false;
        });
    } catch {
      inFlight = false;
    }
  };

  fire();
  const handle = setTimer(fire, intervalMs);

  return () => {
    stopped = true;
    clearTimer(handle);
  };
}
