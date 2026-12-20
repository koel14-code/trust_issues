import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { CrimeBoardBackdrop } from '../../components/common/CrimeBoardBackdrop';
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
  const shouldReduceMotion = useReducedMotion();

  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titleId = useId();
  const descId = useId();
  const nameInputId = useId();
  const nameErrorId = useId();
  const overlayRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setLoading(false);
    }
  }, [open]);

  // Accessible modal focus trap, Escape close, scroll lock, and focus restoration.
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const rafId = window.requestAnimationFrame(() => {
      if (nameInputRef.current) {
        nameInputRef.current.focus();
      } else {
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
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#060608] text-ink focus:outline-none"
        >
          <CrimeBoardBackdrop className="fixed inset-0" />

          {/* Minimal floating top bar */}
          <div className="relative z-20 mx-auto flex h-16 w-full max-w-6xl shrink-0 items-center justify-between px-4 sm:px-6 lg:px-8">
            <span className="inline-flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  isSupabaseConfigured ? 'bg-lime-neon' : 'bg-red-alert',
                )}
                aria-hidden="true"
              />
              {isSupabaseConfigured ? 'Supabase Ready' : 'Not Configured'}
            </span>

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

          {/* Transparent floating form over the detective evidence wall */}
          <div className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pb-14 pt-6 sm:px-8">
            <motion.div
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: shouldReduceMotion ? 0.12 : 0.32, ease: EASE_OUT_EXPO }}
              className="w-full max-w-md"
            >
              <div className="text-center">
                <p className="font-display text-[11px] font-bold tracking-[0.22em] text-red-soft uppercase">
                  New Case File
                </p>
                <h2
                  id={titleId}
                  className="mt-2 font-noir text-[clamp(3.25rem,13vw,4.75rem)] font-extrabold leading-[0.88] tracking-[0.02em] text-ink uppercase"
                >
                  Open a Case
                </h2>
                <span
                  aria-hidden="true"
                  className="mx-auto mt-4 block h-[2px] w-14 bg-red-alert"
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
                      className="font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase"
                    >
                      Your Alias
                    </label>
                    <span
                      className="font-display text-[11px] tabular-nums text-ink-dim"
                      aria-hidden="true"
                    >
                      {displayName.length}/{DISPLAY_NAME_MAX}
                    </span>
                  </div>

                  <input
                    ref={nameInputRef}
                    id={nameInputId}
                    type="text"
                    placeholder="Enter display name"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      if (error) setError(null);
                    }}
                    maxLength={DISPLAY_NAME_MAX}
                    autoComplete="nickname"
                    disabled={loading}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? nameErrorId : undefined}
                    className={cn(
                      'mt-2 h-13 w-full border-b bg-transparent px-0 font-display text-xl font-semibold text-ink placeholder:text-ink-dim/70 transition-colors focus:outline-none disabled:opacity-50',
                      error
                        ? 'border-red-alert text-red-bright'
                        : 'border-white/24 focus:border-red-alert',
                    )}
                  />

                  {error && (
                    <div id={nameErrorId} className="mt-3">
                      <ErrorBanner message={error} />
                    </div>
                  )}
                </div>

                {!isSupabaseConfigured && (
                  <p className="border-l-2 border-red-alert/70 bg-red-alert/10 px-3.5 py-2.5 text-xs text-red-bright">
                    Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>{' '}
                    to <code>frontend/.env.local</code> to create live rooms.
                  </p>
                )}

                {loading && (
                  <div className="h-[2px] w-full overflow-hidden bg-white/12" aria-hidden="true">
                    <div className="noir-scan-bar h-full w-1/3 bg-red-alert" />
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
