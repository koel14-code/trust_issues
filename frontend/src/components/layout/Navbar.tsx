import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { Button } from '../ui/Button';
import { ROUTES } from '../../constants/routes';

interface NavbarProps {
  onCreateRoom: () => void;
}

export function Navbar({ onCreateRoom }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === ROUTES.HOME;

  const howToPlayHref = isHome ? '#how-to-play' : `${ROUTES.HOME}#how-to-play`;
  const aboutHref = isHome ? '#about' : `${ROUTES.HOME}#about`;

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-void/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
        <Link
          to={ROUTES.HOME}
          onClick={closeMenu}
          className="rounded-lg py-1 focus-visible:outline-2 focus-visible:outline-lime-neon"
          aria-label="TRUST ISSUES Home"
        >
          <BrandMark />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
          <a
            href={howToPlayHref}
            className="text-sm font-medium text-ink-muted transition-colors hover:text-white"
          >
            How to Play
          </a>
          <a
            href={aboutHref}
            className="text-sm font-medium text-ink-muted transition-colors hover:text-white"
          >
            About
          </a>
          <Button size="sm" onClick={onCreateRoom}>
            Create Room
          </Button>
        </nav>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          className="pressable inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 text-white md:hidden cursor-pointer"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-white/8 bg-void px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
            <a
              href={howToPlayHref}
              onClick={closeMenu}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-white/5 hover:text-white"
            >
              How to Play
            </a>
            <a
              href={aboutHref}
              onClick={closeMenu}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-white/5 hover:text-white"
            >
              About
            </a>
            <Button
              size="md"
              className="mt-1 w-full"
              onClick={() => {
                closeMenu();
                onCreateRoom();
              }}
            >
              Create Room
            </Button>
          </nav>
        </div>
      )}
    </header>
  );
}
