# Change log

What changed for students, by version. The nightly builder adds lines under **Unreleased**; `tools/release.py --version X.Y`
moves that block under the new version when Alex says "ship".

- **Added**: something a student or Alex can now do.
- **Fixed**: something that was wrong and is now right.
- **Prevented**: something a check or the guard stopped before it reached a student. Say which check, and what would have broken.

## Test copy, 29 Dec 2026: rename a scan, choose the microphone
- **My music:** a pencil beside your own tunes, in the list and beside the title, renames them. Fix notes and pages added later keep the name (`tools/check_rename.js`).
- **Microphone:** "Choose microphone" shows every microphone with a moving bar; a silent one is replaced by itself (`tools/check_micpick.js`).
- **Learn:** says when it hears sound but no clear note; one loud sound no longer shuts out the soft notes after it (`tools/check_learnhear.js`).

## Test copy, 29 Dec 2026: the guide in Theory, and six audits
- **What feels hard?** (test copy only, `GUIDE` in theory/cards.html): the student picks a road (notes, rhythm, fingerings, keys, intervals, chords, scales over chords) or types it; up to ten cards find the first step they don't know; then one small step at a time, with a worked example before each new step. Two misses: another example and easier cards. A step is passed only when its new cards were right. "Too hard" on every card.
- 168 steps are in `STEPS` and `NOTEWAY`/`FINGWAY`; `node tools/check_guide.js` deals every step on every instrument and plays nine made-up students.
- **Fingerings:** from Hard on, wind instruments have their whole range (palm keys, the flute's third octave, the clarinet's lowest notes). On Expert the saxophone's side B flat, side C and chromatic F sharp are asked too.
- **New decks:** Say the count, Half and whole steps, Which note changes?, Notes of the scale (played over its chord).
- **Lessons corrected:** B flat on sax and E flat on flute left out a key; the interval lesson named the wrong note; brackets in a count; 6/8 counted in eighths; blues, diminished and tritone wording; inversions in ear training; a bass line that jumped an octave.

## v1.26, 29 Dec 2026, live: one home screen for Theory, Ear training and Sight-reading, and one instrument
- My account's cards carry the same gold-on-black drawings as the bottom bar. The new-student cards and clarinet in sight-reading stay test copies (`tools/release_pages.py`).
- Changed: Theory, Ear training and Sight-reading open on one and the same home screen, all on one phone screen: the title with the instrument, today's card with the one gold button and the week, your level with Play and what is left, then the topics as tiles. When today is done, the gold button moves to Play.
- Changed: Sight-reading's section and level arrows are eight section tiles; a section lists its ten levels with their stars, and a tap starts reading there. Theory shows today's mix, which begins with today's question.
- Changed: one instrument for every app. It is picked under the name in My account (or asked once by the first app a visitor opens), stands under the title as a drawing and a name, like in the player, and the settings button is gone. A tap on the line changes it everywhere, and the choice follows the account; the latest one wins (`site/home-kit.js`, `tools/check_inst.js`).
- The look of all three comes from one file, `site/home-kit.css` (`python3 tools/home_kit.py` writes it into both pages, `--check` compares).
- Checks: sight-reading 138, cards 79, today's mix 41, level path 36, today's question 31, daily homework 16, lessons 63.

## 29 Dec 2026, test copy: your page beside the notes
- Alex, on the Upgrade room card: "I like this idea. If we can make it look nice and neat I would be OK with this addition."
- Added: Fix notes shows a strip of the student's own photo right above the bar, with that bar in a thin gold box. The photo is turned level and evened out to one light paper tone, so shadows and the table are gone. A piano page shows the hand being fixed. Swipe the strip for the rest of the line. A tap folds it away, the camera button brings it back, and the device remembers.
- Added: a short phone screen (under 620 px) starts with it folded, so the sheet music keeps its room.
- Added: a small gray copy of each scanned page stays on the student's device and goes when the tune goes. It is not sent anywhere. The scan form says so.
- Scan service version 37 (not built): sends where each measure stands on the photo. Until the Cloud Build, a new scan in the test copy shows the right line without the gold box. Scans made before today have no photo: Fix notes looks as it did.
- Try it without scanning: /play/?player=test&sample=fix (Holst's Chaconne, our own print, photographed by a script).
- Prevented: the note places were lost on every page whose key had to be carried down (the photo's line would have had no box), found on our waltz page before the push; the hint about the camera did not show on short screens (`tools/check_beside.js`).
- Fixed (test copy; live since v1.25.1): an empty "Listening" heading stood in Practice settings on tunes such as F Blues, and pushed the list past one phone screen.
- Checks: new `tools/check_beside.js` (54) and `tools/check_places.py` (15).
- Checks brought up to date with v1.24 and v1.25.1: seven spots in `tools/check_features.js` still looked for the line above the music in a test, for Stop inside it, and tapped notes without a position. They failed on main as found, and a crash there kept eight later groups from running. Settings on a booklet line are 133 px longer than one phone screen since the Test marking slider (v1.23.3): the check now allows a scroll of up to 140 px there.

## v1.25.1, 28 Dec 2026, live: nothing above the music in a test, and My account fits a phone
- Changed: the line above the music in Test ("Two bars of count-in, then play to the end ...") is gone, before and during a test. The space belongs to the music. The bar comes back for the result, and only when there is a problem to tell (no microphone sound). "Test with: The band / Metronome" and "Microphone not working?" are in the settings, under Listening.
- Changed: My account fits one phone screen, down to the bottom lines of Sight-reading and My music (measured on an iPhone in Chrome: 393 x 536 px between the bars). With homework the row Theory / Ear / Reading goes, because the cards under it say the same.
- Changed: the Sight-reading card says "Read a line" until a line is read today, then "Done today".

## v1.25, 28 Dec 2026, live: tips while a page is read, shorter rests, homework as a letter, reading basics
- Added: while a scanned page is read, a picture and one thing to know about music (12 of them: theory, rhythm, jazz, history). They change every 15 seconds, a tap shows the next. "Keep this page open" stays on the screen.
- Added: Shorten rests on a scan (Edit on a phone). Each long rest is played whole, cut to its last two bars, or left out, and can be brought back. A page added later keeps the choice.
- Added: a new planner arrives as a letter on My account, once, on the first visit after it was sent. It opens to the homework.
- Added: "Staff and clefs" in Notes and "Measures and time" in Rhythms, four levels each. The first time a level is opened a page shows it first, then come the questions. They are part of the theory levels and of today's mix. Nobody's level goes down.
- Checks: letter 25, rests 19, tips 16, account 200 and daily question 16 on the released copies; today's mix 41, lessons 63, level path 36.

## v1.24, 28 Dec 2026, live: a test that keeps the beat, and "Find your level"
- Changed: Test starts with one tap. There is no "How do you want to play it?" any more: two bars of count-in, then the beat runs and the music moves by itself. On a tune with a band the line above the music offers the one choice there is, "With the band" or "Just the metronome". Until now "Record myself" stood first; it kept no beat and didn't move the page, so a student stopped to scroll and still passed.
- Added: rhythm is marked, and shown beside the notes ("Score 74%, notes 98%, rhythm 67%"). Early, late, let go early, and (with the metronome) held on into a rest. A note out of time counts half in the first units, a quarter after that, and nothing in strict marking. A tap on the note says what happened.
- Fixed: homework took the score of the notes alone, so late notes counted in full. It now takes the score with its rhythm.
- Changed: someone who plays steadily at another speed than the beat sees how it went at that speed, but doesn't pass: the beat is set to their speed for the next try.
- Added: "Find your level" at alexattardmusic.com/start/ (saxophone): three questions, a scale at your own speed, a few reading questions, then a first week of practice made for that level. The plan is free to see; Practice asks for an email, which makes a free account. After a week the first scale is played again beside day one, and the free lesson is offered. Other instruments go to the free lesson for now.
- My account shows that first week as homework ("From your level test").
- Checks, on the released copies: new `tools/check_testmode.js` (15), marking, first plan 44, email gate 32.

## v1.23.3, 28 Dec 2026, live: a test that gets stricter as the music gets harder, and measures for every scan
- Fixed: a test called a note right when the student played another note first and found it later (a whole note in a lesson). What was played first is now heard and marked, recorded or with the band, and a tap on the note says what it was ("G: you played B flat first, then found it").
- Added: three kinds of marking. Gentle (Units 1 to 4 of the Beginner Booklets): a slip put right within half a beat still counts, a longer hunt counts half. Medium (the later units, Book 2, the Welcome Booklets, scans): a wrong note first counts half. Strict (the Blues Études, audition pieces, and homework that asks for 95% or more): the first try counts, notes of two beats or more must be held for half their length, and the timing is closer. It follows the music by itself; "Test marking" in the settings can fix it. Going back a few notes and playing on still costs nothing.
- Fixed: a tap on the hole of a half or whole note after a test chose the bar instead of saying what happened there.
- Fixed: the scanner skipped "Which measures?" for every chosen line when one of them had no measures to choose from (a line that is one long rest), and when every line was chosen. The step now comes up whenever there is something to choose.
- Checks: new `tools/check_marking.js` (computer-played saxophone, three kinds of marking, recorded and with the band), record 77, choosing lines 61.

## v1.23.2, 28 Dec 2026, live: "one daily question" as homework
- Fixed: a homework line that says "one daily question" opened the front page of the theory cards, and answering one question earned nothing (it asked for a whole round and five minutes). Its Practice button now opens today's question, in theory and ear training. One answer, right or wrong, finishes the line for the day, also as the first card of today's mix. In sight-reading one line does.
- Added: while today's question is open it is the first thing on the theory and ear training pages. Someone without a level gets it right after the level test.
- Checks: new `tools/check_dayhw.js` (16, live and test copy), question of the day 31, homework 55, today's mix 41.

## v1.23.1, 28 Dec 2026, live: two fixes from a lesson
- Fixed: after a test, its colors and score stayed on the page when the student went on to Play or Learn. Choosing Play, Learn or Test, or starting the band, now puts the page back to normal. A take that is still being read counts for homework, and its result doesn't come up later.
- Fixed: in Learn the first blue cloud could stand beside the first note (106 pixels on Jingle Bells on a laptop). It was placed before the music was centered on the page. It now follows the music whenever the page moves.
- Checks: new `tools/check_switch.js` (32, released copy: test then Play, test then Learn, computer and phone), start button 100, homework 55, pass 36, player account 6.

## 28 Dec 2026, test copy: the first plan asks for an email when they press Practice
- Alex: "lets make it so when they press practice they need an email". The level and the whole week are free to see. The first Practice (or Start day one) opens one box: an email and "I'm 13 or older" (a parent: "A parent's email", "I'm the parent or guardian"). The exercise opens at once; the email confirms the address and brings them back.
- It makes a real free account with a long password nobody sees ("Forgot password" sets one). After a day and a half the address has to be confirmed. What was practiced before that goes into the account.
- Prevented: without an account the player asked a new member for a booklet code on their first exercise (found by `tools/check_gate.js`). Homework now opens its own tunes for them too.
- Service version 36 (`scan/app.py`, `/plan-first`): makes the same week from `start/rules.json` in the account, once, and sends "Your first week is ready". Never for a student who has homework from Alex. Not built on Cloud Run yet; until then the plan stays on the device and the usual confirmation email goes out.
- Checks: `tools/check_gate.js` (32), `tools/check_firstplan_api.py` (12, page and service agree in 5,184 cases), account 200, homework 55, planner API 90, scan gate 47 of 47.

## 28 Dec 2026, test copy: find your level, get your first practice plan (saxophone)
- Alex: "level the person and give them a free planner ... than paywall it for the next planner". `/theory/?beta&start` opens `start/start.html`: one question (never played, playing a while, coming back, experienced), a scale at the player's own speed through the microphone (eight levels, the speeds of the grade table Alex uses), up to five reading questions, then a week of homework made from `start/rules.json` with Practice buttons. No AI writes to anybody. No microphone: they say what they can play. After seven days the page asks for the free first lesson instead of a second plan.
- Later the same day (Alex: "this process is the secret ... it has to be the most engineered and perfect on the entire site"): the questions are now who it is for, the instrument, how far along and what they want; the song they want to play goes in the plan and is scanned from its Practice button; parents get their own words ("Hand over the phone"); flute, clarinet and piano go to the free lesson until they have a test; day seven plays day one's scale again, shows the two side by side and offers the free first lesson, then paid (no price). `&day=7` shows that screen.
- Found by walking through it and fixed in the test copies: "Save my plan" opened Sign in instead of sign-up; My account said "From your Dec 29 lesson" to someone who had no lesson; Practice asked for a speed they had just shown; the scanner asked for the instrument again and named every page "My piece".
- Check: `tools/check_firstplan.js` (44). Pictures: `tools/lab/shoot_journey.js`.
- Every line in `start/rules.json` is a draft until Alex approves it. The plan lives on the device (id `sample-first`); the service route that puts it in an account is not written yet.
- Check: `tools/check_firstplan.js` (33), with a pretend saxophone: 100% heard at 5 notes a second.
- `site/footer/footer.html`: the site's footer as one line (Contact, Student login, Privacy policy). Live the same day on every page (Alex: "ship the one-line footer").
- Learned: the web host keeps its own copy of each page for hours (`x-proxy-cache: HIT`). LiteSpeed's Purge All does not reach it and Nginx Helper's "Purge Entire Cache" answers 500. Saving a page unchanged through the REST API does refresh that page, so after a change to the site-wide header or footer save every page once.

## 28 Dec 2026, live: My students keeps the lesson day apart from the new homework
- Alex: "she practiced more than 40 minutes even with me so im confused i think its a bugg". The new planner carries the lesson's date, so the lesson's own 40 minutes stood as practice "since the planner" over seven lines that said "not practiced in the app": the playing had counted for the homework from before. The card now says "Lesson day: 40 min in the app. New homework not started yet", and the student's page says which homework the lesson's playing counted for. "0 of 7" is "0 of 7 done".
- New check: tools/check_lessonday.js (18).

## 28 Dec 2026 · v1.23, live: the phone's song page, redesigned, and Test
- Alex: "Audit all the homework's and how many buttons we could ever possibly have we need to find a solution that looks clean, expensive, elegant and premium like an Apple product and app." The audit (tools/audit_phone.js, 18 pages: every kind of homework on every kind of page): a scale with a goal speed showed 31 buttons at once, 23 of them above the music, which began at 299 of 780 pixels.
- Now the page is the title, the homework in one line with a ring that fills with today's minutes, at most three small buttons (key, rhythm, page, or Edit on a scan), and the music from edge to edge. What they change opens in a sheet from below. Play, Learn and Check me stand above the big button, as on the computer; the second Check me is gone. 15 buttons at the most, 6 above the music, which begins at 166.
- Tapping the homework opens the list with this line on top: its speeds, Check me (or Practice without a microphone), and "This is not that homework" on a scan.
- A phone on its side (live until v1.22): Play, Learn and Check me were missing and Check me hung out of its card. They stand in the play bar now, and a line of music that was hidden there while the band played is visible.
- A tune that fits the page was drawn smaller for nothing on phones. Full size now.
- "Check me" is called "Test" everywhere students read it (Alex, 28 Dec: "instead of \"check me\" can we call it \"test\""). In the code it is still `check`. At the ship, the words on /practice-apps/ change too (site/drafts/make_apps_page.py).
- "Apply changes" no longer sits on the bigger Play button (live since v1.20).
- After a test the small buttons step aside, so the marked notes have the room. The website's films and the scan page's pictures are of the apps as they look now (tools/lab/film_home.js, film_lessons.js, shoot_scan.js), and the scan film plays the music in its photo.
- New check: tools/check_pocket.js (56). The older checks that press the wide rows run at tablet width.

## 28 Dec 2026 · v1.22, live: homework without a microphone, rhythms, Fix notes, a bigger page
- Alex: "For those students whose computers are in child mode or the mic is not working for some reason we should have a separate failsafe to mark that the homework is getting done." When the microphone is blocked, missing or never answers, the page says so and offers "Practice without it": from then on that device's homework button reads Practice, it starts the music, and the minutes check the line off. Check me comes back by itself when a microphone works. Sight-reading homework counts its minutes with the click the same way. The student reads "Practiced with the band ✓" (or "with the click"), the teacher also "Not heard by the app". New check: tools/check_nomic.js; tools/check_auto.js --band (28).
- Live from the test copy: quarters, eighths and sixteenths on the Welcome Booklet's scale pages, Fix notes as a slim strip with the time signature by hand, the bigger page on a computer, and no white strip across the second line on phones.
- Not live: the page listening by itself while they practice (`AU_LIVE = false` in release/player.html).

## 28 Dec 2026 · test copy: the phone page
- A white strip lay across the second line of a scale on phones (live copy too, until the next release): the page-turn cover stayed where the music had been when the homework bar appeared above it. It now follows the music.
- On a phone the three rhythms share the keys' row as pictures, "Listening" stands beside the instrument's name instead of pushing the page down, and the homework's minutes are no longer cut off beside Change. tools/check_roomy.js (34) looks at phones too.

## 28 Dec 2026 · v1.21, live: sounds on a slow connection, and practice without a microphone
- Play was stuck on "Loading sounds" on a student's laptop. Each sound file had twelve seconds and was then asked for again from the start, so on a slow line none ever arrived. Now: the loading begins when the page opens, a file may take its time, what arrived is kept on the device, and Play starts within about six seconds in any case with a plain built-in piano until the recordings are here. New check: tools/check_slow.js (12).
- A student whose computer blocks the microphone gets her homework credit by playing with Play for the minutes asked. The line says "Practiced with the band", and the teacher also reads "Not heard by the app".
- Fix notes and the page now always show the same notes. A scanned bar with too many beats used to lose its last notes on the page (and in the sound) while Fix notes showed them; now every note stays and the bar lasts as long as they do. Pieces scanned before get theirs back when they are opened.
- A block of rests at the start of a scan was invisible when its first rest was read too short (since v1.20). It shows again.
- Test copy only: the page listens while they practice (tools/check_auto.js, 42), quarters, eighths and sixteenths on the Welcome Booklet's scale pages (tools/check_rhythm.js, 38), Fix notes as a slim strip under a full page of music, with the time signature by hand (tools/check_fixer.js, 26), and too-long scanned bars that keep all their notes. On a computer the homework bar stands beside the title and the buttons left the space above the notes (tools/check_roomy.js, 25).

## 27 December 2026 (live): Keep, New goal and Drop on My students answer, and every tap is stored
- Alex: "i am pressing them but its not doing anything we need to make sure those buttons work". Keep was blue before a tap, so pressing it changed nothing, and nothing said it was saved. Quick taps on several lines were sent at the same time and the server kept only one of them.
- Now nothing looks chosen before a tap; a tap says "Saving", then "Saved" with what it means and Undo; a dropped line is crossed out; the count for the next planner stands below; saves go one after another.
- New check: tools/check_choices.js (39, on the test and the live copy).

## 28 December 2026 (test copy): the first scan asks what's on the page
- **Added** (Alex's Upgrade room card "What's on your page?", part 2): someone's guided first scan has a third step. After the photo they see it on the screen with the same three picture buttons as the scan form: One line of music, Melody with chords, Piano. The likely one is already chosen, so most people just tap Read my page. "Use another photo" goes back a step. Nothing is sent before that tap.
- **Fixed**: a tap on Piano by mistake, then back, left the part in concert pitch. The instrument they picked comes back now, in the form too.
- **Fixed**: when a page can't be read, the guided scan goes back to the photo step with the reason on it.
- **Fixed**: "Apply changes" sat on top of the bigger Play button when something was changed while the band played (since v1.20, so students see it until the next release). It sits clear above the button now, at every screen size.
- **Prevented** (the scan gate, run with every page called "One line of music"): leaving out the second AI look at one-line pages, to save a question a page, would have lost a 1st ending, a segno and an end repeat when the main look slips. It stays in, and check_kind_service.py now fails if anyone takes it out.
- **Prevented**: check_lines.js had been failing since Dec 27 without anyone seeing it, because it compared the size of what is sent and the page kind had made it bigger. It compares the photo itself now.

## 27 December 2026 (live, v1.20): homework that needs real practice, a stricter listener, small lessons, one level test after another, the bigger Play button
- Alex: "Ship all of that".
- Homework: a line is done for the day when every part it names is passed and there are five minutes on it. After a good take the first button asks for 100%, then ten faster.
- Listening: a slider from Relaxed to Exact for how close the tuning must be; a note has to hold its pitch for a fair part of its length.
- Theory and ear training: a small lesson after a wrong answer.
- New students: each level test ends with the way to the next one; My account leads through all three.
- Scanner: a pick-up bar shows only what is printed; Fix notes shows signs and can remove them; two fermatas in one bar are taken as a misread.
- Player: the bigger Play button that stands up out of the bar.
- tools/check_features.js: the card checks know the lesson after a wrong answer.

## 27 December 2026 (live, v1.19): the bottom menu gives under the finger and fills with gold
- Alex: "Ship the buttons update". The place you press sinks a little, gold rises through the word and the icon, the old place runs empty, and the next page carries on from there. New solid icons, silver on the bar, gold for the open page.
- Only the menu file changed. 21 press checks pass on the live copies. Not tried on a real iPhone yet.

## 27 December 2026 (live): the dial metronome
- **Changed** (Alex: "ship the one in beta right now"): /metronome/ is the dial. Turn the steel ring or tap a number; the scale is the traditional one, 40 to 208, with the Italian name under the number. A time signature with plus and minus above and below, beat squares in the site's yellow, a blue play button. Songs, timer, tap, quiet bars and the practice lesson are gone from the page; songs people saved stay in their accounts.
## 27 December 2026 (live): the finished dial, Play in the middle, the tempo names around it and the gold saxophone
- Alex: "ship this final design to the website".
- **Changed** (Alex): Play is the center of the dial, the number above it and the time signature below, all on one line. The number is centered by what the eye sees, not by its boxes. The bezel is untouched.
- **Added** (Alex: "I love the one on the right"): the seven tempo names around the dial, where a teacher's metronome has them; the one that is playing is white. Close to the bezel, with a shorter tail on the hand to make room.
- **Added** (Alex): the site's gold saxophone under ANDANTE, inside the ring of tempo names, where a watch has its maker's mark. Play is 30% larger.

## 27 December 2026 (test copy): the bottom bar feels pressed
- **Changed** (Alex: "make it look like we are pressing it - make the orangish color fill in slowly"): a place in the bottom bar gives under the finger, a warm light comes up, and gold rises through the word and the icon while the old place runs empty. Slide off and it runs empty again.
- **Fixed**: the bar disappeared between two pages until the next app had loaded. It is there as soon as its script is, and the gold goes on from where it was.
- **Prevented**: 21 new checks (tools/check_press.js).

## 27 December 2026 (test copy): what one live lesson showed
- **Changed** (Alex): a homework line is no longer finished by playing it once. It needs 5 minutes on it that day, and a line that names parts of a study (arpeggios, then the lick chorus) needs every part. A line the teacher set for "3 times" goes by the times; with a pass mark of 95% they have to be back to back, and a slip starts the row again. Theory, ear and reading lines need the minutes too.
- **Changed** (Alex): after a passed take the first button asks for more: "Go for 100%" under 95%, then "Try 10 faster". The next part or the next homework is under it.
- **Fixed** (Alex): the listener took an F natural for an F sharp. A note now has to be at its pitch for a fair part of its length, and a slide through it doesn't count.
- **Added** (Alex): a slider in the player's settings, Listening, for how far off a note may be: Relaxed, Easy, Medium, Close, Exact. A right note that is out of tune is shown in amber with how many cents flat or sharp it was.
- **Fixed** (Alex): on a scan, a short first bar was drawn with extra rests in front that neither the photo nor Fix notes had. The page shows the bar as printed now, and Fix notes says how long the count goes on first.
- **Fixed** (Alex): two fermatas on a scan that Fix notes didn't show. Fix notes shows a note's signs now, with a button to remove them, and two fermatas in one bar of a photo are taken as a misread and left out.
- **Added** (Alex): after a wrong answer in theory and ear training a little card says what it is, how to work it out on this very question, and what the picked answer would have been. In ear training both can be heard. The sprint's clock waits. Not in the level tests.
- **Fixed**: two saves to the account at the same moment could undo each other, so a finished line could open again the next day.
- **Prevented**: every lesson card for every wrong answer is read by a check (tools/check_why.js); new checks for the homework rule (tools/check_well.js), the listener and the scan.

## 27 December 2026 (test copy): the level path and a bigger start button
- **Added** (Alex, after watching a new student finish one level test and stop there): each level test now ends with the way to the next one, theory, then ear training, then sight-reading, and after the last with today's practice. My account starts a new student on it. Homework from the teacher stays on top. Piano leaves out sight-reading.
- **Changed** (Alex): the player's start button is bigger and stands up out of the bar. The bar is slimmer by as much, so the music keeps its room.
- **Fixed**: with homework, the word "Reading" ran out of its box in the Today row on phones.
- **Prevented**: 36 new checks (tools/check_levels.js), the whole path as a new student.

## v1.18.1 · 2026-12-27

### Added

- My account: a Today row (homework, theory, ear, reading) that ticks itself off, days in a row over all apps, and a cheer once a day when all of it is done.
- Theory and ear training: a sound and confetti for right answers, more for five in a row and for the daily question. A small speaker in the top right corner switches the sound off, and it stays off.
- The bottom menu folds away in one smooth move, and small bubbles show what is still open today.
- The metronome card has a button, "Open the full metronome": it opens the metronome's own page (/metronome/) at this tune's speed, and the tune stays open behind it (Alex, 27 Dec 2026).
- Checked as a release: 842 tunes on 4 screen sizes, 59 student checks and all feature checks. The feature checks ran in parts, because the long run reached its time limit.

## 27 December 2026 (live on the site): small fixes from Alex's phone
- **Fixed**: the booking bar on the Lessons page slid up and down without stopping. It hides while a Book button is on the screen, and it was counting its own.
- **Added**: that bar floats like a bubble now, on Lessons and the 13 city pages. Theory, Ear training and Sight-reading open straight into the app on a computer too; the title and words follow it.
- **Added**: the metronome has its own page, /metronome/.

## 27 December 2026 (test copy): the metronome's free account
- **Added** (Alex: "an email pay wall somewhere in the metronome"): the metronome stays free to use; keeping things asks for the free account. The second song, the whole practice week, and Speed up and Quiet bars after their first free day. The song that asked is saved when they come back. Songs and minutes go into the account. Sign-up offers practice tips by email, never ticked for them.
- **Prevented**: 15 new metronome checks and 4 account checks, the whole way out and back.

## 27 December 2026 (test copy): the tuner writes your notes
- **Added** (Alex's idea): a second view in the player's tuner, "Staff". Each note lands on its line or space as it is played, spelled and placed as the instrument reads it, with a ribbon that sits above the note when it is sharp, on it when it is in tune, below when it is flat. The page stops when the sound stops, a finger pulls earlier notes back, and it counts the notes in tune. The needle is one tap away and stays the first view. Straight link: `?tuner=alto&view=staff`.
- **Fixed**: the ear now hears the lowest notes of the clarinet (down to written low E) and the trumpet in their own books. They were outside the range it searched.
- **Prevented**: `check_features.js --only staff` (14) holds the written notes on alto, tenor, clarinet, flute and piano, the tuning, tongued repeats, fast notes and a quiet room. It caught repeated notes joining into one.

## 27 December 2026 (test copy): the metronome
- **Added** (Alex: "we should create a dedicated metronome app"; then, with a picture of the one he uses: "decode all the features"): `metronome/metronome.html`, in our own look. A wheel you turn for the speed, the number and Start in its middle, bars you tap for loud, medium, soft and silent. Meters (3/4, 6/8, 7/8 and nine more), clicks in a beat with swing, a cross rhythm, five sounds, volume, vibration where the phone allows it, a timer with the week's minutes, saved songs in order, a big view for the music stand, Speed up and Quiet bars you can set. "How to practice with it" is a five-step lesson, and each step sets the metronome and starts it. No page has it yet.
- **Prevented**: `tools/check_metronome.js` (21) holds the timing of every click, the wheel, the lesson, the songs and the timer, and that the main screen fits phones down to 320 wide.

## 27 December 2026 (live, v1.18): app mode on phones, one Menu button, more on one screen
- **Added** (Alex: "it looks a little weird having the menu and the account menu right next to each other"): one button in the menu bar on phones. Signed in, Menu carries the student's gold initial, and the menu opens with their account first. Signed out it starts with Sign in.
- **Added** (Alex: "why not just open into the app"): on phones, Theory, Ear training, Sight-reading and My account start right under the menu bar and use the full width. The page's title and explanation come after the app. The bottom bar is flat on the edge of the screen, so nothing shows above and below it, and its first place is You.
- **Added** (Alex: "I like how big it is but it feels like we can fit more info onto the screen"): My account and the theory and ear home screens keep their big numbers and lose their empty rows. Every tap target stays 44 px.
- **Prevented**: `tools/check_account.js` holds the one button, what the menu lists signed in and signed out, and that all of it fits a phone without scrolling.

## 27 December 2026 (test copy): "What's on your page?" in the scanner, first part
- **Added** (test copy only; Alex tapped Build it on the Upgrade room card "What's on your page?"): once a page is in the scan list, three picture buttons sit above Read: One line of music, Melody with chords, Piano. One is already chosen (Piano for a piano part; otherwise what this device scanned last, or One line of music), so most people only tap Read. Piano and the instrument go together: tapping Piano sets the part to piano, and tapping one of the others on a piano part sets concert pitch.
- **Added** (scan service v35, live only after a Cloud Build): the reader is told the kind. A page called Piano is never read a second time line by line and is not asked for hairpins, even when the first reading found one staff. The service's log line for each page says the kind and whether the page looked like it (counts only, never the music).
- Not built yet: the reader still runs every check on One line of music and Melody with chords. Which checks each kind can do without has to be measured on real pages with the AI switched on, and that is the next step on the card.
- **Prevented**: `tools/check_kind.js` (20) holds the three buttons, the likely choice, the tie with the instrument, what the reader is told, and that they fit one row on a 390-wide phone. `tools/check_kind_service.py` (10) holds that One line of music, Melody with chords and an older player get the same reading note for note, and that only Piano changes what the reader does. A first run of the scan gate failed every page: the nightly machine had no page reader installed (now a line under Lessons in BUILDER.md); with it, 35 of 35 rows pass.

## 26 December 2026 (test copy): the scanner takes PDFs, and music in 6/4
- **Added** (Alex: "the scanner app does not accept pdfs"): "Add a photo or PDF" in the scan form and in the guided first scan. A PDF with several pages shows them all, and the student taps the ones to read (up to 8; one with a free page a day). The PDF stays on the device: each chosen page is sent as a picture, like a photo. A locked, broken or blank PDF is said in words.
- **Fixed** (Alex and a friend, both on Liszt's Liebestraum No. 3): a page in 6/4 was read for three and a half minutes and then thrown away. 5/4, 6/4, 7/4 and 3/2 now open, play and click; running eighths in 6/4 share a beam by the half bar. MusicXML files too.
- **Fixed**: a page that can't be added says why on the full screen, until OK. It was one small line in the menu.
- **Fixed** (scan service v34, live only after a Cloud Build): a piano page skips the second, line-by-line reading. On that page the first reading had 202 of 204 notes right in 27 seconds; the second took it to 183 seconds and spoiled the last line.
- **Fixed** (Alex, about a friend with a new account whose one free page was spent on that 6/4 tune; player in the test copy, service v34): a free page that was read but could not open in the player is given back, and the person is told so. Twice a day at most.
- **Prevented**: `tools/check_pdf.js` (28) and `tools/check_meters.js` (27, with the Liebestraum page against a checked score) run before every release.

## 26 December 2026 (test copy): clarinet sight-reading
- **Added** (test copy only; Alex in the Upgrade room: "We need clarinet and piano sight-reading"): Clarinet joins alto, tenor and flute on the sight-reading page, with its own 80 levels. The notes start on open G, F and E, go down through the low register to low E (level 13), cross the break to B and C at level 14, reach the top of the staff by level 24, and end on high F. B flat in the staff (the throat note) waits for the key of B flat at level 31. Keys, rhythms, time signatures and dynamics arrive at the same levels as for the other instruments. The microphone hears the clarinet a whole step below what is written. No fingering help yet.
- A release of the sight-reading page does not release it: `CLARINET_LIVE` in `sight/sight.html` stays false until Alex has checked the note order.
- **Prevented**: `check_account.js` stopped a first version of the guard for a saved instrument the page does not have: My account shares that code, and signing out there would have hung. `check_sight.js` section 30 (138 checks now) holds the clarinet order, 400 lines across the 80 levels, the whole step down, and that a released copy does not offer Clarinet.

## 25 December 2026 (live, v1.18): Today's mix in the theory cards
- **Added** (Alex in the Upgrade room: "mix it, but also mix it while playing to the student's strengths and weaknesses"): Theory cards open with Today's mix for a student who has a level. One button, ten cards, no clock, and the week's days. The ten come from the saved scores: about half are cards that went wrong before, a third from decks the student knows, the rest new at their level; with no scores yet, all ten at their level. It changes during the round: a missed card comes back two or three cards later in another form (the same note in another notes deck, or another card of that deck), three right in a row make the new cards a step harder, two misses in a row a step easier. The end says in one line what got better and what comes back tomorrow.
- **Added**: one habit with the question of the day. If today's question is still open it is the mix's first card and counts as answered; after the question from My account, the next button is Today's mix. A finished mix marks the theory homework line.
- Not in ear training (`MIX = !EARS`). The theory level still moves only in the decks' own rounds.
- **Prevented**: `tools/check_mix.js` (41) holds each rule; on a copy with two rules broken it fails. `check_features.js --only cards` caught that its "home screen shows the new level" line read the first card on the page, which is now the mix; the line names the level card.

## 24 December 2026 (test copy): Funk, second draft
- **Added** (test copy only, `beta: true`): a Funk band style. A dark, damped electric bass (`dark: true`: treble off, bottom up) in short and muted sixteenths, ghost notes on the snare, kick and bass together, short chords, and space. First use of the electric bass. Alex decides by ear.

## 24 December 2026 (live, v1.17): one start button, and the tuner has its own link
- **Added** (Alex: "Is the tuner app easily openable from this link?"): `/play/?tuner=1` opens the tuner over a free tune, no code needed; `?tuner=alto` (tenor, clarinet, flute, trumpet, piano) also names the notes for that instrument on a new device. One tap on Start asks for the microphone.
- **Fixed**: on phones the Melody tab was cut to a sliver beside Play, Learn and Check me. The whole row fits from 360 wide.
- **Prevented**: `check_features.js --only tunerlink` holds both.

## 23 December 2026 (live, v1.12)
- Chord names no longer touch on small phones. The scan window offers "Create my free account" or sign in, in place of an emailed link (links already sent still work). Deleting an account also removes its lesson planners (complete once scan service v25 is built).

## 23 December 2026 (live, v1.13): the Welcome Booklet's scales
- Every exercise that goes through the keys shows its key by name, all twelve keys to tap (in the printed page's order), "Stay in this key" or "All 12 keys", and the other keys written out underneath; a tap on any of them opens it. Before, one scale showed with no name and the key picker was hidden in Practice settings on phones.
- Practice time on these exercises is filed with the key ("...-major-chr--bb"); My account and `send_planner.py --usage` print it as "Major scale in B flat". Scanned music still counts in the total without a name.

## 24 December 2026 (live, v1.16): notes the horn has, and a student's evening put right
- **Fixed** (Alex: "the low Bb scale has a note she cannot play the low A"): the Welcome Booklets' scales, thirds and four-note patterns (30 exercises: alto, tenor, flute) end on the root in the key at the bottom of the instrument, as the printed page does. In any other tune a key that goes past the instrument moves an octave, or can't be chosen.
- **Prevented**: `tools/check_range.js` opens every tune in every key and reads the notes drawn and heard; `publish_exercise.py` refuses an exercise that leaves the instrument in any key. Both run before every release.
- **Fixed** (Alex, with a student on the line): a blocked microphone showed one sentence and a Try again that did nothing (Safari asks again only after a reload). Now: the steps for the student's own browser, Reload and try again, and they are back at the same place. While the browser is asking, the page says so, and Close really closes. No microphone, or another app using it, is said as such.
- **Fixed**: in a window under about 600 pixels high the menu bar, the homework bar and Check me disappeared and did not come back. They step aside only while something plays.
- **Fixed**: minutes on a scanned piece were lost unless it was linked to its homework line first. They are kept, and go to the line when the student links it. A scan whose name shares words with a line finds it by itself; Change offers every line that is played; Practice on a "scan" line offers the pages already on the device; choosing the piece that was already open works.
- **Fixed** (scan service v32, live 23 Dec Pacific): My students shows every account from the moment it is made, under New until the first planner, with minutes and the address a planner goes to. Brothers and sisters on one parent's address are separate rows.
- Hairpins and words on scans: `AAM_INK=1` set by Alex on 24 December (the service reports `ink: true`). Not yet seen on a real photo.
- Checks: `check_range.js`, `check_student.js` (59), `check_planner_api.py` (74), `check_account.js` (195).

## 24 December 2026 (live, v1.16): homework for every day
- **Changed** (Alex: "that exercise and homework is supposed to be everyday not just one time"): a homework line is done for today, not for the week. The next day it is open again, starts at 0 of its 5 minutes, and gives the same reward. Each line keeps the days it was done: seven circles from the lesson's day on My account and in the well-done pop-up, "4 days this week". Nothing is crossed off except things to bring or buy, and lines marked `once` in send_planner.py. Speeds, best scores and steps stay from day to day; "3 times" is counted per day.
- **Changed**: a line done on one or two days only is suggested for the next planner again (service v32). My students shows each line's days.
- **Changed** (Alex, on the swung major scales): "Eighth notes: even / swing" stays in Practice settings, and one choice now covers a whole Welcome Booklet instead of one page. A second switch beside the instrument's name was tried and taken out: he found the setting and prefers it there.
- Checks: `check_days.js` (19, a whole lesson week with the clock moved on), `check_features.js` group eighths.

## 24 December 2026 (live, v1.17 and before): the menu that slides away, one start button, more of the page from a scan
- **Added** (Alex: "did you brainstorm ideas to have the X scrolling on the website as a whole and the app?"): on phones the site's menu bar slides away going down a page and comes back going up. In its place: Menu and one gold button, Book a free lesson (Start homework for a student with homework). Never beside the page's own booking button, over a form, on the booking page, or on the play-along. Computers keep the menu bar. The apps' folding bar moves the same way.
- **Added**: "New homework is here" drops in from the top when a new planner has come. Seen once, or begun, it is gone. Not during a round.
- **Added** (a student pressed Learn, heard nothing and pressed Play): one start button. Play, Learn and Check me above the music only choose; the big button below starts the chosen one, says which (Play, Learn, Record) and is Stop while anything runs. After Learn is finished Play is chosen by itself. Check me now works on any one-line tune, not only homework, and asks the same question: Record myself or With the band.
- **Added** (needs the scan service v31): hairpins and words (rit., a tempo, dolce) on one-line scans, from a question of its own to the AI model. Only known words of music are taken. Not tried on a real page yet.
- Checks: `check_menu.js` (34), `check_start.js` (90), `check_ink.js` (16), `check_ink_service.py` (8).

## 24 December 2026 (live, v1.15): My account on one screen, and a bar that folds on phones
- **Changed** (Alex: "i want to see everything easily at one glance"; he picked layout A of three): My account is two rows. Row 1: the one thing to do next, ready to start, and the week. Row 2: Theory, Ear training, Sight-reading and My music, each with where the student stands, one tap to go on, and a drop-down. Homework, history, books, stars and settings wait in drawers, one open at a time. The teacher switches between My students and My practice. A link can open a drawer: `/account/?open=hw`.
- **Added** (Alex's recording of X): on phones a bottom bar with Home, Play, Theory, Ear and Reading. Scrolling down folds it into Home and one gold button (Start homework, or Daily question); scrolling up brings it back. Signed-in students only; hidden during a round, a line or a pop-up; the play-along keeps its own play bar.
- Checks: `check_account.js` section 11.

## 24 December 2026 (live, v1.15): slurs and dynamics on scans, better wrong answers
- **Fixed** (live since 22 December): Ear training, Name the interval, asked the same interval every time, so the first answer was always right. A letter had got into the card's weight.
- **Fixed** (Alex: "most of the multiple choice options are very close to each other"): wrong answers are now different slips (a step off, a line or space skipped, further off), not the nearest notes. On Expert, cards with every answer within a whole step went from 92% to 1%, and two names for one sound (C sharp and D flat) from 58% to 8%. The right answer no longer sits in the middle or in one place more than chance.
- **Added**: slurs, dynamics, hairpins (files only), dots, accents, tenuto, fermatas and trills are kept from a scan or an uploaded file, drawn, and p and f are heard. The note reader had marked them all along; the player dropped them. Piano pages: not yet.
- Checks: `tools/audit_choices.js --gate` (and `--ear`), `tools/check_ink.js` (7); scan gate 47 of 47.
- Tried and not taken: note reader homr 1.0. It reads long rests better, but took Alex's Fly Me to the Moon photo for piano music (37 of 47 gate rows).

## 23 December 2026 (live, v1.14): My students, and homework by week
- **Added**: My account has two tabs for homework: This week (only the newest planner) and History (one short row a week: date, lines done, minutes; a tap opens the lines and the PDF; four show, then Show older).
- **Added**: My students, only for the teacher's own sign-in: each student's week in one row, then line by line with speeds and minutes, History, and Keep, New goal or Drop for the next planner. Try it with made-up students at /account/?beta&sample=1.
- **Added** (scan service v29): `/studio`, `/studio-choice` (the sign-in token decides who may), choices in `/usage`; `send_planner.py --carry chosen`.
- **Fixed** (service v30, found with a real student before the release): a homework line without a Practice button can't be seen by the app, so it is never counted as not practiced; it says so instead.
- Checks: check_account.js (153), check_planner_api.py (70).

## 23 December 2026 (live, v1.14): from week to week, and a question of the day
- **Added**: an unfinished line can be carried into the next planner with what was earned on it (speed, best score, good times). My account and the homework list say "From last week"; the old planner says where it went and closes with "2 of 3 done".
- **Added** (scan service v29, needs a Cloud Build): `/planner` takes `{"carry": ...}` lines, `/usage` returns the last eight planners. `tools/send_planner.py --checkin <email>` prints how the last planner went, what to do with each line, and week by week; `--carry 3`, `--carry '3 bpm=90'`, `--carry '3 = new words'`.
- **Added**: one theory and one ear training question a day at the student's own level, from My account (`?today`). Kept by day with the scores; a miss comes back in the rounds. No level yet: the level test comes first.
- Checks: `check_today.js` (31), check_planner_api.py (61), check_account.js (118).

## 24 December 2026 (live, v1.14): speed steps to the goal tempo
- **Changed**: the tempo a teacher puts on a homework line is the goal, not where Practice starts. The first time, the student is asked where they can play it clean: about 60% of the goal, their own speed, or learn the notes first. After that it opens at their last clean speed.
- **Added**: about five steps to the goal in the homework bar. A clean take (80%) earns that step and every one below it, and offers the next. One clean take at any step, or five minutes of practice, finishes the week; the gold star is for a clean take at the goal. Under 80%: stay, or drop a step.
- **Added**: the planner line and the teacher's report say "started at 60, now 80, goal 100".
- Check: `tools/check_steps.js` (27).

## 24 December 2026 (live, v1.13): the screen stays on; Check me is a pop-up
- **Added**: the phone's screen stays on in every app and on My account from the first touch, while the band plays, the microphone listens or the student touches the page. Ten quiet minutes later it may sleep again. Phones may refuse (low battery).
- **Changed**: Check me opens a pop-up over the music that needs an answer: Record myself, Play with the band or Not now. A tap beside it doesn't close it.
- **Fixed**: the well-done pop-up was stretched tall on iPhone, with a ring around its button.

## 23 December 2026 (live, v1.13): homework with Practice buttons
- **Added**: every line of a student's planner on My account has a Practice button that opens what it needs: the tune (in the key and at the speed the teacher set, without the booklet's code), the scanner, theory, ear training or sight-reading. A line with no link asks: scan the page, or find it in my play-alongs.
- **Added**: the minutes practiced show on each line, and in the play-along a bar names the homework line, counts its minutes and has a Done button. A student's own scan can be a homework line.
- **Added**: the homework list opens inside every app (tap the homework bar, or My homework at the top of the round button's menu), and Done becomes Next, which goes straight to the next line. Theory, ear training and sight-reading show the same bar.
- **Added** (scan service v28, needs a Cloud Build): `/planner` takes links per line and can email "Your homework is ready"; `/planner-go` adds links to a planner already sent; `/usage` returns the minutes per line. `tools/send_planner.py`: `>> tune ...`, `--find`, `--link`, `--notify`.

## 23 December 2026 (live, v1.13): the music stays readable, and well done
- **Fixed** (Alex, playing his F major scale): when only one line of music fitted on the screen, the page turner moved to line 2 but the white cover stayed under line 1 and hid everything. The cover now follows the line being played.
- **Fixed**: on a phone on its side the music box was 10 pixels tall, in the live player too. The heading and the extras step aside until at least a line fits.
- **Added**: during a take only the music and Stop are on the screen; while the band plays, extras step aside when fewer than two lines fit.
- **Added**: a well-done moment when homework is passed, practiced or finished: a star, the score, how much homework is done and a button that names what comes next. "3 times" in the teacher's words counts good times through (several in one recording count). On a homework line the booklet's own Next is hidden.
- **Prevented**: `tools/check_reading.js` goes through every bar of a tune on up to eight screens and fails when a bar is hidden. 842 of 842 tunes clear at 395 x 659 in a take; one tune of every kind clear on five screens.

## 23 December 2026 (live, v1.13): homework is done by playing it
- **Added**: Record myself. No band and no count-in; the take is read on the device after Stop, split into notes and matched to the page in order, at any speed. Pauses and bars played again cost nothing. The sound never leaves the device.
- **Added**: homework lines finish as Passed (80% of the notes right in one take), Practiced (the microphone heard them play the page for 5 minutes) or Marked by student (only after 5 minutes on the line). Theory, ear training and sight-reading mark themselves when a round reaches 60%. The teacher can set min=, pass=, bars= and times= per line.
- **Fixed**: Play it through scored a student who fell behind the band as wrong. The recording is now read as well, the page is marked at the student's own speed, and the app keeps listening after the band has finished.
- **Checks**: `tools/check_record.js` (36), `tools/listen_lab`.

## 23 December 2026 (live, v1.13): sign in and sign up on one screen
- **Fixed**: "Create a free account" sat below the fold on the sign-in page. It is now in the sign-in card, under Sign in; the five apps are a short list beside it (under it on phones), and the page's title band steps aside until the student is signed in. Both forms and their buttons fit the first screen at 1640, 1366 x 650, 1280, 390 and 360 wide (checked in `check_account.js`).

## Unreleased

### Added
- Blues Études Vol. 1 (alto, tenor, flute; locked by their codes): 19 of the 24 tunes match the improved books of 28 December: clearer accents in Études 1, 2 and 8, a few new bars in Études 4, 5 and 6, easier low-note fingerings on tenor in Études 3 and 8, and Étude 4 at 128.

### Fixed

### Prevented

## Metronome and student list fixes · 2026-12-27, afternoon

### Fixed
- Metronome: it could open silent, because the volume had been brushed to zero and saved. A visit now never starts under 25. The volume is a tall bar to press or drag, with - and + at its ends that keep a finger off the edge of the screen (an iPhone's swipe back), and each change is heard.
- Metronome: nothing grows when Safari's bar folds away (the black gap under the app). The blue ring and the - and + beside the wheel are gone, and so is the text about practicing under the app.
- My students: someone with an account who has not opened their planner, or who practiced in the last four weeks, stays in the main list even when the planner is older than four weeks.

### Added
- Metronome: a tick in the finger for each step of the wheel (Android, and iPhones on iOS 18 and later). Alex tried it on his iPhone and said ship it.

### Added (test copy, waits for Alex)
- Theory and ear training: a sound and confetti for right answers, bigger for five in a row, the daily question and a strong round. In ear training the sound has no pitch. On/Off in the settings.
- My account: a Today row (homework, theory, ear, reading), days in a row over every app, the bars and minutes arrive with movement, a cheer when today is all done.
- Bottom menu: folds in one smooth movement; bubbles for what is open today; no white strip under it.

## Metronome with a free account · 2026-12-27

### Added
- The metronome's free account is live: speed, meters, clicks, sounds, the timer, the big view and the lesson stay open to everyone; saving a second song, the whole practice week, and Speed up or Quiet bars after the first day ask for a free account. Songs and minutes are saved in the account (database rule published the same day).
- Metronome in the menu's free apps, and as the sixth app beside the sign-up form.

- Sign-up offers "Email me Alex's practice tips too", never ticked for anyone. The address goes to the mailing list only after its owner clicks the confirmation link.

### Prevented
- The unfinished "Studio policies" box on My account stayed in the test copy: only the metronome's lines were released.

## v1.18 · 2026-12-25

### Added

### Fixed

### Prevented

## v1.17 · 2026-12-24
- One start button: Play, Learn and Check me choose, the big button below starts and stops. The whole tab row fits on phones from 360 wide. `/play/?tuner=1` opens the tuner. Funk stays in the test copy. Details in the sections above.

### Added

### Fixed
- Bullet lists in the printed books (24 Dec 2026, generators only, not republished: the PDFs students download are unchanged): the dot in front of each line was the only thing in the books drawn in a font outside the house pair (Helvetica, ReportLab's own default). It is now in DejaVu Sans, the body font, and a shade rounder and darker. Welcome Booklets pages 3, 4 and the fingering chart's "How to read" box; Beginner Booklets and Book 2 the same pages; Christmas Tunes page 2. Same words, nothing moves.

### Prevented

## v1.16 · 2026-12-23
- Homework for every day with the days counted; piano scans keep slurs, dynamics and signs in both hands; one even/swing choice for a whole Welcome Booklet; no key asks for a note the instrument does not have; the microphone, short-window and scanned-homework fixes; every account on My students. The one start button and the website's sliding menu are not in it.

## v1.15 · 2026-12-23
- Ear training asks different intervals again; wrong answers with variety in theory and ear training; slurs, dynamics and signs from a scan on one-line parts; My account on one screen; the folding bar on phones. Details in the sections above.

## v1.14 · 2026-12-23
- Speed steps to the goal tempo, planners from week to week, the question of the day (theory and ear), My students. Details in the sections above.
- The release was held twice by one feature check that pressed the Play it through button during a take, where only the music and Stop are on the screen since 23 December. The check now presses Stop.

## v1.13 · 2026-12-23
- **Fixed** (22 Dec 2026, released): on a bad connection a device could write over the level or the booklets saved in a student's account; practice minutes played offline could be lost.
- **Fixed** (22 Dec 2026, released): two chord names in one measure no longer touch on small phones (nine tunes; `fitChords`).
- Planners in student accounts: the scan service has `/planner` (teacher code; PDF + homework lines, matched by the student's sign-up email; waits if they haven't signed up), `/planner-list` and `/planner-delete`; files in the private bucket under planners/<email>/, records in Firestore planners/. `tools/send_planner.py` sends from a planner chat. My account shows Your planners (this week's open, earlier folded), Open planner (PDF), tick homework. Rules: `tools/firestore.rules`, `tools/storage.rules`. Checks: `tools/check_planner_api.py` (12), check_account.js (18).
- Accounts across the site (test copies, not installed): a My account page (`account/page.html` built by `tools/build_account.py` with the sight page's sign-in code: Hi <name>, email, sight-reading level, section, stars, streak, lines, days this month, edit first name, change password, sign out, delete) and an account button in the site's menu bar (`account/header.js`, loaded by `account/header-loader.html` from WPCode: Sign in / Hi <name> with My account, Sight-reading, Sign out; a round button with a green dot next to Menu on phones). Checks: `tools/check_account.js` (12).
- Sight-reading: free accounts (test copy). Create an account with email and password, confirm by email, sign in, reset a password, sign out, delete the account. Progress (level, stars, bests, days played) is saved to the account a few seconds after any change and merged when signing in on another device. Firebase loads only when needed. Rules in `tools/firestore.rules`; checks use stand-ins in `tools/test_fb/`.
- Sight-reading: the levels are now the sight-reader's own curriculum (`tools/sight_curriculum.py`), not the booklets: 80 levels in 8 sections of 10 (each section: 8 levels that add one thing, a speed round, a 16-bar section check), one ladder for every instrument with its own note ladder (sax low B♭ to high F, flute low C to high A). Section arrows on the start page; the warm-up climbs Level 3, 17, 45; saved progress moves to the level with the same notes. Pool size, leaps, tempo range, line length and help (names, cloud, lit-up Hear it, click) are set per level. Bands refit for 80 levels with no cliffs (at most 10% harder a level). A wrong note right after the same note is no longer marked right.

### Added
- Blues Études Vol. 5, R&B and Rock & Roll (21 Dec 2026): 24 étude tunes (`be5-1` to `be5-8`, alto, tenor and flute) and six library entries (a book and a free sample with Études 5 and 2 per edition), written by `tools/publish_etudes.py` from the CPO's volume data; locked by their codes, so nothing shows for a student until a code is given out. Études 6–8 are straight-eighth soul and funk and open on Medium Swing until the publisher reads a band key; the book tells the student to pick Soul Jazz.
- Sight-reading help by level: levels 1-5 show the letter name under every note (Hide/Show note names, kept per level; the button is there up to level 9); levels 1-6 and the warm-up show the blue cloud on the note to play, waiting on the first note in the count-in; Hear it lights up the notes up to level 12; levels 15-17 play the click for the count-in only, so the student keeps the beat.
- Sight-reading start page (test copy): instrument, level and Start reading. The level shows one short line of what's new and a 4-bar sample near the middle of its difficulty; Length and Speed are gone (8 bars up to level 9, 16 from level 10; the tempo comes from the difficulty number). Line of the day: the same line for everyone at a level, new each day.
- Sight-reading warm-up: a first visit plays three short lines that climb (level 2, then up 3 levels after 85% or 1 after 70%, stopping when the score drops), says "You read at Level N" and starts one level lower so the first line goes well. "I know my level" skips it. The microphone note says nothing is recorded.
- Sight-reading reading screen: a tempo slider (60% to 130% of the level tempo) shows the difficulty and whether a take counts toward the next level or is practice. Stars at 60, 75 and 90% for takes that count; best score per level; longest run of right notes; "new best".
- Sight-reading daily goal and streak: 3 lines a day with a ring on the start page and the reading screen, days in a row with up to two rest days a week, best streak, and a "Today's goal done" moment. Practice takes and takes without the microphone count for the day.
- Sight-reading level up: "Level N unlocked" with what the next level adds, and a picture card for home with no name on it (saved, or shared on phones that can).

### Changed
- Sight-reading: each level is named by what it adds to the reading ("New notes: C and D", "6/8 time · Keys of E minor and D minor") with a line listing everything it uses (notes, keys, time, rhythms, dynamics), instead of the booklet unit's title ("Book 2 · Unit 1: Warm-up: loud and soft"). Two saxophone levels that added nothing new to read are gone: 17 levels (flute 9).
- Sight-reading: lines are 8 or 16 bars (was 4 or 8). A 16-bar line is four phrases with a full stop halfway; the page follows the bar being played. Old 4-bar links still open a 4-bar line.
- Sight-reading: every line is now written as a short tune instead of a string of notes: 4-bar phrases (a question and its answer), a chord plan from I, ii, IV, V and vi that ends V to I, an opening motif that comes back the same or moved to the next chord, chord notes on the strong beats with steps between, one high point past the middle, and the home note at the end. Minor keys raise the leading tone over the V chord when the book has taught it. Line links made before this open a different line.
- Sight-reading: nine tune types instead of one. 8 bars: question and answer (the answer opens like the question), question and a new answer, idea-repeat-build (a 2-bar idea, the idea again, then shorter pieces and faster chords to the end), call and response, sequence (one bar moved a step at a time), and a free line with no repeats. 16 bars: song form AABA, song form ABAC, and a long question and answer. Lower levels lean on the simpler types; the reading screen names the type ("Call and response · Difficulty 3.6"). A bar that will come back higher or lower is written with room to move, so sequences hold.
- Sight-reading: every line has a difficulty number (notes, rhythms, accidentals, ledger lines, big leaps and the low and palm-key areas, times how many notes a second), shown on the reading screen and sent with each take. Each level has a band, and the click is set per line so it lands in it: the click now rises with the level (about 64 at level 1 to about 90 at the top) instead of being slowest at the top. `tools/calibrate_sight.js` works the bands out again after any change to the engine.

### Fixed
- Welcome Booklets, page 6 (23 Dec 2026, generator only, not republished): the “How to practice it” list under the Chromatic Scale had uneven gaps (a one-line tip had more room under it than a two-line tip) and wrapped short of the right margin. Every tip now sits the same distance from the one before it and the lines run the full width of the text; alto, tenor and flute. Same words.
- Sight-reading: a wrong note just before the same note again was marked late instead of red (the next note's start counted for it).
- US spelling in the player (20 Dec 2026, test copy only): the key under Play it through says "Tap a colored note to see what happened." (was "coloured"), and the key under a chord & scale study's improvising line says "Passing tones in gray" (was "grey"), as in the printed books since 18 Dec.

### Prevented
- New check `spelling` in `check_features.js`: reads the words of the player (not its comments or code names) and fails on a British spelling. The live player fails it on the two words above.

## Ear training · 2026-12-22 (v1.12: cards, menu, accounts)

### Added
- Ear training at /ear-training/: 13 decks in five topics (notes and melodies, rhythms, intervals and scales, chords, jazz ears), a placement test and an Ear Level from 1 to 15. After a miss, every answer can be tapped and heard.
- "Ear training" in the menu, a link between Theory and Ear training, and ear scores, levels and minutes saved to the account.
- A clock in both placement tests: 20 seconds a question, 30 for the ones to work out or listen to. It stops while the page is hidden.

### Fixed
- Signing out keeps cleared decks and levels when it joins this device's theory scores to the account's.

## Theory cards · 2026-12-22, button fix

### Fixed
- "Hear it" and "Hear it again" on the theory cards made no sound; they play the card's sound now. A check taps the button on every deck that shows it.

## Theory cards · 2026-12-22 (v1.12, cards only)

### Added
- Theory cards in five topics: Notes, Rhythms, Keys, Classical theory and Jazz theory, with 16 new decks at four levels each, fitted to the student's instrument.
- A placement test: it starts very easy, gets harder, and three misses in a row end it. "I don't know yet" means nobody has to guess.
- A Theory Level from 1 to 20 that goes up with strong flash-card rounds and never goes down with practice; saved to the account.

### Prevented
- `tools/verify_theory.py` (every card against music21) caught a 4/4 measure with five beats in Finish the measure before a student saw it.

## v1.12 · 2026-12-19

### Added

### Fixed
- In Learn, the fingering card could cover the note to play at the right end of a line. It now moves left, below or above that note and is never over it (Alex's new student, 19 Dec 2026).

### Changed
- While Learn listens, both Play buttons are hidden ("Learn is listening. Tap Stop to play with the band."); they come back when the line is finished. The space bar no longer starts the band during Learn.

### Prevented
- New check `learnfix`: on a phone with Fingering on, the card never covers the note Learn waits for, and Play stays hidden while Learn listens. The old player fails it at the note on the right edge.

## v1.11 · 2026-12-19

### Fixed
- **Piano scans** (19 Dec 2026, test copy only, `?player=test`; Alex: "it got a few notes wrong but i dont see any of the note fixer or lead sheet notation anywhere"). Fix notes and Chords & repeats were switched off on every scanned piano piece. Now:
  - **Fix notes** opens on piano scans with a Right hand / Left hand switch. Each hand is shown in its own clef, one bar at a time, and every button works on it (sharp, flat, natural, up/down a line, longer/shorter, dot, triplet, rest, delete, add, Undo, Hear this bar). A chord is named with the note the pitch buttons move: "Chord note ›" picks the next one, "+ Note" adds a third above in the key, "− Note" takes the picked one out. Done writes both staves again.
  - **Copy report** works on piano scans: each bar's two hands, as read and as fixed.
  - **Chords & repeats** opens on piano scans: typed chord names show over the right hand.
  - The AI's chords and repeat signs from the photo are now used on piano pages too (its note check still is not), and a scanned piano piece follows its repeat signs instead of playing straight through.
  - Checks: `check_features.js --only pianofix` (12 checks, now part of the scan gate); scan gate 47 of 47 rows.
- Scan service v21, not yet built or tried on a real scan (17 Dec 2026): **the number over a long rest.** The note scanner can only write rests of 2 to 10 bars,
  so the 15-bar rest that opens Holst's Chaconne came out as 11 (a stray bar and a 10) and every bar number after it was 4 low. Where the scanner
  wrote a long rest, the AI model is now shown a close picture of that line and asked for the printed numbers; they are used only when it sees as
  many long rests on the line as the scanner did. Tested with a stand-in answer on the Holst page: 15 bars, first notes in bar 16. Off with `AAM_AI_RESTS=0`.
- US spelling in the printed books, generators only (18 Dec 2026, not republished: the PDFs students download are unchanged): four British spellings a student would read are now the US ones the rest of the books and the player use. "grey notes" is "gray notes" under Scale Choices (every chord & scale study, and the Blues page of the Welcome Booklet: page 23 alto and tenor, 25 flute); "How to practise a lick" is "How to practice a lick" (studies with licks); "Practise the left-hand jumps" is "Practice ..." in the practice note of piece 10, Musette in D (Graded Repertoire Level 1, page 15); "Each bar is labelled" is "labeled" in the example study. One word each; no page moves. New: `python3 tools/check_us_spelling.py <built PDFs>` reads the words of the built books and lists British spellings; all ten books and the example study: clear.
- Graded Repertoire Level 1, generator only (19 Dec 2026, not republished: the PDF students download is unchanged): the contents list on page 3 now looks like the contents list of the Welcome Booklet and Christmas Tunes: each piece's number in a rounded colored badge, the title in bold, the page number in the same color. Same words and rows; only page 3 changes.

### Added
- **Note letters** (19 Dec 2026; Alex: "the option to toggle writing the letters above or below the notes"): a chip in the settings, "Note letters: off / above / below", kept on the device. The letters are the note names as the instrument reads them; a tied-on note gets none. Offered on every one-line tune where Learn is offered (the beginner booklets and others); a duet has off / above only; piano pages do not have it.
- **Choosing lines, then measures, before a scan** (18-19 Dec 2026, scan service v23): a page comes up with each line as a button ("Which lines do you want?"), then each chosen line cut from the photo with a button on every measure ("Which measures?"). Only those are read, which is faster. Where the reading's lines or measures differ from the photo's, that line is kept whole and the piece says so.

### Fixed

### Prevented

## v1.10 · 2026-12-17

### Added
- **Free scanning by emailed link, with a guided first scan** (17 Dec 2026; scan service v20; Alex: "ship", 17 Dec):
  - **guided first scan.** The mailed link (or `&first=1`) opens a full-screen, two-step screen in place of the menu: pick the instrument,
    then one big button (on a phone, "Take a photo" opens the camera). The page is read at once and the piece opens with five pointers: Play, speed,
    Learn the notes, Play it through, Fix notes. Skip closes it. The email button waits a minute after sending and says the email can be slow.
  - the instrument picked before the email is remembered, so the mailed link opens straight on the photo step.
  - the guided first scan on a device with no link and no code asks for the email on step 2 (it used to take the photo and then refuse).
  - with a free pass on the device the scan form no longer asks for a code or scan phrase; "I have a code" brings the box back (Alex, 17 Dec).
  - Scan service: `POST /pass` takes an email address and mails a link (MailerSend, key in `MAILERSEND_API_KEY`) that holds a signed pass, good for 90 days. `/scan` takes `code=pass:<pass>`: one page a day per address, 40 pages a day for all passes together; a page that was not read is given back. Nothing is stored; the counts live in the running copy and start again when Cloud Run starts a new one. Codes and the scan phrase work as before.
  - "No code? Scan one page a day free" in the scan form asks for an email address; the mailed link (`?pass=`) is kept on the device, leaves the address bar and opens the scan form. A student's code always wins over a pass.
  - Checks: `tools/check_pass.js` (18 points); the pass logic of the service was tested with a stand-in mailer (18 points); `tools/scan_gate.py` passes 47 of 47 rows.
  - Not yet: a real email (needs a Cloud Build run), addresses added to the MailerLite list, a count that survives a restart, the public scanner page.
- **Remove your own tunes with a small x** (16 Dec 2026, test copy; Alex: "lets just add a little X button so we can delete one or do group deletes"). In My tunes, each tune under My music has a small x. Tapping it crosses the tune out (tap again to keep it); a bar appears with "Remove N tunes", "Select all" and "Cancel"; one OK removes every marked tune from this device. Booklet tunes have no x. New checks in group `mine`.

### Fixed
- Alto sax audition piece 1, practice exercises, generator only (17 Dec 2026, not republished: the PDF students download is unchanged): page 1 opened with a title block of its own (the title on top, "Practice exercises" in amber under it, a short thin rule). It now opens with the series' page heading, the one on the text pages of the Welcome and Beginner Booklets: "PRACTICE EXERCISES" small, spaced and amber, the title under it, and the amber rule. The same words, the same four pages and page turns; only page 1 changes.
- Alto sax audition piece 1, practice exercises, generator only (16 Dec 2026, not republished: the PDF students download is unchanged): the exercises were stacked tight from the top of each page and the leftover space all fell at the foot (about 60 pt under exercise 5 on page 2). Pages 1 to 3 now spread it between the exercises, a few points a gap, as the other booklets do, and room of about 80 pt or more at the foot of a page becomes staff paper with the same label as the Beginner Booklet (none of today's four pages has that much). The music, the page turns and page 4 are unchanged.

### Prevented
- A fifth page in the audition practice booklet (17 Dec 2026; caught by building with a dummy code and comparing pages, before the commit): the series' page heading is 8 pt taller than the old title block, and page 1 with the code line in its introduction had 7 pt to spare, so exercise 2 moved to page 2 and the booklet grew to five pages. A plain build, which has no code line, still showed four. The gap under the introduction is now 14 pt, not 18.

## v1.9 · 2026-12-15

### Added
- **A much stronger photo scanner** (reading service versions 10-19, 14-15 Dec 2026, from Alex's Fly Me to the Moon and Donna Lee scans). Every staff line is read again on its own, enlarged; a line the scanner skips is found and read; bars that do not add up are written out again from a close picture of their line by the AI (triplets included); the AI reads the chords, signs, double bars, To Coda and Coda over the scanner's own bars, and music checks what it says (a Coda's opening chords place the To Coda, a lone start repeat is a double bar, triplets over five-note guesses); flat keys keep their flats on every line; the printed time signature wins over the scanner's guess (Donna Lee was coming out in cut time). A release gate runs every real page and recorded AI answer before any change goes out.
- **Note fixer: sharp, flat and natural buttons**, small arrows that move a note a line or space, and one note inside a triplet can be tapped and changed on its own (15 Dec 2026, Alex).
- **Copy report** in the note fixer: the scan's reading, the bars fixed by hand and the AI's answers, to paste for a teacher or for the scanner's tests.
- **The AI reads over the scanner's own bars** (14 Dec 2026; reading service version 9 and the test copy; Alex's fly test4 report: "still a lot wrong"). Two separate AI calls each counted the page's bars for themselves and disagreed with the scanner: the road-map call ran Em7 and A7 into one bar on line 7 and gave the Coda 3 bars to the scanner's 6, so the Coda's chords and its sign were dropped again; the note check gave nothing back in its 40 seconds, so the C sharp was not filled. Now one call, after the scanner, is shown the photo and the scanner's reading line by line and bar by bar (with misread clefs already named as treble), and fills in each of the scanner's bars: chords, repeats, endings, segno, To Coda, Coda, D.S./D.C., double bars, section letters, other music, and a check of its notes with the bar as printed. The two always line up. It may take up to 150 seconds (`AAM_AI_ANNOTATE_WAIT`); the old road-map reading stays as the fallback, and a failure reason travels with the reading into Copy report. Uses of the AI's reading of a bar, all named under the music to check: a rest it reads as a note is filled; a bar the scanner read as nothing but rests takes the AI's bar; a pitch it is sure of, one or two notes a whole step or less off with the same rhythm, is put right; a long note the scanner split into two bars is joined back. On Alex's page this puts right bars 8, 12 and 24, joins bar 38 into 37, and gives the Coda its chords and its place in the road map.
- **Lead sheets: missed notes, double bars, section letters, and a scan report** (14 Dec 2026; reading service version 8 and the test copy; Alex: "it makes no sense why you are missing notes like the C# and unable to add double bar lines and codas ... fix it"). (1) The note check now also gives the AI's reading of each bar it flags. Where the scanner read a rest and the AI reads a note (or several notes that fill that rest exactly) in the same place, the note goes in, and the page names the bar to check. A note the scanner did read is never changed by the AI. On Alex's Fly Me to the Moon this puts back the C sharp on beat 4 of bar 8. (2) The road map asks for double bar lines and boxed section letters (A, B): both are drawn. (3) Fix notes has **Copy scan report**: each bar as the scanner read it and as it is now, which bars were fixed by hand, the AI's flags and fills, the chords and signs, and the AI's raw answers, on the clipboard to paste to Claude. Nothing is sent anywhere. Tunes scanned before today list every bar as it is now. Needs the Cloud Build trigger run (version 8) for (1) and (2).
- **The note check: an AI model compares each scan with the photo, and only logs** (14 Dec 2026; reading service version 7 and the test copy; Alex: "add the ai layer and have it log flags for now"). After the scanner has read the notes, a Claude model is shown the photo and the reading, bar by bar, and lists the bars where pitches or note lengths differ. Nothing is shown to the student and no note is changed. The flags ride along with the reading and stay on their bars; when a student puts bars right with Fix notes, Analytics hears counts only (bars fixed, bars flagged, flagged and fixed, by kind). The service logs counts only. No photo, no music and no name is kept: the scan form's promise holds. It adds one model call a page and holds the reply back by at most 40 seconds (`AAM_AI_CHECK_WAIT`); `AAM_AI_CHECK=0` in Cloud Run switches it off. This measures the reader and the model against each other; it does not retrain the reader. Not run against the real model yet (no key in the workshop).
- **Bar numbers on every piece** (14 Dec 2026, test copy; Alex: "lets just have a small number at the beginning of each new stave line"). Every line of music has the number of its first bar, small and grey, over the clef. It is the number printed for that bar; a line that opens with a pickup bar gets none; a piano system gets one, not one per hand; where a section letter starts the same line, the number stands after it.

### Fixed
- Christmas Tunes for Flute, generator only (15 Dec 2026, not republished: the PDF students download is unchanged): on page 2 (What's Inside) the heading "How to learn a tune" sat 14 pt under the last line of the contents list, tight against it, while the page ended with room to spare. The room left at the foot of the page now goes above that heading (24 pt) and above the box "For a parent or teacher", which ends 16 pt above the footer rule, as the tip boxes on the tune pages do. Only page 2 changes.
- Graded Repertoire, generator only (14 Dec 2026, not republished: the PDF students download is unchanged): the second page of the four two-page pieces (7, 8, 11 and 12; pages 11, 13, 17 and 19) began with one small grey line above the page margin, "7 · Minuet in G ... (continued)". It now begins like the continuation pages of the Welcome Booklet: a small line in the strand's colour ("PIECE 7") and the title in bold, "Minuet in G, BWV Anh. 114 (continued)", inside the margin, with the music starting under it. The notes are the same size. One page turn moves: piece 11 (Minuet in G, BWV Anh. 116, ten lines) was four lines then six, and is now five and five, so its second page starts at bar 21 instead of 17.
- **The Coda of a scanned lead sheet** (14 Dec 2026, test copy; Alex, Fly Me to the Moon rescanned: "the coda part needs work"). Three faults. (1) The scanner split the Coda's last whole note into two bars, so that line could not be lined up and every bar showed the E7 carried over from the line before, with no Coda sign. A line with one bar more or fewer than the model saw now gets its chords placed by the notes: every place for the extra (or missing) bar is tried and the one whose notes are most often tones of the chords over them is kept; the page names the line to check. (2) A chart with To Coda and a Coda but no D.C. or D.S. (the Real Book way) played straight through. It now plays the form, goes back to the top, and takes the Coda at To Coda (32 + 26 + 6 bars on that page), and says so under the music. (3) Accidentals in a re-read clef: the scanner writes a printed sharp often only as the note's alteration, and the G sharps in bars 7 and 23 came back as plain G. An alteration the key does not give is now taken as a printed sign and goes with the note.
- **Lines the scanner put in the wrong clef are read as treble, not blanked** (14 Dec 2026, test copy; Alex's Fly Me to the Moon lead sheet in the Real Book font: "its WAY off"). The scanner misread the clef of lines 2, 6 and 8 as bass and line 5 as alto, and the rule that leaves "the piano's cue" as rests turned 30 of 38 bars into rest blocks. A woodwind part is in treble clef, so a stretch in another clef is now read again as treble by where its notes sit on the staff (accidentals from the key signature and from the bar included), whenever that puts them where the rest of the part lives; only a stretch whose notes already sit there as read is still left as rests. The same page now opens with 2 rest bars (the real ones) instead of 30. This may also be behind the missing bars in Alex's audition piece, whose tune carries the "another clef" note though the page is all treble clef.
- **Chords line by line** (14 Dec 2026, test copy). When the model's bar count for a page and the scanner's differ, but both see the same number of lines, each line is lined up on its own and only a line whose bars differ loses its chords (named under the music). On Alex's Fly Me to the Moon page the scanner read one bar too many on the last line and every chord on the page was dropped; now lines 1 to 8 keep theirs.
- **The white cover under the music follows the page turner** (14 Dec 2026, test copy; Alex, Play it through on his audition piece: "the blue bubble is not on the screen and the measures are missing"; his screen showed two lines and a blank band where a third should be). The page turner and the cover each measured which lines fit, a pixel apart, and the music box is sized to end exactly on a line; where they disagreed the cover could hide the last line of a page while the band played it. While the band plays, the cover now goes under the last line of the page turner's own page. NOT reproduced in the workshop with a fresh scan of his first page at ten window sizes and three zoom levels: this closes a disagreement found by reading the code and his screenshots, and it is not yet confirmed as his fault.
- Play it through: the second half of a tie takes its mark only from the note it is tied to, and only when that note was reached (14 Dec 2026, test copy). Alex saw "colored notes that i never got to" after stopping a take at bar 42; this guard is from reading the code, and his stray marks are NOT reproduced yet (a fresh scan of his first page, stopped at bar 10 and at bar 45, shows none in any version).
- **Learn: the fingering no longer throws you back to the top of the piece** (13 Dec 2026, test copy; Alex: "its very confusing to skip back to the beginning to see the fingerings"). Showing a fingering made the Learn bar taller, the page was laid out again from its first line, and a student far down a piece lost their place. The fingering is now a card that drops down from the Learn bar over the music: the bar keeps its height and the page is not touched. The card steps to the other side when the note to play is underneath it.
- **Staves cut in half during Play it through** (13 Dec 2026, test copy; Alex: "some of the music staves are getting cut off during the play"). The page was laid out while the bar above the music said "Starting the microphone…" on one line; the count-in message then wrapped to two or three lines, the music box lost that height and the last line on the page was cut. The music box itself is now watched: whenever its height is not the one the page was laid out for, the page is laid out again. This covers every bar above the music, not only this one.
- **Play it through: fast notes through a late microphone** (13 Dec 2026, test copy; Alex: "the mic is having a hard time identifying the notes when i play fast"). Slurred and tongued sixteenth notes were already heard correctly up to 132 beats a minute; what failed was a microphone that is a quarter of a second or more behind (Bluetooth earbuds, some laptops): each note arrived inside the next note's time and was marked wrong (a right take of sixteenths at 100 scored 8%). Before a take is marked it is now slid against the page to find its delay, and moved back by that much; the same takes score 100%. The score line says when the microphone was 0.15 s or more behind. Wrong notes are still red and a single late note is still amber.

### Prevented
- New checks (group `clefs`): whole lines read in bass and in alto clef come back as treble with the key's flats, and chords survive line by line when the last line has one bar too many (new test page `scan-misclef.musicxml`, our own notes).
- The workshop's `--file` option loads a copy as the RELEASED player only; a page opened with `?player=test` always loads `player/aam-player.html`. Before/after comparisons must open the page without `?player=test`.
- New checks: bar numbers on a study, a piano piece and a phone page (group `barnumbers`); right takes of four scanned test pieces in Play it through: a block of rests, five changes of meter, two pages with page turns, and a piece that opens with two bars of rest, has sixteenths, a triplet and a change of meter, at 99 (group `ptrests`; new test page `scan-lead-rests.musicxml`). All four score 100%: Alex's "still messed up" on his audition piece is NOT reproduced yet.
- New checks: the fingering card (the Learn bar keeps its height, the page is not laid out again); no line cut in half in Play it through at a phone's and a small laptop's size; right takes of sixteenth notes, tongued, slurred and in an echoing room, through microphones up to 0.4 s behind (group `ptfast`).


### Scanner log, 14-15 Dec 2026 (reading service versions 10-19)

#### 15 Dec 2026 · scanner v19: the printed time signature
- Alex: "why is the scanner saying that Donna Lee is in cut time instead of 4/4". homr only reads the bottom number of a time signature and works the top one out from the bar lengths; it read both Donna Lee pages' 4 as a 2, so they came out 2/2 (cut time: half-note clicks, "cut time" in the note fixer). Every other page read right.
- The AI's main pass now also writes TIME: the signature printed at the start (C = 4/4, cut = 2/2). fix_time() uses it where homr's signature gives bars of the same length (2/2 vs 4/4, 3/4 vs 6/8); a signature with other bar lengths is left alone. The report's lines note says "time 4/4 read as 2/2" when it happens.
- 8 new service checks (signtest).

#### 15 Dec 2026 · note fixer: sharp, flat, natural; one note inside a triplet (test copy)
- Alex: "instead of having an up arrow and down arrow can we just have a sharp, flat, and natural sign". The half-step arrows are replaced by ♯ ♭ ♮: the selected notes keep their letter and take the sign. Small ▲ ▼ in the second row (his choice) move a note up or down one line or space, with the key signature's sign, for notes the scanner put on the wrong line.
- Alex: "I cannot click and change 1 of the triplets, it only allows me to group the 3 triplet notes". A tap now selects one note, also inside a triplet ("Eighth note in a triplet, E"); tap a second note straight after to select a run, as before. A sign on one triplet note leaves the triplet as it is.

#### 15 Dec 2026 · scanner v18, critic's review fixes (same version)
A critic reviewed the merged v18 for other music before release and found five things it would have broken; all fixed, each with a check:
- merge_signs no longer undoes a natural the kept reading got right (C5 C#5 D5 C5 in C).
- drop_line_keys keeps a key change the page reading also has (a real change of key mid-line).
- Repair order: bars of the wrong length go to the AI repair before bars that only hold real tuplets (repair_order()).
- merge_road converts a lone start repeat to a double bar only at the start of a line (a mid-line start repeat may end on a later page).
- The missed-triplet rule in 4/4 only fires when a note crosses beat 1 1/2 or 3, so a 9/8 stretch with its time signature missed keeps its dotted rhythms.

#### 15 Dec 2026 · scanner v18 (Donna Lee follow-up: tuplets, bar lines, bar numbering, accidentals)
Alex's second scan of his handwritten Donna Lee: a triplet and two eighths read as a group of five, the double bar at the start of B read as a start repeat, the AI's written-out bars landing one bar early on line 5, and missed accidentals. Each is fixed by a general rule, tested on four new pages of our own (tuplets, a hand-style photo, bar lines, chromatic bebop lines, 6/8).
- Fixed (player, tuplets): when a bar is too long because the scanner missed a 3, every grouping that adds up is weighed the way a musician reads (a triplet fills a beat and starts on one; triplets are far commoner than groups of five), instead of the first one found. A 4/4 bar half a beat too long with three eighths in a row is a missed triplet, no longer a reason to switch the page to 9/8 (the hand-style test page went 9/8 and 4/4 by turns). A tuplet the scanner marked itself is kept, but the AI's sure reading of that bar from the photo replaces it (the scanner reads a 3 as a 5 and a 5 as a 3), and the AI's "5:" groups are now understood. In 6/8 no triplet is made up.
- Fixed (player and service, bar lines): a start repeat with no end repeat or 1st ending after it is drawn as the double bar it almost always is, at the end of the bar before; with a 1st ending but no end repeat, the end repeat goes on the 1st ending's last bar. A double bar the scanner reads at the start of a line ends the bar before. Both AI prompts say a double bar with no dots after the clef and key is not a start repeat. An end repeat one AI reading saw is taken where the other has no repeat at all back to the top (a lone "repeat from the start").
- Fixed (service and player, bar numbers): the bar repair counts bars the way the player does (an empty measure the scanner makes of a line's bar line, clef and key is skipped), so the AI's written-out bars land on the right bars; a found or re-read line loses such an empty first measure; flags are marked v2 (older answers on such a line are moved one bar). A sure AI bar that fills the time signature settles the meter, so misread bars no longer suggest 9/8 or 3/4.
- Fixed (service, accidentals): a sharp, flat or natural another reading of the same line saw is voted into the kept reading and carried through the bar; a key change homr invented mid-line is dropped; bars whose readings disagree on a sign go to the AI's bar repair (it may change at most two notes by a step or less). A bar the scanner wrote with mixed voice numbers but no second voice is read as one line (AAM_SIGNS=0 turns the sign vote off).
- Added: gate pages D (tuplets, plus a hand-style photo), E (bar lines and repeats), F (chromatic bebop), G (6/8), a "service" row in the gate, and feature checks (tuplets group, bar lines in tidy, signs in leadfix). What homr cannot read on its own (an unread 5 or 3, a missed cancelling natural, 6/8 duplets) is named per bar in gate.json. Health reports version 18.

#### 14 Dec 2026 · scanner v17 (Donna Lee, the first new tune after Fly Me)
Alex scanned a handwritten bebop page (Donna Lee, a 1280x720 screenshot): "a lot of wrong rhythms and a few missing bars".
- Missing staff: homr found 7 of the 8 staves (it missed line 5, the B section), and the AI then labelled every later line one line early, so from bar 17 the chords sat over the wrong notes. New recover_staves(): where the gap between two staves homr found is about twice the usual spacing (or there is room above the first or below the last), the photo is checked for five evenly spaced staff lines; a staff that is there is cut out, read on its own and its bars put in place, before the line-by-line reading. Donna Lee: 28 -> 32 bars, 8 lines. Nothing is added on Fly Me or the three test tunes (the gate).
- Bars that do not add up: 12 of Donna Lee's 32 bars came to the wrong number of beats and the main AI pass flagged none. New ai_repair(): only those bars (up to 16) go to the model again with an enlarged picture of each line they are on (effort medium, AAM_AI_REPAIR_EFFORT); a bar it writes out that adds up exactly becomes a "rhythm" flag, sure 3.
- Player: a bar the scanner read with the wrong number of beats (rawOff, before the player's own triplet or dot guesses) takes the AI's sure bar whole, triplets included, and the page names it to check. A bar that adds up is never replaced this way.
- Self-test: also stretches bar 10 to 5 beats after the line reading and checks the live repair writes it back ("repair" in the answer).
- Gate: Donna Lee added as a private page (32 bars). New check in leadfix for the bar rewrite with triplets.

#### 14 Dec 2026 · scanner v16: integration of five sets of fixes (AI answers, phone photos, flat keys and repeats, code review, release gate)
Five sets of fixes were made side by side from v14 and are joined here into one version, tested together with every test there is (release gate, 76 made-up AI answers, six phone photos of Alex's page, three new pages of our own, the player's feature checks).
- Fixed (service, AI answers): the AI's signs are read however it writes them ("To Coda", "**tocoda**", "DBL", "Section=A", "re, dbl"). A second answer the AI writes after the first only replaces the bars it rewrites, instead of wiping the page. Where its answer was cut short, or a line came back with no chords, the other AI reading's chords fill those bars; a line whose chords slipped a bar with one left empty is taken from the other reading.
- Fixed (service): the two AI readings' lines are paired by where their chords agree, not only by counting lines, so a To Coda is no longer put a line off. Section letters, repeats and first/second endings the main reading missed are taken from the other reading; where the two disagree about chords or about the bar of a To Coda / D.S. / segno / Coda, the bars are marked, and the other reading's chords go along.
- Fixed (player): the Coda and To Coda are checked against the chords: a Coda goes where a line starts or a double bar ends, a To Coda with no Coda finds it by three or more matching chords, extra To Codas are dropped, and with a D.S. the To Coda is looked for only after the segno. A section letter a bar off from a line start moves there (never onto a pick-up bar); a double bar only the AI saw is kept only where a section starts or a sign ends the bar. The same melody gets the same chords when one copy's chords slipped a bar.
- Fixed (player): where the two AI readings gave a stretch of bars different chords, the chords that fit the notes clearly better are taken (a line of chords one bar out). Where the AI wrote two bars' chords in one bar ("Em7 A7" for two bars), they are spread over the scanner's bars when every scanner bar there is a whole bar.
- Fixed (service, phone photos): homr gives staff positions on its own crop of the paper, so lines are now cut from that crop (a table round the page made every line cut in the wrong place); each staff is turned level before it is cut; each line is also read sharpened (a soft photo ran the double bar's two strokes together). Six phone-like photos of Fly Me now read 13 of 13 points.
- Fixed (service, flat keys): a Real Book page prints the key on line 1 only, and homr wrote "no key" on every later line, so every flat was lost there. The key in force now carries on, lines read in bass or alto clef are put in treble, and a flat printed where the key has one cancels a natural before it in the bar. The player reads such a note natural when the chord over it has the natural note.
- Fixed (service, review): a line read again on its own takes the page's time signature (homr invented one per line), its key must match the page's key on that line, only a double bar (not a repeat) is copied from another reading, the AI is never waited for past the request limit and no second question is asked that could not come back in time; notes sounding together count as one in the line check.
- Fixed (player): an empty measure the scanner makes of a bar line keeps its place in the count the AI and the note check use, so their bar numbers stay lined up; what ends it goes on the bar before, what starts it (letter, start repeat, chords) on the bar after. No bar is added or removed. A dot in a chord row means the chord before; a twin bar keeps a note with a sign the key does not give, and a closing rest is filled from its twin only when the music after both goes on alike. With no AI at all, a sign the scanner dropped in a passage printed twice is put back from its twin (bar 24's C sharp in Fly Me).
- Added: `tools/scan_gate.py` reads the three original pages in `tools/tests/scanpages/` too, with their scripted AI answers (correct, flawed, chords only) through the whole route; `gate.json` there names what homr alone cannot read and three known failures of the flawed answers, each with its reason. Health reports version 16.

#### 14 Dec 2026 · scanner v14 (fly test10: the To Coda was lost)
- On fly test10 the AI's lined-up reading worked first time and missed the coda sign over bar 27; it replaced the other reading, which had found it, so the tune ran straight into the Coda.
- Service: the other AI reading's road-map signs are kept where the lined-up one has none of that kind (To Coda, Coda, segno, D.S./D.C., Fine), and its double bars and section letters are added, line by line where both have the same bars.
- Player: a Coda with no To Coda (and no D.C./D.S.) gets one before the last stretch whose chords match the Coda's first two or more; a To Coda one bar from that place is moved to it. The page says so.
- Workshop truth check for Alex's page now runs every recorded AI answer (tests 6, 8, 10 and a merge) and checks the play order: 4 of 4 answers pass 13 of 13.

#### 14 Dec 2026 · scanner v12.1
- Live self-test on v12: with low effort the model wrote an answer, then a corrected one in full; the reader kept the first (26 of 29 chords, To Coda a bar late). The reader now starts over at a second TITLE line and lets a later line for a bar win.
- Prompt: a bar with no chord printed is left empty again (v12 told the model to repeat the chord before).

#### 14 Dec 2026 · no more bar joining (Alex: "the piece has 38 bars not 37, the last bar is missing")
- The "long note split in two at the end of a line" was never a scanner fault: Fly Me's Coda really prints C6 as two tied whole notes (6 bars). Both joining rules (the AI "extra" flag, v9; the line-count join, v11) are removed: a note held across a bar line stays two bars. An "extra" flag is kept for the log only.
- The AI prompt no longer tells the model that long notes at line ends are split bars; a tied note across a bar line is two printed bars.

#### 14 Dec 2026 · scanner v12 (fly test8: "it's almost 100%")
- The AI's first answer on Alex's page ran out of room before writing a line ("stop: max_tokens; answer began: nothing"): its thinking counts toward max_tokens. It is now asked to think little (output_config effort "low", AAM_AI_EFFORT) and given 16000 tokens (AAM_AI_MAX_TOKENS); if the effort setting is refused, it asks once more without it. Not a copyright refusal after all.
- Player: when a split held note is joined, the kept note no longer ties on to the removed bar (the last C of the Coda drew a tie to nothing).

#### 14 Dec 2026 · scanner v11 and the player's scan tidy (test copy only)
Alex's Fly Me to the Moon page: "we must have more options than this". All of this works without the AI, so it works on copyrighted pages too.
- Service v11: after the page is read, every staff line (where homr found it, --write-staff-positions) is cut out of the photo, enlarged to an 80-pixel staff and read again, all lines in one homr run (a folder, so each is read on its own). Line by line the reading that holds the most is kept (bars that add up, a note where the other reading has a rest), and a double bar either reading saw is kept. On Fly Me: bar 8's C sharp and the double bar at bar 16 now come through. AAM_LINES=0 switches it off. The report shows which lines were replaced and how long it took.
- Player: the scanner's own double bars are kept (not the last bar's).
- Player: a bar read as notes plus a lone rest voice shorter than the bar keeps its notes (it was treated as a piano cue, and Fly Me's bar 24 lost its notes).
- Player: twin bars (same chords, notes agreeing in at least half the bar) fill each other in: a rest where the twin has a note, or a half step where only the twin's note is a tone of the chord. Bar 24 gets bar 8's C sharp.
- Player: a held note split across the last two bars of a line, on a line with one bar more than the AI's chord reading, is joined, so the Coda's end double bar is no longer a bar early.
- Player: a quarter note or longer against the chord's third (C over A7) is named for the student to check, never changed.
- Player: a bar running past its time signature only because of rests at its end loses those rests.
- The AI error reason travels in full (400 characters) into Copy report.
- New check group "tidy" with a made-up lead sheet (tools/tests/mymusic/scan-tidy.musicxml).

#### 14 Dec 2026 · scanner service v10.1
- Fly test 6: the bar-by-bar AI pass gave nothing readable on a real page ("only 0 of 38 bars answered"), so chords and the road map came from the older reading (To Coda one bar late) and the C sharp was not filled.
- When nothing can be read, the error now carries the stop reason and the first words of the answer, and the service asks once more for chords and signs only.
- Answers set out as a table (| 8 | Am7 | …), or numbered "8." or "Bar 8", are read.
- The model is told what the app is: a teacher's practice app checking a scan of the user's own copy.
- The older reading now also puts a coda sign at the start of a bar as a jump at the end of the bar before it.
- The self-test blanks bar 8's C sharp before the AI sees the reading and scores whether the AI puts it back.

#### 14 Dec 2026 · scanner service v10 (test copy only)
- The AI's bar-by-bar reading is now one plain line per bar instead of JSON. Fly test 5 lost the whole page to one bad character in the JSON ("Expecting ',' delimiter"); now a bad line loses only that bar.
- Chord spellings from the AI are put into the player's form (D-7 → Dm7, triangle → maj7, ø → m7b5); bracketed chords are dropped.
- The AI's wait never runs past the request limit (AAM_REQUEST_LIMIT, 280 s), so a slow answer can't cost the whole reading.
- New /selftest address runs the whole reading on our own lead sheet (scan/selftest.png, engraved from selftest.ly, our own melody) and returns timings, the scanner's reading, the AI's raw answer and a score against the known answer.
- The player says under the music when the AI's bar-by-bar check did not come through, and why, instead of quietly using the rougher reading.

## v1.8.1 · 2026-12-13

### Added

### Fixed
- **Own music and scanning were still hidden on the regular site after v1.8** (13 Dec 2026; Alex: "i dont see the option to scan a photo"). "Add my own music", "Scan a page", Fix notes and Chords & repeats were built to show in the test copy only, and v1.8 was released with that lock still in place. The lock is removed: every student sees them on the regular link. Still test copy only: the beta band styles, the electric bass trial and assignment links.

### Prevented
- The feature check now opens a copy stamped as a release and expects "Add my own music", "Scan a page", Fix notes and Chords & repeats to be there, so a release cannot hide them again unnoticed.

## v1.8 · 2026-12-13

### Fixed
- Graded Repertoire, generator only (13 Dec 2026, not republished: the PDF students download is unchanged): the heading of the three text pages ("How this book works", "What's inside", "Sources") was close to the one in the Welcome and Beginner books but not the same: the title was 27 pt instead of 26, it and the short rule sat 2 and 3 pt lower, and the text began 12 pt further down. The heading now has the same measurements in every book; only the colour of the small line and the rule still follows the strand. Pages 2, 3 and 20 change by a few points; the cover, the 16 music pages and every QR link are untouched.
- Own tunes: "This device has no room left for another tune" on a computer with few tunes (12 Dec 2026, test copy; Alex, uploading a tune). Own tunes were kept only in the browser's small store, which holds about 5 MB for the whole website and is shared with everything else the site keeps there; any refused save gave that message, whatever the cause. A refused save now moves the tunes to the browser's large store, where they stay (one scanned lead sheet takes about 35 KB). The page waits for the save before it opens the tune. A browser that keeps nothing at all (private browsing, site data blocked) is told so in plain words. Checks: group `room` (4).
- Saxophone Book 2, generator only (12 Dec 2026, not republished: the PDFs students download are unchanged): six pages in the middle of a unit (11, 14, 17, 20, 23 and 26, alto and tenor) ended about a fifth empty, because the next tune was too long to start on them. The empty band is now staff paper, as at the end of every unit: one staff on pages 11, 14, 17 and 20, two on pages 23 and 26. No tune, line number or page number moves. The Beginner Booklets and Starter Packs (alto, tenor, flute) run the same code and do not change by a pixel: none of their pages inside a unit has room for a staff.
- Welcome Booklets, generator only (11 Dec 2026, not republished: the PDFs students download are unchanged): the Blues' second page (Scale Chorus and Sample Solo) began with no page heading at all, so the page did not say which part of the book it belonged to. It now begins like every other continuation page in the book: the kicker "PART 7 · JAZZ" and "Blues in D (continued)" (G in tenor, F in flute). The Blues is still two pages in alto, tenor and flute, and no other page changed. `check_welcome_blues.py` now also fails if that heading is missing.
- Saxophone Book 2, generator only (10 Dec 2026, not republished: the PDFs students download are unchanged): the glossary is two pages, and each ended more than a third empty with its words set very small (7.5 pt). It is now set as large as its two pages allow (10.5 pt, the size of the book's other text), so both pages are filled and easier to read. Five long headings ("Accelerando and ritardando", "Dotted eighth and sixteenth", "First and second endings", "How to learn a hard piece", "Subito, molto, poco a poco") take two lines instead of being set smaller than the rest. Only pages 32 and 33 change, in alto and tenor; the one-page glossaries of the Beginner Booklets and Starter Packs are untouched.
- Beginner Booklets, Starter Packs and Saxophone Book 2, generator only (9 Dec 2026, not republished: the PDFs students download are unchanged): the Finale page ("A solo with piano") ended about a third empty and the Rhythm gym page about a quarter empty. Both now end with staff paper, as every unit already did (three staves on the Finale, two on the Rhythm gym); the Four scales page gets it too when it has room. No page moved: same page counts in all eight editions.
- Welcome Booklets, generator only (8 Dec 2026, not republished: the PDFs students download are unchanged): the heading at the top of every music page (Long Tones, the scales, thirds, arpeggios, patterns, licks, Blues) is now the same as on the text pages: the small amber line, a 26 pt title with clear space above it, and the amber rule, in the same places on every page. The title used to change size with the size of the music under it (about 22 pt on the scale pages, 30 pt on Chromatic Scale) and sat hard under the small line. Page counts are unchanged in alto, tenor and flute; one flute title, "Two-Octave Harmonic Minor Scales", is set a little smaller (22.9 pt) so it stops short of the page's QR code.
- Beginner Booklets, Starter Packs and Saxophone Book 2, generator only (7 Dec 2026, not republished: the PDFs students download are unchanged): on the cover of every edition that carries a play-along code, the signature "Alex" under the welcome text sat on the bottom edge of the cream box or under it, and in Book 2 the last line of the text ran out of the box and the signature touched the footer. The box is now as tall as its words and the signature, in every edition; Book 2's and the Starter Pack's welcome text is set very slightly smaller to fit. Only the cover changes.
- Page turns count each page's lines by what really fits (5 Dec 2026, test copy): every page was assumed to hold as many lines as the first. In a piece whose lines are not all the same height (the Pas de deux, bars 13 to 18 on a phone) the last line of a taller page was off the screen while the band played it. Also: on a box too short for two lines (a phone on its side) no line is taken out of the drawing. Checked on five screen sizes through all 74 bars; `--only heavy` now watches the first 20-odd bars on a phone.
- Welcome Booklets, generator only (6 Dec 2026, not republished: the PDFs students download are unchanged): on the Blues page the scale names over the Scale Choices staff ("Mixolydian", "Phrygian dominant", "Dorian"…) were set in a serif typeface that is used nowhere else in the book, at the size of the body text, so "Phrygian dominant" ran into "Dorian" and pushed it up against the chord symbols. They are now in the book's own typeface, smaller (9 pt), each clear of its neighbour and of the chords; the staff is the same size as the others on the page and its chord symbols match theirs. Alto, tenor and flute: only that page changes (page 23; flute 25).

### Added
- Added (test copy and the reading service, version 6; 10 Dec 2026): **a scanned page arrives with its chords, repeats, endings and signs.** Beside the note scanner, the reading service now sends the same photo to an AI model (Anthropic's Claude, with the key Alex put in Cloud Run as `ANTHROPIC_API_KEY`; nothing is sent when the key is absent). It reads only what the scanner cannot: the chord names over each bar, repeat signs, 1st and 2nd endings, Segno, Coda, To Coda, Fine, D.S. and D.C., the tempo, and which lines belong to another piece on the page. The player uses that reading only when its bar count for the page is the scanner's own; then the chart is shown as printed with its chords and played in order with the band, with no typing. When the counts differ nothing is guessed: the melody opens as before and the page says the chords could not be lined up. Lines of another piece above the title are left out. The page says the chords and signs came from an AI model and are to be checked; Chords & repeats still changes anything. The scan form says the photo is also read by an AI model. Alex's Fly Me to the Moon photo: 28 bars, played as 48 (repeat, both endings, D.C. al Coda, Coda), all chords in place. The live call to the model has not been run from the workshop (no key there): the first real scan is the test.
- Fixed (test copy): "To Coda" or "D.C. al Coda" under the last note of a line ran off the right edge of the page; it is moved back in.
- Blues Études Vol. 4, draft 4 (9 Dec 2026): 6 étude tunes republished by `tools/publish_etudes.py` after the CPO's revision (`be4-2` and `be4-4`, alto, tenor and flute: in Étude 2 bar 23 the accented high note is one dotted quarter instead of an eighth tied to an accented quarter; Étude 4 is renamed "Low, Then High"); slugs, library entries and codes unchanged, still locked.
- Blues Études Vol. 4, draft 3 (8 Dec 2026): 15 étude tunes republished by `tools/publish_etudes.py` after the CPO's revision (`be4-1`, `be4-2`, `be4-3`, `be4-6` and `be4-7`, alto, tenor and flute: Études 1, 2 and 7 have new titles, Étude 3 has passing notes in four bars of chorus 1, Études 2 and 6 a few changed articulations); slugs, library entries and codes unchanged, still locked.
- Blues Études Vol. 1 free samples (7 Dec 2026, library only): each edition's free-sample entry (alto, tenor, flute) now opens two études, 4 and 5, where it opened only Étude 4; the rebuilt sample PDFs print both. No tune changed (all 24 Vol. 1 tunes regenerate byte for byte), no code changed, and the entries stay locked by their codes.
- My tunes: the way home, a search box and the code box are at the top of the list and stay there while it scrolls (5 Dec 2026, test copy; Alex: reaching them meant scrolling past every PDF). The search shows from 8 tunes up and matches a tune's name or the line under it. Check: `--only libtop`.
- Fixed (live on push): **F Blues, alto and piano: bar 8 is a minor ii–V.** The two player tunes still had the old changes (concert Am7 D7; the alto read F♯m7 B7). Bar 8 is now Am7♭5 D7♭9 (alto F♯m7♭5 B7♭9) and bar 11 ends on D7♭9, in the chords, the arpeggios, the scales and the band. Same links and codes. The alto tune was rebuilt with the current generator, so it gains the "3 to 7" tab; the piano tune keeps its two tabs. Tempos unchanged.
- Fixed (test copy): **a triplet of mixed note lengths** (a quarter, a quarter and two eighths under one 3) came out of a scan as a jumble of tied dotted sixteenths (Alex's "Flow" part, bar 22, 10 Dec 2026). It is now written as one triplet group with each note's own length. A scan no longer fails outright on a tuplet it cannot name.
- Changed (test copy): **bars of rest in a row are drawn as one block** with their number over it, as a part prints them, in own music without chords. Only the drawing changed: the click, the bar count and the bar numbers still go through every bar, and the block stays lit while its bars are counted. Check: `--only rests`.
- Changed (test copy): **a chart with repeats is shown as printed.** Alex found the written-out page clunky (8 Dec 2026). A scanned or opened tune with repeats, endings, D.S., D.C., Coda or Fine now keeps the page's own bars, with repeat signs, 1st and 2nd ending brackets, segno and coda signs and the words (Fine, To Coda, D.S. al Coda...) drawn as on paper, and plays them in order: the lit bar jumps back at a repeat, takes the 2nd ending the second time, goes to the Coda. Loops, start here, Learn, Fix notes and Chords & repeats all work on the printed bars; bar numbers are the page's. Scans saved before this are drawn again as printed when the player opens. Chord names sit above ending brackets.
- Added (test copy): **"The music starts here"** in the Chords & repeats panel: leaves out the bars before the one shown (other music above the title that the reader took in), and a page added later keeps that. The scan form now says to crop out any other music. A repeat the reader found with no start before it is named under the music, since it goes back to bar 1. Check: `--only lead` (20).
- Added (test copy): **D.S., D.C., Coda and Fine; three chords in a bar.** The Chords & repeats panel has a second row: Segno, Coda starts, and "End of bar" (To Coda, Fine, D.S. al Coda, D.S. al Fine, D.C. al Coda, D.C. al Fine). The tune is written out the way a chart is read: back once to the segno (or the top), no repeats the second time, the last ending, To Coda and Fine taken. A MusicXML file brings its segno, coda, To Coda, Fine, D.S. and D.C. with it. Three chords in a bar of four give the first two beats ("C G7 Am"). Check: `--only lead` (16).
- Added (test copy): **lead sheets: chords, the band, and repeats.** Alex wants to scan a lead sheet and get the melody, the chords and the repeats in the player. The scanner reads the melody and the repeat signs but no chord names, and its endings cannot be trusted, so a scanned one-line tune has one more button, **Chords & repeats** ("+ Chords" on a phone). It opens a panel in place of the play bar, one bar at a time: type the bar's chords as printed ("Dm7 G7"; Enter goes to the next bar; a dot holds a chord a beat longer; an empty bar keeps the chord before), and mark where a repeat starts and ends and which bars are a first ending. Each entry is said back as it will be played ("Dm7 for 2 beats, G7 for 2 beats"); a name that cannot be read keeps you on its bar and says why. Done writes the tune again: the chords over the melody as printed (and moved to concert pitch for the band on a transposing instrument), a Chords page beside the Notes page, the band with its styles in 4/4 and 3/4, and repeats written out in full (a repeated section twice, a first ending the first time only). A repeat sign the scanner got wrong is switched off in the same panel. A MusicXML file with chord symbols, repeats and endings has them read with no typing. Fix notes keeps working on a written-out tune (a repeated bar on the page opens its bar of the reading). On a phone the page tabs get a line of their own above the buttons. Not yet: chord names read from the photo, D.S. and coda, three chords in a bar of four, slash-chord bass notes in the band, repeats in a scanned piano piece. Check: `--only lead`.
- Changed (test copy): **the scan form asks for a code once.** Alex could not remember his code, and it was typed for every scan. A device that opened the player from a link or QR code with a code in it, typed a code in the code box, or had a code taken by the reader, is not asked again: the form says "Your code is remembered on this device" with a Change link. A code the reader refuses is forgotten and asked for again. The teacher code is used while the page is open but never kept on a device. The field also takes a scan phrase (below), with spaces and in any case.
- Added (reader service, version 5; live only after Alex runs the build trigger): **a scan-only phrase.** The service accepts a phrase that is easy to remember and opens nothing in the player; only its fingerprint is in `scan/app.py` (`SCAN_ONLY`, or the `AAM_SCAN_HASHES` setting). It has the same 40 pages a day as any code.
- Added (test copy): **piano pieces in your own music.** A score with two staves, from a photo or from a MusicXML file, used to be refused ("the player reads one-line melodies"). It now opens as a piano piece like the library's: both staves drawn, Right hand and Left hand buttons, Learn one hand at a time, loops, start here and the metronome as on any tune. The scan form has "Piano (both hands)", but two staves decide whatever is chosen (and a one-staff page stays a one-line tune). Each hand is read as its notes with where they start: chords, two voices on a staff, ties (also when the scanner draws one as a slur), triplets, a hand that changes clef, pick-up bars, several pages. Each hand is DRAWN as one line of rhythm, the way the library's piano pieces are, so a note held under moving notes is drawn short; it sounds its full length, and the note under the music says so. A dotted rhythm over triplets is drawn inside the triplet. Tested against the library's checked copies: our Minuet in G page as a tilted, shadowed, blurred phone photo gave 64 of 64 right-hand and 37 of 37 left-hand notes (start, pitch and length); the first page of the Moonlight Sonata the same way gave 150 of 156 and 40 of 44. Not yet for piano: Fix notes (a hand is chords and voices, not one line), repeats, pedal, fingering, grace notes, a clef change in the middle of a bar. Check: `--only piano`.
- Changed (test copy): Learn is also offered where one sounding note sits a twelfth of a beat from its written note (a dotted rhythm drawn inside a triplet). This only runs where Learn would otherwise have been refused.
- Fixed (test copy): a scanned bar in 6/8 with a dot it had no room for (the scanner took an accent or a staccato dot for one) came out with an invented triplet beside the dotted note. If taking the dot off one note makes the bar add up, the dot goes, and the note under the music names the bar; a triplet of eighth notes is no longer looked for in 6/8, 3/8, 9/8 or 12/8. In 2/4, 3/4 and 4/4 a missed triplet is still tried first.
- Added (test copy): **Fix notes.** A scanned tune has one more button beside Learn and Play through. It opens a panel in place of the play bar that shows ONE bar, large, exactly as it was read. Tap a note and it is named ("Eighth note, F♯"); tap a second note straight after and everything between is selected ("6 thirty-second notes"). Two picture buttons show the next longer and the next shorter note value; the row under them moves the note a half step up or down, adds or drops a dot, makes or undoes a triplet, turns it into a rest, deletes it, or adds one. The bar's beats are counted as you go ("4½ of 6 eighth notes: too few"), Undo steps back, and "Hear this bar" plays it. The page behind marks the bars that do not add up in amber and the ones already fixed in green; tapping a bar there opens it. Done writes the tune again and opens it afresh; Cancel keeps nothing. A page added later keeps the bars fixed by hand. Booklet and library tunes do not have the button. A scan made before today works too: its reading is made again from its kept pages. Not in it: slurs, dynamics, time signatures, moving a note to another bar.
- Changed (test copy): the reader for a student's own music is now two steps, reading and writing (`writeBars`, `build`), so a reading can be changed and written again. Every test file and Alex's two pages give the same tune as before, byte for byte.
- Fixed (test copy): every bar on the page had a dashed outline when a tune opened (in the test copy since this morning's "start here"): the start mark was switched with a value that was sometimes neither true nor false, which flips it. A check now looks at the page before any bar is tapped.
- Added (test copy): **start here.** A tapped bar is where the music starts, and it plays on to the end (it always did, but nothing on the page said so). The bar now gets a round button: tap it to switch between "from here to the end" and "loop from here" (then tap the loop's last bar); tap it again and the same loop comes back. A small x beside it goes back to the whole tune from the top. A press that is held and let go on one bar counts as a tap (it used to make a loop of that one bar, which is what Alex kept getting on his phone). Press, hold and slide still makes a loop.
- Fixed (test copy): **a blank page of music until it was scrolled** (Alex's iPhone, his audition piece). On a line with a time or key signature later in it (a change, or the warning one at the end of a line), the first bar's box was given a width below zero: the bar could not be tapped or lit, and on an iPhone the white cover under the last whole line slid over all the music. The box now starts after the signs at the START of its line only, and the cover ignores a line it cannot measure. This came in with yesterday's meter changes; a key change in the middle of a line had the same fault before.
- Added (test copy): **a piece can change meter.** The player's clock no longer takes every bar to be the same length: each bar has its own (a tune's `meters` table), and the click, the count-in (two bars of the bar you start on), loops, the cloud, Learn and Play it through all follow it. A student's own music that goes 3/4, 6/8, 2/4… is now **one tune** with each new time signature drawn at its bar; a scan used to be cut into a tune for each meter, and a file was refused. New meters for own music: 3/8, 9/8 and 12/8. The "Part 1 of 5" switcher added earlier today is gone with the parts. Not yet: a tempo change inside a piece (one tempo for the whole tune; the number shown is for the opening meter's beat).
- Added (test copy): **a scan's time signatures are checked against its bars.** The scanner misreads some time signatures and misses others, but it reads the notes well, and the notes say how long each bar is. A signature that was read stands unless the bars after it mostly add up to another length; where none was read, a run of bars of another length is a change (three beats: 3/4 or 6/8 by where the long notes fall). Alex's two audition pages: 117 bars, one tune, seven meters, 4 bars flagged; before, 5 parts and 14 bars flagged. The note under the music lists the time signatures with their bars.
- Fixed (test copy): with the metronome on and a start in the middle of a piece with repeats, the count-in's clicks could sound again the next time through the same bars; they now belong to that start only.
- Fixed (test copy): a scanned page with a few bars in another clef (a piano cue in bass clef) lost every part of the piece ("not in treble clef"); in a scan those bars are now left as rests and named under the music. Found with Alex's two audition pages: 1 part of 5 was kept, now all 5.
- Fixed (test copy): Learn was not offered on a piece with five notes to a beat: the fifth note fell just off Learn's timing grid, and one unmatched note hides Learn. A note now takes the nearest free place within two steps of the grid.
- Fixed (test copy): when a scanned piece is split into parts and some parts cannot be read, the note under the music now names each missing part, its bars and the reason. They were dropped without a word (Alex scanned two pages and got "1 of 5" with no parts 2 to 5).
- Added (test copy): **a Close button at the top of the My tunes list** (Alex: the only ways out were choosing a tune or going home; tapping outside the list also closes it, but nothing said so).
- Added (test copy): **scan pages wait in a numbered list.** Each photo chosen or taken appears as "Page 1", "Page 2"… with a small picture, arrows to move it and a button to take it out; "Add another page" adds more (the camera works one page at a time); nothing is sent until "Read these N pages" is tapped (Alex: the order came from the phone's photo picker and nothing showed it).
- Added (test copy): **a waiting screen while pages are read**, with a spinner, the page being read and "Keep this page open until it finishes"; the screen is kept awake where the phone allows it. Fixed with it: leaving the browser for another app cut the answer off and the player said "The reader did not answer (200)"; it now says the reading stopped because the page was left, and a page already read is kept, so a second Read carries on from the page that was interrupted.
- Added (test copy): **a scan can be several pages.** Choose up to 8 photos together, in order, and they are read one after another and joined into one tune; or open a scanned tune and tap "Add the next page to this tune". The pages' readings are kept with the tune on the device so the whole piece is read again as one each time.
- Fixed (test copy): in 6/8 the count-in on the screen showed three circles (three quarter notes) while the click counted two; it now counts two, and so does cut time. The tempo in 6/8 is shown, stepped and chosen for the dotted quarter note, as a printed part gives it: "dotted quarter = 84" reads 84, where it read 126.
- Changed (test copy): a student's own music opens at the tempo its file gives, and at 60 clicks a minute when it gives none (it opened at six tenths of 80: "48"). The audition exercises open at the first tempo printed for them (50 and 52, were 51).
- Added (test copy): **Eighth notes: even or swing.** A piece with no band now starts with even eighth notes unless it comes from a jazz booklet (the Welcome Booklets, and anything named blues, jazz or lick), and a switch in the practice settings ("Eighth notes: even" / "Eighth notes: swing") changes it; the choice is remembered for each tune. Until now every such piece was played with a swing, Ode to Joy and the classical pieces included. With a band the style decides, as before. No switch in 6/8 or where a line has no off-beat eighth note.
- Fixed (test copy): music in 6/8 was played with a swing, which made the second beat of every bar late (the player delayed every "off-beat" eighth, and in 6/8 the fourth eighth is a beat). 6/8 is now always played evenly, and so is a student's own music, scanned or added from a file. Found by Alex listening to his first scan.
- Beta (test copy only): a scanned page is read forgivingly. Small cue notes over a rest are left out; five notes to a beat and triplets are found from the bar's arithmetic when the scanner missed the little number; thirty-second notes are written; a bar that still does not add up is kept as well as it can be and named under the music; a page that changes meter becomes one tune for each meter ("Name (1 of 2)"). Found on Alex's first real scan, which was refused for "two voices" because of piano cue notes.
- Beta (test copy only): **Scan a page.** In My tunes, under "Add my own music": choose the instrument the part is written for, name the piece, type a play-along code, take or choose a photo of one page. The photo goes to the reader service (`scan/`), which answers with the notes and keeps nothing; the tune is kept on that device only, with a line under the music saying a scan can misread a note. A refusal (wrong code, no music found, daily allowance used) is shown in plain words; when the reader is busy the player waits and asks again.
- Beta (test copy only): "Add my own music" now reads 6/8 and cut time, a change of key in the middle of a piece (the new key signature is drawn at its bar), and tempos given for a dotted quarter, a half or an eighth note. A change of meter is still refused: the player's engine counts one meter for a whole tune.
- Audition practice exercises, Edition 2 (6 Dec 2026): every exercise now has dynamics and hairpins, on the page and in the player (the same marks, written into the player's notation).
- Alto sax audition piece 1: practice exercises (6 Dec 2026): a new four-page booklet with its own code (`audition-piece-1-alto`). Nine original exercises for an audition solo's demands (soft long tones, D minor and F major in a slow three, two to five notes to a beat, chromatic runs, 6/8 tonguing, sequences, measured trills, changing meter); seven are in the player (`audition-1-alto-*`), two are on paper only (five to a beat, changing meter). Built by `tools/build_audition.py`. Nothing in it comes from the solo, which is in copyright and is not named.
- Beethoven, Moonlight Sonata, 2nd movement (12 Dec 2026): `classical-beethoven-moonlight-2`, the Allegretto and Trio (61 bars with the pickup, both hands, D flat, 3/4, quarter = 160 with 96 and 128 as slower steps) from the Mutopia Project's edition (Chris Sawer and Stewart Holmes, CC BY-SA, credited in the tune's source), on the Score reader shelf beside the 1st movement. Made with `tools/score_from_ly.py` (`--rh "up:main" --lh "down:" --key Db --pickup 1`); 371 of 373 notes spelled as the edition writes them. The repeats and the return to the Allegretto after the Trio are not played. Not heard by Claude.
- Beethoven, Moonlight Sonata, 1st movement (6 Dec 2026): `classical-beethoven-moonlight-1`, the whole movement (69 bars, both hands) from the Mutopia Project's edition (CC BY-SA 2.5, credited in the tune's source). First piece with a printed page: new `tools/print_score.py` engraves the edition itself in the house look (every slur, dynamic, fingering and word the edition has), with a play-along QR code on page 1.
- Score pieces draw eighth-note triplets as triplets (they were drawn as tied pairs of triplet sixteenths): Moonlight, and the triplet bars of the Brahms Waltz and the Pas de deux, republished. A sixteenth after a dotted note against triplets is drawn as the second half of the third triplet and sounds in its real place.
- `tools/score_from_ly.py` spells every note as the edition does (B sharp, not C): a listener writes down each note's name while LilyPond runs. `convert-ly` now really runs on old editions (it was called with an option it does not have).
- Brahms, Waltz in A flat, Op. 39 No. 15 (5 Dec 2026): `classical-brahms-waltz-op39-15`, Brahms's own two-hand version complete (44 bars), taken from the Mutopia Project's LilyPond edition with the new `tools/score_from_ly.py` (LilyPond's own MIDI, sorted into voices per bar).
- Brahms, Lullaby (Wiegenlied) Op. 49 No. 4, for piano (5 Dec 2026): `classical-brahms-lullaby`, on the `score-reader` shelf. Taken note for note from the OpenScore Lieder edition (CC0) with the new `tools/score_from_xml.py` (a digital score straight to a written score, no picture reading): the voice's tune in the right hand over Brahms's own left hand, his two-bar introduction kept. `tools/score_verify.py` now draws ties across bar lines and accepts a score marked exact.

### Prevented
- Welcome Booklets, 8 Dec 2026, before anything was pushed (the builder's own test builds, every edition, with a QR code stamped on): the first version of the new page heading (a) pushed the twelfth arpeggio line onto a page of its own in alto and tenor (29 pages for 27, every page number after it wrong), and (b) ran the flute title "Two-Octave Harmonic Minor Scales" under the play-along QR code, which the ordinary test build does not draw. Fixed before the commit: the arpeggio page keeps 0.2 of a staff space less clear room between lines, and a title is measured against the QR code's corner (the build stops if it would not fit at 22 pt).
- Welcome Booklets could not be built at all since 29 Nov (found 6 Dec by the booklet's own page-count guard, before anything was republished): the new Voice-Leading Chorus section of the chord & scale studies is on by default, and the booklet's Blues pages are made by the same generator, so the Blues grew to three pages and `build_book.py` stopped. Had the guard not been there, the next republish would have given students a Blues with a half-explained extra section, a third page and a contents page out of step. The section is now switched off for the booklet (pages identical to the 28 Nov build, every pixel), and a new 15-second check, `python3 tools/check_welcome_blues.py`, is to be run after any change to `gen_study.py`: two pages and only the book's typefaces, in all three editions.

## v1.7 · 2026-12-05

### Added
- The microphone is given back when the student leaves (5 Dec 2026): another tab, another app, a locked phone or a closed page closes whatever was listening (Tuner, Learn the notes, Play it through) and releases the microphone, so a video call can use it; coming back says it was turned off. A red "Microphone on" sign shows under the title for as long as the page holds it. (A student's Teams call lost its microphone after using the player.) Check: `--only micleave`.
- A loading screen while a tune opens (5 Dec 2026): the tune's name, a turning ring and "Opening the music…" are on the screen before the music is drawn, so a long piece no longer leaves the previous page showing. The music is also drawn once at start-up instead of twice: the Pas de deux opens in about two thirds of the time (12.4 s to 7.6 s on a simulated slow phone). Check: `--only splash`.
- Long pieces play smoothly (5 Dec 2026, test copy): on the 74-bar Pas de deux (about 16,000 drawn shapes) the page was busy the whole time the band played and froze at every page turn. Four changes: the blue cloud is now its own layer under the drawn music instead of a shape inside it; on a page with more than 5,000 shapes the cloud steps instead of gliding and only the lines of the page being played stay in the drawing (all come back when the band stops); the page-turn overlay copies only the lines it shows instead of the whole piece; the bar and chord labels are written only when they change. Measured in the test browser at tempo 240: busy time 10.0 s of every 10 s down to 1.8 s; with a chip four times slower, 21.6 s of long pauses in 24.5 s down to 0.2 s. Check: `check_features.js --only heavy`.
- Score reader (5 Dec 2026): the whole Nutcracker Pas de deux (Andante maestoso, 74 bars) is written, checked and in the player (`score-nutcracker-pas-de-deux`). 54 bars pass both checks; 20 were settled by eye (17 of them on the last page, which only one engine read). The written score is kept in `scores/score-nutcracker-pas-de-deux.verified.json`. `tools/score_verify.py` now ties a note that starts or ends inside a triplet.
- Blues Études Vol. 4, draft 2 (4 Dec 2026): six étude tunes republished by `tools/publish_etudes.py` after the CPO's revision (`be4-2` and `be4-6`, alto, tenor and flute: changed notes and accents in a few bars); slugs, library entries and codes unchanged, still locked.
- Blues Études Vol. 4, Soul Jazz (3 Dec 2026): 24 étude tunes (`be4-1` to `be4-8`, alto, tenor and flute) and six library entries (a book and a free sample per edition), written by `tools/publish_etudes.py` from the CPO's volume data; locked by their codes, so nothing shows for a student until a code is given out.
- Score reader, step 3 (2 Dec 2026): `tools/score_verify.py`. `sheet` prints what the two engines read for each bar, left to right; `check` tests the written score (`verified.json` beside the readings: every voice adds up to the bar, every written note was read by an engine, no note both engines read is left out) and writes a review page with the scan beside the redrawn bar, a play button and a correction box per bar; `publish` puts the verified bars in the player as a two-hand piece on the code-locked shelf `score-reader`. First piece: Tchaikovsky's piano version of the Nutcracker Pas de deux, bars 1 to 10 (9 verified by both checks, 1 by eye).
- Sight-reading page (2 Dec 2026): a new page of its own, `sight/sight.html` (test copy; `sight/loader.html` is pasted once on /sight-reading; released copy `release/sight.html`, written by `tools/release_sight.py`). A new line every time, made on the device from what each booklet unit has taught (`tools/build_sight.py` reads the notes, note lengths, rests, meters, keys and dynamics of every unit from the booklet generators: saxophone 19 levels, flute 9). The student plays it once with the click; every note is marked green, amber or red with a score, as in Play it through. Three first tries at 85% or more offer the next level. A link opens one exact line (`?i=alto&l=5&b=4&n=12345`). The microphone is released when the tab is hidden and 45 seconds after the last take. Checks: `node tools/check_sight.js`.
- **Play it through** (on every one-line exercise, beside Learn the notes): two bars of count-in, then the student plays the whole line in time while the band plays and the melody stays silent. The microphone marks every note green (right note, in time), amber (right note, early or late) or red (wrong note, or nothing heard), with a score, how many notes were right and how many in time, and the best score kept on the device. Tap a marked note to hear what happened there ("you played F♯", "late by 0.25 s"). The take is recorded: **Hear your take** plays it back and **Save take** shares or downloads it (named with the tune, score and date) to send to the teacher. A steady delay from the equipment is measured from the take and not counted against the student. Checked by `check_features.js --only playthrough` (a clean take, two wrong notes, one late note).
- **Book 2 time signatures**: 6/8 tunes click on the dotted quarter and cut-time tunes on the half note (test copy; the tunes already show their own time signature in every copy).
- **Blues Études Vol. 2**, Étude 8 (Fast Company): the fast runs in bars 13, 16, 18, 20 and 23 now show jazz articulation (short slurs into the beat, accents on the top notes) in place of one long slur, as in the rebuilt PDF. Notes and rhythm are unchanged; three tunes republished (`be2-8-alto`, `be2-8-tenor`, `be2-8-flute`), still locked by each edition's code.
- Beta (test copy only): the band has an **electric bass** on file (a Squier Jazz Bass, free to use, 14 notes in three loudness layers and two takes). No style uses it yet: it is there for the Pop, Funk, Salsa and Reggae styles to come, and the player fetches it only when a style asks, so nothing extra is downloaded by anyone today. To hear it, Alex adds `&bass=electric` to a band tune's link in the test copy: every style then plays its bass line on the electric bass. A released player ignores that.
- Beta (test copy only): the band has **hand percussion** on file: congas (high, middle and low drum, open and muted), bongos, claves, an egg shaker and a tambourine, 59 small recordings, free to use. No style uses them yet: they are there for Salsa, Pop, Funk and Reggae. The player fetches them only when a style asks, so nobody downloads anything extra today. Nothing to hear in the player until the first such style is built; an audition recording of every sound went to Alex in the chat.
- Beta (test copy only, until Alex has tried it): **assignment links.** On a device opened with the teacher's code, Practice settings has "Make an assignment link". It makes one link from what is on the screen: the line, the tempo, the looped bars, and how to practice it (Play along, Learn the notes or Play it through). Opened on a phone that already has the booklet, the line comes up at that tempo with those bars looped and a note, "From your teacher: Play along, bars 5 to 8, at ♩ = 84", with a Start button that starts that way of practicing. The link holds no code. A released player ignores these links and has no button until `ASSIGN_LIVE` is set. Checked by `check_features.js --only assign`.
- Beta (test copy only): **Learn the notes follows either part of a duet.** On the 26 duets (Beginner Booklets for alto, tenor and flute, and Book 2's "Two voices"), tapping Learn asks "Which part?": Part A (the upper staff) or Part B (the lower staff). The blue cloud and the green notes are then on that part's staff, and the message starts "Part B." Start again repeats the same part. Before, Learn followed part A only. Playback, the Part A / Part B on-off buttons and Play it through (which marks part A) are unchanged; a solo with a piano part (Jupiter, the Christmas tunes) is not asked. Checked by `check_features.js --only duet`.

### Fixed
- Booklet generator, 5 Dec 2026 (not republished: the PDFs students download are unchanged until Alex answers the republishing question): in the glossary of the Beginner Booklet, the Starter Pack and the Flute Beginner Booklet, the heading "Whole, half and quarter notes" pushed its amber "Unit 1" tag apart, with the "1" alone on a line of its own. A heading too long for its column is now set slightly smaller (never under 8 pt) and "Unit" and its number can no longer be split. Only the glossary page (34) changes; Book 2 is unchanged.

### Prevented
- Sound build, 30 Nov (before any style used it): the percussion pack's own list has the high and low conga the wrong way round (its "Conga high" key plays the low drum). A Salsa bass-drum part written from that list would have had its two drums swapped. `tools/build_sounds.py` now measures the three congas and stops unless they come out high, middle, low; the names in `sounds/v3` follow the measured pitch.

## v1.6 · 2026-11-28

### Added
- **The public demo card opens with a note, "How my students practice"**: every lesson ends with a practice PDF that opens in the player; learn the notes, play along, speed up. It shows a real picture of Learn mode on a saxophone line (played notes green, the next note in the blue cloud, its fingering beside it).
- **On a phone the demo opens inside the page, exactly one screen tall**, so the title and the play button are both in view; on a computer it opens in a window over the page. While it is on screen it tells the page (`html.aam-demo-on`), so a page can put its own pinned buttons away.
- **The demo's guide starts every time the card is opened from the note** (a visitor, not a student), ends on "tap a tune here to try another one", and does not start again on each tune. Students' once-per-device tour is unchanged.
- **Tune names in the demo's top row show whole or not at all**, with an arrow that brings the next ones and returns to the first. The row re-checks itself whenever its width changes.
- **The five demo songs use plain major and minor chords** (live since 27 Nov; the blues riff keeps its 7ths).
- **Blues Études Vol. 3 (Cool & West Coast)** in the library: 8 études for alto, tenor and flute (24 tunes, `be3-1-alto` … `be3-8-flute`), with a 2-étude free sample per edition. Locked by each edition's code, so nothing changes for students until Alex gives a code out.
- Beta (test copy only, until Alex has listened): a **Gospel Shuffle** band style in the Blues group, a slow 12/8 feel: every beat split in three on the hi-hat, kick on 1 and 3, snare on 2 and 4, rolling triplet chords on the piano, a bass that answers with a pick-up on the last triplet and steps into the next chord. The written line swings in the same triplets. Pick it from the style button under the title of any band tune in 4/4, and slow the tempo to about 50 to 70.

### Fixed

### Prevented
- The release check's walk through the public demo card (tap the card, the band opens, it plays, nothing is cut off) was failing on main as found on 27 Nov: since 26 Nov the card opens with a note on how students practice, and the check still expected the band straight away. A release review would have stopped on it, and until then nothing was checking that the demo opens and plays at laptop and phone size. The check now taps "Start playing" first. Nothing was wrong with the demo itself.
- Saturday style pass, 28 Nov (booklet generator only; no released PDF was republished, so nothing changes for students yet): the Welcome Booklet's Blues page now has a clear gap between the Scale Choices entries. The first value tried looked right in the alto edition and pushed the tenor and flute editions onto a third page, which would have moved the fingering chart and made the contents page wrong. `tools/build_book.py` now stops the build when the Blues is not exactly two pages; the gap was then set to a value that fits all three editions.

## v1.5.2 · 2026-11-24

### Added
- Theory flash cards: **Clarinet** takes the place of Other (treble clef, Name the note). Fingering cards for clarinet come with the clarinet booklet.
- Beta (test copy only, until Alex has listened): a **Jazz Ballad** band style in the Jazz group: the bass in two (half notes, now and then a step into the next chord), a very quiet ride cymbal, hi-hat on 2 and 4, soft snare strokes on 2 and 4 standing in for brushes, and long held piano chords, with swung (triplet) eighths. Pick it from the style button under the title of any band tune in 4/4.

### Fixed

### Prevented

## v1.5.1 · 2026-11-23

### Added

### Fixed
- Theory flash cards: the box keeps one size whatever instrument or level is picked. The Clef row stays on screen for saxophone and flute (showing Treble, the clef they read), and room is kept for the level note and your best score.

### Prevented

## v1.5 · 2026-11-23

### Added
- F Blues (alto) rebuilt with a Sample Solo (5 pages); the player's Solo tab now holds it. Same link and code.
- The blank **Solo** tab is gone from every tune, in the live player too (17 tunes carried it). A tune gets a Solo tab back when it is rebuilt with a written Sample Solo; Fly Me to the Moon is the first.
- Chord & scale studies get a **Sample Solo**: a written chorus with the guide tones (3rd and 7th) in blue on beats 1 and 4, arpeggio notes between them in the first half and scale notes in the second. It replaces the blank "Your Chorus" page in the PDF and is the study's Solo tab in the player. First study: Fly Me to the Moon (piano).
- Beta (test copy only): the blank "Your solo" page is gone from the player; the Sample Solo's guide tones show in blue.
- Seven more band styles, approved by Alex on 22 Nov: Slow Swing, Samba, Afro-Cuban, Shuffle Blues, Soul Jazz, Jazz Waltz and Ballad in 3. They are in the style picker for everyone from the next release; Going Home plays with the band in 3.
- Beta (test copy only, and hidden in a released player until Alex has tried it): **My music, first step.** In My tunes, "Add my own music" takes a MusicXML file (.musicxml, or compressed .mxl) from the device and turns a one-line melody into a tune: the notes on the staff, Play with the click at any tempo, Hear it, Learn. Reads treble clef in 2/4, 3/4 and 4/4: key signature, accidentals, dotted notes, ties, triplets, sixteenth notes, a pick-up bar, and the transposition for saxophones, clarinet, trumpet and flute. The tune is kept on that device only; nothing is uploaded, and Analytics is told "my-music", never the tune's name. A file it cannot read whole (a piano score on two staves, two voices, 6/8, a bar that does not add up) is refused with the reason. "Remove this tune from this device" takes it off again. Not yet: piano (both hands), chord symbols with the band, repeats, MIDI files, the share file a teacher can send.
- Blues Études Vol. 1 and Vol. 2 are in the player's library: 8 études each, for alto sax, tenor sax and flute (48 tunes), written for each instrument as the PDF prints them, with the band, and locked by a code per edition (nobody has the codes yet). Made by the new `tools/publish_etudes.py`, which the product bots now use for every étude volume.
- Beta (test copy only): Learn mode follows lines with long runs of triplets or sixteenth notes. Before, a bar of triplets drifted by a hair and Learn was not offered on 20 of the 48 études.
- Beta (test copy only): **less on the screen.** A line printed in a booklet no longer shows the key button or "Through the keys" (it is played in the key on the page). The repeats button has left the play bar: the number of repeats is in the settings, with the one-line hint about tapping and looping bars. **My tunes** is a small icon. The "How it works" list is replaced by one button, **Show me around**, which replays the tour.
- Beta (test copy only): the three speeds in the tempo popup carry their musical term, worked out from the number (for example Andante · 76, Moderato · 96, Allegro · 116). Under 60 Largo, 60 Adagio, 72 Andante, 92 Moderato, 112 Allegro, 140 Vivace, 168 Presto.
- Beta (test copy only): every line now plays **twice** by default (it was once). The repeats button still changes it.
- Beta (test copy only): the **Tuner** has moved off the play bar into the settings, since it is used once or twice in a practice session.
- Beta (test copy only): a cleaner Learn bar. It starts with one short line and one button, Fingering. The Learn button reads Stop while Learn is on. Skip note appears only for a note that will not go (three wrong tries, twenty seconds on it, or nothing heard). Start again and Next line appear when the line is finished. Level (Forgiving or Strict) has moved into the settings.
- Beta (test copy only): **Learn starts in one tap.** No microphone check first: the player works out the room's level and how sharp or flat the student sits while they play, and keeps it. If it hears no clear note for twelve seconds it says so and offers a **Check microphone** button, which runs the full two-step check. The Tuner still has the full check.
- Beta (test copy only): the Tuner and "hear the notes" have moved to the play bar as icons: a gauge with a needle beside the metronome, and a speaker that is blue when on and struck through when off (the speaker then moved to the foot of the music, on the right). Learn stays above the music, on the right beside Next.
- Beta (test copy only): a **Next** button beside Hear it, Learn and Tuner on every booklet line: one tap goes to the next line of the booklet.
- Beta (test copy only): the tour is now six notes in practice order: the instrument the booklet is written for (and how to get another), Learn, Play, tempo, Next, the title.

### Fixed
- Beta only: the test copy now stays the test copy when you move to another line (Next, the contents list, My tunes). It used to drop back to the released player.
- Beta only: the music is laid out again whenever the Learn bar changes height, so the last line is no longer cut off when the finished message appears.
- Beta only: the Learn level (Forgiving or Strict) is in the settings whenever a line has Learn, not only while Learn is running.

### Prevented
- The feature check for the blue cloud went red on main on 23 Nov, after the blank Solo page was removed from every tune: one step of the check opened that page (the only page with an empty right hand). Nothing was wrong for a student. The nightly builder found it before pushing, and the step now checks the study's next page and that no blank Solo tab is shown.

## v1.4 · 2026-11-22

### Added
- Beta (test copy only): the "download the booklet" link (`&pdf=1`) now opens a small card with only the booklet's name, the download button and "Now play along", in place of the full contents list. "See every line in the booklet" opens the list.
- Beta (test copy only): a first-visit tour of four short notes (Play, tempo, Learn, the title) for someone who arrives with a free Starter Pack and no teacher's code. It shows once for a device, never blocks a tap, and can be skipped. `&tour=1` on a link shows it to anyone.
- Beta (test copy only): **note flash cards**, the first piece of the theory arm, at `/theory/?beta` (its own page). Free, no code screen. Pick an instrument, a card (name the note, find the piano key, find the saxophone or flute fingering, or find the note on the staff from a key or fingering), a clef and a level (2, 3 or 4 answers; ledger lines; sharps and flats). A 60-second sprint or 20 cards with no timer. Missed notes come back more often; scores stay on the device.
- Beta (test copy only, until Alex has listened): a **Soul Jazz** band style (even eighths, backbeat on 2 and 4, a bass riff) for tunes like Cold Duck Time and Mercy, Mercy, Mercy. Those two tunes open with it in the test copy; students keep Bossa Nova until it is released.
- Beta (test copy only): the band can play in 3/4. Two styles in three, **Jazz Waltz** (swung) and **Ballad in 3** (straight). A tune in 3/4 is offered only the styles in three, and a tune in 4/4 only the styles in four. Going Home's four exercises play with the band in the test copy; students keep the click until the styles are released.
- Beta (test copy only): **Learn mode has two levels, Forgiving and Strict.** Forgiving is Learn mode as it was: a clear note counts even when it is a little flat or sharp. Strict asks for the note in tune (within 30 cents) and held twice as long; a right note out of tune is never called wrong, the player says "Right note, but flat: bring it up a little." The first-time microphone check chooses: a steady long note in a quiet room starts on Strict, a wavering note or a noisy room on Forgiving. A "Level" button in the Learn bar changes it, and the choice is remembered on the device. Piano pages have no levels. Students who already did the microphone check stay on Forgiving until they change it or check the microphone again.

### Fixed

### Prevented

## v1.3 · 2026-11-21

### Added
- Flute lines (the new Flute Beginner Booklet) show the flute fingering chart in the tuner and in Learn mode, the same diagram as the printed booklets, from low C to high G. A right note in the wrong octave says "Same fingers: change the speed of your air."
- The booklet's PDF button is now first in the contents list ("Download the booklet (PDF)"), above the search box. A link that ends in `&pdf=1` opens the player with that list open and the button marked, for the "download the booklet" link in the Starter Pack emails. Analytics records whether a download came from the link or the list.
- Tunes written at concert pitch (the free demo tunes) show an instrument under the title, and tapping it lets the reader choose theirs: piano, flute, clarinet, tenor or alto saxophone. The page is rewritten for it, the choice is remembered, and the tuner and Learn mode follow it (Learn accepts the right note in any octave).
- The public demo on the lessons page uses the same instrument button, with trumpet added, in place of its small "I play" menu. The page changes at once, without reloading the tune, and Analytics records which instrument was chosen.

### Fixed
- On an iPad or iPhone the microphone check could "pass" while the player heard nothing: Safari can leave the sound engine asleep when it is started after the permission question instead of during the tap, and a sleeping engine delivers pure silence. The engine is now started inside the tap, the listening chain reaches the speakers at zero volume (Safari only runs a chain that does), and the first-time check hands the same live microphone to Learn mode instead of closing it and opening a second one.
- A microphone that is on but silent is no longer mistaken for a quiet room. The check stops and says so ("no sound is reaching the player"), the next tap anywhere wakes the engine, Learn mode shows the same message, and Analytics records it (`aam_mic_silent`).
- Opened from the home screen, the play bar sat too close to the bottom edge of the phone and was partly cut off. It now keeps clear of the edge.
- Beginner Booklet and Starter Pack, page 28 (alto and tenor): the green SCALE label on line 116, "C major arpeggio, two octaves", was printed over the line's tick box. The generator now sets a heading that is too long for its space slightly smaller, so it stops short of the box. Fixed in the generator; the PDFs students download still show the old page until the booklets are republished.

### Prevented
- Booklet generator (`cell` in `tools/build_beginner.py`): it now refuses to build when a line's title and label cannot fit beside the tick box even at the smaller size. A clarinet, flute or piano book built from the same generator cannot print a label over a tick box.

## v1.2 · 2026-11-20

### Added
- Free Saxophone Starter Pack (alto and tenor): the Beginner Booklet under its own code, with a last page inviting the free first lesson. It opens the same play-along lines as the Beginner Booklet and has its own PDF download.
- Install on phone: the player page carries a home-screen icon, a name and the full-screen flag, and Practice settings has "Add to your home screen" with the steps for the phone in hand. (Working with no signal needs one file uploaded to the website; not done yet.)
- (Test copy only, not offered to students yet) four more band styles waiting for Alex's ear: Slow Swing, Samba, Afro-Cuban, Shuffle Blues.
- Learn mode on piano pages, one hand at a time: tap Learn, choose Right hand or Left hand, and it follows that staff. A hand with a few chords is fine (any note of the chord counts); a hand that is all chords is not offered.

### Changed
- Metronome: the "Play it: with the music / metronome only" choice is now "Band: with the band / metronome only", and it is hidden on pages that have no band (pieces and exercises), where it did nothing.

### Fixed

### Prevented

## v1.1 · 2026-11-20

### Added
- Band styles: a picker beside the instrument's name (and in Practice settings) changes the band while it plays. Five styles to start: Medium Swing, Two-Feel, Up-Tempo Swing, Bossa Nova, Straight Ballad. The choice is remembered per tune.
- "Apply changes": while the band is playing, a new number of repeats, a new key or a new instrument reading waits (the choice is outlined) until "Apply changes" above the Play button is tapped. Stopping applies it. Tempo, style, the mix and the metronome stay instant.

### Fixed
- During a page turn the cloud could show as a plain blue shape, or the notes turned blue with no cloud. The copy of the next page no longer carries a cloud or a second copy of its blur.
- "How many times through" is now "Number of repeats".

### Prevented

## v1.0.2 · 2026-11-20

### Added
- Piano pages: the left hand has its own blue cloud during playback, so each hand shows where it is. Single-line instruments keep one cloud.

### Fixed
- During playback the bar no longer has a second, larger blue wash behind the note's cloud (it showed most during a page turn). A bar with nothing written in it still gets the faint wash, so the place is never lost.

## v1.0.1 · 2026-11-20

### Added
- Under the title, an instrument icon and name (piano, saxophone, clarinet or flute) replace the line of small text, so a student sees at once they have the right edition.

### Fixed

### Prevented

## v1.0 · 2026-11-20

Baseline: the first numbered version. Everything built up to 20 November 2026.

### Added
- Play-along player: band, click and drone styles, real notation, page turns, tempo wheel, key and instrument switch.
- Tuner with a microphone check. Learn mode: listens, marks each right note, names a wrong one, shows the fingering (saxophone).
- The blue cloud follows playback on every tune with notation.
- Booklet contents with search by number or name. The newest PDF of every booklet downloads from the player.
- Saxophone Beginner Booklet edition 4 (alto, tenor), Saxophone Welcome Booklet (alto, tenor), Graded Repertoire Level 1.
- Analytics events for practice, the tuner, Learn mode, fingering, PDF downloads and search.

### Prevented
- Desktop layout clipping reached students once (17 November): since then every tune is opened at four screen sizes before a release.
- Booklet PDFs growing the repository's history: they now live on a branch that keeps no history.
- A booklet code written in the public repository: codes are kept out, and `tools/guard.py` now refuses a push that contains one.
