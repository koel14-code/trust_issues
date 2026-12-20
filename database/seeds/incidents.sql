-- TRUST ISSUES — Seed Data: College Incident Deck
-- Safe to re-run (idempotent upsert by slug).

insert into public.incidents (slug, case_number, headline, context, location, reported_at_label, detective_clue, is_active)
values
  ('fest-spreadsheet', 'CASE #042', 'Someone deleted the college fest registration spreadsheet.', '247 sign-ups vanished three minutes before the sponsor call. Only a meme named final_final_v2.png survived.', 'Organizing Committee War Room', '22:14 IST', 'The file was trashed from an incognito window right after someone asked for edit access.', true),
  ('last-pizza', 'CASE #019', 'Someone ate the last pizza slice reserved for the presenter.', 'The box was carefully shut back up with one sad garlic crust and zero remorse.', 'Hackathon Fuel Table', '01:42 IST', 'Faint oregano crumbs were spotted next to someone aggressively denying hunger.', true),
  ('ac-16', 'CASE #027', 'Someone changed the classroom AC to 16°C and hid the remote.', 'Three rows are wearing hoodies inside a room that now qualifies as cold storage.', 'Lecture Hall B-204', '14:08 IST', 'The remote was last seen slipping into a tote bag near the back aisle.', true),
  ('wifi-presentation', 'CASE #033', 'Someone switched off the Wi-Fi right before the final pitch.', 'The localhost demo turned into a live poetry reading while the router blinked red.', 'Auditorium Control Booth', '16:55 IST', 'The router switch was flipped exactly when the slide titled "Live Demo" loaded.', true),
  ('teacher-marker', 'CASE #008', 'Someone stole the professor’s only working whiteboard marker.', 'The remaining six markers emit invisible ink and squeak like startled seagulls.', 'CS Lab 03', '10:21 IST', 'There is a suspicious black ink smudge on one suspect’s left thumb.', true),
  ('whatsapp-meme', 'CASE #051', 'Someone accidentally dropped a professor meme in the official group.', 'It stayed up for 42 painful seconds before "Delete for Everyone" missed the button.', 'Official Department Broadcast Group', '23:03 IST', 'The meme had a cropped screenshot bar matching one suspect’s phone ratio.', true),
  ('attendance-proxy', 'CASE #064', 'Someone yelled "PRESENT" three octaves too low during roll call.', 'Even the backbenchers gasped when roll number 17 answered from the opposite corner.', 'Room 101 — 8 AM Lecture', '08:09 IST', 'The fake voice echoed sharply from the row closest to the window.', true),
  ('extension-cord', 'CASE #072', 'Someone unplugged the main extension cord to charge their earbuds.', 'Four laptops died simultaneously at the exact second someone hit save.', 'Library Quiet Zone', '19:27 IST', 'Only one tiny charging case remained plugged into the bottom socket.', true),
  ('canteen-samosa', 'CASE #088', 'Someone claimed the entire preorder batch of canteen samosas.', 'Twelve hungry students received a single chutney packet and an apology smile.', 'Campus Canteen Counter', '13:18 IST', 'The receipt number ends in 8 and was signed with a suspiciously messy squiggle.', true),
  ('slides-comic-sans', 'CASE #095', 'Someone switched the entire thesis deck to Comic Sans overnight.', 'Every heading is neon magenta and the pie chart gained a spinning animation.', 'Shared Drive — Final_Deck', '02:34 IST', 'Version history shows one edit labeled "fixed vibes" right after midnight.', true),
  ('coffee-machine', 'CASE #103', 'Someone finished the last drop of hostel coffee and left it empty.', 'The pot was returned to the hotplate like a trap designed specifically for betrayal.', 'Common Room Pantry', '00:51 IST', 'Fresh espresso foam was still clinging to one ceramic mug across the room.', true),
  ('bluetooth-speaker', 'CASE #114', 'Someone hijacked the seminar speaker to blast a ringtone at max.', 'The department head paused mid-sentence as a classic Nokia remix shook the walls.', 'Main Seminar Hall', '15:11 IST', 'Bluetooth remained paired to a device ending in "Phone (2)".', true)
on conflict (slug) do update
set case_number = excluded.case_number,
    headline = excluded.headline,
    context = excluded.context,
    location = excluded.location,
    reported_at_label = excluded.reported_at_label,
    detective_clue = excluded.detective_clue,
    is_active = excluded.is_active;
