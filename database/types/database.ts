/**
 * Handwritten TypeScript mirror of `database/migrations/20261220000001_create_initial_schema.sql`.
 * Replace with `supabase gen types typescript` output once the Supabase project is linked.
 */

export type DbRoomStatus = 'waiting' | 'in-round' | 'finished' | 'expired';
export type DbGamePhase =
  | 'role-reveal'
  | 'incident-reveal'
  | 'alibi-submission'
  | 'investigation'
  | 'voting'
  | 'final-reveal';
export type DbRole = 'innocent' | 'detective' | 'culprit';
export type DbRoundStatus = 'in-round' | 'finished';
export type DbRoundOutcome = 'group-wins' | 'culprit-wins' | 'tie-culprit-escapes';

export interface IncidentRow {
  id: string;
  headline: string;
  context: string;
  location: string;
  detective_clue: string;
  is_active: boolean;
  created_at: string;
}

export interface RoomRow {
  id: string;
  code: string;
  status: DbRoomStatus;
  host_player_id: string | null;
  current_round_id: string | null;
  current_phase: DbGamePhase | null;
  round_started_at: string | null;
  phase_ends_at: string | null;
  round_number: number;
  created_at: string;
  last_activity_at: string;
  expires_at: string;
}

export interface RoomPlayerRow {
  id: string;
  room_id: string;
  display_name: string;
  is_host: boolean;
  is_connected: boolean;
  session_token_hash: string;
  joined_at: string;
  last_seen_at: string;
}

export interface RoundRow {
  id: string;
  room_id: string;
  incident_id: string;
  round_number: number;
  status: DbRoundStatus;
  started_at: string;
  ended_at: string | null;
  revealed_culprit_player_id: string | null;
  outcome: DbRoundOutcome | null;
  outcome_reason: string | null;
  result_summary: unknown;
}

export interface RoundParticipantRow {
  round_id: string;
  player_id: string;
  display_name: string;
}

export interface RoundRoleRow {
  id: string;
  round_id: string;
  player_id: string;
  role: DbRole;
  private_clue: string | null;
  assigned_at: string;
}

export interface RoundAlibiRow {
  id: string;
  round_id: string;
  player_id: string;
  body: string;
  submitted_at: string;
}

export interface RoundVoteRow {
  id: string;
  round_id: string;
  voter_id: string;
  target_player_id: string;
  submitted_at: string;
}
