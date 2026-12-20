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

  // Keep input synced if user arrives with or changes `?code=XXXXXX`.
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
        <section className="mx-auto flex max-w-xl flex-col px-5 py-12 sm:px-6 sm:py-20">
          <Link
            to={ROUTES.HOME}
            className="mb-7 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            animate="visible"
            className="rounded-2xl border border-white/12 bg-surface p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={isSupabaseConfigured ? 'lime' : 'purple'}>
                {isSupabaseConfigured ? 'Live Multiplayer' : 'Local Mock Mode'}
              </Badge>
              <span className="font-display text-xs font-medium text-ink-dim">/join</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink">
              Join a room
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Enter your display name and a 6-character room code.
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
                className="font-display text-base font-bold tracking-[0.22em] uppercase"
              />

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-alert/40 bg-red-alert/10 px-4 py-3 text-sm text-red-soft"
                >
                  <p className="font-medium">{formError}</p>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="flex-1 font-display tracking-wide"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      JOINING...
                    </>
                  ) : (
                    <>
                      JOIN ROOM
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
                  className="font-display tracking-wide"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  CREATE
                </Button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-xs text-ink-dim">
              <span>Just checking the layout?</span>
              <Link
                to={ROUTES.room(PREVIEW_ROOM_CODE)}
                className={buttonClassName({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'h-8 px-2 text-xs text-purple-soft hover:text-purple-bright',
                })}
              >
                Preview /room/{PREVIEW_ROOM_CODE}
              </Link>
            </div>
          </motion.div>
        </section>
      )}
    </PageShell>
  );
}
