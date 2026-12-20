import { useEffect, useState } from 'react';

/**
 * Purely visual looping countdown for the landing-page hero preview.
 * Does not represent a live synchronized multiplayer timer.
 */
export function useDemoCountdown(initialSeconds = 60, active = true): number {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

  useEffect(() => {
    if (!active) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? initialSeconds : prev - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [initialSeconds, active]);

  return secondsLeft;
}
