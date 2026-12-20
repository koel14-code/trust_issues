import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Eye, Lock } from 'lucide-react';
import { EASE_OUT_EXPO } from '../../../lib/motion';
import { cn } from '../../../lib/cn';

interface DetectiveClueDrawerProps {
  /** Strictly pass `privateView.privateClue` only for the Detective role. */
  clue: string | null;
}

/**
 * Calm, compact collapsible dossier drawer visible ONLY to the Detective role.
 * Keeps the Investigation board uncluttered while preserving quick clue access.
 */
export function DetectiveClueDrawer({ clue }: DetectiveClueDrawerProps) {
  const [open, setOpen] = useState(true);

  if (!clue) return null;

  return (
    <div className="relative z-10 mt-5 overflow-hidden rounded-xl border border-purple-electric/45 bg-void">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="pressable flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-purple-electric/8"
      >
        <span className="flex items-center gap-2 font-display text-xs font-bold tracking-[0.12em] text-purple-soft uppercase">
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          Detective Private Clue
          <span className="hidden items-center gap-1 rounded border border-purple-electric/35 px-1.5 py-0.5 text-[10px] font-semibold tracking-normal text-purple-bright normal-case sm:inline-flex">
            <Lock className="h-2.5 w-2.5" aria-hidden="true" />
            Only you
          </span>
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-purple-soft transition-transform duration-200',
            open && 'rotate-180',
          )}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
            className="overflow-hidden border-t border-purple-electric/25"
          >
            <p className="px-4 py-3.5 font-display text-sm font-medium leading-relaxed text-ink">
              {clue}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
