import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Plus, Users } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { Button, buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { BRAND } from '../constants/brand';
import { ROUTES } from '../constants/routes';
import { HeroInterrogationStage } from '../features/gameplay/HeroInterrogationStage';
import { HowToPlaySection } from '../features/gameplay/HowToPlaySection';
import { GamePreviewSection } from '../features/gameplay/GamePreviewSection';

export function LandingPage() {
  return (
    <PageShell>
      {({ openCreateRoomModal }) => (
        <>
          {/* Hero section */}
          <section className="relative overflow-hidden bg-void py-14 sm:py-20 lg:py-24">
            <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-5 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
              {/* Left editorial column */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
                className="lg:col-span-6"
              >
                <Badge tone="lime" className="font-display">
                  {BRAND.tagline}
                </Badge>

                <h1 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-[-0.04em] text-white sm:text-6xl lg:text-[4.25rem]">
                  {BRAND.name}
                </h1>

                <p className="mt-6 max-w-lg font-display text-2xl font-medium leading-[1.2] tracking-tight text-white/95 sm:text-[1.7rem]">
                  Your friends are suspicious.
                  <br />
                  Your alibi is questionable.
                  <br />
                  The clock is ticking.
                </p>

                <p className="mt-5 max-w-md text-base leading-relaxed text-ink-muted">
                  {BRAND.heroSupport}
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    size="lg"
                    onClick={openCreateRoomModal}
                    className="w-full sm:w-auto font-display tracking-wide"
                  >
                    <Plus className="h-4 w-4" />
                    CREATE ROOM
                  </Button>

                  <Link
                    to={ROUTES.JOIN}
                    className={buttonClassName({
                      variant: 'secondary',
                      size: 'lg',
                      className: 'w-full sm:w-auto font-display tracking-wide',
                    })}
                  >
                    <Users className="h-4 w-4" />
                    JOIN ROOM
                    <ArrowRight className="h-4 w-4 text-ink-muted" />
                  </Link>
                </div>

                <p className="mt-4 text-xs text-ink-dim">
                  Zero login planned · Temporary browser rooms · Frontend preview build
                </p>
              </motion.div>

              {/* Right interactive interrogation desk */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.23, 1, 0.32, 1] }}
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
