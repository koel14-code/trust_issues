export type RoleId = 'innocent' | 'detective' | 'culprit';

export type RoomStatus = 'waiting' | 'in-round' | 'finished' | 'expired';

export type GamePhaseId =
  | 'role-reveal'
  | 'incident-reveal'
  | 'alibi-submission'
  | 'investigation'
  | 'voting'
  | 'final-reveal';

export interface PublicPlayerView {
  id: string;
  displayName: string;
  isHost: boolean;
  joinedAt: string;
}

export interface PrivatePlayerState {
  playerId: string;
  role: RoleId;
  /** Present only for the Detective role. Never include in public room snapshots. */
  privateClue: string | null;
}

export interface PublicRoomSnapshot {
  roomCode: string;
  status: RoomStatus;
  currentPhase: GamePhaseId | null;
  phaseEndsAt: string | null;
  players: PublicPlayerView[];
  incidentHeadline: string | null;
  /** Revealed only after the Alibi Submission phase ends. */
  alibis: Array<{ playerId: string; text: string }> | null;
  voteCount: number;
  totalPlayers: number;
}
