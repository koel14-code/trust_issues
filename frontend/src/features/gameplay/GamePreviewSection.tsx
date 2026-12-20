import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertOctagon, Eye, Fingerprint, ShieldAlert } from 'lucide-react';
import { ROLE_DOSSIERS, SAMPLE_INCIDENT } from '../../constants/game';
import type { RoleId } from '../../types/game';
import { Badge } from '../../components/ui/Badge';
import { cn } from '../../lib/cn';

const roleIcons: Record<RoleId, React.ReactNode> = {
  innocent: <ShieldAlert className="h-4 w-4" />,
  detective: <Eye className="h-4 w-4" />,
  culprit: <Fingerprint className="h-4 w-4" />,
};

const activeTabClasses: Record<'lime' | 'purple' | 'red', string> = {
  lime: 'border-lime-neon bg-lime-neon/12 text-lime-neon',
  purple: 'border-purple-electric bg-purple-electric/15 text-[#d4bcff]',
  red: 'border-red-alert bg-red-alert/15 text-[#ff8190]',
};

const labelTone: Record<'lime' | 'purple' | 'red', 'lime' | 'purple' | 'red'> = {
  lime: 'lime',
  purple: 'purple',
  red: 'red',
};

export function GamePreviewSection() {
  const [selectedRoleId, setSelectedRoleId] = useState<RoleId>('detective');
  const activeRole =
    ROLE_DOSSIERS.find((role) => role.id === selectedRoleId) ?? ROLE_DOSSIERS[0];

  return (
    <section
      id="about"
      className="scroll-mt-20 border-t border-white/8 bg-[#0b0b0b] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-sm font-medium text-[#c8a6ff]">Mode preview</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              WHO DID IT?
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              A peek at how an absurd incident collides with three secret roles. Click each
              role below to inspect its sample briefing.
            </p>
          </div>
          <Badge tone="neutral" className="self-start sm:self-auto">
            Illustrative preview only
          </Badge>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Incident docket */}
          <div className="flex flex-col justify-between rounded-2xl border border-red-alert/35 bg-surface p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <Badge tone="red">
                  <AlertOctagon className="h-3.5 w-3.5" />
                  Incident Report
                </Badge>
                <span className="font-display text-xs font-semibold tracking-wider text-ink-dim">
                  {SAMPLE_INCIDENT.caseNumber}
                </span>
              </div>

              <h3 className="mt-6 font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-[1.75rem]">
                &ldquo;{SAMPLE_INCIDENT.headline}&rdquo;
              </h3>

              <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                {SAMPLE_INCIDENT.context}
              </p>
            </div>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-white/10 pt-5 text-xs">
              <div>
                <dt className="text-ink-dim">Location</dt>
                <dd className="mt-1 font-medium text-white">{SAMPLE_INCIDENT.location}</dd>
              </div>
              <div>
                <dt className="text-ink-dim">Reported at</dt>
                <dd className="mt-1 font-medium tabular-nums text-white">
                  {SAMPLE_INCIDENT.timestamp}
                </dd>
              </div>
            </dl>
          </div>

          {/* Interactive role preview switcher */}
          <div className="flex flex-col rounded-2xl border border-white/10 bg-surface p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-ink-muted">
                Inspect sample role labels
              </span>
              <span className="text-xs text-ink-dim">Not live gameplay</span>
            </div>

            <div
              className="mt-4 grid grid-cols-3 gap-2.5"
              role="tablist"
              aria-label="Sample game roles"
            >
              {ROLE_DOSSIERS.map((role) => {
                const isActive = role.id === selectedRoleId;

                return (
                  <button
                    key={role.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedRoleId(role.id)}
                    className={cn(
                      'pressable flex items-center justify-center gap-1.5 rounded-xl border px-2 py-3 font-display text-[11px] font-bold tracking-normal cursor-pointer sm:px-3 sm:text-sm sm:tracking-wider',
                      isActive
                        ? activeTabClasses[role.accent]
                        : 'border-white/10 bg-void text-ink-muted hover:border-white/25 hover:text-white',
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
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge tone={labelTone[activeRole.accent]}>{activeRole.label}</Badge>
                    <span className="text-sm font-medium text-white/85">
                      {activeRole.summary}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-ink-muted">
                    <span className="font-semibold text-white">Objective: </span>
                    {activeRole.objective}
                  </p>

                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    <span className="font-semibold text-white">Private intel: </span>
                    {activeRole.privateIntel}
                  </p>

                  <div className="mt-5 border-t border-white/10 pt-4">
                    <span className="text-xs font-medium text-ink-dim">
                      Sample alibi submission
                    </span>
                    <p className="mt-1.5 font-display text-base font-medium text-white">
                      {activeRole.sampleAlibi}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
