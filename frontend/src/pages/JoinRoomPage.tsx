import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { isValidRoomCodeFormat, normalizeRoomCode } from '../lib/roomCode';
import { PREVIEW_ROOM_CODE, ROUTES } from '../constants/routes';

export function JoinRoomPage() {
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = normalizeRoomCode(roomCode);

    if (!isValidRoomCodeFormat(cleaned)) {
      setError('Enter 4 to 8 letters or numbers (for example: DEMO60).');
      return;
    }

    setError(null);
    navigate(ROUTES.room(cleaned));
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
              <Badge tone="purple">Route Placeholder</Badge>
              <span className="text-xs font-medium text-ink-dim">/join</span>
            </div>

            <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white">
              Join a room
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Enter a room code to preview the upcoming lobby route. Real room lookup and
              live multiplayer joining will be connected in the next phase.
            </p>

            <PreviewBanner className="mt-5">
              This form validates code format locally only — it does not connect to a
              live server or check whether a room exists.
            </PreviewBanner>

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
                    className="h-12 w-full rounded-lg border border-white/15 bg-void pl-10 pr-4 font-display text-base font-bold tracking-[0.18em] text-white placeholder:text-ink-dim focus:border-lime-neon focus:outline-none"
                  />
                </div>
                {error && (
                  <p className="mt-2 text-xs font-medium text-red-alert" role="alert">
                    {error}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <Button type="submit" size="lg" className="flex-1">
                  Preview Room Route
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Link
                  to={ROUTES.room(PREVIEW_ROOM_CODE)}
                  className={buttonClassName({
                    variant: 'secondary',
                    size: 'lg',
                  })}
                >
                  Use {PREVIEW_ROOM_CODE}
                </Link>
              </div>
            </form>
          </div>
        </section>
      )}
    </PageShell>
  );
}
