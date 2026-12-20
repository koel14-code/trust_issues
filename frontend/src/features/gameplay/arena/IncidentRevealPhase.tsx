import { motion } from 'framer-motion';
import { AlertOctagon, Clock, MapPin } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { InkBrushWipe } from '../../../components/motion/InkBrushWipe';
import { GlitchText } from '../../../components/motion/GlitchText';
import type { PublicGameSnapshot } from '../../../services/mockGameService';
import { EASE_OUT_EXPO } from '../../../lib/motion';

interface IncidentRevealPhaseProps {
  incident: PublicGameSnapshot['incident'];
}

export function IncidentRevealPhase({ incident }: IncidentRevealPhaseProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.36, ease: EASE_OUT_EXPO }}
      className="relative mx-auto max-w-3xl overflow-hidden rounded-[4px] border border-red-alert/55 bg-surface shadow-[0_24px_80px_rgba(0,0,0,0.8)]"
    >
      {/* Top classified crimson hazard strip */}
      <div className="noir-hazard h-2.5 w-full border-b border-red-alert/40" aria-hidden="true" />

      <div className="relative p-6 sm:p-10">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 50% at 50% 0%, rgba(232, 35, 60, 0.18), transparent 68%)',
          }}
          aria-hidden="true"
        />
        <InkBrushWipe triggerKey={`incident-${incident.id}`} tone="red" />

        {/* Corner registration brackets */}
        <span
          className="pointer-events-none absolute left-3 top-3 h-4 w-4 border-l-2 border-t-2 border-red-alert"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-red-alert"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-[11px] font-bold tracking-[0.16em] text-ink-dim tabular-nums">
                [ 02 / 06 ]
              </span>
              <Badge tone="red">
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                <GlitchText text="Breaking Incident" triggerKey={incident.id} />
              </Badge>
            </div>
            <span className="font-display text-xs font-bold tracking-[0.16em] text-ink-dim">
              {incident.caseNumber}
            </span>
          </div>

          <h2 className="mt-6 font-noir text-[clamp(2.25rem,8vw,3.75rem)] font-extrabold leading-[0.98] tracking-[0.01em] text-ink uppercase">
            &ldquo;{incident.headline}&rdquo;
          </h2>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-muted">
            {incident.context}
          </p>

          <div className="mt-7 flex flex-wrap gap-5 border-t border-white/10 pt-5 text-xs">
            <div className="flex items-center gap-2 text-ink-muted">
              <MapPin className="h-4 w-4 shrink-0 text-red-soft" aria-hidden="true" />
              <span>
                <strong className="text-ink">Location:</strong> {incident.location}
              </span>
            </div>
            <div className="flex items-center gap-2 text-ink-muted">
              <Clock className="h-4 w-4 shrink-0 text-lime-neon" aria-hidden="true" />
              <span className="tabular-nums">
                <strong className="text-ink">Reported:</strong> {incident.timestamp}
              </span>
            </div>
          </div>

          <p className="mt-5 font-display text-xs font-semibold tracking-[0.06em] text-red-soft uppercase">
            Prepare your alibi — submission opens at zero.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
