import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Button, buttonClassName } from '../ui/Button';
import { ROUTES } from '../../constants/routes';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { cn } from '../../lib/cn';

interface NavbarProps {
  onCreateRoom: () => void;
}

export function Navbar({ onCreateRoom }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const drawerId = useId();
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const isHome = location.pathname === ROUTES.HOME;
  const isJoin = location.pathname === ROUTES.JOIN;

  const howToPlayHref = isHome ? '#how-to-play' : `${ROUTES.HOME}#how-to-play`;
  const aboutHref = isHome ? '#about' : `${ROUTES.HOME}#about`;

  const closeMenu = (restoreFocus = false) => {
    setMenuOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => toggleButtonRef.current?.focus());
    }
  };

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-void/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          onClick={() => closeMenu()}
          className="rounded-[3px] py-1 focus-visible:outline-2 focus-visible:outline-lime-neon"
          aria-label="TRUST ISSUES Home"
        >
          <BrandMark />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          <Link
            to={howToPlayHref}
            className="font-display text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            How to Play
          </Link>
          <Link
            to={aboutHref}
            className="font-display text-xs font-semibold tracking-[0.1em] text-ink-muted uppercase transition-colors hover:text-ink"
          >
            Case File
          </Link>
          <Link
            to={ROUTES.JOIN}
            className={cn(
              'font-display text-xs font-semibold tracking-[0.1em] uppercase transition-colors hover:text-ink',
              isJoin ? 'text-red-soft' : 'text-ink-muted',
            )}
            aria-current={isJoin ? 'page' : undefined}
          >
            Join Room
          </Link>
          <Button size="sm" onClick={onCreateRoom} className="font-display text-xs tracking-[0.08em] uppercase">
            Create Room
          </Button>
        </nav>

        {/* Mobile menu button */}
        <button
          ref={toggleButtonRef}
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls={drawerId}
          className="pressable inline-flex h-11 w-11 items-center justify-center rounded-[4px] border border-white/15 text-ink hover:border-red-alert/60 md:hidden cursor-pointer"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Animated mobile drawer + backdrop */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
              onClick={() => closeMenu(true)}
              aria-hidden="true"
              className="fixed inset-x-0 top-16 bottom-0 z-30 bg-black/80 backdrop-blur-xs md:hidden"
            />

            <motion.div
              id={drawerId}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT_EXPO }}
              className="absolute inset-x-0 top-full z-40 border-b border-red-alert/40 bg-void-soft px-4 pb-6 pt-4 shadow-2xl md:hidden"
            >
              <nav className="flex flex-col divide-y divide-white/8" aria-label="Mobile navigation">
                <Link
                  to={howToPlayHref}
                  onClick={() => closeMenu()}
                  className="py-3.5 font-display text-sm font-semibold tracking-[0.08em] text-ink-muted uppercase transition-colors hover:text-ink"
                >
                  How to Play
                </Link>
                <Link
                  to={aboutHref}
                  onClick={() => closeMenu()}
                  className="py-3.5 font-display text-sm font-semibold tracking-[0.08em] text-ink-muted uppercase transition-colors hover:text-ink"
                >
                  Case File
                </Link>
              </nav>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <Button
                  size="lg"
                  className="w-full font-display text-sm tracking-[0.08em] uppercase"
                  onClick={() => {
                    closeMenu();
                    onCreateRoom();
                  }}
                >
                  Create Room
                </Button>
                <Link
                  to={ROUTES.JOIN}
                  onClick={() => closeMenu()}
                  className={buttonClassName({
                    variant: 'secondary',
                    size: 'lg',
                    className: 'w-full font-display text-sm tracking-[0.08em] uppercase',
                  })}
                >
                  Join Room
                </Link>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
