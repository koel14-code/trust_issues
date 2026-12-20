import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Timer, ShieldAlert } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { TIMELINE_PHASES } from '../constants/game';
import { ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';

export function GamePage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || 'DEMO60';

  return (
    <PageShell>
      {() => (
        <section className="mx-auto max-w-4xl px-5 py-14 sm:px-6 sm:py-20">
          <Link
            to={ROUTES.room(roomCode)}
            className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to lobby placeholder
          </Link>

          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Badge tone="red">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Game Placeholder
                </Badge>
                <span className="font-display text-sm font-bold tracking-widest text-white">
                  {roomCode}
                </span>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-void px-3 py-1.5 font-display text-sm font-bold tabular-nums text-lime-neon">
                <Timer className="h-4 w-4" />
                00:60
              </div>
            </div>

            <h1 className="mt-6 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              WHO DID IT? — Arena Reserved
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-muted">
              Secret role reveals, incident prompts, timed alibi submission, investigation,
              voting, and the culprit reveal will live on this route once game state and
              real-time transport are implemented.
            </p>

            <PreviewBanner className="mt-6">
              No active round is running. Phase blocks below illustrate the planned
              60-second loop only.
            </PreviewBanner>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {TIMELINE_PHASES.map((phase) => (
                <div
                  key={phase.id}
                  className="rounded-xl border border-white/10 bg-void p-4 opacity-80"
                >
                  <span className="font-display text-xs font-bold tabular-nums text-ink-dim">
                    {phase.range}
                  </span>
                  <p className="mt-1 font-display text-sm font-semibold text-white">
                    {phase.label}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {phase.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to={ROUTES.room(roomCode)}
                className={buttonClassName({ variant: 'secondary', size: 'md' })}
              >
                Return to Lobby
              </Link>
              <Link
                to={ROUTES.HOME}
                className={buttonClassName({ variant: 'ghost', size: 'md' })}
              >
                Back to Landing Page
              </Link>
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
