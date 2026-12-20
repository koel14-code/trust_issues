import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { useAudio } from '../components/common/AudioProvider';
import { InvestigationBoardBackdrop } from '../components/common/InvestigationBoardBackdrop';
import { SoundToggle } from '../components/common/SoundToggle';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { Button } from '../components/ui/Button';
import { useToast } from '../components/ui/Toast';
import { CreateRoomPreviewModal } from '../features/lobby/CreateRoomPreviewModal';
import { ApiClientError, joinRoom } from '../services/apiClient';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { isValidRoomCodeFormat, normalizeRoomCode } from '../lib/roomCode';
import { EASE_OUT_EXPO } from '../lib/motion';
import { ROUTES } from '../constants/routes';
import { cn } from '../lib/cn';

const DISPLAY_NAME_MAX = 24;
const CODE_SLOTS = 6;
const JOIN_TRANSITION_MS = 340;

export function JoinRoomPage() {
  const [searchParams] = useSearchParams();
  const queryCode = normalizeRoomCode(searchParams.get('code') ?? '');

  const [roomCode, setRoomCode] = useState(queryCode);
  const [displayName, setDisplayName] = useState('');
  const [nameFocused, setNameFocused] = useState(false);
  const [codeFocused, setCodeFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [enteredCaseCode, setEnteredCaseCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const navTimerRef = useRef<number | null>(null);

  const shouldReduceMotion = useReducedMotion();
  const nameInputId = useId();
  const codeInputId = useId();
  const codeHintId = useId();

  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { play, playOnce, clearKey, setAmbience } = useAudio();

  useEffect(() => {
    setAmbience('landing');
    playOnce('scene:join-scan', 'radio-scan');
    return () => {
      clearKey('scene:join-scan');
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, [clearKey, playOnce, setAmbience]);

  useEffect(() => {
    if (queryCode) {
      setRoomCode(queryCode);
      setError(null);
    }
  }, [queryCode]);

  const normalizedDraftCode = normalizeRoomCode(roomCode);
  const codeFormatReady = isValidRoomCodeFormat(normalizedDraftCode);
  const visibleSlots = Math.max(CODE_SLOTS, normalizedDraftCode.length);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || enteredCaseCode) return;

    const cleanedCode = normalizeRoomCode(roomCode);
    const cleanedName = displayName.trim();

    if (!isValidRoomCodeFormat(cleanedCode)) {
      setError('Enter a valid room code (4 to 8 letters or numbers).');
      return;
    }

    if (cleanedName.length < 2 || cleanedName.length > DISPLAY_NAME_MAX) {
      setError(`Enter a display name between 2 and ${DISPLAY_NAME_MAX} characters.`);
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { data } = await joinRoom({
        roomCode: cleanedCode,
        displayName: cleanedName,
      });
      play('access-granted');
      pushToast({
        title: `Entered case ${data.roomCode}`,
        description: `Joined as ${cleanedName}.`,
        tone: 'lime',
      });

      if (shouldReduceMotion) {
        navigate(ROUTES.room(data.roomCode));
        return;
      }

      setEnteredCaseCode(data.roomCode);
      navTimerRef.current = window.setTimeout(() => {
        navigate(ROUTES.room(data.roomCode));
      }, JOIN_TRANSITION_MS);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError(
          'Could not join room. Check the code and make sure Edge Functions are deployed.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-x-clip bg-[#080808] text-ink">
      <InvestigationBoardBackdrop
        mode="join"
        activeInput={nameFocused || codeFocused || normalizedDraftCode.length > 0}
        transitioning={Boolean(enteredCaseCode) || loading}
        className="fixed inset-0"
      />

      {/* Minimal top chrome */}
      <header className="relative z-20 mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] w-full max-w-6xl shrink-0 items-center justify-between px-4 pt-[env(safe-area-inset-top)] sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          className="inline-flex min-h-[40px] items-center gap-2 font-display text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase sm:inline-flex">
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                isSupabaseConfigured ? 'bg-lime-neon' : 'bg-[#FF4057]',
              )}
              aria-hidden="true"
            />
            {isSupabaseConfigured ? 'Live Multiplayer' : 'Supabase Missing'}
          </span>
          <SoundToggle />
        </div>
      </header>

      {/* Transparent floating form over the active investigation wall */}
      <main
        id="main-content"
        className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pb-[calc(4rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pb-16"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.985 }}
          animate={
            enteredCaseCode && !shouldReduceMotion
              ? { opacity: 0, scale: 1.02 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.34, ease: EASE_OUT_EXPO }}
          className="relative w-full max-w-md py-6 sm:px-6 sm:py-8"
        >
          {/* Minimal forensic targeting corners */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute left-0 top-0 h-5 w-5 border-l border-t transition-colors duration-300',
              codeFormatReady ? 'border-[#FF4057]/85' : 'border-white/22',
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute right-0 top-0 h-5 w-5 border-r border-t transition-colors duration-300',
              codeFormatReady ? 'border-[#FF4057]/85' : 'border-white/22',
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b border-l transition-colors duration-300',
              codeFormatReady ? 'border-[#FF4057]/85' : 'border-white/22',
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b border-r transition-colors duration-300',
              codeFormatReady ? 'border-[#FF4057]/85' : 'border-white/22',
            )}
          />

          <div className="text-center">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.22em] text-[#ff7383] uppercase">
              <span
                aria-hidden="true"
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors duration-300',
                  codeFormatReady
                    ? 'bg-[#FF4057] shadow-[0_0_10px_#FF4057]'
                    : 'bg-[#FF4057]/60',
                )}
              />
              <span>
                {codeFormatReady
                  ? 'Transmission Locked'
                  : normalizedDraftCode.length > 0
                    ? `Decoding Signal · ${normalizedDraftCode.length}/${CODE_SLOTS}`
                    : 'Active Investigation'}
              </span>
            </div>

            <h1 className="mt-2 font-noir text-[clamp(3.25rem,13vw,4.75rem)] font-extrabold leading-[0.88] tracking-[0.02em] text-[#f4f3ef] uppercase">
              Enter Case
            </h1>
            <motion.span
              aria-hidden="true"
              initial={shouldReduceMotion ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.4, delay: 0.1, ease: EASE_OUT_EXPO }}
              className="mx-auto mt-4 block h-[2px] w-14 origin-center bg-[#FF4057]"
            />
            <p className="mt-4 text-sm text-ink-muted">
              Enter your alias and room code to step straight into the lobby.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-9 space-y-8" noValidate>
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={nameInputId}
                  className={cn(
                    'font-display text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors duration-200',
                    nameFocused ? 'text-[#f4f3ef]' : 'text-ink-muted',
                  )}
                >
                  Your Alias
                </label>
                <span
                  className="font-mono text-[10px] tabular-nums tracking-[0.1em] text-ink-dim"
                  aria-hidden="true"
                >
                  {displayName.length}/{DISPLAY_NAME_MAX}
                </span>
              </div>

              <input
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
                disabled={loading || Boolean(enteredCaseCode)}
                className="mt-2 h-13 w-full border-b border-white/22 bg-transparent px-0 font-display text-xl font-semibold text-[#f4f3ef] placeholder:text-ink-dim/65 transition-colors focus:border-[#FF4057] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={codeInputId}
                  className={cn(
                    'font-display text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors duration-200',
                    codeFocused || codeFormatReady ? 'text-[#f4f3ef]' : 'text-ink-muted',
                  )}
                >
                  Room Code
                </label>
                <span
                  className={cn(
                    'font-mono text-[10px] tabular-nums tracking-[0.12em] uppercase transition-colors duration-200',
                    codeFormatReady ? 'text-[#ff7383]' : 'text-ink-dim',
                  )}
                >
                  {codeFormatReady ? 'Ready' : '4–8 chars'}
                </span>
              </div>

              {/* Scanning sweep behind the room-code transmission input */}
              <div className="relative mt-2 overflow-hidden">
                <span
                  aria-hidden="true"
                  className="ib-input-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3"
                  style={{
                    background:
                      'linear-gradient(to right, transparent 0%, rgba(255,64,87,0.14) 52%, transparent 100%)',
                  }}
                />
                <input
                  id={codeInputId}
                  type="text"
                  placeholder="XXXXXX"
                  value={roomCode}
                  onFocus={() => setCodeFocused(true)}
                  onBlur={() => setCodeFocused(false)}
                  onChange={(event) => {
                    const next = normalizeRoomCode(event.target.value);
                    if (next !== roomCode) play('type-tick');
                    setRoomCode(next);
                    if (error) setError(null);
                  }}
                  maxLength={8}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  disabled={loading || Boolean(enteredCaseCode)}
                  aria-describedby={codeHintId}
                  className="relative h-14 w-full bg-transparent px-0 font-noir text-[clamp(1.65rem,8.8vw,2.25rem)] font-bold tracking-[0.16em] text-[#f4f3ef] uppercase placeholder:text-ink-dim/40 transition-colors focus:outline-none disabled:opacity-50 sm:text-4xl sm:tracking-[0.28em]"
                />
              </div>

              {/* Decoding transmission slot bars — react per character entered */}
              <div
                aria-hidden="true"
                className="mt-1 grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${visibleSlots}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: visibleSlots }).map((_, index) => {
                  const char = normalizedDraftCode[index];
                  return (
                    <span
                      key={char ? `${index}-${char}` : `empty-${index}`}
                      className={cn(
                        'block h-[2px] w-full transition-colors duration-200',
                        char
                          ? cn(
                              'ib-slot-pulse bg-[#FF4057]',
                              codeFormatReady && 'shadow-[0_0_8px_rgba(255,64,87,0.55)]',
                            )
                          : codeFocused
                            ? 'bg-white/26'
                            : 'bg-white/16',
                      )}
                    />
                  );
                })}
              </div>

              <p id={codeHintId} className="mt-2.5 text-xs text-ink-dim">
                {queryCode
                  ? `Pre-filled from invite link (${queryCode}).`
                  : 'Automatically converted to uppercase.'}
              </p>
            </div>

            {error && <ErrorBanner message={error} />}

            {loading && (
              <div className="space-y-1.5" aria-hidden="true">
                <div className="h-[2px] w-full overflow-hidden bg-white/12">
                  <div className="noir-scan-bar h-full w-1/3 bg-[#FF4057]" />
                </div>
                <p className="text-center font-mono text-[10px] tracking-[0.2em] text-[#ff7383] uppercase">
                  Verifying case credentials...
                </p>
              </div>
            )}

            <div className="space-y-3 pt-1">
              <Button
                type="submit"
                size="lg"
                disabled={loading || Boolean(enteredCaseCode) || !isSupabaseConfigured}
                className="group h-13 w-full font-display text-sm font-bold tracking-[0.14em] uppercase"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Entering Case...
                  </>
                ) : (
                  <>
                    Join Room
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </Button>

              <button
                type="button"
                onClick={() => setCreateModalOpen(true)}
                disabled={loading || Boolean(enteredCaseCode)}
                className="pressable mx-auto block min-h-[40px] px-4 font-display text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase hover:text-[#f4f3ef] disabled:opacity-40 cursor-pointer"
              >
                Or open a new case
              </button>
            </div>
          </form>
        </motion.div>
      </main>

      {/* Brief cinematic transition overlay into the lobby after successful join */}
      <AnimatePresence>
        {enteredCaseCode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
            className="pointer-events-none fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#080808]/92 px-6 text-center"
            role="status"
            aria-live="polite"
          >
            <p className="font-mono text-[10px] tracking-[0.28em] text-[#ff7383] uppercase">
              Access Granted
            </p>
            <p className="mt-2 font-noir text-5xl font-extrabold tracking-[0.14em] text-[#f4f3ef] uppercase sm:text-6xl">
              Case {enteredCaseCode}
            </p>
            <span className="ib-granted-wipe mt-4 block h-[2px] w-40 bg-[#FF4057]" />
          </motion.div>
        )}
      </AnimatePresence>

      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
