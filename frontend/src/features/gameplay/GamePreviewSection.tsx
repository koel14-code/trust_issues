import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertOctagon, Eye, Fingerprint, ShieldAlert } from 'lucide-react';
import { ROLE_DOSSIERS, SAMPLE_INCIDENT } from '../../constants/game';
import type { RoleId } from '../../types/game';
import { Badge } from '../../components/ui/Badge';
import { VIEWPORT_ONCE, cardRevealVariants, fadeUpVariants } from '../../lib/motion';
import { cn } from '../../lib/cn';

const roleIcons: Record<RoleId, React.ReactNode> = {
  innocent: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
  detective: <Eye className="h-4 w-4" aria-hidden="true" />,
  culprit: <Fingerprint className="h-4 w-4" aria-hidden="true" />,
};

const activeTabClasses: Record<'lime' | 'purple' | 'red', string> = {
  lime: 'border-lime-neon bg-lime-neon/12 text-lime-neon',
  purple: 'border-purple-electric bg-purple-electric/15 text-purple-bright',
  red: 'border-red-alert bg-red-alert/15 text-red-bright',
};

const labelTone: Record<'lime' | 'purple' | 'red', 'lime' | 'purple' | 'red'> = {
  lime: 'lime',
  purple: 'purple',
  red: 'red',
};

export function GamePreviewSection() {
  const [selectedRoleId, setSelectedRoleId] = useState<RoleId>('detective');
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    ROLE_DOSSIERS.findIndex((role) => role.id === selectedRoleId),
  );
  const activeRole = ROLE_DOSSIERS[activeIndex] ?? ROLE_DOSSIERS[0];

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = ROLE_DOSSIERS.length;
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % count;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = count - 1;
    }

    if (nextIndex === null) return;
    event.preventDefault();
    setSelectedRoleId(ROLE_DOSSIERS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section
      id="about"
      className="scroll-mt-20 border-t border-white/8 bg-void-soft py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="max-w-xl">
            <p className="font-display text-xs font-bold tracking-[0.16em] text-purple-soft uppercase">
              Game preview
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              WHO DID IT?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              See how an absurd incident collides with three secret roles. Use clicks or
              Left/Right arrow keys to inspect each sample dossier.
            </p>
          </div>
          <Badge tone="neutral" className="self-start sm:self-auto">
            Illustrative preview only
          </Badge>
        </motion.div>

        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12"
        >
          {/* Incident docket with subtle corner reticles */}
          <div className="relative flex flex-col justify-between rounded-2xl border border-red-alert/35 bg-surface p-6 sm:p-8 lg:col-span-5">
            <span
              className="pointer-events-none absolute left-3 top-3 h-3 w-3 border-l-2 border-t-2 border-red-alert/70"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b-2 border-r-2 border-red-alert/70"
              aria-hidden="true"
            />

            <div>
              <div className="flex items-center justify-between gap-3">
                <Badge tone="red">
                  <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                  Incident Report
                </Badge>
                <span className="font-display text-xs font-semibold tracking-wider text-ink-dim">
                  {SAMPLE_INCIDENT.caseNumber}
                </span>
              </div>

              <h3 className="mt-6 font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-[1.75rem]">
                &ldquo;{SAMPLE_INCIDENT.headline}&rdquo;
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {SAMPLE_INCIDENT.context}
              </p>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs">
              <div>
                <dt className="text-ink-dim">Location</dt>
                <dd className="mt-1 font-medium text-ink">{SAMPLE_INCIDENT.location}</dd>
              </div>
              <div>
                <dt className="text-ink-dim">Reported at</dt>
                <dd className="mt-1 font-medium tabular-nums text-ink">
                  {SAMPLE_INCIDENT.timestamp}
                </dd>
              </div>
            </dl>
          </div>

          {/* Interactive role preview switcher with full roving keyboard tabs */}
          <div className="flex flex-col rounded-2xl border border-white/10 bg-surface p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-ink-muted">
                Sample role dossiers
              </span>
              <span className="text-xs text-ink-dim">Not live gameplay</span>
            </div>

            <div
              className="mt-4 grid grid-cols-3 gap-2.5"
              role="tablist"
              aria-label="Sample game roles"
            >
              {ROLE_DOSSIERS.map((role, index) => {
                const isActive = role.id === selectedRoleId;

                return (
                  <button
                    key={role.id}
                    ref={(element) => {
                      tabRefs.current[index] = element;
                    }}
                    id={`role-tab-${role.id}`}
                    type="button"
                    role="tab"
                    tabIndex={isActive ? 0 : -1}
                    aria-selected={isActive}
                    aria-controls={`role-panel-${role.id}`}
                    onClick={() => setSelectedRoleId(role.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={cn(
                      'pressable flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 font-display text-[11px] font-bold tracking-normal cursor-pointer sm:px-3 sm:text-sm sm:tracking-wider',
                      isActive
                        ? activeTabClasses[role.accent]
                        : 'border-white/10 bg-void text-ink-muted hover:border-white/25 hover:text-ink',
                    )}
                  >
                    <span className="hidden sm:inline-flex">{roleIcons[role.id]}</span>
                    {role.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 flex-1 rounded-xl border border-white/10 bg-void p-5 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeRole.id}
                  id={`role-panel-${activeRole.id}`}
                  role="tabpanel"
                  aria-labelledby={`role-tab-${activeRole.id}`}
                  variants={cardRevealVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge tone={labelTone[activeRole.accent]}>{activeRole.label}</Badge>
                    <span className="text-sm font-medium text-ink/90">
                      {activeRole.summary}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                    <span className="font-semibold text-ink">Objective: </span>
                    {activeRole.objective}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    <span className="font-semibold text-ink">Private intel: </span>
                    {activeRole.privateIntel}
                  </p>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <span className="text-xs font-medium text-ink-dim">
                      Sample alibi submission
                    </span>
                    <p className="mt-1.5 font-display text-base font-medium text-ink">
                      {activeRole.sampleAlibi}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
