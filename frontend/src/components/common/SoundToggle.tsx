import { useEffect, useId, useRef, useState } from 'react';
import { SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { useAudio } from './AudioProvider';
import { cn } from '../../lib/cn';

interface SoundToggleProps {
  className?: string;
  popoverAlign?: 'right' | 'left';
}

/**
 * Minimal restrained speaker control matching TRUST ISSUES dark-noir chrome.
 * - Sound starts OFF by default (`muted: true`).
 * - Primary button toggles sound ON/OFF and unlocks the Web Audio engine on gesture.
 * - Secondary button toggles slim SFX & Ambience range sliders persisted in localStorage.
 */
export function SoundToggle({ className, popoverAlign = 'right' }: SoundToggleProps) {
  const {
    muted,
    ready,
    sfxVolume,
    ambienceVolume,
    toggleMute,
    setSfxVolume,
    setAmbienceVolume,
  } = useAudio();
  const [mixerOpen, setMixerOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sfxId = useId();
  const ambienceId = useId();

  useEffect(() => {
    if (!mixerOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setMixerOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMixerOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mixerOpen]);

  return (
    <div ref={rootRef} className={cn('relative inline-flex items-center gap-1', className)}>
      <button
        type="button"
        onClick={toggleMute}
        aria-pressed={!muted}
        aria-label={muted ? 'Enable sound effects and ambience' : 'Mute sound'}
        title={
          muted
            ? 'Sound off — click to enable'
            : ready
              ? 'Sound on — click to mute'
              : 'Audio armed — click anywhere to unlock'
        }
        className={cn(
          'pressable relative inline-flex h-10 w-10 items-center justify-center rounded-[3px] border bg-[#080808]/75 backdrop-blur-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-lime-neon',
          muted
            ? 'border-white/14 text-ink-dim hover:border-white/30 hover:text-ink'
            : 'border-red-alert/50 text-ink hover:border-red-alert hover:text-red-soft',
        )}
      >
        {muted ? (
          <VolumeX className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        )}
        {!muted && ready && (
          <span
            aria-hidden="true"
            className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-lime-neon"
          />
        )}
      </button>

      <button
        type="button"
        onClick={() => setMixerOpen((open) => !open)}
        aria-expanded={mixerOpen}
        aria-label="Adjust audio levels"
        title="Audio levels"
        className={cn(
          'pressable inline-flex h-10 w-10 items-center justify-center rounded-[3px] border border-white/10 bg-[#080808]/75 text-ink-dim backdrop-blur-sm transition-colors hover:border-white/28 hover:text-ink cursor-pointer focus-visible:outline-2 focus-visible:outline-lime-neon',
          mixerOpen && 'border-white/30 text-ink',
        )}
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {mixerOpen && (
        <div
          role="group"
          aria-label="Audio volume controls"
          className={cn(
            'absolute top-12 z-50 w-52 rounded-[4px] border border-white/16 bg-[#0b0b0e]/95 p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.82)] backdrop-blur-md',
            popoverAlign === 'right' ? 'right-0' : 'left-0',
          )}
        >
          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-[10px] font-display font-semibold tracking-[0.14em] text-ink-muted uppercase">
                <label htmlFor={sfxId}>Effects</label>
                <span className="tabular-nums text-ink-dim">
                  {Math.round(sfxVolume * 100)}%
                </span>
              </div>
              <input
                id={sfxId}
                type="range"
                min={0}
                max={100}
                value={Math.round(sfxVolume * 100)}
                onChange={(e) => setSfxVolume(Number(e.target.value) / 100)}
                className="mt-1 h-7 w-full cursor-pointer appearance-none rounded-full bg-transparent py-2.5 accent-[#FF4057] [&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/16 [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#FF4057] [&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/16 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#FF4057]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] font-display font-semibold tracking-[0.14em] text-ink-muted uppercase">
                <label htmlFor={ambienceId}>Music</label>
                <span className="tabular-nums text-ink-dim">
                  {Math.round(ambienceVolume * 100)}%
                </span>
              </div>
              <input
                id={ambienceId}
                type="range"
                min={0}
                max={100}
                value={Math.round(ambienceVolume * 100)}
                onChange={(e) => setAmbienceVolume(Number(e.target.value) / 100)}
                className="mt-1 h-7 w-full cursor-pointer appearance-none rounded-full bg-transparent py-2.5 accent-[#FF4057] [&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-white/16 [&::-webkit-slider-thumb]:-mt-1 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#FF4057] [&::-moz-range-track]:h-2 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-white/16 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#FF4057]"
              />
            </div>

            <p className="border-t border-white/10 pt-2 text-[10px] leading-snug text-ink-dim">
              {muted
                ? 'Audio muted. Click speaker to enable.'
                : ready
                  ? 'Audio active. Saved locally.'
                  : 'Click speaker or page to unlock audio.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
