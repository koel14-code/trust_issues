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
    <div className="mx-auto max-w-2xl rounded-2xl border border-white/12 bg-surface p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="lime">Alibi Submission</Badge>
        <span className="font-display text-xs font-bold tabular-nums text-ink-muted">
          {alibiCount} / {totalPlayers} submitted
        </span>
      </div>

      <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Defend yourself, {playerName}.
      </h2>
      <p className="mt-2 text-sm text-ink-muted">
        Incident: <span className="text-ink">&ldquo;{incidentHeadline}&rdquo;</span>
      </p>

      {!editing && existingAlibi ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-lime-neon/40 bg-void p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-lime-neon">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Alibi locked in
            </div>
            <p className="mt-2.5 font-display text-base font-medium leading-relaxed text-ink">
              &ldquo;{existingAlibi}&rdquo;
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Alibi
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <label htmlFor="alibi-textarea" className="text-sm font-medium text-ink">
                Your explanation
              </label>
              <span
                className={cn(
                  'font-display text-xs font-semibold tabular-nums',
                  draft.length >= ALIBI_MAX_LENGTH ? 'text-red-soft' : 'text-ink-dim',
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
              className="w-full resize-none rounded-xl border border-white/15 bg-void p-4 text-sm leading-relaxed text-ink placeholder:text-ink-dim focus:border-lime-neon focus:outline-none"
            />

            {error && (
              <p className="mt-2 text-xs font-medium text-red-soft" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-dim">
              Keep it short and convincing. Max {ALIBI_MAX_LENGTH} characters.
            </span>

            <Button type="submit" size="md" className="font-display tracking-wide">
              <Send className="h-4 w-4" aria-hidden="true" />
              SUBMIT ALIBI
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
