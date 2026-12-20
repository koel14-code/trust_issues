import { MAX_ALIBI_LENGTH } from '../validation/room.ts';

export interface IncidentAlibiSource {
  headline: string;
  context: string;
  location: string;
}

export interface AlibiChoiceSet {
  explanation: string;
  accountFor: string;
  locations: string[];
  activities: string[];
  details: string[];
}

interface AlibiCatalogEntry {
  explanation: string;
  accountFor: string;
  locations: readonly string[];
  activities: readonly string[];
  details: readonly string[];
}

const CATALOG: Record<string, AlibiCatalogEntry> = {
  'Someone deleted the college fest registration spreadsheet.': {
    explanation:
      'The fest signup sheet was wiped just before a sponsor call. Hundreds of names are gone, and the backup folder only has a meme in it.',
    accountFor: 'Where you were, and what you were doing, when that spreadsheet disappeared.',
    locations: [
      'at the banner desk in the war room',
      'by the sponsor-call laptop',
      'at the name-tag table',
      'in the chair beside the backup folder',
    ],
    activities: [
      'resizing the sponsor banner',
      'counting printed name tags',
      'waiting for the sponsor call to start',
      'checking the projector cable',
    ],
    details: [
      'I never opened the registration sheet.',
      'My screen stayed on the banner file.',
      'I only looked up when people started shouting.',
    ],
  },
  'Someone force-pushed to main during the live hackathon demo.': {
    explanation:
      'During the live demo, main was overwritten and the landing page turned into a Comic Sans "TEST 123" while the judges watched.',
    accountFor: 'Where you were, and what you were doing, when the live demo broke.',
    locations: [
      'at the side of the demo stage',
      'in the judges seating aisle',
      'at the laptop charging table',
      'by the backstage HDMI cart',
    ],
    activities: [
      'rehearsing the spoken intro',
      'fixing a font on a local copy',
      'holding the clicker for the host',
      'watching the judges reactions',
    ],
    details: [
      'I was not pushing any commits.',
      'My laptop was unplugged from the stage.',
      'I only noticed when the font changed.',
    ],
  },
  'Someone ate the last box of free pizza before the team came back.': {
    explanation:
      'A whole box of free pizza vanished in about a minute. All that is left is one garlic crust and some napkins.',
    accountFor: 'Where you were, and what you were doing, when the last pizza box disappeared.',
    locations: [
      'in the snack-table queue',
      'by the water cooler',
      'at our team whiteboard',
      'in the hallway outside the snack room',
    ],
    activities: [
      'looking for clean plates',
      'grabbing extra napkins',
      'talking to another team',
      'washing my hands at the sink',
    ],
    details: [
      'I had already eaten earlier.',
      'The box was still closed when I walked past.',
      'I never opened the pizza box.',
    ],
  },
  'Someone accidentally emailed the group roast doc to the professor.': {
    explanation:
      'A roast document dressed up as syllabus notes was emailed to the professor. It ranks everyone\'s worst excuses.',
    accountFor: 'Where you were, and what you were doing, when that email went out.',
    locations: [
      'at a desk on the quiet floor',
      'in a library study carrel',
      'by the returns shelf',
      'at the group table near the stairs',
    ],
    activities: [
      'reading the actual syllabus',
      'annotating my own notes',
      'waiting for a study partner',
      'packing up my bag',
    ],
    details: [
      'I did not send any email.',
      'My laptop was closed.',
      'I only heard about it afterwards.',
    ],
  },
  'Someone unplugged the Wi-Fi router right before final submission.': {
    explanation:
      'The router lost power right before the deadline, and several teams lost their sync in the last two minutes.',
    accountFor: 'Where you were, and what you were doing, when the Wi-Fi dropped.',
    locations: [
      'at my team desk',
      'in the doorway of room 304',
      'by the hallway outlet',
      'at the presentation laptop',
    ],
    activities: [
      'refreshing our submission page',
      'looking for an empty seat',
      'reading our demo script',
      'asking who had the router password',
    ],
    details: [
      'I never touched the power strip.',
      'My laptop was already on battery.',
      'The lights were still on when I sat down.',
    ],
  },
  'Someone turned the lab projector into a giant Spotify karaoke screen.': {
    explanation:
      'The projector switched to scrolling karaoke lyrics just as the speaker walked in. Neon lyrics covered the whole wall.',
    accountFor: 'Where you were, and what you were doing, when the projector changed.',
    locations: [
      'in the auditorium seats',
      'at the tech-booth doorway',
      'in the speaker green room',
      'at the sound-check table',
    ],
    activities: [
      'testing the microphone level',
      'sitting with the audience',
      'adjusting the room lights',
      'reading the speaker notes',
    ],
    details: [
      'I was not connected to the projector.',
      'My phone was in my pocket.',
      'I only saw the lyrics after the speaker did.',
    ],
  },
  'Someone renamed the production database to "temp_old_delete_me".': {
    explanation:
      'Production was renamed and every dashboard went flat for several minutes while the team stared at the logs.',
    accountFor: 'Where you were, and what you were doing, when the database was renamed.',
    locations: [
      'at the backend war table',
      'in front of the log monitor',
      'by the kitchenette',
      'at the standup corner',
    ],
    activities: [
      'reading the error logs',
      'refilling a water bottle',
      'pairing on a local migration',
      'waiting for the dashboards to recover',
    ],
    details: [
      'I did not have a terminal open.',
      'I was only watching the logs.',
      'Someone else was already at the keyboard.',
    ],
  },
  'Someone replaced the office fridge milk with iced salted lassi.': {
    explanation:
      'The milk in the fridge was swapped, and several morning coffees were ruined at the same time.',
    accountFor: 'Where you were, and what you were doing, when the fridge milk was swapped.',
    locations: [
      'in the pantry doorway',
      'at my desk with a mug',
      'in the microwave line',
      'in the hallway outside the pantry',
    ],
    activities: [
      'making tea',
      'grabbing a clean mug',
      'reading the note on the fridge',
      'waiting for the kettle',
    ],
    details: [
      'I did not open the fridge.',
      'I brought my own drink.',
      'The milk carton was already on the counter.',
    ],
  },
  'Someone leaked the surprise farewell video in the wrong WhatsApp group.': {
    explanation:
      'The surprise farewell video landed in the wrong chat, and the guest of honor saw it days early.',
    accountFor: 'Where you were, and what you were doing, when that video was forwarded.',
    locations: [
      'in the hostel corridor',
      'on the common-room sofa',
      'on the stairwell landing',
      'at my bunk',
    ],
    activities: [
      'scrolling a different chat',
      'charging my phone',
      'showing someone a meme',
      'walking toward the washroom',
    ],
    details: [
      'I did not forward any video.',
      'My phone was face-down.',
      'I only saw the video after everyone else did.',
    ],
  },
  'Someone submitted the hackathon pitch deck with "INSERT REAL STATS HERE" on slide 2.': {
    explanation:
      'The pitch deck went to the judges with a giant placeholder still on slide 2, and they stared at it.',
    accountFor: 'Where you were, and what you were doing, when that deck was submitted.',
    locations: [
      'at the presentation table',
      'in the practice corner',
      'in the hallway outside the room',
      'by the judges waiting area',
    ],
    activities: [
      'rehearsing the opening slide',
      'editing speaker notes locally',
      'getting a glass of water',
      'timing the demo',
    ],
    details: [
      'I was not the one who hit submit.',
      'My copy still had the real numbers.',
      'I was facing the audience, not the laptop.',
    ],
  },
  'Someone swapped the decaf and triple-shot espresso labels before midnight.': {
    explanation:
      'The coffee labels were swapped before midnight, so the team drank the wrong brew and nobody slept.',
    accountFor: 'Where you were, and what you were doing, when the coffee labels were swapped.',
    locations: [
      'at the coffee station',
      'at my team desk',
      'in the midnight snack line',
      'by the sink',
    ],
    activities: [
      'pouring a cup',
      'labeling my own bottle',
      'talking to another team',
      'looking for the sugar',
    ],
    details: [
      'I did not touch the carafes.',
      'I drank from my own bottle.',
      'Both labels looked normal when I poured.',
    ],
  },
  'Someone booked the tiny broom closet instead of the conference hall.': {
    explanation:
      'The sponsor meeting was booked into a broom closet. A dozen sponsors arrived to find mops instead of a stage.',
    accountFor: 'Where you were, and what you were doing, when that room was booked.',
    locations: [
      'at the admin desk',
      'in the venue lobby',
      'at the sponsor welcome table',
      'by the hallway map',
    ],
    activities: [
      'printing name badges',
      'greeting the sponsors',
      'checking the run of show',
      'looking for the real hall',
    ],
    details: [
      'I did not touch the booking form.',
      'I was already in the lobby.',
      'I thought the hall was already confirmed.',
    ],
  },
};

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function rotatePick<T>(items: readonly T[], seed: number, count: number): T[] {
  if (items.length === 0) return [];
  const start = seed % items.length;
  const rotated = [...items.slice(start), ...items.slice(0, start)];
  return rotated.slice(0, Math.min(count, rotated.length));
}

function fallbackEntry(source: IncidentAlibiSource): AlibiCatalogEntry {
  const place = source.location.trim() || 'the room';
  return {
    explanation: source.context.trim() || source.headline,
    accountFor: `Where you were, and what you were doing, when this happened: ${source.headline}`,
    locations: [
      `at ${place}`,
      `just outside ${place}`,
      `in a seat near ${place}`,
      `by the door of ${place}`,
    ],
    activities: [
      'waiting with the rest of the group',
      'talking to someone already there',
      'looking for a place to sit',
      'staying out of the way',
    ],
    details: [
      'I did not touch what everyone is arguing about.',
      'I had only just walked in.',
      'Other people were there the whole time.',
    ],
  };
}

export function alibiChoicesForPlayer(
  source: IncidentAlibiSource,
  playerId: string,
): AlibiChoiceSet {
  const entry = CATALOG[source.headline.trim()] ?? fallbackEntry(source);
  const seed = hashString(`${playerId}:${source.headline.trim()}`);
  return {
    explanation: entry.explanation,
    accountFor: entry.accountFor,
    locations: rotatePick(entry.locations, seed, 3),
    activities: rotatePick(entry.activities, seed >>> 8, 3),
    details: rotatePick(entry.details, seed >>> 16, 2),
  };
}

export function composeAlibiStatement(
  location: string,
  activity: string,
  detail: string | null,
): string {
  const core = `I was ${location}, ${activity}.`;
  if (!detail) return core;
  const withDetail = `${core} ${detail}`;
  return withDetail.length <= MAX_ALIBI_LENGTH ? withDetail : core;
}

/** Every catalog option, used to prove choices never include the real clue. */
export function allCatalogAlibiText(): string[] {
  const lines: string[] = [];
  for (const entry of Object.values(CATALOG)) {
    lines.push(entry.explanation, entry.accountFor, ...entry.locations, ...entry.activities, ...entry.details);
  }
  return lines;
}
