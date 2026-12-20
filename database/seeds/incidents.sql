-- TRUST ISSUES — Incident & Detective Clue Seed Deck
-- Safe to run repeatedly (idempotent via unique headline constraint).
-- Contains zero user accounts or personal data.

insert into public.incidents (headline, context, location, detective_clue, is_active)
values
  (
    'Someone deleted the college fest registration spreadsheet.',
    '247 sign-ups vanished three minutes before the sponsor call. The backup folder only contains a meme named final_final_v2.png.',
    'Organizing Committee War Room',
    'The sheet was permanently deleted from an incognito tab at 22:11.',
    true
  ),
  (
    'Someone force-pushed to main during the live hackathon demo.',
    'The entire landing page turned into Comic Sans saying "TEST 123" while the judges were watching.',
    'Main Demo Stage',
    'The offending commit message had a typo: "fixx final real".',
    true
  ),
  (
    'Someone ate the last box of free pizza before the team came back.',
    'Eight slices disappeared in under ninety seconds. Only a single garlic crust and three napkins remain.',
    'Hackathon Snack Table',
    'There is faint chili-flake dust on someone''s hoodie sleeve.',
    true
  ),
  (
    'Someone accidentally emailed the group roast doc to the professor.',
    'It was titled "URGENT_SYLLABUS_NOTES.pdf" and contained 14 rankings of worst excuses.',
    'Library Quiet Floor',
    'The email was sent from a laptop still connected to the third-floor printer.',
    true
  ),
  (
    'Someone unplugged the Wi-Fi router right before final submission.',
    'Four teams lost sync at 23:58. The culprit claimed they were looking for a phone charger.',
    'Room 304 Power Strip',
    'A warm iPhone charger was left jammed into the exact adjacent socket.',
    true
  ),
  (
    'Someone turned the lab projector into a giant Spotify karaoke screen.',
    'The keynote speaker walked in to lyrics scrolling at 140pt neon pink across the wall.',
    'Auditorium Tech Booth',
    'The Bluetooth device name started with the letter of someone who hates pop ballads.',
    true
  ),
  (
    'Someone renamed the production database to "temp_old_delete_me".',
    'Every dashboard flatlined for twelve glorious minutes while everyone stared at the logs.',
    'Backend War Table',
    'The terminal history shows it happened right after someone poured cold coffee.',
    true
  ),
  (
    'Someone replaced the office fridge milk with iced salted lassi.',
    'Six morning coffees were ruined in one synchronized scream across the hallway.',
    'Common Pantry',
    'The receipt was crumpled inside a cup near the microwave at 09:04.',
    true
  ),
  (
    'Someone leaked the surprise farewell video in the wrong WhatsApp group.',
    'The guest of honor reacted with a single thumbs-up emoji three days early.',
    'Hostel Corridor',
    'It was forwarded twice from a phone stuck at 4% battery.',
    true
  ),
  (
    'Someone submitted the hackathon pitch deck with "INSERT REAL STATS HERE" on slide 2.',
    'The judges zoomed in on the giant red placeholder text for a full thirty seconds.',
    'Presentation Table',
    'The last edit timestamp was during someone''s suspiciously long "bathroom break".',
    true
  ),
  (
    'Someone swapped the decaf and triple-shot espresso labels before midnight.',
    'Nobody slept for thirty-six hours and two prototypes gained unintended dark-mode strobe effects.',
    'Coffee Station',
    'A black sharpie cap was dropped behind the sugar jar.',
    true
  ),
  (
    'Someone booked the tiny broom closet instead of the conference hall.',
    'Twelve sponsors arrived expecting a stage and found three mops and a whiteboard.',
    'Admin Portal',
    'The booking confirmation was auto-saved using the browser autofill nickname.',
    true
  )
on conflict (headline) do nothing;
