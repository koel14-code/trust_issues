import { cn } from '../../lib/cn';

interface NoirAtmosphereProps {
  intensity?: 'hero' | 'stage' | 'subtle';
  showGrid?: boolean;
  showScanline?: boolean;
  /** Pauses continuous background CSS animations once faded out behind an overlay. */
  paused?: boolean;
  className?: string;
}

/**
 * Pure-CSS atmospheric backdrop layer: subtle film grain, deep crimson rim glow,
 * architectural hairline grid, and vignette. Always `pointer-events-none`.
 */
export function NoirAtmosphere({
  intensity = 'stage',
  showGrid = true,
  showScanline = false,
  paused = false,
  className,
}: NoirAtmosphereProps) {
  const isHero = intensity === 'hero';
  const glowStyle = isHero
    ? 'radial-gradient(ellipse 58% 58% at 72% 44%, rgba(232, 35, 60, 0.16), transparent 70%), radial-gradient(ellipse 42% 38% at 16% 18%, rgba(107, 11, 25, 0.24), transparent 72%)'
    : intensity === 'stage'
      ? 'radial-gradient(ellipse 65% 48% at 50% 0%, rgba(232, 35, 60, 0.1), transparent 72%)'
      : 'radial-gradient(ellipse 50% 45% at 50% 10%, rgba(232, 35, 60, 0.06), transparent 75%)';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden',
        paused && 'atmosphere-paused',
        className,
      )}
    >
      {showGrid && (
        <div
          className={cn(
            'absolute -inset-12 stage-grid',
            isHero ? 'opacity-65 ambient-grid-drift' : 'opacity-40',
          )}
          style={isHero ? { animationDuration: '32s' } : undefined}
        />
      )}

      {/* Directional crimson interrogation light (slow continuous drift on hero) */}
      <div
        className={cn('absolute -inset-[6%]', isHero && 'hero-light-drift')}
        style={{ background: glowStyle }}
      />

      {/* Subtle staggered floating atmospheric motes on hero */}
      {isHero && (
        <>
          <span
            className="crime-mote absolute left-[18%] top-[28%] h-1 w-1 rounded-full bg-white/35"
            style={{ animationDuration: '19s', animationDelay: '0s' }}
          />
          <span
            className="crime-mote absolute left-[82%] top-[36%] h-1 w-1 rounded-full bg-red-soft/45"
            style={{ animationDuration: '23s', animationDelay: '-6s' }}
          />
          <span
            className="crime-mote hidden sm:block absolute left-[28%] top-[76%] h-0.5 w-0.5 rounded-full bg-white/40"
            style={{ animationDuration: '27s', animationDelay: '-11s' }}
          />
          <span
            className="crime-mote hidden sm:block absolute left-[71%] top-[20%] h-0.5 w-0.5 rounded-full bg-white/35"
            style={{ animationDuration: '17s', animationDelay: '-4s' }}
          />
        </>
      )}

      {/* Subtle procedural film grain */}
      <div className="noir-grain absolute inset-0 opacity-[0.045] mix-blend-screen" />

      {/* Edge vignette for theatrical depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 92% 85% at 50% 48%, transparent 52%, rgba(5, 5, 6, 0.72) 100%)',
        }}
      />

      {showScanline && (
        <div
          className={cn(
            'absolute inset-x-0 top-0',
            isHero ? 'hero-scanline-sweep h-28' : 'scanline-sweep h-24',
          )}
          style={{
            background: isHero
              ? 'linear-gradient(to bottom, transparent, rgba(232, 35, 60, 0.065), transparent)'
              : 'linear-gradient(to bottom, transparent, rgba(232, 35, 60, 0.08), transparent)',
          }}
        />
      )}
    </div>
  );
}
