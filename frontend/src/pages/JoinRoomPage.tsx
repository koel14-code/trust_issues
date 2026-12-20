import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound, Loader2, UserRound } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ApiClientError, joinRoom } from '../services/apiClient';
import { isSupabaseConfigured } from '../services/supabaseClient';
import { isValidRoomCodeFormat, normalizeRoomCode } from '../lib/roomCode';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';

export function JoinRoomPage() {
  const [searchParams] = useSearchParams();
  const initialCode = normalizeRoomCode(searchParams.get('code') ?? '');
  const [roomCode, setRoomCode] = useState(initialCode);
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedCode = normalizeRoomCode(roomCode);
    const cleanedName = displayName.trim();

    if (!isValidRoomCodeFormat(cleanedCode)) {
      setError('Enter a valid room code (4 to 8 letters or numbers).');
      return;
    }

    if (cleanedName.length < 2 || cleanedName.length > 24) {
      setError('Enter a display name between 2 and 24 characters.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { data } = await joinRoom({
        roomCode: cleanedCode,
        displayName: cleanedName,
      });
      navigate(ROUTES.room(data.roomCode));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not join room. Check the code and make sure Edge Functions are deployed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell>
      {() => (
        <section className="mx-auto flex max-w-xl flex-col px-5 py-16 sm:px-6 sm:py-24">
          <Link
            to={ROUTES.HOME}
            className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge tone={isSupabaseConfigured ? 'lime' : 'red'}>
                {isSupabaseConfigured ? 'Live Multiplayer' : 'Supabase Missing'}
              </Badge>
              <span className="text-xs font-medium text-ink-dim">/join</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">
              Join a room
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Enter your room code and a temporary display name to jump straight into the lobby.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="room-code"
                  className="block text-sm font-medium text-white"
                >
                  Room code
                </label>
                <div className="relative mt-2">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-dim" />
                  <input
                    id="room-code"
                    type="text"
                    value={roomCode}
                    onChange={(event) => {
                      setRoomCode(normalizeRoomCode(event.target.value));
                      if (error) setError(null);
                    }}
                    placeholder={PREVIEW_ROOM_CODE}
                    autoComplete="off"
                    spellCheck={false}
                    disabled={loading}
                    className="h-12 w-full rounded-lg border border-white/15 bg-void pl-10 pr-4 font-display text-base font-bold tracking-[0.18em] text-white placeholder:text-ink-dim focus:border-lime-neon focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="join-display-name"
                  className="block text-sm font-medium text-white"
                >
                  Display name
                </label>
                <div className="relative mt-2">
                  <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-dim" />
                  <input
                    id="join-display-name"
                    type="text"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Dev"
                    maxLength={24}
                    autoComplete="nickname"
                    disabled={loading}
                    className="h-12 w-full rounded-lg border border-white/15 bg-void pl-10 pr-4 text-sm text-white placeholder:text-ink-dim focus:border-lime-neon focus:outline-none disabled:opacity-50"
                  />
                </div>
              </div>

              {error && (
                <p className="text-xs font-medium text-red-alert" role="alert">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={loading || !isSupabaseConfigured}
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Joining...
                  </>
                ) : (
                  <>
                    Join Room
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </section>
      )}
    </PageShell>
  );
}
