import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { GlitchText } from '../components/motion/GlitchText';
import { Button, buttonClassName } from '../components/ui/Button';
import { SuspectEmblem } from '../features/gameplay/SuspectEmblem';
import { CreateRoomPreviewModal } from '../features/lobby/CreateRoomPreviewModal';
import { ROUTES } from '../constants/routes';
import { EASE_OUT_EXPO } from '../lib/motion';

export function LandingPage() {
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-void text-ink">
      {/* Layered dark-noir atmospheric backdrop (grain, crimson cone, drifting hairline grid, vignette) */}
      <NoirAtmosphere intensity="hero" showGrid showScanline />

      {/* Subtle architectural viewport corner ticks */}
      <span
        aria-hidden="true"
        className="pointer-events-none fixed left-4 top-4 z-10 h-5 w-5 border-l border-t border-white/20 sm:left-7 sm:top-7 sm:h-7 sm:w-7"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed right-4 top-4 z-10 h-5 w-5 border-r border-t border-red-alert/45 sm:right-7 sm:top-7 sm:h-7 sm:w-7"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-4 left-4 z-10 h-5 w-5 border-b border-l border-red-alert/45 sm:bottom-7 sm:left-7 sm:h-7 sm:w-7"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none fixed bottom-4 right-4 z-10 h-5 w-5 border-b border-r border-white/20 sm:bottom-7 sm:right-7 sm:h-7 sm:w-7"
      />

      {/* Dominant central masked-suspect silhouette with calm atmospheric drift */}
      <motion.div
        aria-hidden="true"
        initial={shouldReduceMotion ? { opacity: 0.22 } : { opacity: 0, scale: 0.96 }}
        animate={
          shouldReduceMotion
            ? { opacity: 0.22 }
            : {
                opacity: 0.26,
                scale: [1, 1.028, 1],
                y: [0, -6, 0],
              }
        }
        transition={
          shouldReduceMotion
            ? { duration: 0.2 }
            : {
                opacity: { duration: 0.9, ease: EASE_OUT_EXPO },
                scale: { duration: 11, repeat: Infinity, ease: 'easeInOut' },
                y: { duration: 11, repeat: Infinity, ease: 'easeInOut' },
              }
        }
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2"
      >
        <SuspectEmblem className="h-[320px] w-[320px] sm:h-[460px] sm:w-[460px] lg:h-[580px] lg:w-[580px]" />
      </motion.div>

      {/* Main full-viewport title composition — zero scroll required */}
      <main
        id="main-content"
        className="relative z-20 flex flex-1 flex-col items-center justify-center px-5 py-10 text-center sm:px-8"
      >
        <div className="flex w-full max-w-4xl flex-col items-center">
          {/* Oversized centered title centerpiece */}
          <h1 className="flex flex-col items-center font-noir font-extrabold uppercase leading-[0.84] tracking-[-0.015em] select-none">
            <motion.span
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
              className="block text-[clamp(4.4rem,22vw,11.5rem)] text-ink drop-shadow-[0_14px_40px_rgba(0,0,0,0.75)]"
            >
              TRUST
            </motion.span>
            <motion.span
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.46, delay: 0.08, ease: EASE_OUT_EXPO }}
              className="block text-[clamp(4.4rem,22vw,11.5rem)] text-red-alert drop-shadow-[0_0_48px_rgba(232,35,60,0.38)]"
            >
              <GlitchText text="ISSUES" triggerKey="hero-issues" />
            </motion.span>
          </h1>

          {/* Razor crimson divider line */}
          <motion.span
            aria-hidden="true"
            initial={shouldReduceMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.48, delay: 0.16, ease: EASE_OUT_EXPO }}
            className="mt-6 h-[2px] w-20 bg-gradient-to-r from-transparent via-red-alert to-transparent sm:mt-8 sm:w-28"
          />

          {/* Tagline */}
          <motion.p
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.2, ease: EASE_OUT_EXPO }}
            className="mt-5 max-w-[34ch] font-display text-xs font-semibold tracking-[0.22em] text-ink-muted uppercase sm:mt-6 sm:max-w-none sm:text-sm sm:tracking-[0.26em]"
          >
            Your enemy is closer than you think.
          </motion.p>

          {/* Primary actions — interactive immediately with zero blocking */}
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: 0.24, ease: EASE_OUT_EXPO }}
            className="mt-9 flex w-full max-w-xs flex-col gap-3 sm:mt-11 sm:max-w-none sm:w-auto sm:flex-row sm:items-center sm:gap-4"
          >
            <Button
              size="lg"
              onClick={() => setCreateModalOpen(true)}
              className="group h-13 w-full px-8 font-display text-sm font-bold tracking-[0.14em] uppercase sm:w-52"
            >
              <Plus
                className="h-4 w-4 transition-transform duration-150 group-hover:rotate-90"
                aria-hidden="true"
              />
              Create Room
            </Button>

            <Link
              to={ROUTES.JOIN}
              className={buttonClassName({
                variant: 'secondary',
                size: 'lg',
                className:
                  'group h-13 w-full px-8 font-display text-sm font-bold tracking-[0.14em] uppercase hover:border-lime-neon/65 hover:text-lime-neon sm:w-52',
              })}
            >
              Join Room
              <ArrowRight
                className="h-4 w-4 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-lime-neon"
                aria-hidden="true"
              />
            </Link>
          </motion.div>
        </div>
      </main>

      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
      />
    </div>
  );
}
