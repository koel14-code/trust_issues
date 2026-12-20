import { cn } from '../../lib/cn';

interface NoirAtmosphereProps {
  intensity?: 'hero' | 'stage' | 'subtle';
  showGrid?: boolean;
  showScanline?: boolean;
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
  className,
}: NoirAtmosphereProps) {
  const glowStyle =
    intensity === 'hero'
      ? 'radial-gradient(ellipse 58% 58% at 72% 44%, rgba(232, 35, 60, 0.16), transparent 70%), radial-gradient(ellipse 42% 38% at 16% 18%, rgba(107, 11, 25, 0.24), transparent 72%)'
      : intensity === 'stage'
        ? 'radial-gradient(ellipse 65% 48% at 50% 0%, rgba(232, 35, 60, 0.1), transparent 72%)'
        : 'radial-gradient(ellipse 50% 45% at 50% 10%, rgba(232, 35, 60, 0.06), transparent 75%)';

  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      {showGrid && (
        <div
          className={cn(
            'absolute -inset-12 stage-grid',
            intensity === 'hero' ? 'opacity-65 ambient-grid-drift' : 'opacity-40',
          )}
        />
      )}

      {/* Directional crimson interrogation light */}
      <div className="absolute inset-0" style={{ background: glowStyle }} />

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
          className="scanline-sweep absolute inset-x-0 top-0 h-24"
          style={{
            background:
              'linear-gradient(to bottom, transparent, rgba(232, 35, 60, 0.08), transparent)',
          }}
        />
      )}
    </div>
  );
}
