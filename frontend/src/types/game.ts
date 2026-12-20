export type RoleId = 'innocent' | 'detective' | 'culprit';

export type GamePhaseId =
  | 'role-reveal'
  | 'incident-reveal'
  | 'alibi-submission'
  | 'investigation'
  | 'voting'
  | 'final-reveal';

export interface RoleDossier {
  id: RoleId;
  label: string;
  accent: 'lime' | 'purple' | 'red';
  summary: string;
  objective: string;
  sampleAction: string;
  privateIntel: string;
  sampleAlibi: string;
}

export interface GamePhase {
  id: GamePhaseId;
  range: string;
  label: string;
  description: string;
  accent: 'lime' | 'purple' | 'red';
}

export interface HowToPlayStep {
  number: string;
  title: string;
  description: string;
  detail: string;
}

export interface SuspectPreview {
  id: string;
  codename: string;
  roleHint: 'suspicious' | 'calm' | 'panicking';
  accusation: string;
  alibi: string;
  accent: 'lime' | 'purple' | 'red';
  /** Percentage position inside the desktop interrogation stage */
  x: number;
  y: number;
  silhouetteVariant: 0 | 1 | 2 | 3 | 4;
  suspicionScore: number;
}
