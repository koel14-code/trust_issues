import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Check, Play, Radio } from 'lucide-react';
import { useState } from 'react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { PreviewBanner } from '../components/common/PreviewBanner';
import { BRAND } from '../constants/brand';
import { ROUTES } from '../constants/routes';
import { normalizeRoomCode } from '../lib/roomCode';

export function RoomLobbyPage() {
  const { roomCode: rawCode = '' } = useParams();
  const roomCode = normalizeRoomCode(rawCode) || 'DEMO60';
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <PageShell>
      {() => (
        <section className="mx-auto max-w-3xl px-5 py-14 sm:px-6 sm:py-20">
          <Link
            to={ROUTES.HOME}
            className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>

          <div className="rounded-2xl border border-white/10 bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Badge tone="purple">Lobby Placeholder</Badge>
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-dim">
                <Radio className="h-3.5 w-3.5" />
                Realtime offline
              </span>
            </div>

            <div className="mt-6 flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-ink-muted">Room code</p>
                <h1 className="mt-1 font-display text-3xl font-bold tracking-[0.14em] text-lime-neon sm:text-5xl">
                  {roomCode}
                </h1>
              </div>

              <Button variant="secondary" size="sm" onClick={handleCopyCode}>
                {copied ? <Check className="h-4 w-4 text-lime-neon" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Code Copied' : 'Copy Code'}
              </Button>
            </div>

            <PreviewBanner className="mt-6">
              This is a placeholder for the future <strong>{BRAND.modeName}</strong> lobby.
              Live player presence, display names, invite syncing, and host controls are
              not implemented yet.
            </PreviewBanner>

            <div className="mt-6 rounded-xl border border-dashed border-white/15 bg-void p-6 text-center">
              <p className="font-display text-base font-semibold text-white">
                Waiting area reserved for live players
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                Connected players will appear here once real-time room sync is added.
              </p>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Link
                to={ROUTES.game(roomCode)}
                className={buttonClassName({ variant: 'primary', size: 'md' })}
              >
                <Play className="h-4 w-4" />
                Preview Game Route
              </Link>

              <Link
                to={ROUTES.JOIN}
                className={buttonClassName({ variant: 'ghost', size: 'md' })}
              >
                Switch Room Code
              </Link>
            </div>
          </div>
        </section>
      )}
    </PageShell>
  );
}
