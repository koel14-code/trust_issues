import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Plus, User } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { useToast } from '../components/ui/Toast';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { ErrorBanner } from '../components/common/ErrorBanner';
import {
  DISPLAY_NAME_MAX_LENGTH,
  isValidRoomCodeFormat,
  normalizeRoomCode,
  ROOM_CODE_LENGTH,
  validateDisplayName,
} from '../lib/roomCode';
import { joinMockRoom } from '../services/mockRoomService';
import { joinLiveRoom } from '../services/gameApiService';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { fadeUpVariants } from '../lib/motion';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';

export function JoinRoomPage() {
  const [searchParams] = useSearchParams();
  const queryCode = normalizeRoomCode(searchParams.get('code') ?? '');

  const [displayName, setDisplayName] = useState('');
  const [roomCode, setRoomCode] = useState(queryCode);
  const [nameError, setNameError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const { pushToast } = useToast();

  useEffect(() => {
    if (queryCode) {
      setRoomCode(queryCode);
      setCodeError(null);
      setFormError(null);
    }
  }, [queryCode]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nameCheck = validateDisplayName(displayName);
    const cleanedCode = normalizeRoomCode(roomCode);
    const codeValid = isValidRoomCodeFormat(cleanedCode);

    setNameError(nameCheck.ok ? null : nameCheck.message);
    setCodeError(
      codeValid ? null : `Enter a ${ROOM_CODE_LENGTH}-character room code (e.g. DEMO60).`,
    );
    setFormError(null);

    if (!nameCheck.ok || !codeValid) return;

    setSubmitting(true);

    if (isSupabaseConfigured) {
      const result = await joinLiveRoom({
        roomCode: cleanedCode,
        displayName: nameCheck.value,
      });
      setSubmitting(false);

      if (!result.ok) {
        if (result.code === 'INVALID_NAME' || result.code === 'DUPLICATE_PLAYER') {
          setNameError(result.message);
        } else if (result.code === 'INVALID_CODE') {
          setCodeError(result.message);
        } else {
          setFormError(result.message);
        }
        return;
      }

      pushToast({
        title: `Joined live room ${result.data.room.code}`,
        description: `Signed in as ${result.data.player.displayName}.`,
        tone: 'lime',
      });
      navigate(ROUTES.room(result.data.room.code));
      return;
    }

    window.setTimeout(() => {
      const result = joinMockRoom({
        roomCode: cleanedCode,
        displayName: nameCheck.value,
      });
      setSubmitting(false);

      if (!result.ok) {
        if (result.code === 'INVALID_NAME' || result.code === 'DUPLICATE_PLAYER') {
          setNameError(result.message);
        } else if (result.code === 'INVALID_CODE') {
          setCodeError(result.message);
        } else {
          setFormError(result.message);
        }
        return;
      }

      pushToast({
        title: `Joined room ${result.data.room.code}`,
        description: `Signed in as ${result.data.player.displayName} (local mock session).`,
        tone: 'lime',
      });
      navigate(ROUTES.room(result.data.room.code));
    }, 300);
  };

  return (
    <PageShell>
      {({ openCreateRoomModal }) => (
        <section className="relative flex flex-1 flex-col overflow-hidden bg-void py-10 sm:py-18">
          <NoirAtmosphere intensity="stage" />

          {/* Architectural watermark */}
          <span
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none font-noir text-[clamp(14rem,42vw,26rem)] font-extrabold leading-none text-white/[0.025]"
          >
            60
          </span>

          <div className="relative z-10 mx-auto w-full max-w-lg px-4 sm:px-6">
            <Link
              to={ROUTES.HOME}
              className="mb-6 inline-flex w-fit items-center gap-1.5 font-display text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase transition-colors hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to home
            </Link>

            <motion.div
              variants={fadeUpVariants}
              initial="hidden"
              animate="visible"
              className="relative overflow-hidden rounded-[4px] border border-white/14 border-t-2 border-t-red-alert bg-surface p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:p-8"
            >
              <span
                className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b-2 border-r-2 border-red-alert"
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone={isSupabaseConfigured ? 'lime' : 'purple'}>
                  {isSupabaseConfigured ? 'Live Multiplayer' : 'Local Mock Mode'}
                </Badge>
                <span className="font-display text-[11px] font-bold tracking-[0.12em] text-ink-dim uppercase">
                  Access Terminal
                </span>
              </div>

              <h1 className="mt-4 font-noir text-4xl font-bold leading-none tracking-[0.02em] text-ink uppercase sm:text-5xl">
                Join a Room
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Enter your alias and the 6-character case code from your host.
              </p>

              <PreviewBanner className="mt-5">
                {isSupabaseConfigured
                  ? 'Connected to Supabase. Enter the 6-character code shared by your host.'
                  : 'Rooms are stored locally in sessionStorage for this browser tab until Supabase multiplayer is configured.'}
              </PreviewBanner>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <Input
                  label="Display name"
                  placeholder="e.g. Dev"
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    if (nameError) setNameError(null);
                    if (formError) setFormError(null);
                  }}
                  maxLength={DISPLAY_NAME_MAX_LENGTH}
                  showCount
                  error={nameError}
                  leadingIcon={<User className="h-4 w-4" />}
                  autoComplete="nickname"
                  disabled={submitting}
                />

                <Input
                  label="Room code"
                  placeholder={PREVIEW_ROOM_CODE}
                  value={roomCode}
                  onChange={(event) => {
                    setRoomCode(normalizeRoomCode(event.target.value));
                    if (codeError) setCodeError(null);
                    if (formError) setFormError(null);
                  }}
                  maxLength={ROOM_CODE_LENGTH}
                  error={codeError}
                  hint={
                    queryCode
                      ? `Pre-filled from invite link (?code=${queryCode}).`
                      : 'Automatically converted to uppercase.'
                  }
                  leadingIcon={<KeyRound className="h-4 w-4" />}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={submitting}
                  className="font-noir text-2xl font-bold tracking-[0.26em] uppercase"
                />

                {formError && <ErrorBanner message={formError} />}

                {submitting && (
                  <div className="h-[2px] w-full overflow-hidden bg-white/10" aria-hidden="true">
                    <div className="noir-scan-bar h-full w-1/3 bg-red-alert" />
                  </div>
                )}

                <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting}
                    className="flex-1 font-display text-sm tracking-[0.08em] uppercase"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Joining...
                      </>
                    ) : (
                      <>
                        Join Room
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    onClick={openCreateRoomModal}
                    disabled={submitting}
                    className="font-display text-sm tracking-[0.08em] uppercase"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Create
                  </Button>
                </div>
              </form>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-ink-dim">
                <span>Checking the lobby layout?</span>
                <Link
                  to={ROUTES.room(PREVIEW_ROOM_CODE)}
                  className={buttonClassName({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'h-8 px-2 text-xs text-red-soft hover:text-red-bright',
                  })}
                >
                  Preview /room/{PREVIEW_ROOM_CODE}
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
