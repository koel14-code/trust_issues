/**
 * Service boundary declaring backend Supabase Edge Function endpoints.
 * UI components call typed helpers in `gameApiService.ts` instead of querying DB tables.
 */
export const BACKEND_FUNCTIONS = {
  CREATE_ROOM: 'create-room',
  JOIN_ROOM: 'join-room',
  ROOM_ACTION: 'room-action',
  START_GAME: 'start-game',
  SUBMIT_ALIBI: 'submit-alibi',
  SUBMIT_VOTE: 'submit-vote',
  REVEAL_RESULTS: 'reveal-results',
} as const;

export type BackendFunctionName =
  (typeof BACKEND_FUNCTIONS)[keyof typeof BACKEND_FUNCTIONS];
