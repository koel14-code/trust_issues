import { HOW_TO_PLAY_STEPS, TIMELINE_PHASES } from '../../constants/game';
import { cn } from '../../lib/cn';

const dotColor = {
  lime: 'bg-lime-neon',
  purple: 'bg-purple-electric',
  red: 'bg-red-alert',
};

const rangeColor = {
  lime: 'text-lime-neon',
  purple: 'text-[#c8a6ff]',
  red: 'text-[#ff7383]',
};

export function HowToPlaySection() {
  return (
    <section
      id="how-to-play"
      className="scroll-mt-20 border-t border-white/8 bg-void py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-lime-neon">How it works</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            One minute from invite link to instant betrayal.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink-muted">
            TRUST ISSUES is engineered for quick multiplayer rounds — no rulebook study, no
            half-hour commitment, just fast bluffs and immediate rematches.
          </p>
        </div>

        {/* Open editorial 3-step sequence separated by hairlines */}
        <div className="mt-12 grid grid-cols-1 divide-y divide-white/10 border-y border-white/10 md:grid-cols-3 md:divide-x md:divide-y-0">
          {HOW_TO_PLAY_STEPS.map((step, index) => (
            <div
              key={step.number}
              className={cn(
                'py-8 md:py-10',
                index === 0 && 'md:pr-8',
                index === 1 && 'md:px-8',
                index === 2 && 'md:pl-8',
              )}
            >
              <div className="flex items-baseline gap-3">
                <span className="font-display text-4xl font-bold tracking-tight text-lime-neon tabular-nums">
                  {step.number}
                </span>
                <span className="text-xs font-medium text-ink-dim" aria-hidden="true">
                  —
                </span>
                <h3 className="font-display text-lg font-bold tracking-tight text-white">
                  {step.title}
                </h3>
              </div>

              <p className="mt-4 text-base font-medium leading-snug text-white">
                {step.description}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.detail}</p>
            </div>
          ))}
        </div>

        {/* 60-second round timeline strip */}
        <div className="mt-12">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">
              Target 60-second round flow
            </h3>
            <span className="text-xs text-ink-dim">
              Planned phase pacing — not yet enforced by live timer
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {TIMELINE_PHASES.map((phase) => (
              <div
                key={phase.id}
                className="rounded-xl border border-white/9 bg-surface p-3.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn('h-2 w-2 rounded-full', dotColor[phase.accent])}
                    aria-hidden="true"
                  />
                  <span
                    className={cn(
                      'font-display text-xs font-bold tabular-nums',
                      rangeColor[phase.accent],
                    )}
                  >
                    {phase.range}
                  </span>
                </div>
                <p className="mt-2 font-display text-sm font-semibold text-white">
                  {phase.label}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {phase.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
