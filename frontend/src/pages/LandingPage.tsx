import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Plus, Users } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { BRAND } from '../constants/brand';
import { ROUTES } from '../constants/routes';
import { HeroInterrogationStage } from '../features/gameplay/HeroInterrogationStage';
import { HowToPlaySection } from '../features/gameplay/HowToPlaySection';
import { GamePreviewSection } from '../features/gameplay/GamePreviewSection';
import { SuspectEmblem } from '../features/gameplay/SuspectEmblem';
import { fadeScaleVariants, staggerContainer, staggerItem } from '../lib/motion';

export function LandingPage() {
  return (
    <PageShell>
      {({ openCreateRoomModal }) => (
        <>
          {/* Hero section with subtle GPU-friendly ambient grid drift */}
          <section className="relative overflow-hidden bg-void py-12 sm:py-16 lg:py-22">
            <div
              className="pointer-events-none absolute -inset-12 stage-grid opacity-55 ambient-grid-drift"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 60% 55% at 75% 45%, rgba(155, 92, 255, 0.14), transparent 70%), radial-gradient(ellipse 40% 35% at 15% 20%, rgba(200, 255, 0, 0.06), transparent 70%)',
              }}
              aria-hidden="true"
            />

            {/* Dominant central masked-suspect dossier emblem (subtle atmospheric backdrop) */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.14] lg:left-[48%] lg:opacity-[0.18]"
              aria-hidden="true"
            >
              <SuspectEmblem className="h-[340px] w-[340px] sm:h-[460px] sm:w-[460px] lg:h-[520px] lg:w-[520px]" />
            </div>

            <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
              {/* Left editorial column */}
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="lg:col-span-6"
              >
                <motion.div variants={staggerItem} className="flex items-center gap-2.5">
                  <span
                    className="h-2 w-2 rounded-full bg-lime-neon reticle-pulse"
                    aria-hidden="true"
                  />
                  <span className="font-display text-xs font-bold tracking-[0.18em] text-lime-neon uppercase">
                    {BRAND.name}
                  </span>
                  <span className="h-px w-6 bg-white/20" aria-hidden="true" />
                  <span className="text-xs font-medium text-ink-muted">
                    {BRAND.tagline}
                  </span>
                </motion.div>

                <motion.h1
                  variants={staggerItem}
                  className="mt-6 font-display text-4xl font-bold leading-[0.98] tracking-[-0.035em] text-ink sm:text-5xl lg:text-[3.45rem]"
                >
                  YOUR FRIENDS ARE SUSPICIOUS.
                  <br />
                  <span className="text-lime-neon">YOUR ALIBI</span> IS QUESTIONABLE.
                </motion.h1>

                <motion.p
                  variants={staggerItem}
                  className="mt-5 max-w-md text-base leading-relaxed text-ink-muted sm:text-lg"
                >
                  {BRAND.heroSupport}
                </motion.p>

                <motion.div
                  variants={staggerItem}
                  className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                >
                  <Button
                    size="lg"
                    onClick={openCreateRoomModal}
                    className="group w-full sm:w-auto font-display tracking-wide"
                  >
                    <Plus
                      className="h-4 w-4 transition-transform duration-150 group-hover:rotate-90"
                      aria-hidden="true"
                    />
                    CREATE ROOM
                  </Button>

                  <Link
                    to={ROUTES.JOIN}
                    className={buttonClassName({
                      variant: 'secondary',
                      size: 'lg',
                      className: 'group w-full sm:w-auto font-display tracking-wide',
                    })}
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    JOIN ROOM
                    <ArrowRight
                      className="h-4 w-4 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
                      aria-hidden="true"
                    />
                  </Link>
                </motion.div>

                <motion.p
                  variants={staggerItem}
                  className="mt-5 flex flex-wrap items-center gap-2 text-xs text-ink-dim"
                >
                  <span className="rounded border border-white/12 bg-void/80 px-2 py-0.5 font-display font-bold tracking-[0.12em] text-lime-neon tabular-nums">
                    [ 60S · 06 PHASES ]
                  </span>
                  <span>Zero login planned — temporary rooms in your browser.</span>
                </motion.p>
              </motion.div>

              {/* Right interactive interrogation desk */}
              <motion.div
                variants={fadeScaleVariants}
                initial="hidden"
                animate="visible"
                className="lg:col-span-6"
              >
                <HeroInterrogationStage />
              </motion.div>
            </div>
          </section>

          <HowToPlaySection />
          <GamePreviewSection />
        </>
      )}
    </PageShell>
  );
}
