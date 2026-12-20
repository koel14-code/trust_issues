/**
 * Database TypeScript definitions mirroring `database/migrations/20261220120000_create_initial_schema.sql`.
 *
 * NOTE: Replace/regenerate with the Supabase CLI once linked to a live project:
 *   supabase gen types typescript --linked > database/types/database.types.ts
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
export type DbWinningTeam = 'innocents' | 'culprit';

export interface DbIncidentRow {
  id: string;
  slug: string;
  case_number: string;
  headline: string;
  context: string;
  location: string;
  reported_at_label: string;
  detective_clue: string;
  is_active: boolean;
  created_at: string;
}

export interface DbRoomRow {
  id: string;
  code: string;
  mode: string;
  status: DbRoomStatus;
  host_player_id: string | null;
  max_players: number;
  created_at: string;
  expires_at: string;
}

export interface DbRoomPlayerRow {
  id: string;
  room_id: string;
  display_name: string;
  is_host: boolean;
  is_ready: boolean;
  avatar_variant: number;
  session_token_hash: string;
  joined_at: string;
  last_seen_at: string;
}

export interface DbGameSessionRow {
  id: string;
  room_id: string;
  incident_id: string;
  round_number: number;
  status: 'active' | 'finished';
  started_at: string;
  ends_at: string;
  revealed_culprit_player_id: string | null;
  winning_team: DbWinningTeam | null;
  total_votes: number | null;
}

export interface DbPublicGameStateRow {
  game_session_id: string;
  room_id: string;
  current_phase: DbGamePhase;
  phase_ends_at: string;
  alibi_count: number;
  vote_count: number;
  updated_at: string;
}

export interface DbPlayerRoleRow {
  id: string;
  game_session_id: string;
  player_id: string;
  role: DbRole;
  private_clue: string | null;
}

export interface DbAlibiRow {
  id: string;
  game_session_id: string;
  player_id: string;
  body: string;
  submitted_at: string;
  updated_at: string;
}

export interface DbVoteRow {
  id: string;
  game_session_id: string;
  voter_id: string;
  target_player_id: string;
  submitted_at: string;
}

export interface DbRoundScoreRow {
  id: string;
  game_session_id: string;
  player_id: string;
  base_points: number;
  bonus_points: number;
  total_points: number;
}

export interface JoinRoomAtomicRpcResult {
  room: {
    code: string;
    mode: string;
    status: DbRoomStatus;
    hostId: string | null;
    maxPlayers: number;
    createdAt: string;
    expiresAt: string;
    players: Array<{
      id: string;
      displayName: string;
      isHost: boolean;
      isReady: boolean;
      avatarVariant: number;
      joinedAt: string;
    }>;
  };
  player: {
    id: string;
    displayName: string;
    isHost: boolean;
    isReady: boolean;
    avatarVariant: number;
    joinedAt: string;
  };
}
