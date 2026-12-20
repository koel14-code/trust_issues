import { lazy, Suspense } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AnimatedPage } from './components/common/AnimatedPage';
import { ScrollToTop } from './components/common/ScrollToTop';
import { NoirAtmosphere } from './components/common/NoirAtmosphere';
import { AudioProvider } from './components/common/AudioProvider';
import { ToastProvider } from './components/ui/Toast';
import { ROUTES } from './constants/routes';
import { LandingPage } from './pages/LandingPage';

// Route-level code splitting keeps the initial landing bundle lean.
const JoinRoomPage = lazy(() =>
  import('./pages/JoinRoomPage').then((m) => ({ default: m.JoinRoomPage })),
);
const RoomLobbyPage = lazy(() =>
  import('./pages/RoomLobbyPage').then((m) => ({ default: m.RoomLobbyPage })),
);
const GamePage = lazy(() =>
  import('./pages/GamePage').then((m) => ({ default: m.GamePage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden bg-void px-6 text-center"
    >
      <NoirAtmosphere intensity="subtle" />
      <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-4">
        <span className="font-noir text-3xl font-bold tracking-[0.08em] text-ink uppercase">
          Opening Case File
        </span>
        <div className="h-[2px] w-full overflow-hidden bg-white/12">
          <div className="noir-scan-bar h-full w-1/3 bg-red-alert" />
        </div>
        <span className="font-display text-[11px] font-semibold tracking-[0.14em] text-ink-dim uppercase">
          Preparing arena...
        </span>
      </div>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route
            path={ROUTES.HOME}
            element={
              <AnimatedPage>
                <LandingPage />
              </AnimatedPage>
            }
          />
          <Route
            path={ROUTES.JOIN}
            element={
              <AnimatedPage>
                <JoinRoomPage />
              </AnimatedPage>
            }
          />
          <Route
            path={ROUTES.ROOM_PATTERN}
            element={
              <AnimatedPage>
                <RoomLobbyPage />
              </AnimatedPage>
            }
          />
          <Route
            path={ROUTES.GAME_PATTERN}
            element={
              <AnimatedPage>
                <GamePage />
              </AnimatedPage>
            }
          />
          <Route
            path="*"
            element={
              <AnimatedPage>
                <NotFoundPage />
              </AnimatedPage>
            }
          />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AudioProvider>
          <ToastProvider>
            <BrowserRouter>
              <ScrollToTop />
              <AnimatedRoutes />
            </BrowserRouter>
          </ToastProvider>
        </AudioProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}

export default App;
