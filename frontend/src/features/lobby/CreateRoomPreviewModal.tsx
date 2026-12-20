import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { useAudio } from '../../components/common/AudioProvider';
import { InvestigationBoardBackdrop } from '../../components/common/InvestigationBoardBackdrop';
import { SoundToggle } from '../../components/common/SoundToggle';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { ApiClientError, createRoom } from '../../services/apiClient';
import { isSupabaseConfigured } from '../../services/supabaseClient';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { ROUTES } from '../../constants/routes';
import { cn } from '../../lib/cn';

interface CreateRoomPreviewModalProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const DISPLAY_NAME_MAX = 24;

export function CreateRoomPreviewModal({ open, onClose }: CreateRoomPreviewModalProps) {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { play, playOnce, clearKey } = useAudio();
  const shouldReduceMotion = useReducedMotion();

  const [displayName, setDisplayName] = useState('');
  const [nameFocused, setNameFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = displayName.trim();
  const aliasReady = trimmedName.length >= 2 && trimmedName.length <= DISPLAY_NAME_MAX;
  const aliasProgress = Math.min(1, displayName.length / DISPLAY_NAME_MAX);

  const titleId = useId();
  const descId = useId();
  const nameInputId = useId();
  const nameErrorId = useId();
  const overlayRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      playOnce('scene:create-open', 'classified-open');
    } else {
      clearKey('scene:create-open');
      setError(null);
      setLoading(false);
    }
  }, [clearKey, open, playOnce]);

  // Accessible modal focus trap, Escape close, scroll lock, and focus restoration.
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      const isFinePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
      if (isFinePointer && nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
        // Avoid auto-opening the mobile keyboard before the case file settles.
        overlayRef.current?.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') return;
      const root = overlayRef.current;
      if (!root) return;

      const focusables = Array.from(
        root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !root.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const trimmed = displayName.trim();
    if (trimmed.length < 2 || trimmed.length > DISPLAY_NAME_MAX) {
      setError(`Enter a display name between 2 and ${DISPLAY_NAME_MAX} characters.`);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { data } = await createRoom({ displayName: trimmed });
      play('access-granted');
      pushToast({
        title: `Case ${data.roomCode} opened`,
        description: 'Share the 6-character code with your friends.',
        tone: 'lime',
      });
      setDisplayName('');
      onClose();
      navigate(ROUTES.room(data.roomCode));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not create room. Make sure your Supabase Edge Functions are deployed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={descId}
          tabIndex={-1}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.24, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#080808] text-ink focus:outline-none"
        >
          <InvestigationBoardBackdrop
            mode="create"
            activeInput={nameFocused || displayName.length > 0}
            transitioning={loading}
            className="fixed inset-0"
          />

          {/* Minimal floating top bar */}
          <div className="relative z-20 mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] w-full max-w-6xl shrink-0 items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isSupabaseConfigured ? 'bg-lime-neon' : 'bg-[#FF4057]',
                )}
                aria-hidden="true"
              />
              {isSupabaseConfigured ? 'Supabase Ready' : 'Not Configured'}
            </span>

            <div className="flex items-center gap-2">
              <SoundToggle />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close create room screen"
                className="pressable inline-flex h-11 items-center gap-2 px-3 font-display text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase hover:text-ink cursor-pointer"
              >
                <span className="hidden sm:inline">Close</span>
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Transparent classified case-file form floating over the investigation wall */}
          <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pb-[calc(3.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pb-14">
            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, y: 18, clipPath: 'inset(0% 0% 14% 0%)' }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0, clipPath: 'inset(0% 0% 0% 0%)' }
              }
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.44, ease: EASE_OUT_EXPO }}
              className="relative w-full max-w-md py-6 sm:px-6 sm:py-8"
            >
              {/* Restrained dossier corner registration marks */}
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t transition-colors duration-300',
                  loading || aliasReady ? 'border-[#FF4057]/85' : 'border-white/22',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute right-0 top-0 h-5 w-5 border-r border-t transition-colors duration-300',
                  loading || aliasReady ? 'border-[#FF4057]/85' : 'border-white/22',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b border-l transition-colors duration-300',
                  loading || aliasReady ? 'border-[#FF4057]/85' : 'border-white/22',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r transition-colors duration-300',
                  loading || aliasReady ? 'border-[#FF4057]/85' : 'border-white/22',
                )}
              />

              <div className="text-center">
                <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[#ff7383] uppercase">
                  <span
                    aria-hidden="true"
                    className={cn(
                      'h-1.5 w-1.5 rounded-full transition-colors duration-300',
                      loading
                        ? 'bg-[#FF4057] shadow-[0_0_10px_#FF4057]'
                        : aliasReady
                          ? 'bg-[#FF4057]'
                          : 'bg-[#FF4057]/55',
                    )}
                  />
                  <span>{loading ? 'Sealing Case File' : 'Classified · New Case'}</span>
                </div>

                <h2
                  id={titleId}
                  className="mt-2 font-noir text-[clamp(3.25rem,13vw,4.75rem)] font-extrabold leading-[0.88] tracking-[0.02em] text-[#f4f3ef] uppercase"
                >
                  Open a Case
                </h2>

                <motion.span
                  aria-hidden="true"
                  initial={shouldReduceMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.42, delay: 0.14, ease: EASE_OUT_EXPO }}
                  className="mx-auto mt-4 block h-[2px] w-14 origin-center bg-[#FF4057]"
                />
                <p id={descId} className="mt-4 text-sm text-ink-muted">
                  Zero login required. Pick your alias and get a shareable room code.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-9 space-y-8" noValidate>
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <label
                      htmlFor={nameInputId}
                      className={cn(
                        'font-display text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors duration-200',
                        nameFocused || aliasReady ? 'text-[#f4f3ef]' : 'text-ink-muted',
                      )}
                    >
                      Your Alias
                    </label>
                    <span
                      className={cn(
                        'font-mono text-[10px] tracking-[0.12em] uppercase transition-colors duration-200',
                        aliasReady ? 'text-[#ff7383]' : 'text-ink-dim',
                      )}
                      aria-hidden="true"
                    >
                      {aliasReady
                        ? `Logged · ${displayName.length}/${DISPLAY_NAME_MAX}`
                        : `Awaiting · ${displayName.length}/${DISPLAY_NAME_MAX}`}
                    </span>
                  </div>

                  <div className="relative mt-2">
                    <input
                      ref={nameInputRef}
                      id={nameInputId}
                      type="text"
                      placeholder="Enter display name"
                      value={displayName}
                      onFocus={() => setNameFocused(true)}
                      onBlur={() => setNameFocused(false)}
                      onChange={(event) => {
                        if (event.target.value !== displayName) play('type-tick');
                        setDisplayName(event.target.value);
                        if (error) setError(null);
                      }}
                      maxLength={DISPLAY_NAME_MAX}
                      autoComplete="nickname"
                      disabled={loading}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? nameErrorId : undefined}
                      className={cn(
                        'h-13 w-full border-b bg-transparent px-0 font-display text-xl font-semibold text-[#f4f3ef] placeholder:text-ink-dim/65 transition-colors focus:outline-none disabled:opacity-50',
                        error ? 'border-[#FF4057] text-red-bright' : 'border-white/22',
                      )}
                    />
                    {/* Subtle reactive underline progress meter (GPU transform only) */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left transition-transform duration-200',
                        error
                          ? 'bg-[#FF4057]'
                          : aliasReady
                            ? 'bg-[#FF4057] shadow-[0_0_10px_rgba(255,64,87,0.45)]'
                            : 'bg-[#f4f3ef]/65',
                      )}
                      style={{
                        transform: `scaleX(${nameFocused ? Math.max(0.14, aliasProgress) : aliasProgress
                          })`,
                      }}
                    />
                  </div>

                  {error && (
                    <div id={nameErrorId} className="mt-3">
                      <ErrorBanner message={error} />
                    </div>
                  )}
                </div>

                {!isSupabaseConfigured && (
                  <p className="border-l-2 border-[#FF4057]/70 bg-[#FF4057]/10 px-3.5 py-2.5 text-xs text-red-bright">
                    Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
                    to <code>frontend/.env.local</code> to create live rooms.
                  </p>
                )}

                {loading && (
                  <div className="space-y-1.5" aria-hidden="true">
                    <div className="h-[2px] w-full overflow-hidden bg-white/12">
                      <div className="noir-scan-bar h-full w-1/3 bg-[#FF4057]" />
                    </div>
                    <p className="text-center font-mono text-[10px] tracking-[0.2em] text-[#ff7383] uppercase">
                      Assigning encrypted case code...
                    </p>
                  </div>
                )}

                <div className="space-y-3 pt-1">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={loading || !isSupabaseConfigured}
                    className="h-13 w-full font-display text-sm font-bold tracking-[0.14em] uppercase"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Opening Case...
                      </>
                    ) : (
                      'Create Room'
                    )}
                  </Button>

                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="pressable mx-auto block min-h-[40px] px-4 font-display text-xs font-semibold tracking-[0.12em] text-ink-dim uppercase hover:text-ink disabled:opacity-40 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
