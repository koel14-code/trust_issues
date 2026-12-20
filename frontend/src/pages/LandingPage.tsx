import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { useAudio } from '../components/common/AudioProvider';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { SoundToggle } from '../components/common/SoundToggle';
import { GlitchText } from '../components/motion/GlitchText';
import { Button, buttonClassName } from '../components/ui/Button';
import { SuspectEmblem } from '../features/gameplay/SuspectEmblem';
import { CreateRoomPreviewModal } from '../features/lobby/CreateRoomPreviewModal';
import { ROUTES } from '../constants/routes';
import { EASE_OUT_EXPO } from '../lib/motion';
import { cn } from '../lib/cn';

const EXIT_TRANSITION_MS = 280;
const PAUSE_AFTER_MODAL_MS = 420;

export function LandingPage() {
  const navigate = useNavigate();
  const { play, playOnce, clearKey, setAmbience } = useAudio();
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [atmospherePaused, setAtmospherePaused] = useState(false);
  const [leavingToJoin, setLeavingToJoin] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  const pauseTimerRef = useRef<number | null>(null);
  const joinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setAmbience('landing');
    return () => {
      if (pauseTimerRef.current !== null) window.clearTimeout(pauseTimerRef.current);
      if (joinTimerRef.current !== null) window.clearTimeout(joinTimerRef.current);
    };
  }, [setAmbience]);

  const isTransitioningOut = createModalOpen || leavingToJoin;

  const handleOpenCreate = () => {
    if (leavingToJoin) return;
    playOnce('scene:create-open', 'classified-open');
    setCreateModalOpen(true);
    if (pauseTimerRef.current !== null) window.clearTimeout(pauseTimerRef.current);
    pauseTimerRef.current = window.setTimeout(
      () => setAtmospherePaused(true),
      shouldReduceMotion ? 0 : PAUSE_AFTER_MODAL_MS,
    );
  };

  const handleCloseCreate = () => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    clearKey('scene:create-open');
    setAtmospherePaused(false);
    setCreateModalOpen(false);
  };

  const handleJoinClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    // Preserve native link behavior for modified clicks (new tab, middle click, etc.).
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    playOnce('scene:join-scan', 'radio-scan');
    if (shouldReduceMotion) return;

    event.preventDefault();
    if (leavingToJoin) return;

    setLeavingToJoin(true);
    if (joinTimerRef.current !== null) window.clearTimeout(joinTimerRef.current);
    joinTimerRef.current = window.setTimeout(() => {
      navigate(ROUTES.JOIN);
    }, EXIT_TRANSITION_MS);
  };

  return (
    <div className="relative flex min-h-[100svh] flex-col overflow-hidden bg-void text-ink">
      {/* Layered dark-noir atmospheric backdrop — loops continuously, smoothly fades out on action */}
      <div className="fixed right-[calc(1.25rem+env(safe-area-inset-right))] top-[calc(1.25rem+env(safe-area-inset-top))] z-30 sm:right-7 sm:top-7">
        <SoundToggle />
      </div>

      <motion.div
        aria-hidden="true"
        animate={{
          opacity: isTransitioningOut ? 0 : 1,
          scale: isTransitioningOut && !shouldReduceMotion ? 1.03 : 1,
        }}
        transition={{
          duration: shouldReduceMotion ? 0.12 : isTransitioningOut ? 0.34 : 0.42,
          ease: EASE_OUT_EXPO,
        }}
        className="pointer-events-none absolute inset-0"
      >
        <NoirAtmosphere
          intensity="hero"
          showGrid
          showScanline
          paused={atmospherePaused}
        />
      </motion.div>

      {/* Subtle architectural viewport corner ticks — staggered calm breathing */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none transition-opacity duration-300',
          isTransitioningOut ? 'opacity-0' : 'opacity-100',
          atmospherePaused && 'atmosphere-paused',
        )}
      >
        <span
          className="hero-tick-breathe pointer-events-none fixed left-[calc(1rem+env(safe-area-inset-left))] top-[calc(1rem+env(safe-area-inset-top))] z-10 h-5 w-5 border-l border-t border-white/20 sm:left-7 sm:top-7 sm:h-7 sm:w-7"
          style={{ animationDuration: '8.2s', animationDelay: '0s' }}
        />
        <span
          className="hero-tick-breathe pointer-events-none fixed right-[calc(1rem+env(safe-area-inset-right))] top-[calc(1rem+env(safe-area-inset-top))] z-10 h-5 w-5 border-r border-t border-red-alert/45 sm:right-7 sm:top-7 sm:h-7 sm:w-7"
          style={{ animationDuration: '9.8s', animationDelay: '-2.6s' }}
        />
        <span
          className="hero-tick-breathe pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-[calc(1rem+env(safe-area-inset-left))] z-10 h-5 w-5 border-b border-l border-red-alert/45 sm:bottom-7 sm:left-7 sm:h-7 sm:w-7"
          style={{ animationDuration: '11.4s', animationDelay: '-5.1s' }}
        />
        <span
          className="hero-tick-breathe pointer-events-none fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-10 h-5 w-5 border-b border-r border-white/20 sm:bottom-7 sm:right-7 sm:h-7 sm:w-7"
          style={{ animationDuration: '8.9s', animationDelay: '-3.7s' }}
        />
      </div>

      {/* Dominant central masked-suspect silhouette — kept stationary so only the yellow lenses pulse */}
      <motion.div
        aria-hidden="true"
        initial={shouldReduceMotion ? { opacity: 0.7 } : { opacity: 0 }}
        animate={{ opacity: 0.72 }}
        transition={{ duration: shouldReduceMotion ? 0.2 : 0.7, ease: EASE_OUT_EXPO }}
        className="pointer-events-none fixed left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2"
      >
        <SuspectEmblem className="h-[320px] w-[320px] sm:h-[460px] sm:w-[460px] lg:h-[580px] lg:w-[580px]" />
      </motion.div>

      {/* Main full-viewport title composition — zero scroll required */}
      <motion.main
        id="main-content"
        animate={{
          opacity: isTransitioningOut ? 0 : 1,
          y: isTransitioningOut && !shouldReduceMotion ? -10 : 0,
        }}
        transition={{
          duration: shouldReduceMotion ? 0.12 : isTransitioningOut ? 0.26 : 0.34,
          ease: EASE_OUT_EXPO,
        }}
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

          {/* Razor crimson divider line — subtly breathes continuously after reveal */}
          <motion.span
            aria-hidden="true"
            initial={shouldReduceMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.48, delay: 0.16, ease: EASE_OUT_EXPO }}
            className="mt-6 block h-[2px] w-20 sm:mt-8 sm:w-28"
          >
            <span
              className={cn(
                'hero-rule-breathe block h-full w-full bg-gradient-to-r from-transparent via-red-alert to-transparent',
                atmospherePaused && 'atmosphere-paused',
              )}
            />
          </motion.span>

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
              onClick={handleOpenCreate}
              onPointerEnter={() => play('ui-hover')}
              onFocus={() => play('ui-hover')}
              disabled={leavingToJoin}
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
              onClick={handleJoinClick}
              onPointerEnter={() => play('ui-hover')}
              onFocus={() => play('ui-hover')}
              aria-disabled={leavingToJoin || undefined}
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
      </motion.main>

      <CreateRoomPreviewModal
        open={createModalOpen}
        onClose={handleCloseCreate}
      />
    </div>
  );
}
