/**
 * Service boundary for invoking backend Supabase Edge Functions over HTTPS.
 *
 * Architectural rule:
 * - UI components must call typed service methods here instead of querying database tables directly.
 * - Secret roles, vote tallying, and authoritative phase transitions live strictly in `backend/functions/`.
 *
 * No live Edge Function endpoints are implemented yet.
 */
export const PLANNED_BACKEND_FUNCTIONS = {
  CREATE_ROOM: 'create-room',
  JOIN_ROOM: 'join-room',
  START_GAME: 'start-game',
  SUBMIT_ALIBI: 'submit-alibi',
  SUBMIT_VOTE: 'submit-vote',
  REVEAL_RESULTS: 'reveal-results',
} as const;

export type PlannedBackendFunctionName =
  (typeof PLANNED_BACKEND_FUNCTIONS)[keyof typeof PLANNED_BACKEND_FUNCTIONS];
