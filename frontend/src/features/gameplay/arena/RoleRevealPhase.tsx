import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, Fingerprint, ShieldAlert } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { InkBrushWipe } from '../../../components/motion/InkBrushWipe';
import { GlitchText } from '../../../components/motion/GlitchText';
import type { PrivateRoleView } from '../../../services/mockGameService';
import type { RoleId } from '../../../types/game';
import { EASE_OUT_EXPO } from '../../../lib/motion';
import { cn } from '../../../lib/cn';

interface RoleRevealPhaseProps {
  playerName: string;
  privateView: PrivateRoleView;
}

const roleMeta: Record<
  RoleId,
  {
    label: string;
    tone: 'lime' | 'purple' | 'red';
    border: string;
    topRule: string;
    glow: string;
    titleClass: string;
    tagline: string;
    objective: string;
    icon: React.ReactNode;
  }
> = {
  innocent: {
    label: 'INNOCENT',
    tone: 'lime',
    border: 'border-lime-neon/45',
    topRule: 'border-t-lime-neon',
    glow: 'radial-gradient(circle at 50% 30%, rgba(200, 255, 0, 0.14), transparent 64%)',
    titleClass: 'text-lime-neon',
    tagline: 'Zero guilt. Full paranoia.',
    objective: 'Read every alibi carefully, compare stories, and vote out the culprit.',
    icon: <ShieldAlert className="h-9 w-9 text-lime-neon" aria-hidden="true" />,
  },
  detective: {
    label: 'DETECTIVE',
    tone: 'purple',
    border: 'border-purple-electric/50',
    topRule: 'border-t-purple-electric',
    glow: 'radial-gradient(circle at 50% 30%, rgba(155, 92, 255, 0.2), transparent 64%)',
    titleClass: 'text-purple-soft',
    tagline: 'One extra clue. Massive pressure.',
    objective:
      'Use your private clue during Investigation to steer innocents toward the real culprit. Earn a +50 bonus if caught.',
    icon: <Eye className="h-9 w-9 text-purple-soft" aria-hidden="true" />,
  },
  culprit: {
    label: 'CULPRIT',
    tone: 'red',
    border: 'border-red-alert/60',
    topRule: 'border-t-red-alert',
    glow: 'radial-gradient(circle at 50% 30%, rgba(232, 35, 60, 0.24), transparent 64%)',
    titleClass: 'text-red-soft',
    tagline: 'Guilty. Outnumbered. Improvising.',
    objective:
      'Write a believable alibi, deflect suspicion, and survive the vote without getting exposed.',
    icon: <Fingerprint className="h-9 w-9 text-red-alert" aria-hidden="true" />,
  },
};

export function RoleRevealPhase({ playerName, privateView }: RoleRevealPhaseProps) {
  const [hidden, setHidden] = useState(false);
  const meta = roleMeta[privateView.role];

  return (
    <div className="mx-auto max-w-xl py-1 sm:py-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <span className="truncate text-xs font-medium text-ink-muted">
          Confidential briefing for <strong className="text-ink">{playerName}</strong>
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setHidden((prev) => !prev)}
          className="shrink-0 border-white/14"
        >
          {hidden ? (
            <>
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              Show Role
            </>
          ) : (
            <>
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              Hide Role
            </>
          )}
        </Button>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95, rotateX: -10 }}
        animate={{ opacity: 1, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
        style={{ perspective: 1000 }}
        className={cn(
          'relative overflow-hidden rounded-[4px] border border-t-2 bg-surface p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.8)] sm:p-10',
          hidden ? 'border-white/15 border-t-white/25' : cn(meta.border, meta.topRule),
        )}
      >
        {!hidden && (
          <>
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: meta.glow }}
              aria-hidden="true"
            />
            <InkBrushWipe
              triggerKey={`role-${privateView.playerId}-${privateView.role}`}
              tone={meta.tone}
            />
          </>
        )}

        <div className="relative z-10">
          {hidden ? (
            <div className="py-10">
              <EyeOff className="mx-auto h-10 w-10 text-ink-dim" aria-hidden="true" />
              <h2 className="mt-4 font-noir text-4xl font-bold tracking-[0.04em] text-ink uppercase">
                Role Redacted
              </h2>
              <p className="mt-2 text-sm text-ink-muted">
                Tap &ldquo;Show Role&rdquo; when nobody is looking over your shoulder.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <span className="font-display text-[11px] font-bold tracking-[0.16em] text-ink-dim tabular-nums">
                  [ 01 / 06 ]
                </span>
                <Badge tone={meta.tone}>Secret Assignment</Badge>
              </div>

              <div className="mx-auto mt-6 flex h-18 w-18 items-center justify-center rounded-[4px] border border-white/14 bg-void">
                {meta.icon}
              </div>

              <h2
                className={cn(
                  'mt-5 font-noir text-[clamp(3.25rem,14vw,4.75rem)] font-extrabold leading-[0.9] tracking-[0.04em] uppercase',
                  meta.titleClass,
                )}
              >
                <GlitchText
                  text={meta.label}
                  triggerKey={`${privateView.playerId}-${privateView.role}`}
                />
              </h2>

              <p className="mt-2 font-display text-base font-semibold text-ink">
                {meta.tagline}
              </p>

              <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
                {meta.objective}
              </p>

              {privateView.role === 'detective' && (
                <p className="mt-5 border-l-2 border-purple-electric bg-purple-electric/10 px-4 py-2.5 text-left text-xs text-purple-bright">
                  Your private clue unlocks during the Investigation phase.
                </p>
              )}
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
