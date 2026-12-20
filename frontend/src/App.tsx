import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ROUTES } from './constants/routes';
import { LandingPage } from './pages/LandingPage';
import { JoinRoomPage } from './pages/JoinRoomPage';
import { RoomLobbyPage } from './pages/RoomLobbyPage';
import { GamePage } from './pages/GamePage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path={ROUTES.HOME} element={<LandingPage />} />
          <Route path={ROUTES.JOIN} element={<JoinRoomPage />} />
          <Route path={ROUTES.ROOM_PATTERN} element={<RoomLobbyPage />} />
          <Route path={ROUTES.GAME_PATTERN} element={<GamePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
