import { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Send } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ALIBI_MAX_LENGTH, validateAlibi } from '../../../lib/gameEngine';
import { cn } from '../../../lib/cn';

interface AlibiSubmissionPhaseProps {
  incidentHeadline: string;
  playerName: string;
  existingAlibi: string | null;
  alibiCount: number;
  totalPlayers: number;
  onSubmitAlibi: (text: string) => { ok: boolean; message?: string };
}

/**
 * Deliberately calm, zero-glitch interrogation desk so players can type fast
 * on 360px phones under the 15-second deadline.
 */
export function AlibiSubmissionPhase({
  incidentHeadline,
  playerName,
  existingAlibi,
  alibiCount,
  totalPlayers,
  onSubmitAlibi,
}: AlibiSubmissionPhaseProps) {
  const [draft, setDraft] = useState(existingAlibi ?? '');
  const [editing, setEditing] = useState(!existingAlibi);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(existingAlibi ?? '');
    setEditing(!existingAlibi);
    setError(null);
  }, [playerName, existingAlibi]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const check = validateAlibi(draft);
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const res = onSubmitAlibi(check.value);
    if (!res.ok) {
      setError(res.message ?? 'Could not save alibi.');
      return;
    }
    setError(null);
    setEditing(false);
  };

  return (
    <div className="mx-auto max-w-2xl rounded-[4px] border border-white/14 border-t-2 border-t-lime-neon bg-surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="lime">03/06 · Alibi Submission</Badge>
        <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
          {alibiCount} / {totalPlayers} submitted
        </span>
      </div>

      <h2 className="mt-4 font-noir text-4xl font-bold leading-none tracking-[0.02em] text-ink uppercase sm:text-5xl">
        Defend yourself, {playerName}.
      </h2>

      {/* Pinned compact incident reminder */}
      <p className="mt-3 border-l-2 border-red-alert/75 bg-void-soft px-3.5 py-2.5 text-sm text-ink-muted">
        <strong className="font-display text-xs font-semibold tracking-[0.06em] text-red-soft uppercase mr-2">
          Incident
        </strong>
        &ldquo;{incidentHeadline}&rdquo;
      </p>

      {!editing && existingAlibi ? (
        <div className="mt-6 space-y-4">
          <div className="border border-lime-neon/40 bg-void-soft p-5">
            <div className="flex items-center gap-2 font-display text-xs font-bold tracking-[0.08em] text-lime-neon uppercase">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Alibi locked in
            </div>
            <p className="mt-2.5 font-display text-base font-medium leading-relaxed text-ink">
              &ldquo;{existingAlibi}&rdquo;
            </p>
          </div>

          <Button variant="secondary" size="md" onClick={() => setEditing(true)}>
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            Edit Alibi
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <label
                htmlFor="alibi-textarea"
                className="font-display text-xs font-semibold tracking-[0.08em] text-ink-muted uppercase"
              >
                Your explanation
              </label>
              <span
                className={cn(
                  'font-display text-xs font-bold tabular-nums',
                  draft.length >= ALIBI_MAX_LENGTH - 15 ? 'text-red-soft' : 'text-ink-dim',
                )}
              >
                {draft.length}/{ALIBI_MAX_LENGTH}
              </span>
            </div>

            <textarea
              id="alibi-textarea"
              value={draft}
              maxLength={ALIBI_MAX_LENGTH}
              onChange={(event) => {
                setDraft(event.target.value);
                if (error) setError(null);
              }}
              rows={4}
              placeholder="Explain where you were — and try not to sound guilty..."
              aria-invalid={error ? true : undefined}
              className="w-full resize-none rounded-[4px] border border-white/18 bg-void-soft p-4 text-sm leading-relaxed text-ink placeholder:text-ink-dim focus:border-lime-neon focus:outline-none"
            />

            {error && (
              <p className="mt-2 text-xs font-medium text-red-soft" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-ink-dim">
              Keep it sharp. Max {ALIBI_MAX_LENGTH} characters.
            </span>

            <Button
              type="submit"
              variant="signal"
              size="lg"
              className="w-full font-display text-sm tracking-[0.08em] uppercase sm:w-auto"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Submit Alibi
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
