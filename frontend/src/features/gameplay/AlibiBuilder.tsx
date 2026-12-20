import { useMemo, useState } from 'react';
import { CheckCircle2, Send } from 'lucide-react';
import {
  alibiChoicesForPlayer,
  composeAlibiStatement,
} from '../../../../backend/shared/game-engine/alibiPrompts.ts';
import type { IncidentPublicView } from '../../../../backend/shared/types/game.ts';
import { Button } from '../../components/ui/Button';
import { cn } from '../../lib/cn';

interface AlibiBuilderProps {
  incident: IncidentPublicView;
  playerId: string;
  submitting: boolean;
  onSubmit: (text: string) => void;
}

function ChoiceGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string | null;
  onChange: (next: string) => void;
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="font-display text-[11px] font-bold tracking-[0.12em] text-ink-muted uppercase">
        {label}
      </legend>
      <div className="flex flex-col gap-2">
        {options.map((option) => {
          const selected = value === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option)}
              className={cn(
                'pressable rounded-[4px] border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
                selected
                  ? 'border-lime-neon bg-lime-neon/12 text-ink'
                  : 'border-white/14 bg-void-soft text-ink-muted hover:border-lime-neon/50 hover:text-ink',
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Incident-specific alibi builder. Choices come from the case, and each player
 * sees a stable rotation of that same set so statements vary without exposing the solution.
 */
export function AlibiBuilder({ incident, playerId, submitting, onSubmit }: AlibiBuilderProps) {
  const choices = useMemo(
    () =>
      alibiChoicesForPlayer(
        {
          headline: incident.headline,
          context: incident.context,
          location: incident.location,
        },
        playerId,
      ),
    [incident.context, incident.headline, incident.location, playerId],
  );
  const [location, setLocation] = useState<string | null>(null);
  const [activity, setActivity] = useState<string | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const statement = location && activity ? composeAlibiStatement(location, activity, detail) : '';

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!statement) return;
        onSubmit(statement);
      }}
      className="mt-4 space-y-4"
    >
      <p className="text-sm leading-relaxed text-ink">{choices.explanation}</p>
      <p className="border-l-2 border-lime-neon bg-void-soft px-4 py-3 text-sm leading-relaxed text-ink">
        <span className="mb-1 block font-display text-[10px] font-bold tracking-[0.12em] text-lime-neon uppercase">
          You need to account for
        </span>
        {choices.accountFor}
      </p>

      <ChoiceGroup
        label="Where were you?"
        options={choices.locations}
        value={location}
        onChange={setLocation}
      />
      <ChoiceGroup
        label="What were you doing?"
        options={choices.activities}
        value={activity}
        onChange={setActivity}
      />

      <fieldset className="space-y-2">
        <legend className="font-display text-[11px] font-bold tracking-[0.12em] text-ink-muted uppercase">
          Supporting detail · optional
        </legend>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-pressed={detail === null}
            onClick={() => setDetail(null)}
            className={cn(
              'pressable rounded-[4px] border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
              detail === null
                ? 'border-white/40 bg-white/8 text-ink'
                : 'border-white/14 bg-void-soft text-ink-muted hover:text-ink',
            )}
          >
            No extra detail
          </button>
          {choices.details.map((option) => {
            const selected = detail === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={selected}
                onClick={() => setDetail(option)}
                className={cn(
                  'pressable rounded-[4px] border px-3 py-2.5 text-left text-sm transition-colors cursor-pointer',
                  selected
                    ? 'border-lime-neon bg-lime-neon/12 text-ink'
                    : 'border-white/14 bg-void-soft text-ink-muted hover:border-lime-neon/50 hover:text-ink',
                )}
              >
                {option}
              </button>
            );
          })}
        </div>
      </fieldset>

      {statement && (
        <p className="border-l-2 border-white/20 pl-3 text-sm leading-relaxed text-ink">
          <span className="mb-1 block font-display text-[10px] font-bold tracking-[0.12em] text-ink-dim uppercase">
            Your alibi
          </span>
          “{statement}”
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!statement ? (
          <p className="text-xs text-ink-dim">
            Choose where you were and what you were doing to build your alibi.
          </p>
        ) : (
          <span />
        )}
        <Button
          type="submit"
          variant="signal"
          disabled={submitting || !statement}
          className="font-display text-xs tracking-[0.1em] uppercase"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          {submitting ? 'Submitting...' : 'Submit Alibi'}
        </Button>
      </div>
    </form>
  );
}

export function AlibiLockedNotice() {
  return (
    <p className="mt-4 inline-flex items-center gap-2 border-l-2 border-lime-neon bg-void-soft px-4 py-3 text-sm font-medium text-lime-neon">
      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
      Alibi locked in. This phase still runs until the timer ends.
    </p>
  );
}
