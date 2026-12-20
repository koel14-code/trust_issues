export interface IncidentItem {
  id: string;
  caseNumber: string;
  headline: string;
  context: string;
  location: string;
  timestamp: string;
  detectiveClue: string;
  sampleAlibis: string[];
}

export const INCIDENTS: readonly IncidentItem[] = [
  {
    id: 'fest-spreadsheet',
    caseNumber: 'CASE #042',
    headline: 'Someone deleted the college fest registration spreadsheet.',
    context:
      '247 sign-ups vanished three minutes before the sponsor call. Only a meme named final_final_v2.png survived.',
    location: 'Organizing Committee War Room',
    timestamp: '22:14 IST',
    detectiveClue: 'The file was trashed from an incognito window right after someone asked for edit access.',
    sampleAlibis: [
      'I only opened the sheet to copy the Wi-Fi password, swear.',
      'I was busy fighting Canva margins for the poster.',
      'My laptop froze on 2% battery right before the crash.',
      'Wait, I thought Google Sheets auto-saved forever?!',
    ],
  },
  {
    id: 'last-pizza',
    caseNumber: 'CASE #019',
    headline: 'Someone ate the last pizza slice reserved for the presenter.',
    context:
      'The box was carefully shut back up with one sad garlic crust and zero remorse.',
    location: 'Hackathon Fuel Table',
    timestamp: '01:42 IST',
    detectiveClue: 'Faint oregano crumbs were spotted next to someone aggressively denying hunger.',
    sampleAlibis: [
      'I drank three coffees and forgot solid food exists.',
      'Pretty sure I grabbed the last samosa, not the pizza.',
      'I only walked past the table to charge my phone.',
      'Bold of you to assume I still have tastebuds after debugging.',
    ],
  },
  {
    id: 'ac-16',
    caseNumber: 'CASE #027',
    headline: 'Someone changed the classroom AC to 16°C and hid the remote.',
    context:
      'Three rows are wearing hoodies inside a room that now qualifies as cold storage.',
    location: 'Lecture Hall B-204',
    timestamp: '14:08 IST',
    detectiveClue: 'The remote was last seen slipping into a tote bag near the back aisle.',
    sampleAlibis: [
      'I am literally shivering under my notebook right now.',
      'I have short arms, I cannot even reach the wall sensor.',
      'Blame the ceiling vent, it has had a vendetta all semester.',
      'I thought 16°C meant eco mode, ok? No wait—I did not touch it!',
    ],
  },
  {
    id: 'wifi-presentation',
    caseNumber: 'CASE #033',
    headline: 'Someone switched off the Wi-Fi right before the final pitch.',
    context:
      'The localhost demo turned into a live poetry reading while the router blinked red.',
    location: 'Auditorium Control Booth',
    timestamp: '16:55 IST',
    detectiveClue: 'The router switch was flipped exactly when the slide titled "Live Demo" loaded.',
    sampleAlibis: [
      'I was busy praying our CSS did not break on the projector.',
      'I thought that red switch was for the stage spotlight.',
      'My phone was on hotspot the entire time, check my battery.',
      'Why would I sabotagingly turn off the Wi-Fi during my own slide?',
    ],
  },
  {
    id: 'teacher-marker',
    caseNumber: 'CASE #008',
    headline: 'Someone stole the professor’s only working whiteboard marker.',
    context:
      'The remaining six markers emit invisible ink and squeak like startled seagulls.',
    location: 'CS Lab 03',
    timestamp: '10:21 IST',
    detectiveClue: 'There is a suspicious black ink smudge on one suspect’s left thumb.',
    sampleAlibis: [
      'I only use Notion now, I have not touched a marker since 2023.',
      'I borrowed a highlighter, totally different category of pen.',
      'Check the podium drawer, maybe it rolled behind the chalk.',
      'If I had a marker, I would have written a better diagram.',
    ],
  },
  {
    id: 'whatsapp-meme',
    caseNumber: 'CASE #051',
    headline: 'Someone accidentally dropped a professor meme in the official group.',
    context:
      'It stayed up for 42 painful seconds before "Delete for Everyone" missed the button.',
    location: 'Official Department Broadcast Group',
    timestamp: '23:03 IST',
    detectiveClue: 'The meme had a cropped screenshot bar matching one suspect’s phone ratio.',
    sampleAlibis: [
      'I muted that group back in first year and never looked back.',
      'I was literally asleep, check my last seen.',
      'My thumb slipped while scrolling reels — not that I sent it!',
      'That meme is objectively too low-res to be from my gallery.',
    ],
  },
  {
    id: 'attendance-proxy',
    caseNumber: 'CASE #064',
    headline: 'Someone yelled "PRESENT" three octaves too low during roll call.',
    context:
      'Even the backbenchers gasped when roll number 17 answered from the opposite corner.',
    location: 'Room 101 — 8 AM Lecture',
    timestamp: '08:09 IST',
    detectiveClue: 'The fake voice echoed sharply from the row closest to the window.',
    sampleAlibis: [
      'I barely whispered my own roll number, my throat is gone.',
      'I was busy squinting at the slides with one eye open.',
      'Roll 17 owes me canteen samosas, why would I save them?',
      'That sounded way too confident to be me at 8 AM.',
    ],
  },
  {
    id: 'extension-cord',
    caseNumber: 'CASE #072',
    headline: 'Someone unplugged the main extension cord to charge their earbuds.',
    context:
      'Four laptops died simultaneously at the exact second someone hit save.',
    location: 'Library Quiet Zone',
    timestamp: '19:27 IST',
    detectiveClue: 'Only one tiny charging case remained plugged into the bottom socket.',
    sampleAlibis: [
      'My laptop lasts nine hours, I do not even carry a charger.',
      'I use wired earphones like a museum exhibit.',
      'I tripped near the desk, I did not intentionally unplug it!',
      'I was outside taking a call when the lights flickered.',
    ],
  },
  {
    id: 'canteen-samosa',
    caseNumber: 'CASE #088',
    headline: 'Someone claimed the entire preorder batch of canteen samosas.',
    context:
      'Twelve hungry students received a single chutney packet and an apology smile.',
    location: 'Campus Canteen Counter',
    timestamp: '13:18 IST',
    detectiveClue: 'The receipt number ends in 8 and was signed with a suspiciously messy squiggle.',
    sampleAlibis: [
      'I brought homemade poha today, zero canteen involvement.',
      'I stood in the tea line for ten minutes and gave up.',
      'Maybe the canteen uncle miscounted — it happens daily.',
      'If I had twelve samosas, would I still be looking this grumpy?',
    ],
  },
  {
    id: 'slides-comic-sans',
    caseNumber: 'CASE #095',
    headline: 'Someone switched the entire thesis deck to Comic Sans overnight.',
    context:
      'Every heading is neon magenta and the pie chart gained a spinning animation.',
    location: 'Shared Drive — Final_Deck',
    timestamp: '02:34 IST',
    detectiveClue: 'Version history shows one edit labeled "fixed vibes" right after midnight.',
    sampleAlibis: [
      'I refuse to open PowerPoint after 11 PM for mental health reasons.',
      'I only exported the PDF, fonts must have freaked out.',
      'Comic Sans is underrated for readability—not that I changed it.',
      'I was stuck renaming images to final_v9.png.',
    ],
  },
  {
    id: 'coffee-machine',
    caseNumber: 'CASE #103',
    headline: 'Someone finished the last drop of hostel coffee and left it empty.',
    context:
      'The pot was returned to the hotplate like a trap designed specifically for betrayal.',
    location: 'Common Room Pantry',
    timestamp: '00:51 IST',
    detectiveClue: 'Fresh espresso foam was still clinging to one Ceramic mug across the room.',
    sampleAlibis: [
      'I switched to cold water after midnight for peak focus.',
      'I literally walked in right after someone else ran out.',
      'Tea drinker here — coffee gives me side-quests.',
      'Maybe the coffee evaporated? Physics is crazy.',
    ],
  },
  {
    id: 'bluetooth-speaker',
    caseNumber: 'CASE #114',
    headline: 'Someone hijacked the seminar speaker to blast a ringtone at max.',
    context:
      'The department head paused mid-sentence as a classic Nokia remix shook the walls.',
    location: 'Main Seminar Hall',
    timestamp: '15:11 IST',
    detectiveClue: 'Bluetooth remained paired to a device ending in "Phone (2)".',
    sampleAlibis: [
      'My Bluetooth has been disabled since the projector incident.',
      'I keep my phone on silent even inside my dreams.',
      'It auto-connected when I unlocked Spotify—no wait, not me!',
      'I do not even own a ringtone, just pure anxiety.',
    ],
  },
] as const;
