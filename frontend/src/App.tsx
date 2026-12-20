import { lazy, Suspense } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ROUTES } from './constants/routes';
import { AnimatedPage } from './components/common/AnimatedPage';
import { ScrollToTop } from './components/common/ScrollToTop';
import { ToastProvider } from './components/ui/Toast';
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
      className="flex min-h-[100svh] items-center justify-center bg-void text-ink-muted"
    >
      <span className="font-display text-sm tracking-wider uppercase">
        Loading arena...
      </span>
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
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <AnimatedRoutes />
        </BrowserRouter>
      </ToastProvider>
    </MotionConfig>
  );
}

export default App;
