import type {
  GamePhase,
  HowToPlayStep,
  RoleDossier,
  SuspectPreview,
} from '../types/game';

export const HOW_TO_PLAY_STEPS: HowToPlayStep[] = [
  {
    number: '01',
    title: 'JOIN THE CHAOS',
    description: "Create a room or enter your friend's room code.",
    detail: 'No account, no downloads, no ten-minute tutorial. Just pick a name and step in.',
  },
  {
    number: '02',
    title: 'GET YOUR SECRET ROLE',
    description: 'Become an innocent, detective, or culprit.',
    detail: 'One secret role changes how you read every alibi and every nervous pause.',
  },
  {
    number: '03',
    title: 'FIND THE LIAR',
    description: 'Submit alibis, investigate, vote, and reveal the truth.',
    detail: 'Built for brisk ~3-minute rounds with a full 60 seconds to build your alibi.',
  },
];

export const TIMELINE_PHASES: GamePhase[] = [
  {
    id: 'role-reveal',
    range: '0–15s',
    label: 'Role Reveal',
    description: 'Players privately see their secret role.',
    accent: 'purple',
  },
  {
    id: 'incident-reveal',
    range: '15–45s',
    label: 'Incident Reveal',
    description: 'The absurd incident hits the entire room.',
    accent: 'red',
  },
  {
    id: 'alibi-submission',
    range: '45–105s',
    label: 'Alibi Submission',
    description: 'Everyone has a full minute to build a defence.',
    accent: 'lime',
  },
  {
    id: 'investigation',
    range: '105–150s',
    label: 'Investigation',
    description: 'Spot contradictions and trade accusations.',
    accent: 'purple',
  },
  {
    id: 'voting',
    range: '150–180s',
    label: 'Voting',
    description: 'Lock in your prime suspect before time runs out.',
    accent: 'red',
  },
  {
    id: 'final-reveal',
    range: '180–200s',
    label: 'Final Reveal',
    description: 'Votes tally. The culprit is exposed.',
    accent: 'lime',
  },
];

export const SAMPLE_INCIDENT = {
  caseNumber: 'CASE #042',
  headline: 'Someone deleted the college fest registration spreadsheet.',
  context:
    '247 sign-ups vanished three minutes before the sponsor call. Backup folder only contains a meme named final_final_v2.png.',
  location: 'Organizing Committee War Room',
  timestamp: '22:14 IST',
} as const;

export const ROLE_DOSSIERS: RoleDossier[] = [
  {
    id: 'innocent',
    label: 'INNOCENT',
    accent: 'lime',
    summary: 'Zero guilt. Full paranoia.',
    objective: 'Read every alibi carefully, compare stories, and vote out the culprit.',
    sampleAction: 'Cross-check who had edit access right before the sheet disappeared.',
    privateIntel: 'No extra clue — your instinct and group interrogation are your edge.',
    sampleAlibi: '"I was literally resizing the sponsor banner in Canva. Ask anyone!"',
  },
  {
    id: 'detective',
    label: 'DETECTIVE',
    accent: 'purple',
    summary: 'One extra clue. Massive pressure.',
    objective: 'Use your private intel to steer innocents toward the real culprit.',
    sampleAction: 'Hint at the evidence without making yourself the loudest target.',
    privateIntel: 'Sample clue: The sheet was deleted from an incognito tab at 22:11.',
    sampleAlibi: '"Not pointing fingers yet, but someone cleared their browser history."',
  },
  {
    id: 'culprit',
    label: 'CULPRIT',
    accent: 'red',
    summary: 'Guilty. Outnumbered. Improvising.',
    objective: 'Craft a believable alibi, redirect suspicion, and survive the vote.',
    sampleAction: 'Blame the Wi-Fi, sound outraged, and subtly frame the quietest friend.',
    privateIntel: 'Target reminder: Don’t over-explain. Guilty people always write paragraphs.',
    sampleAlibi: '"Wait—I thought Google Sheets auto-saved everything?! Look at Maya!"',
  },
];

export const HERO_SUSPECTS: SuspectPreview[] = [
  {
    id: 'maya',
    codename: 'MAYA',
    roleHint: 'suspicious',
    accusation: 'Too calm',
    alibi: '"I only opened the tab to copy the Wi-Fi password."',
    accent: 'red',
    x: 20,
    y: 26,
    silhouetteVariant: 0,
    suspicionScore: 84,
  },
  {
    id: 'dev',
    codename: 'DEV',
    roleHint: 'panicking',
    accusation: 'Typing for 28s',
    alibi: '"My cat walked across Ctrl+A then Backspace. Twice."',
    accent: 'purple',
    x: 78,
    y: 24,
    silhouetteVariant: 1,
    suspicionScore: 71,
  },
  {
    id: 'ananya',
    codename: 'ANANYA',
    roleHint: 'calm',
    accusation: 'Knows too much',
    alibi: '"Check the version history at 22:11. Just saying."',
    accent: 'lime',
    x: 19,
    y: 74,
    silhouetteVariant: 2,
    suspicionScore: 39,
  },
  {
    id: 'kabir',
    codename: 'KABIR',
    roleHint: 'suspicious',
    accusation: 'Blamed the Wi-Fi',
    alibi: '"I wasn’t even on that spreadsheet. Probably."',
    accent: 'red',
    x: 80,
    y: 74,
    silhouetteVariant: 3,
    suspicionScore: 77,
  },
  {
    id: 'rohan',
    codename: 'ROHAN',
    roleHint: 'calm',
    accusation: 'Suspiciously quiet',
    alibi: '"Wait, there was a spreadsheet?"',
    accent: 'purple',
    x: 50,
    y: 50,
    silhouetteVariant: 4,
    suspicionScore: 63,
  },
];
