import { useEffect, useId, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { CrimeBoardBackdrop } from '../components/common/CrimeBoardBackdrop';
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

export function JoinRoomPage() {
  const [searchParams] = useSearchParams();
  const queryCode = normalizeRoomCode(searchParams.get('code') ?? '');

  const [roomCode, setRoomCode] = useState(queryCode);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  const shouldReduceMotion = useReducedMotion();
  const nameInputId = useId();
  const codeInputId = useId();
  const codeHintId = useId();

  const navigate = useNavigate();
  const { pushToast } = useToast();

  useEffect(() => {
    if (queryCode) {
      setRoomCode(queryCode);
      setError(null);
    }
  }, [queryCode]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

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
      pushToast({
        title: `Entered case ${data.roomCode}`,
        description: `Joined as ${cleanedName}.`,
        tone: 'lime',
      });
      navigate(ROUTES.room(data.roomCode));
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
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#060608] text-ink">
      <CrimeBoardBackdrop className="fixed inset-0" />

      {/* Minimal top chrome */}
      <header className="relative z-20 mx-auto flex h-16 w-full max-w-6xl shrink-0 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          className="inline-flex min-h-[40px] items-center gap-2 font-display text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>

        <span className="inline-flex items-center gap-2 font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase">
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              isSupabaseConfigured ? 'bg-lime-neon' : 'bg-red-alert',
            )}
            aria-hidden="true"
          />
          {isSupabaseConfigured ? 'Live Multiplayer' : 'Supabase Missing'}
        </span>
      </header>

      {/* Transparent floating form over the detective evidence wall */}
      <main
        id="main-content"
        className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 pb-16 pt-6 sm:px-8"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.34, ease: EASE_OUT_EXPO }}
          className="w-full max-w-md"
        >
          <div className="text-center">
            <p className="font-display text-[11px] font-bold tracking-[0.22em] text-red-soft uppercase">
              Active Investigation
            </p>
            <h1 className="mt-2 font-noir text-[clamp(3.25rem,13vw,4.75rem)] font-extrabold leading-[0.88] tracking-[0.02em] text-ink uppercase">
              Enter Case
            </h1>
            <span
              aria-hidden="true"
              className="mx-auto mt-4 block h-[2px] w-14 bg-red-alert"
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
                className="mt-2 h-13 w-full border-b border-white/24 bg-transparent px-0 font-display text-xl font-semibold text-ink placeholder:text-ink-dim/70 transition-colors focus:border-red-alert focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor={codeInputId}
                  className="font-display text-[11px] font-semibold tracking-[0.16em] text-ink-muted uppercase"
                >
                  Room Code
                </label>
                <span className="font-display text-[11px] tabular-nums text-ink-dim">
                  4–8 chars
                </span>
              </div>

              <input
                id={codeInputId}
                type="text"
                placeholder="XXXXXX"
                value={roomCode}
                onChange={(event) => {
                  setRoomCode(normalizeRoomCode(event.target.value));
                  if (error) setError(null);
                }}
                maxLength={8}
                autoComplete="off"
                spellCheck={false}
                disabled={loading}
                aria-describedby={codeHintId}
                className="mt-2 h-14 w-full border-b border-white/24 bg-transparent px-0 font-noir text-4xl font-bold tracking-[0.26em] text-ink uppercase placeholder:text-ink-dim/45 transition-colors focus:border-red-alert focus:outline-none disabled:opacity-50"
              />

              <p id={codeHintId} className="mt-2 text-xs text-ink-dim">
                {queryCode
                  ? `Pre-filled from invite link (${queryCode}).`
                  : 'Automatically converted to uppercase.'}
              </p>
            </div>

            {error && <ErrorBanner message={error} />}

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
                disabled={loading}
                className="pressable mx-auto block min-h-[40px] px-4 font-display text-xs font-semibold tracking-[0.12em] text-ink-muted uppercase hover:text-lime-neon disabled:opacity-40 cursor-pointer"
              >
                Or open a new case
              </button>
            </div>
          </form>
        </motion.div>
      </main>

      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
