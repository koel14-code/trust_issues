export const ROUTES = {
  HOME: '/',
  JOIN: '/join',
  ROOM_PATTERN: '/room/:roomCode',
  GAME_PATTERN: '/game/:roomCode',
  room: (roomCode: string) => `/room/${encodeURIComponent(roomCode.toUpperCase())}`,
  game: (roomCode: string) => `/game/${encodeURIComponent(roomCode.toUpperCase())}`,
} as const;

export const PREVIEW_ROOM_CODE = 'DEMO60';
