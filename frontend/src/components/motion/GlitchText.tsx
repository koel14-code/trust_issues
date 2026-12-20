import { cn } from '../../lib/cn';

interface GlitchTextProps {
  /** Text rendered cleanly with a one-shot (<400ms) GPU clip-path glitch flash. */
  text: string;
  /** Change key to replay the subtle glitch pulse on dramatic reveal transitions. */
  triggerKey?: string | number;
  className?: string;
}

/**
 * Restrained one-shot noir micro-glitch accent for rare dramatic beats
 * (Role Reveal, Incident Reveal, Final Verdict). Automatically disabled via CSS
 * under `prefers-reduced-motion: reduce` and never blocks pointer events.
 */
export function GlitchText({ text, triggerKey, className }: GlitchTextProps) {
  return (
    <span className={cn('relative inline-block', className)}>
      <span className="relative z-10">{text}</span>
      <span
        key={`r-${triggerKey ?? text}`}
        aria-hidden="true"
        className="glitch-layer-crimson pointer-events-none absolute inset-0 z-20 select-none text-red-alert"
      >
        {text}
      </span>
      <span
        key={`s-${triggerKey ?? text}`}
        aria-hidden="true"
        className="glitch-layer-signal pointer-events-none absolute inset-0 z-20 select-none text-lime-neon/80"
      >
        {text}
      </span>
    </span>
  );
}
