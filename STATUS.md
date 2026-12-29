# Alex Attard Music play-along: where things stand (18 Nov 2026)

## 28 December 2026, evening: v1.24 live
- Live: Test in one tap with a rhythm mark (`ptStart(way)`, `takeTime`, `MARK`), and the level test at /start/ (`release/start.html`, `release/start-rules.json`, page loader `start/loader.html`). `start/start.html` + `start/rules.json` stay the test copy.
- "Record myself" at the student's own speed is no longer offered; `AAM_CHECK.free()` keeps it for the checks and for the automatic listening (test copy).
- v1.25, the same day: waiting-screen tips (`release/tips.js`, a copy of `player/tips.js`), Shorten rests, the new-planner letter and the two theory decks are live.

## The website shows the apps as they look now: LIVE (28 Dec 2026, Alex: "ship it and update the homepage and other pages with all the new designs of all the apps")
- Changed: Home (3739), /practice-apps/ (4089), Lessons (2012), /scan/ (3833). No other page has a picture of an app. Backups as WordPress drafts: 4126, 4128, 4125, 4127 ("Backup: ... before Dec 28, 2026"). To go back: copy the draft's `_elementor_data` onto the page, clear Elementor's cache, purge LiteSpeed.
- After an app gets a new look: `tools/lab/film_home.js` + `film_home_cut.py` (six films, home-*-3), `film_lessons.js` + `PLAY_AT=8.9 film_lessons_cut.py` (four, lessons-*-2), `shoot_scan.js` (Hear, Learn, Test, Fix notes for /scan/). Upload under a NEW file name (the old ones are cached), then change the names in the page's `_elementor_data` by REST.
- The scan film and the scan page play the music that is in the photo (tools/tests/mymusic/chaconne-page.musicxml). It used to be another piece.
- Lessons, step 3 said a clean take OR five minutes finishes a line. Since v1.20 it takes both, so it says "Five minutes of practice and a clean take finish it for today."

## One evening lesson, 27 Dec 2026 (Pacific): what is live and what waits for "ship"
- **LIVE, v1.21**: sounds on a slow line (`sndFetch`, `sndEarly`, `standIn`; the browser store "aam-sounds"), practice without a microphone (`hwBand`, how "band"), no scanned note is dropped (`TUNE.longs`, `barLen`), a block of rests at the start shows.
- **LIVE, v1.22** (28 Dec, Alex: "Let's ship the others with one addition"): practice without a microphone as a choice (`hwNoMic`, `aam-nomic`, `AAM_CHECK.practice`, `hwFree` for sight-reading), the rhythm picker (`rhy`, `rhythmSet`; speeds count in printed eighths), Fix notes as a slim strip with the time signature by hand (`b.mx`), the computer page (`.roomy`), the white strip on phones (`coverRO`).
- **TEST COPY**: listening while they practice (`au*`, `aam-auto`, tools/check_auto.js). release/player.html has `AU_LIVE = false`; take that line out when he says ship. Not tried with a real saxophone, AirPods or an iPhone.
- **LIVE, v1.23** (28 Dec, Alex: "ship it"): Test instead of Check me, and the phone's song page (`.pocket`, `.lie` on its side, `AAM_POCKET`, `.psh` sheet, `hwSlim` and `hwCur` in account/header.js). 700 px and narrower, or on its side up to 960 px; the real buttons are moved, never copied. tools/audit_phone.js, tools/check_pocket.js.
- Next: faster page opening on slow laptops; the scanner read this Chaconne in 4/4 on the first try (no photo to look at yet).

## My students, Keep / New goal / Drop: LIVE (27 Dec 2026)
- account/page.html and release/account.html, `send`, `tell`, `sum`; saves wait for each other in `studio.q` because /studio-choice reads and rewrites a planner's whole list. The server itself still has that gap (two devices at once); a Firestore transaction there needs a Cloud Build.

## Metronome, names around the dial and the gold saxophone: LIVE (27 Dec 2026, Alex: "ship this final design to the website")
- metronome/metronome.html, now the only design shown (classes ld lw: `NAMED`, `names()`, `logo()`). The mark is drawn after the site icon (wp-content/uploads/2025/03/Alex_cropped-saxophone-logo...). Alex: the bezel "should never change". Next: film Home's metronome again. Straight, Curved, pendulum and rule only by ?beta&look=dial / arch / pendulum / rule. Check: tools/check_metronome.js.

## Bottom bar press: LIVE (27 Dec 2026, v1.19, Alex: "Ship the buttons update")
- The gold icons on the cards of My account (account/page.html) stay test copy.
- account/header.js only: two layers per icon (`GG`, `.au` = gold), classes dn / go / dry / land / set, `--from`; sessionStorage `aam-dock-tap` carries the tap to the next page, `early` shows the bar before the app has loaded. Needs the silver and gold icons, live with it. Check: tools/check_press.js 21.

## One live lesson: homework rule, listener, scan fixes, lessons after a wrong answer: LIVE (27 Dec 2026, v1.20, Alex: "Ship all of that")
- **Homework** (account/header.js; the parts come from `lineParts` in player/aam-player.html): a line is done for the day when every named part is passed AND `go.min` (5) minutes are on it today. `go.times` replaces the minutes; `times` with `pass` 95 or more = in a row. On planner items: `pp` (takes by part), `pn` (part names), `tk` (takes there, minutes missing). `min: 0` = no minutes. The bar shows the same minutes that finish the line. The card after a take is `hwWell`. Saves go one after the other (`hwPut.q`). Checks: check_well 26, check_steps 27, check_days 20, check_homework 55.
- **Listener** (player): `TUNE_W` and the slider `tune-w` (Relaxed 50 cents to Exact 12), kept as `aam-tune-w`; `ptGrade` wants the pitch for a fair part of the note; result `tune` = right note, out of tune, half credit. Check: check_record 77. Not tried on a real saxophone yet.
- **Scan**: `padOf` (a pick-up bar's filler rests are not drawn), signs in Fix notes (`F.signs`, `F.ink`), two fermatas in one bar are left out. Check: check_ink 22; scan gate 47 of 47.
- **Lessons after a wrong answer** (theory/cards.html): `WHY.<deck>`, `whyNote`, `teach`. Not in the level test. Check: check_why 61 (reads every lesson; `--show` prints samples).
- Shipped: header and cards whole; player, account and sight only the diffs of 03452c1 and 25ad479. Still only in the test copies: PDF pages, scan kinds, staff tuner, 3/2 and 6/4, clarinet sight-reading, "Studio policies", gold icons on the account cards. To check the live set: copy release/ over the test files in a scratch folder and run the checks there (check_sight stops at clarinet and check_cheer at the card icons; both are expected).

## Level path and start button: LIVE (27 Dec 2026, v1.20, Alex: "Ship all of that")
- `AAM_ACCT.levels()`, `levelsLoad()` and `path(here, first)` in account/header.js: what is found so far and the card a test ends with. Used by sight/sight.html (warmDone), theory/cards.html (showPlaced, both apps) and account/page.html (drawNext). "Later" keeps `aam-lv-later` for the day. Check: tools/check_levels.js.

## Account page, bubbles, menu motion and rewards: live (27 Dec 2026, "Ship the accounts and theory")
- Released: `release/account.html` (the test copy without the "Studio policies" box and the clarinet level names), `release/account-header.js`, `release/cards.html`. Checked on the release files themselves: account 200, menu 34, homework 55, today 31, rewards 18, ear, cards and accounts.
- The speaker (`data-c="snd"` in `theory/cards.html`) sets localStorage `aam-mute`; `AAM_CHEER` obeys it on every page. "Confetti for right answers" in the set-up sheet is `aam-cheer`.

## Metronome: the dial is LIVE (27 Dec 2026, "ship the one in beta right now"); pendulum and rule stay in the test copy (/metronome/?beta)
- Alex: "a time piece that instead of telling time of day tells speed of time ... elegant, premium, studied, utility, simple", "the previous bubbles for the beats was really good", "the time signature design needs work". Rejected on the way: gold watch bezel ("a joke"), photographic steel ("too fake real"), flat satin disc ("too cartoony"). All in git.
- One engine, three faces, picked in the header of the test copy or with `?look=dial|pendulum|rule`. `FACE.ld`, `FACE.lp`, `FACE.lr` draw on one 2D canvas; `step()` moves them. Dial (second version, after a quartz dial metronome Alex named, "rooted in tradition"): Maelzel's 39 marks (`MARKS`), 8.8 degrees each, 92 on top; `toA()`/`toV()` turn a speed into an angle and back, every speed between two marks is there, 20 to 40 and 208 to 300 sit in the gap at the bottom. Hand and finger go one to one, a tap on a number sends the hand there, a flick stops at the end of the scale. Broad coin-edge bezel, black ring; `?ring=steel` shows it in steel. The tempo's name stays under the number, nothing else on the scale (his words). Pendulum: weight on a rod, clicks at the far ends (`now.n` is the beat count). Rule: a scale on a drum, 11 points for a beat a minute.
- Rules kept in all three: speed is read on an exact scale; Jost light numerals; steel, one blue, gold only when a beat sounds; nothing bounces. The hand never covers the number it points at. Beat squares are those of the steel version.
- Time signature: abcjs's engraved figures (MIT, credited in the code) on a five-line staff, `drawSig()`.
- **Chosen, 27 Dec 2026: the dial** ("beautiful bezel lets have this be our working product for now and we can always upgrade it"). Without `?beta` the page always opens the dial and hides the switch; pendulum and rule stay in the test copy. Not released yet: waits for "ship".
- Gone since the second design: songs, timer, clicks inside a beat, cross rhythm, Speed up, Quiet bars, the big view, Tap, the lesson. Saved songs stay in the account untouched. The only door to an account is the line after ten minutes in a day. The speed counts the bottom note.
- To ship: `metronome/metronome.html` to `release/metronome.html` (header words), change the words about saving songs on the sign-up page, Home, /practice-apps/ and Privacy, and film Home's metronome again (`tools/lab/film_home.js count`).

## Metronome with a free account: live (27 Dec 2026)
- Released: `release/metronome.html` (same as the test copy), `release/account.html` and `release/account-header.js` (only the metronome's lines on top of v1.18; the "Studio policies" box stays in the test copy). Database rule published first; saving and removing a song checked with a real account.
- Metronome is in the menu, beside the sign-up form, on Home and /practice-apps/ ("Six free apps", film `site/media/home-count.*`, made with `tools/lab/film_home.js count`), and linked at the bottom of the Shop. Page changes: `site/patches/`.
- `TIPS` (the MailerLite form "Practice tips") is set. The wish waits on the device (`aam-tips`) and goes out once, after the email is confirmed (`tipsNow`). reCAPTCHA must stay off on that form; if junk addresses ever arrive, turn on Double opt-in in MailerLite.
- In the Firebase console's rules editor, helper scripts must not declare global names (`var v`, `var c`): they break the page and Publish never appears.

## 26 Dec 2026: the growth lead (Alex: "build the growth lead and add it to the upgrade room")
- the private doc "AAM agent instructions": one agent owns the money that comes in. It took over the business auditor's scheduled task (Tuesday and Saturday, 2:19 pm Pacific), so the team is no bigger. First bet: would band students or their parents pay for the scanner.
- It may do anything private or undoable without asking, and may order one test-copy change at a time from the builder. Prices, money, messages and anything live need Alex's yes.
- Upgrade room: tool `growth`, and its bet at the very top (`agents/growth-lead`, field `now`).

## 26 Dec 2026: Home page with five apps, one review at the top, free book for alto sax only (SHIPPED 8:50 am Pacific)
- `python3 site/drafts/make_home_five.py LIVE.json site/drafts/home-five.json` made it from the old Home (page 3739, main block 4bd0dee). Films: `tools/lab/film_home.js` (the released apps, double size) then `tools/lab/film_home_cut.py`; files in site/media/home-*.
- To go back: copy `site/drafts/home-before-five-apps.json` onto page 3739 as `_elementor_data` and clear Elementor's saved output.
- After an app gets a new look, film it again (one app: add its name to the command).

## 24 Dec 2026: v1.16 SHIPPED 23 Dec Pacific (daily homework, piano scan slurs, one swing choice, range, student fixes). NOT in it: the start button and the site's sliding menu
- **One start button is held back** (Alex: "lets keep working on these"): `ONE_START` in the player. The test copy has it true; `tools/release.py` refuses until it is false in the release copy, or `--with-start`. A release copy also needs the old button checks: reverse `git diff 6ea82c7^ 32de6b7 -- tools/check_features.js tools/check_record.js` in the worktree.
- **Sliding menu and homework pill**: still behind `BT` in account/header.js.
- **Range**: `RANGES`, `fit`, `octAt`, `soundOct`, `canKey` in the player; `section.low` in a tune file is the ending for the lowest key (`low_ending` in tools/book_player.py).
- **Microphone**: `micOpen`, `micHelp`, `micSteps`, `micRuns`. **Room**: `.is-busy`. **Credit**: `hwLoose`, `hwCollect`, `hwOpen` in account/header.js.
- **Scan service v32 is live** (days, once, carry rule, everyone in My students). `AAM_INK=1` switches hairpins on.

## 24 Dec 2026: test copy after v1.15 (waiting for Alex)
- **Homework for every day**: planner item fields days, nd, pd (no rules change). `hwView` (today's view, what every page reads through `hw.get`), `hwRaw` (writing), `hwDay`, `hwTally`, `hwDots` in account/header.js; `done` in the account now means done at least once. Player, header and account page go out together. The teacher's day counts need service v31. Check: tools/check_days.js 19.
- **Even or swung eighths**: stays in Practice settings (Alex's choice); `KEY8` in the player makes it one choice per Welcome Booklet.
- **Menu that slides away, New homework pill**: `site`, `hide`, `news`, `near` in the last block of account/header.js, behind `BT` (?beta). To ship: take `BT` out of `site`, `hide` and `news`; it then runs on every page of the website, so look at each front page on a phone first. Check: tools/check_menu.js 34.
- **One start button**: `modeShow`, `modeNow`, `modeSet`, `$("p-play").onclick` in the player; `hwPick(-1)` and `hw.free` in account/header.js. Player and header go out together. Check: tools/check_start.js 90.
- **Piano scans keep slurs, dynamics, signs**: `vk`, `pink`, `pdy` in the player. **Hairpins and words**: `ai_ink`, `parse_ink` in scan/app.py (v31: needs a Cloud Build, one more AI question a page, AAM_INK=0 switches it off) and `<aam-ink>` in the player. Checks: check_ink.js 16, check_ink_service.py 8. Not tried on a real page.

## 24 Dec 2026: My account on one screen, folding bar, slurs and dynamics on scans, theory answers (SHIPPED as v1.15 on 23 Dec Pacific; no service build, no rules change)
- Board: `drawNext`, `drawer`, `seg` in account/page.html. Bar: `#aam-dock` in account/header.js (apps only, signed in, phones). Slurs: `pairInk` in the player. Answers: `noteTraps`, `traps` in theory/cards.html, checked by tools/audit_choices.js --gate.

## 23 Dec 2026: week to week, question of the day, My students (SHIPPED as v1.14 on 23 Dec Pacific; scan service v30, privacy page updated)
- Try: /account/?beta (Today's questions). Code: `carry_line`, `usage_route` weeks/daily in scan/app.py; `checkin`, `advice`, `carry_item` in tools/send_planner.py; `drawToday` in account/page.html; `dayOpen` and friends in theory/cards.html.
- My students: `studio*`, `oneDraw`, `weekList` in account/page.html; `/studio`, `/studio-choice`, `hint` in scan/app.py. Choices live in Firestore `choices/<planner id>`, which only the service can reach (the rules refuse it to everyone).
- The lesson-planner skill update (carried lines, app check-in) was proposed to Alex the same day.
- Next (Alex, 23 Dec): one start button. Students press Play when they mean Learn or Check me; design waiting for his yes.

## 24 Dec 2026: speed steps to the goal tempo (SHIPPED as v1.14)
- Try it: /account/?beta&sample=1, then Practice on "When the Saints" (goal 100). Core: `hwGoal`, `hwSteps`, `hwSpeed`, `hwBegin`, `hwLadder`, `hwTake` in account/header.js; planner item fields `clean` and `from`; `prev` on the device comes from older planners with the same tune. Checks: tools/check_steps.js 27, check_homework.js 55, check_record.js 65.

## 23 Dec 2026: homework with Practice buttons (SHIPPED as v1.13 on 23 Dec Pacific; rules published, scan service v28 built, privacy page updated)
- Try it: /account/?beta (real planners) or /account/?beta&sample=1 (a sample planner that lives on the device only; nothing goes to the account).
- Core: `AAM_ACCT.hw` in account/header.js (device keys aam-hw, aam-hw-q, aam-hw-map; session aam-hw-now). Player: `hwBar`, `?hw=<planner>_<line>&key=F&bpm=80`. My account: `hwLinks`, `hwSecs` in account/page.html. A line's link is `go`: {to:"tune",slug,key?,bpm?} | {to:"scan"} | {to:"app",app} | {to:"none"}.
- The list, Next and the round button's My homework are in the core too (`hwSheet`, `hwGo`, `hwBar`, `hwAppBar`).
- The sign-in page is one card (test copy, same release): account/page.html `newhere`, `bandShow`.
- Done is earned (`hwPut`, `hwTick`, `hwHear`, `hwTake`, `hwRound` in account/header.js; `takeRead`, `rcStart`, `hearCount` in the player). Not tried with a real saxophone yet: Alex tests before it ships. Not built: uploading a recording.
- Room to read: `roomLow`, `roomSet`, `roomTake` in the player; classes is-take, is-tight, is-tight2, is-short. Well done: `hwCheer`, `hwReps` in the core. LIVE BUG until this ships: a phone on its side shows no music.
- Checks: tools/check_reading.js (new; --all for every tune), check_homework.js 55, check_record.js 59, check_account.js 113, check_planner_api.py 48.
- To ship, in this order: 1) publish tools/firestore.rules (adds `hw` to the practice days; until then homework minutes wait on the device and nothing else is lost), 2) Cloud Build (service v28), 3) release player (this also ships the scales page) + sight + account + header, 4) one line on the privacy page, 5) the lesson-planner skill writes the links.

## 22 Dec 2026: waiting for Alex (test copies)
- **The free account opens the scanner.** WordPress draft 3972 (live page 3833 unchanged); player test copy: scan window and guided first scan lead to /account/?go=scan, and the account page goes on to /play/?first=1 once signed in and confirmed. Links already mailed keep working. To ship: put the draft's layout on 3833 without the `&beta` / `&player=test` in its three links; release the player, sight and account; add 3972 to the trash.
- **Deleting an account deletes its planners.** scan/app.py `/account-planners-delete` (v25). ORDER: Cloud Build first, then release sight + account (before the build the button would say the planners can't be deleted).
- Checks: account 74, sight 131, pass 35, planner API 29.

## 22 Dec 2026: tracking audit (RELEASED 22 Dec, commit 324cbbe; scan/app.py still needs a Cloud Build)
- account/header.js, theory/cards.html: an account that can't be read is never written over; offline minutes stay on the device; one failed day no longer re-sends the days that went in; the level practice has reached (`now`) is saved.
- scan/app.py v25 (needs a Cloud Build): /usage reports ear training minutes, levels and whether the email is confirmed. tools/send_planner.py prints them.
- Checks: check_account.js 72, check_cards_account.js (new) 8, check_planner_api.py 26. To ship: release_cards.py, release_sight.py, guard --release, push, Cloud Build.

Everything needed to carry on from any conversation is in this repository and in the saved skills (`lead-sheet`, `starter-book`).

## What is live
- 19 Dec 2026: **piano scans** on the test copy (Alex: "i dont see any of the note fixer or lead sheet notation anywhere"). Fix notes and Chords & repeats were hidden for every piano scan (`!IS_PIANO`). Now Fix notes works one hand at a time (`PF` in the reading module: a hand <-> one line of items, chords as `notes` with `cn` the note the pitch buttons move; `fx-rh`/`fx-lh`, `fx-cnext`/`fx-cadd`/`fx-cdel`), Copy report shows both hands (`RH ... || LH ...`), Chords & repeats opens, the AI's marks are used on piano pages (not its note check), and scanned repeat signs are followed. Checks: `check_features.js --only pianofix` (12, in the scan gate), scan gate 47/47. Seen working on the live test copy. **Not released; Alex's own Superstition scan (his Copy report) is the next evidence.**
- 19 Dec 2026: **note letters** on the test player (Alex: "the option to toggle writing the letters above or below the notes in the beginner saxophone booklet player tunes"). A chip in the settings, "Note letters: off / above / below", kept on the device (`aam-letters`). The names are the ones Learn mode listens for, as the instrument reads them; a tied-on note gets none. Offered on every one-line tune where Learn is offered (so the beginner booklets, and others); a duet has off / above only; piano pages do not have it. The row below gets its own room (`layoutBase`). Check: `tools/check_letters.js` (27). Test copy only, not released. Scan service v23 is built and live (health says 23; a live read of two chosen lines of the Holst engraving took 60 s and matched the photo's measure counts).
- 19 Dec 2026: **choosing measures** (Alex: "first you pick the line then specific measures"). Scan service **v23**: `find_bars` finds each line's bar lines (`_staff_bars`: an upright stroke from the top staff line to the bottom one with no note head beside it; double bars and repeat signs count once) and `/lines` returns them as `bars`. Also fixed: a line that opens on a long rest kept losing its `<multiple-rest>` mark when its first measure was rebuilt (`line_merge`, `recover_staves`), so the rest's printed number was never checked there. Test player: after the lines, "Which measures?" shows each chosen line cut from the photo with a button on every measure; the choice travels with the page's reading as `<aam-pick>` and the importer takes the other bars out (a long rest counts as one measure). Where the reader's lines or a line's measure count differ from the photo's, that line stays whole and the piece says so. Checks: `tools/check_find_lines.py` (57; measures exact on the 7 printed pages level, 66 of 68 lines turned and soft; the handwritten page is not required), `tools/check_lines.js` (57), scan gate 47 of 47, `check_pass.js`, My Music feature checks. **Needs a Cloud Build run (health must say version 23), then Alex's own scan; test copy only, not released.**
- 18 Dec 2026: **choosing lines** (Alex: "it didn't ask me which lines in the music I wanted to scan, it just did the full page"). Scan service **v22**: `find_lines` (staves from their long level strokes, under a second, levels a photo turned up to 6 degrees), `POST /lines` (same code or pass as a scan, nothing counted), and `keep=<line numbers>` on `/scan` (`keep_lines` paints everything else paper-coloured before the reader, so the rest of the route is unchanged and fewer lines read faster: 2 of 12 lines in about 20 s against a minute). Test player: before a page is read it comes up with each line a button ("Which lines do you want?"), from the guided first scan and from the scan form; no answer, an older service or a one-line page and nobody is asked. Checks: `tools/check_find_lines.py` (42), `tools/check_lines.js` (29), the scan gate, `check_pass.js` and the My Music feature checks pass. **Needs a Cloud Build run, then Alex's own scan; the player part is on the test copy only (`?player=test`), not released.**
- 15 Dec 2026: scanner service v18 (tuplets, bar lines, bar numbering after empty measures, accidentals across line readings; see CHANGELOG) and the player's scan changes, committed locally only: not pushed, needs a push and a Cloud Build run. `tools/scan_gate.py` passes 46 of 46 rows (15 known failures, each named in `tools/tests/scanpages/gate.json`).
- 14 Dec 2026: scanner service v16 (integration of the AI-answer, phone-photo, flat-key/repeat and code-review fixes, see CHANGELOG) and the player's scan changes on the test copy, committed locally only: not pushed, needs a push and a Cloud Build run. `tools/scan_gate.py` passes (23 of 23 rows, 3 known failures named in `tools/tests/scanpages/gate.json`).
- 14 Dec 2026: scanner service v11 (line-by-line reading) and the player's scan tidy (twin bars, split notes, scanner double bars) on the test copy. Needs a Cloud Build run.
- 14 Dec 2026: scanner service v10 pushed (line-per-bar AI answer, /selftest, visible AI failures). Needs a Cloud Build run.
- Player: `player/aam-player.html` is the block pasted into the Elementor HTML widget on alexattardmusic.com/play. The site has the latest version (start_key, http/https fix, booklets, key change, page turn).
- Library: `index.json` + `tunes/`. PDFs and codes:
  - G.I. piano, F Blues piano (earlier codes, see index.json ids `gi-piano`, `fblues-piano`)
  - Winter Wonderland piano, Winter Wonderland alto
  - F Blues alto (4 pages: arpeggios, scales, patterns, licks)
  - Saxophone Welcome Booklet alto and tenor (21 exercises each)
  - Codes are never written in this repository: they are in the private project doc "Alex Attard Music knowledge base".
- Codes are stored as hashes: sha256("aam:" + CODE without dash, upper case).

- 17 Nov: the player uses the full-screen app layout on every screen (was phones only): wide screens get a centred 1180px column, full tab names, a tempo slider and bar/chord readout on the play bar, a centred settings card, a "← Website" link and space bar = play/stop. **Alex still has to paste this version into the Elementor Player widget.**

## How the player is released (since 18 Nov 2026)
- The Elementor HTML widget on /play holds only `player/loader.html` (pasted once). It loads `release/player.html` from this repository, keeps a saved copy for when GitHub can't be reached, and shows a "could not load" message otherwise.
- `player/aam-player.html` is the **test copy**: edit it, push, and try it on the live site with `?player=test` added to the address.
- To release: `AAM_CODE=<master code> python3 tools/release.py` (runs `tools/check_release.js`: every tune, every tab, phone / half window / laptop / wide, plus a play test of each kind of tune; refuses to release if anything is clipped, colliding, overflowing or erroring), then commit and push. Live within about five minutes. Never edit `release/player.html` by hand.
- The check needs `tone` and `abcjs` locally: `npm install` in `tools/`, or set `AAM_NODE_MODULES`. The master code is never written in this repository.
- Sounds: `sounds/v2/` (see `sounds/README.md`); Mix sliders and default levels are in the player.
- Usage counts (18 Nov): the player sends anonymous Google Analytics events when the site has gtag / Tag Manager: `aam_open` (tune opened) and `aam_practice` (one stretch of playing of 10 s or more: tune, view, seconds, tempo, tempo_start, looped, heard, key_shift, who = student/teacher, value = minutes, content_id = slug). Nothing is sent without Analytics on the page.
- Public demo (18 Nov): `tools/make_demo.py` writes seven free tunes (`tunes/demo-*.json`: Ode to Joy, When the Saints, Jingle Bells, Twinkle, Auld Lang Syne, a major scale, a four-bar blues riff; public-domain melodies written out, concert pitch) and the `demo` shelf in `index.json` (`"free": true`: opens with no code, on /play too). `player/demo-loader.html` is pasted once into an HTML widget on the lessons page (`data-cta` = booking address); it loads `release/demo.html` (test copy `player/demo.html`), a poster that on tap opens the player in a frame with `window.AAM_DEMO` set: tune buttons, an "I play" instrument choice, a Book-a-trial button and an end-of-tune panel. Tune options added for it: `open_on`, `reps`. Events: `aam_demo_start`, `aam_demo_tune`, `aam_demo_cta`; demo plays report `who: visitor`.
- Band feel (18 Nov): tunes play "swing" (default) or "straight" (even eighths, bass on 1 and 3, held chords, rim click on 2 and 4). A tune file sets `"feel": "straight"`; the player's "Band: swing / straight" button in Practice settings switches it per tune (remembered on the device). Demo: Jingle Bells opens first; Jingle Bells, Ode to Joy, Twinkle and Auld Lang Syne are straight.
- Graded Repertoire (18 Nov): "Alex Attard Graded Repertoire", 8 levels on the ABRSM scale, strands Baroque & Classical / Romantic & Early Modern / Études / Scales & Technique; plan in the claude.ai project ("Graded classical series plan"). Player support: `"style": "solo"` (the written piano part, both hands, no band; Right hand / Left hand buttons; never swung; plays from the start), `"meter": [2|3|4, 4]` for solo/click/drone tunes (count-in, click and notation follow it), per-note loudness (4th value of a note event; 90 = plain). Pipeline: `tools/import_ly_midi.py` (a public-domain source score compiled to MIDI by LilyPond -> `repertoire/src/<piece>.json`, one ABC string per bar per hand) then `tools/make_repertoire.py repertoire/books/<book>.json [--code XXX-0000]` (tunes + shelf in index.json; the ABC is the single source for notation and playback; fingering `!1!`, dynamics `!mf!`, staccato `.` are added there by hand). Level 1 Baroque & Classical is live with 7 pieces (Mozart Minuet K. 2; from the Anna Magdalena Notebook: March in E-flat Anh. 127 (the only 4/4 piece; cut time shown as 4/4), Minuets BWV Anh. 114, 115, 116, 121 and the Musette Anh. 126), every note checked by script against Mutopia Project public-domain typesets (ornaments omitted). The Mutopia Handel Aylesford pieces import badly (two voices per hand) and were left out; Burgmüller Op. 100, Czerny Op. 821 and Schumann Op. 68 are in Mutopia for the Études and Romantic strands (check each licence). Five more pieces bring Level 1 to 12. They were first written from memory (18 Nov, at Alex's request), then checked the same day against text sources and corrected: Mozart's theme "Ah, vous dirai-je, Maman" K. 265 (2/4; both hands checked against J. J. Olson's public-domain two-guitar typeset in Mutopia, `ftp/MozartWA/KV265/guitar-duo-complete`, which documents its only changes; second-hand source, so compare once with a piano score before printing), and four themes in our own two-part settings whose MELODIES were checked by script against the LilyPond notation in Wikipedia articles (read through the built-in browser: open the article, then `fetch('/w/index.php?title=...&action=raw')` and pull the `<score>` blocks): Haydn "Surprise" opening theme (2/4), Beethoven Ode to Joy (4/4, in G), Handel "See, the Conquering Hero Comes" (4/4, hymn-tune form, A-B-A, moved to G), Haydn Emperor's Hymn (4/4, starts on a half-bar pick-up written as rests). The left hands of those four are ours, so Alex judges them by ear. The memory drafts had real errors (K. 265 bar 7 and the left hand of bars 9-16; the Emperor's Hymn barring and two rhythms; a rhythm in the Handel), which is why nothing goes out unchecked. Not yet: real Level 1 literature in 4/4 to replace the arranged themes (no machine-readable public-domain source found yet; Mutopia's Clementi Op. 42 is CC BY-SA and was not used), 6/8 and cut time, pick-up bars as true anacruses, repeats, ornaments, the printable PDF, woodwind editions.

## Scanner release gate (since 14 Dec 2026)
**No scanner (`scan/app.py`) or player scan change is reported to Alex until `tools/scan_gate.py` passes.** Twelve attempts on his Fly Me to the Moon page kept going backwards because each fix was tested against one input; the gate tests every page and every recorded AI answer at once.
- Run: `AAM_CODE=<master code> python3 tools/scan_gate.py` (about 20 s once homr's readings are cached; a page homr has not seen takes 1-2 minutes). `--page NAME` for one page, `-v` for every point, `--no-features` to skip the player feature groups. Exit code 0 = pass; anything else = do not report the change.
- What it runs: every truth page through the real `/scan` route (AI mocked: it answers nothing; for the page tables in `tools/tests/scanpages/` also once per scripted answer of `ai_mock.py`: correct, flawed, chords only), then the test player once with no AI marks and once per recorded AI answer, all in one browser (`tools/scan_gate_player.js`); the self-test sheet `scan/selftest.png` (truth from `SELFTEST_TRUTH` / `SELFTEST_NOTES`, plus a perfect AI answer built from it); and `node tools/check_features.js --only tidy,ai,leadfix,flags,clefs`. It prints page x answer -> points passed, with each failure named.
- Pages: our own pages with truth tables go in `tools/tests/scanpages/` (`<name>.png` + `<name>.truth.json`, optional `<name>.answers/*.json`). Copyrighted pages (Alex's Real Book page) never enter the repository: they live in the private folder `--private` (default `/home/claude/work/scanpages/`) in the same layout. The truth format is described at the top of `tools/scan_gate.py`; the page tables made by `tools/tests/scanpages/make_truth.py` are read too. `gate.json` beside them names, per page, what homr alone cannot read (left out of the no-AI notes check) and known failures of a row with their reasons (shown as KNOWN; the gate says when one starts to pass).
- homr's readings are cached by the exact images it was shown (page and each enlarged line) in `/home/claude/work/scancache/`; everything after homr runs fresh, so a change to `app.py` is always tested. `--no-cache` reads everything again.
- Every scan report Alex pastes becomes a permanent test case: `python3 tools/add_report.py <report.txt> --page flyme` copies its "AI raw" part (marks, flags, errors) into the private `<page>.answers/` folder (a duplicate is not added twice).
- A failure is fixed in the scanner or the player, never by editing a page's truth to match what the code does. A truth is changed only when the printed page says otherwise.

## Tools (`tools/`)
- `gen_study.py`, `fit_study.py`, `add_qr.py`, `publish_tune.py`: lead-sheet study PDF -> tune + QR. `example_blues_alto_spec.json` is the standard 4-page blues build.
- `build_book.py`, `book_player.py`, `publish_exercise.py`: Welcome Booklet PDF, its exercises and QR codes.
- `tests/`: headless-Chrome (Playwright) checks run against a local copy of the player; `player-with-inline-catalog.html` is the standalone test/artifact version of the player.

## Open items
1. Minor ii-V-i fix: blues bar 8 must be m7b5 -> 7b9 (alto F#m7b5 B7b9), bar 11 VI7b9. The skills have the rule; `gen_study.py` cannot print 7b9 yet. F Blues alto, both Welcome Booklets and their blues tunes still show the old bar 8 and need a rebuild.
2. /play page title still "Student Enrollment" (Yoast SEO title on the Play page).
3. InMotion hosting returned intermittent 502s on /play on 16 Nov (about 9:26 pm and 9:43 pm Pacific).
4. Access is per PDF code and per device; no per-student tracking. Student logins would be a separate build.
5. Not built: tempo ladder (60->120 then double), tenor/clarinet/flute lead-sheet editions untested, audio never checked by Claude, "Hear it" uses a piano sound for every instrument.

- Metronome (18 Nov): a pendulum button on the play bar, left of the key button (`p-met`; blue when on, grey when off) opens the Metronome card (`mdlg`): on/off, sound (Click / Wood block / Beep, all synthesized, no files), Stronger first beat, With the music / Metronome only, Volume. State `met` (localStorage "aam-met": on, accent, sound, vol; "only" is not remembered). It clicks on every beat while the player runs, count-in bars included (when it is on it replaces the side-stick count-in). "Metronome only" closes `musicGate` (a gain between the band's compressor and the limiter) so the page is silent music plus click. The metronome has its own output (`metOut` -> limiter -> speakers). On phones up to 430 px the key button shows the key letter only, to make room. Levels were set by meter, not by ear: Alex to judge.
- Metronome is the only click (18 Nov): the old "Click" chip, its Mix slider and its scheduled side-stick are gone from pieces and exercises (styles solo, click, drone). The metronome is ON by default on those and OFF by default on band tunes; each kind remembers its own on/off ("aam-met": `on1` without a band, `on` with the band).
- Graded Repertoire print edition (18 Nov): `python3 tools/make_repertoire_pdf.py repertoire/books/<book>.json --code XXX-0000 --out book.pdf` builds the PDF from the same per-bar ABC the player uses (LilyPond engraves; ReportLab draws cover, "How this book works", contents, piece headings with a QR per piece, sources page with the series map; pypdf merges). The code is a command-line argument and the PDF is NOT kept in this public repository. Series design lives at the top of that file: slate + one colour per strand (`STRANDS`), level medallion on the cover, Poppins headings. Book file fields: `level`, `strand`, `series`, `practice` (one practice note per piece; first drafts by Claude, Alex to rewrite), and per piece `print_source` (the wording printed on the Sources page; `source` stays the internal check record). Level 1 order is now easiest to hardest. First draft sent to Alex for a look; no fingering yet.
- Welcome Booklet fixes (18 Nov): fingering chart has a new key `fs` (chromatic F♯, the small key between E and D on the side-key side, labelled on the key map). Chromatic F♯ = F fingering + `fs` (was wrongly 1-2-3 + D key). Side B♭ = A fingering (two keys) + side B♭ (was one key). Blues pages and both booklet blues tunes: bar 8 is now the minor ii-V (alto F♯m7♭5 B7♭9, concert Am7b5 D7b9) and bar 11 ends on the 7♭9. `gen_study.py` knows the quality `7b9` (prints 7♭9, same arpeggio 1-3-5-7, Phrygian dominant scale). `publish_tune.py` no longer crashes on shelves without a hash (the free demo). `tools/out/` (holds the booklet codes) is ignored by git; `out/qr_<edition>.json` can be rebuilt from `book_player.page_map()` without republishing. Both PDFs rebuilt and sent to Alex. Still to do: a "how to read the chart" picture using a real photo of a saxophone (waiting for Alex's photo); the standalone F Blues alto study and tune still show the old bar 8.
- Saxophone Beginner Booklet, first draft (18 Nov): `python3 tools/build_beginner.py` writes `tools/out/Sax_Beginner_Booklet.pdf` (23 pages, 66 numbered lines, one edition for alto and tenor). The book BEFORE the Welcome Booklet (which is really intermediate). Modelled on how Accent on Achievement teaches, not on its content: eight units, each adds one to three notes with the Welcome Booklet's fingering diagram, long tones on the new notes, short drills, then tunes using only the notes so far; colour-coded idea boxes (amber new note, blue new rhythm, green key signature, red new word), new notes printed in amber where they first appear, a tick box on every line, a "Create" staff and a Checkpoint per unit. Note order: B A G; C D; low F E D; F sharp; upper E F sharp G; B flat and upper F; low C; C sharp. The whole curriculum is the `UNITS` list at the top of the script. Tunes are public domain; most were checked against the notation in Wikipedia (the `src` field on each line says which); Mary Had a Little Lamb, Jingle Bells, Old MacDonald and Yankee Doodle were written from memory and need Alex's check. "Getting started" text (assembly, posture, embouchure) is a first draft for Alex to rewrite. Not yet: play-along tunes in the player with a QR per unit, photos, a skill.
- Beginner Booklet in the player (18 Nov): `python3 tools/build_beginner.py alto --code XXX-0000 --publish /path/to/aam-tunes` (and `tenor`) builds the edition's PDF with a QR and code on the cover and a QR at the top of every unit, and writes one player tune per numbered line (66 per edition, slugs `sax-beginner-<edition>-<line title>`, so renumbering lines never breaks a QR) plus the shelf `sax-beginner-<edition>` in index.json with one chapter per unit. The codes are in the project doc "Saxophone Beginner Booklet - status and codes", not here. Lines titled "Long tone..." use the drone style on that note; the rest use the click style (the metronome). New tune option `"hear": true` makes the player start with "Hear it" on. 3/4 lines carry `meter`; pick-up bars are padded with rests in the player. The release check now covers 199 tunes and takes several minutes: run it in the background.
- Beginner Booklet is in a student's hands (18 Nov). Rules for every update: keep the same codes; a renamed line keeps its old slug (`slug="old title"` on the line); `--publish` never deletes a tune that left the book (it stays unlocked by the same code, just not listed in a chapter). The printed QR codes point at the cover line and each unit's first line.
- Beginner Booklet, second edition (18 Nov, after a look at how the leading band methods are built: Accent on Achievement, Standard of Excellence, Essential Elements, Sound Innovations, Tradition of Excellence, Measures of Success, Rubank; publisher descriptions only, no content used). Now 34 pages and 78 numbered lines. Added, all in `tools/build_beginner.py` as an "upgrades" block after `UNITS`: two more box colors (purple NEW SYMBOL for signs such as repeat, dynamics, slur, crescendo, fermata, accent; teal SAX SKILL for technique); a CLAP rhythm line on a one-line staff in most units and a six-level "Rhythm gym" page; a WRITE pencil exercise per unit (name the notes, write the counts, draw the bar lines); PLAY BY EAR prompts; a duet with parts A and B in units 1-4, 6 and 7 (part B is ours and stays inside the notes learned so far) and a round in unit 5; a scale and arpeggio in units 5-8 (SCALE label); a short "about this tune" line under many tunes; tempo words, dynamics and breath marks printed in the music; a finale, Holst's "Jupiter" theme (melody checked against the notation of "Thaxted" in Wikipedia, one rhythm simplified) with our own piano accompaniment, a piano score page in concert pitch per edition; a glossary. In the player: duets show two treble staves with "Part A" / "Part B" on-off buttons (`notation.lh_clef`, `hand_labels`), the finale plays the piano under the written sax part ("Saxophone" / "Piano" buttons); CLAP and WRITE lines are print only. Every earlier tune kept its link.
- Beginner Booklet back pages (18 Nov): the fingering chart is now the Welcome Booklet's complete chart, low B flat to high F on three pages (`full_chart` calls `build_book.fingering_pages` and appends it with this book's footer), so a fix to the chart in `build_book.py` reaches both books. 36 pages.

## 2026-11-19 · Beginner Booklet, third edition (denser layout, 31 more tunes)
- `tools/build_beginner.py`: staff size 21 → 18; bars per line chosen automatically (8 simple, 6 busier, 4 busiest; `bpl=` overrides);
  two short drills share a row (`plan_pairs`, `HALF_MM`); one long-tone line per unit; shorter note cards (`NOTE_H`);
  units flow on from one another (`Page.head` + `Page.flush`, keep-with-next for title + note cards + first idea row), a one-line
  running head on pages that start mid-unit; fixed gap `GAP` under every line (at most 8 pt extra per gap); duet staves line up with
  the other lines (labels A / B hang in the margin); spare room at the very end becomes staff paper (`manuscript`).
- `rep=N` on a line: the first N bars are repeated (repeat bar line in print, played twice in the player).
- 33 pages, 105 numbered lines (was 36 pages, 78 lines). 27 new tunes checked against Wikipedia notation (source in each tune's
  `src`, print with `--sources`) and 4 new exercises of ours (Stepping Stones, Sunrise, Echo Song, Morning Bells).
- Same codes, same unit QR links: merged long-tone lines keep the old slug (`slug=`); the five dropped long-tone tunes stay playable.
- `--fill` prints how full each page is.

## 2026-11-19 (later) · Beginner Booklet: every unit starts at the top of a page
- Alex's rule: the unit title, note cards and idea boxes always open a page. `build_unit` flushes its own `Page` again.
- To make each unit end on a full page: three G-major tunes moved from unit 5 to units 6, 7, 8 as review (`_move`), unit 2 lost its
  WRITE line, unit 4 gained two F sharp drills and an Aura Lee duet, unit 1 a play-by-ear prompt; what room is left at the end of a
  unit becomes one to four lines of staff paper (`manuscript`). Check with `--fill` after any content change.
- 33 pages, 108 numbered lines.

## 2026-11-19 (evening) · Beginner Booklet, fourth edition (nine units)
- Unit 9 "The top of the staff: A, B and C" (two-octave C major scale and arpeggio, six tunes); the book now reaches upper C.
- Units 3 and 5 gained step-by-step drills; `order_unit` sorts the tunes inside each unit easiest first by `hardness()` (range, biggest
  leap, length, eighth notes, dotted quarters); drills and written work stay put, a duet stays behind its tune, `review=True` tunes go last.
- 37 pages, 128 numbered lines. Same codes and unit QR links. Check `--fill` after any content change: every unit must start at the top
  of a page and end on a full one (staff paper takes up to four lines of slack).

## 2026-11-19 (night) · The newest PDF of every booklet, inside the player
- `tools/publish_pdf.py` encrypts a booklet PDF (AES-256-GCM, random key) to `pdf/<id>.bin` and stores the key in the booklet's
  `file` entry in index.json, wrapped once with a key made from the booklet code and once with one made from the master code
  (`sha256("aam-pdf:" + CODE)`). Needs `AAM_CODE`. Publishing again overwrites the file: only the newest edition exists.
- Player: the contents dialog (tap the title) shows "Download the latest PDF" with the edition and size. The file key is remembered
  when a code is entered or a QR code scanned (`lib.keys`); a student who unlocked before this feature is asked to scan once.
- `build_beginner.py --publish` calls it when `AAM_CODE` is set; `EDITION` is printed in the footer. For the Welcome Booklets and
  Graded Repertoire run `publish_pdf.py` after a rebuild. Any tool that rewrites a booklet's entry in index.json drops `file`:
  run `publish_pdf.py` again afterwards.
- Not real protection for paid material: the repository is public and the codes are short. Single-tune lead sheets have no
  contents dialog yet, so no download button.

## 2026-11-19 (late) · Tuner and Learn mode (listening through the microphone)
- Player: `ear` opens the microphone with echo cancellation, noise suppression and auto gain off, and measures pitch with McLeod's
  method (normalized autocorrelation, parabolic refinement, clarity score), searched only inside the instrument's range. No audio
  leaves the device.
- **Tuner** chip (every tune): written note name for the instrument, flat/sharp needle, steady-note timer. Its first run is a
  two-step microphone check (room noise, then one long note) saved in localStorage `aam-ear` {floor, off (cents), at}.
- **Learn the notes** chip (only where a section has `learn`): no band; the current note is blue, a note turns green when its pitch
  is held about 0.16 s (within 50 cents after the player's own offset); a repeated note needs a tongued break or a 1.1 s hold; a
  steady wrong note names what was played; Skip, Start again, Hear it (after two misses), Stop. Showing or hiding the bar calls
  `perShown = 0; drawScore()` so the page is laid out again.
- `build_beginner.py` writes `learn` (sounding MIDI per written note, -1 for a tied continuation) into every beginner tune. Other
  books do not have it yet.
- Tested with generated saxophone-like audio fed to Chromium as a fake microphone (`/home/claude/v2/mkwav.py`, `eartest.js`):
  clean, noisy and 25 cents flat with legato repeats, and tenor low notes all finish. NOT yet tested with a real saxophone or on a
  real iPhone (Safari may not allow the speech processing to be switched off).

## 2026-11-19 · Contents list: search, chapter chips, denser rows
- The contents dialog (tap the title) is a fixed-height card: search box and chapter chips at the top, a scrolling list, Previous /
  Next and the PDF download pinned at the bottom. It opens scrolled to the current line.
- Search (books with 12+ lines): digits match the start of the line number; words match the name or chapter, accents ignored;
  Enter opens the first match. Chips (3+ chapters) jump to a chapter and hide while searching.
- Rows show the number in its own column and drop the repeated chapter text; books without numbers have no number column.

## 2026-11-19 · Phone: tempo wheel; Learn mode: pink line
- Phones (up to 620 px wide): the plus and minus are gone from the play bar; the tempo number is a button that opens a wheel
  (`tpdlg`): every speed 40 to 240, scroll-snap, the middle one is chosen, with Slow / Medium / Goal chips from the tune's presets.
  Wider screens keep the slider and the plus and minus; the number opens the wheel there too.
- Learn mode: a pink vertical line (`.lr-line`, an SVG rect inside the music) sits on the current note and slides to the next one;
  the note itself is pink, finished notes green.
- "Too loud for the microphone" now needs a quarter of a second of distorted AND unreadable sound, and it clears itself.

## 2026-11-19 · Play in the middle; the Learn line fitted to the stem
- Play bar is a three-column grid: `.p-left` (bar/chord readout on screens 1100 px and wider, tempo, metronome), Play in the exact
  middle, `.p-right` (key, repeats, settings).
- Learn line: an SVG group `.lr-line` (rect + circle) on top of the music. It lies on the note's stem and runs a little past the
  staff, with a dot where the stem meets the head; a whole note gets the line and dot through the middle of the head.

## 2026-11-19 · Learn mode marker: a soft blue cloud (the pink line is gone)
- Alex did not like the pink line with a dot. `.lr-line` is now one blurred, translucent blue rounded rectangle (SVG filter
  `#lr-soft`) drawn under the music, sized to the whole note (head and stem), sliding to the next note. The note itself is dark blue.

## 2026-11-19 · Tempo wheel flipped: faster speeds are at the top (240 down to 40).

## 2026-11-19 · The blue cloud follows playback on every tune; Learn mode on every single-line tune
- Playback: `playCloud(k, beat)` (called from `frame()`) puts the cloud on the note or rest sounding now. `beats()` reads each
  top-part note's bar and beat from the drawn music (abcjs classes `abcjs-mm<bar>` and `abcjs-d<length>`), so it needs nothing from
  the tune files. The playing bar keeps a faint blue wash (`.hl.is-now`).
- Learn mode no longer needs `learn` in the tune file: `learnSeq()` matches each written note to the `rh` event at the same beat
  (-1 where there is none: a tie). It is offered when the section has a one-note-at-a-time `rh` part, no `lh`, the instrument is not
  piano, and the page shows the instrument's own reading (`keyState.inst === NATIVE`). A key change adds `keyState.key`, so
  through-the-keys exercises work in every key. A `learn` list in the file still wins (the beginner duets use it for part A).
- **Rule for every generator from now on:** a single-line part must be published as `sections[].rh` events with matching
  `abc.rh` (one written note per sounding note, ties written as ties). Then the Tuner, Learn mode and the cloud work with no
  extra step. Check after publishing: the tune shows the "Learn the notes" button on its notation tabs.

## 2026-11-19 · Checks in the repository; booklet PDFs on a branch with no history
- `tools/check_features.js` (run by `tools/release.py` after `check_release.js`): tuner, Learn mode (clean, weak noisy microphone,
  tenor low notes, a shifted key, a sung concert pitch), the playback cloud, contents search and chips, every booklet's PDF download,
  the play bar at four sizes and the phone tempo wheel. Its microphone is generated sound fed to Chromium as a fake microphone.
  `--only tuner|learn|cloud|contents|pdf|bar` runs one group. `tools/wire.js` is the shared stand-in for the network.
  `tools/package.json` lists the two packages the checks load (`npm install` in tools/, or set `AAM_NODE_MODULES`).
- Booklet PDFs are no longer in `main`. `tools/publish_pdf.py` encrypts the PDF and rebuilds the branch **`pdf`** as ONE commit
  (no history) holding the newest two files per booklet, force-pushes it, and writes `file: {branch: "pdf", path: "<id>-<time>.bin", ...}`
  into index.json. The player swaps `main` for the branch name in its two mirrors. A copy is staged in `tools/out/pdf-branch/` for
  the checks; in a fresh clone the checks read `origin/pdf` instead (fetch it with
  `git fetch origin +refs/heads/pdf:refs/remotes/origin/pdf`).
- Never commit a PDF or a `.bin` to `main`. The old `pdf/` folder's files remain in main's history (about 40 MB); removing them
  would mean rewriting history, which was not done.

## 2026-11-20 · Fingering on screen; Analytics for the listening features; accounts tabled
- `tools/export_fingerings.py` copies `KEYS` and `FINGERINGS` from `tools/build_book.py` into the player (the block between
  `FINGERINGS:BEGIN` and `FINGERINGS:END`: `SAX_KEYS`, `SAX_BOX`, `SAX_FING` keyed by written MIDI 58 to 89). Run it whenever the
  printed chart changes. `fingerSvg(written)` draws it; saxophones only (`IS_SAX`).
- Learn mode: a Fingering button (remembered in localStorage `aam-fing`) shows the diagram for the note to play; it also appears by
  itself after two misses on a note. Tuner: the diagram of the note being played sits beside the note name.
- Analytics events (through `AAM_TRACK.event`): `aam_tuner` (first_time), `aam_learn_start` (notes), `aam_learn_done` and
  `aam_learn_stop` (notes, reached, seconds, skipped, wrong_notes, value = minutes), `aam_fingering` (how: button / after misses),
  `aam_pdf_download` (pdf, edition), `aam_search` (pdf, kind: number / name, found).
- Real accounts for the player are tabled (project doc "Player accounts - tabled"). Usage is followed in Analytics for now.

## 2026-11-20 · Version numbers, the guard, and the nightly builder
- **Read `BUILDER.md` first if you are a scheduled run.** It is the runbook for the nightly builder and the Sunday release review:
  how a job is picked, the six nights of a booklet, the checks, the list of things never done, and the Lessons list.
- Versions: `VERSION` holds the number of the live player (1.0 = everything up to 20 November 2026). `CHANGELOG.md` has an
  Unreleased block (Added / Fixed / Prevented) that `tools/release.py --version X.Y` moves under the new version. The player's
  version line now reads "v1.0 · <date> UTC (after <commit>)".
- `tools/guard.py` runs before every push and refuses it when: `release/` changed outside a release run, the guard or release tool
  changed, a PDF or .bin is on main, a booklet or tune disappeared or a code fingerprint changed, a real code is written anywhere
  (it fingerprints every word of the change), or the test player lost its root, version line or sounds credit. `--release` for a
  release run, `--tools` for a session with Alex that changes the gate on purpose.
- `tools/setup.sh` prepares a fresh machine (LilyPond, Python packages, node packages, the pdf branch) and prints READY.
- Alex follows the work in the Build Desk doc (Claude Docs): Needs Alex, Ideas inbox, Roadmap, Library (every booklet, its code and
  its link), Nightly log, Releases. Beta = `?player=test` on the play page. Nothing goes live until he says "ship".

## 2026-11-20 · v1.0.1: instrument icon and name under the title
- The subtitle line under the title now shows a drawn icon and the instrument's name from `TUNE.instrument` (alto, tenor, soprano,
  bari -> saxophone icon; clarinet; flute; piano). An instrument with no icon (trumpet, concert, the demo) keeps the old subtitle
  text. The icons are original inline SVGs in the "page text" block of the player. `subtitle` in tune files is still used in the
  My tunes list, so generators keep writing it.
- Check: the play bar group of `tools/check_features.js` also checks the icon and name at four sizes and on a piano tune.
- "Ship now" and "Beta" requests from Alex: see BUILDER.md.

## 2026-11-20 · Band styles (beta, not released)
- `BAND` in the player is the table of styles: `sw` (how late an off-beat eighth is, in ticks), `drums` (one grid per bar, cycled:
  `[sound, beat, loudness, classic-kit dB, chance]`), `bass` (a rule: `walk`, `two`, `bossa`), `comp` and `half` (comping rhythms for
  a chord that lasts a bar / half a bar), `kit` (extra drum sounds). `bandParts(S)` writes the bass and chords; one generic block in
  `scheduleMusic()` plays any table style. Medium Swing (`swing`) and Straight Ballad (`ballad`, the old "straight" feel) keep their
  own hand-tuned code and are only gated by name. Every style is scheduled up front and gated on the variable `band`, so the
  style can change while the band plays.
- A tune can name its style with `"band": "<id>"`; the older `"feel": "straight"` still means the ballad. The student's choice is
  kept in localStorage `aam-band` per tune (`aam-feel` is read once for old choices).
- The swing of the written "Hear it" line follows the style playing (`SW`).
- Picker: `st-pill` (`data-r="style-btn"`) beside the instrument name, the `feel` chip in Practice settings ("Style: ..."), dialog
  `stdlg`. Only for band tunes (`style` absent or "swing"). Analytics event `aam_style` (style).
- Sounds: the closed hi-hat `hhc` (already in sounds/v2) is now loaded for band tunes. Styles that need an electric bass, a pop
  kit, percussion or an electric piano need a new sound set (`sounds/v3`). The band is still 4/4 only.
- Check group `style` in `tools/check_features.js`: every style sounds, its name fits on a phone, the choice is remembered,
  exercises have no picker.
- NOT judged by ear: nobody has listened to Two-Feel, Up-Tempo or Bossa yet. Alex listens in beta before a release.

## 2026-11-20 · v1.0.2: one cloud per hand on piano pages, no wash on the bar
- Playback: the bar's own blue wash (`.hl.is-now`) is drawn only when `.score` has the class `bar-wash`, which `playCloud` sets
  when the bar has no note or rest in either staff. Otherwise the note's cloud is the only marker.
- Piano pages (`TUNE.instrument` contains "piano"): `beats()` also reads the lower staff (`.abcjs-v1`) into `bars2`, and
  `playCloud` keeps a second cloud (`.lr-line.lr-line2`, element `playEl2`) on the left hand's note. A duet's second part gets none.
- Released as a "ship now" fix while the test copy held the unreleased band styles: `tools/release.py --from <file> --version
  1.0.2 --notes <file>` checks and releases a copy of the last released player plus the fix (kept in git-ignored `tools/out/hotfix/`),
  and leaves the Unreleased block of the change log alone. The same fix is in the test copy.
- `tools/check_features.js` skips the `style` group for a copy of the player that has no styles.

## 2026-11-20 · v1.1: band styles released; "Apply changes"; page-turn cloud fix
- Alex listened to the five styles in beta and said ship. v1.1 is the test copy as it stood (styles + everything in v1.0.2).
- `stage(name, fn, btn)`: while `state.playing`, a change is kept in `staged` and its button gets the class `pend` (dashed
  outline); the pill `[data-r="apply"]` above Play runs them (`applyStaged`). `stop()` also applies them. Staged today: number of
  repeats (`reps`), key (`key`), instrument reading (`inst`). Instant by design: tempo, style, mix, metronome, the band's on/off
  chips, Hear it. Not staged yet (Alex to decide): tapping a bar or a loop, through-the-keys, the speed-up ramp, count-in.
- Page-turn copy (`showOver`): the cloned SVG is stripped of `.lr-line`, of `lr-now`/`lr-ok`/`lr-miss`, and of the `<defs>` holding
  `#lr-soft`. Two filters with one id made iPhone Safari draw the real cloud unblurred or not at all; the stale copy showed blue
  notes with no cloud. Not reproducible in Chromium, so the check asserts the copy is clean rather than how it looks.
- Check group `apply` in `tools/check_features.js`.

## 2026-11-20 · Beta: four more styles; the metronome's band switch
- New `BAND` entries: `slow` (Slow Swing), `samba`, `afro` (Afro-Cuban: cascara on the ride bell, 2-3 clave on the rim), `shuffle`
  (Shuffle Blues). New bass rules in `bandParts`: `tumbao` (the "and" of 2 and beat 4, the 4 anticipating the next chord) and
  `boogie` (root, third, fifth, sixth). The ride bell `bell` is now loaded for band tunes. New group "Blues".
- These four were written from general knowledge of the styles and NOT checked against recordings or method books, and nobody has
  heard them. They are in beta for Alex's ear; BUILDER.md's rule (name two sources) applies to every style after these.
- Metronome dialog: `m-only` ("With the band / Metronome only") and its heading are hidden when the page has no band
  (`STYLE !== "swing"`).

## 2026-11-20 · Beta: Learn mode on piano pages, one hand at a time
- `learnSeq(hand)`: on a piano page (`IS_PIANO`) it builds the sequence for `rh` (staff `.abcjs-v0`, `beatMap.notes`) or `lh`
  (`.abcjs-v1`, `beatMap.notes2`). A chord becomes its lowest note in the sequence, with all its notes in `seq.alts[index]`;
  `learnHear` accepts whichever is nearest to the pitch heard (the listener hears one pitch at a time). A hand is offered when every
  sounding note found a written note and at most a quarter of its onsets are chords. `learn.hand` holds the hand; `learnEls()`
  follows it. Dialog `hdlg` asks which hand when both are possible (`learnStart(hand)`).
- Graded Repertoire Level 1: both hands of every piece qualify, except pieces written in two voices per hand if any fail the
  note match. Lead-sheet piano pages: right hand only (the left hand is all guide-tone chords).
- Checked with generated, sustained tones (check group `piano`). NOT checked with a real piano, whose notes die away: the
  repeated-note rule and the level threshold may need tuning once Alex tries it.

## 2026-11-20 · Starter Pack edition; install on phone (beta)
- `tools/build_beginner.py <alto|tenor> --starter --code XXX-0000 --publish <repo>` builds the free Starter Pack: the same book,
  "FREE STARTER PACK" on the cover, a last page (`invite_page`) with a QR code to the booking form (`BOOKING`), file
  `Sax_Starter_Pack_<Ed>.pdf`. In the player it is a second shelf (`sax-starter-<ed>`) over the Beginner Booklet's own tunes: no
  tune file is written twice, so publish the Beginner Booklet first, and after any change to the booklet rebuild BOTH (same codes).
  The Starter Pack codes are in the Build Desk Library, not here.
- The four Starter Pack emails are drafts in the Claude Doc "Starter Pack emails". MailerLite (free plan) is the email tool; the
  account exists; the domain is not connected yet (needs Alex at a computer).
- Install on phone, in the library part of the player (after `urlFor`): removes the website's own apple-touch-icon and manifest
  links and adds ours from `player/app/` (`icon-180/192/512.png`, `manifest.json`, `manifest-beta.json` for the test copy), plus
  `apple-mobile-web-app-capable`, the home-screen name "Attard Music" and a theme colour. `install-btn` in Practice settings opens
  `idlg` with steps for iPhone, or Android's own install box (`beforeinstallprompt`). Before showing the steps it rewrites the
  address to `?t=<tune>&c=<code>` so the icon opens that tune unlocked (a home-screen app on iPhone keeps its own storage).
  Hidden when already running from the home screen and in the public demo. Analytics event `aam_install`.
- Offline: `player/app/sw.js` is written but NOT in use. It must be uploaded to the website as `/aam-sw.js` (the test copy
  registers it with scope `/play/`; a 404 does nothing). It answers only the play page, this repository's files and the Tone,
  abcjs and font files. Untested on real phones: try it in beta first, then let the released player register it.
- Not checkable here: how iPhone Safari treats the icon and full-screen flag when they are added by script. Alex tests on his phone.
- `pdfOf(slug)` now prefers a booklet the student has unlocked when two booklets share a tune. Without it a Starter Pack reader is
  shown the Beginner Booklet's shelf and cannot download the PDF: the released player (v1.1) does NOT have this yet, so release the
  test copy before the Starter Pack is given to anyone. The PDF check opens a shared shelf as a student who unlocked that booklet.

## 2026-11-20 · v1.2
- Alex said ship. Released: the Starter Pack shelf fix (`pdfOf`), Learn mode on piano pages, install on phone (icon, full
  screen, steps), the metronome's band switch. The four styles nobody has heard (`slow`, `samba`, `afro`, `shuffle`) carry
  `beta: true` in `BAND` and are listed by the picker only in the test copy; remove the flag per style when Alex approves it.
- The free lesson is 30 minutes (Alex, 20 Nov), as printed on the Starter Pack's last page and in email 4.

## 2026-11-20 · Beta: the play bar from the home screen
- Alex added the test player to his iPhone's home screen: icon and full screen work. The play bar was cut off at the bottom.
- The install block now appends `viewport-fit=cover` to the page's viewport meta (so `env(safe-area-inset-*)` is real) and, when
  running from the home screen, adds the class `is-app` to `#aam-play`: `.is-app .pbar` and `.is-app.is-open` keep at least 26 px
  under the Play button whatever the phone reports. Not yet confirmed on his phone.

## 2026-11-20 · Beta: an instrument picker on concert-pitch tunes
- A tune with no `instrument` (the seven demo tunes) and keys not "off" gets a pill under the title (`inst-btn`) and the dialog
  `pdlg` ("I play": piano, flute, clarinet, tenor, alto). Choosing sets `keyState.inst` (0, 2 or 9, the same reading the Key dialog
  sets), saves it per tune in `aam-keys`, and remembers the instrument in localStorage `aam-play-as` so the next concert tune opens
  written for it. `showInst()` keeps the pill in step and is called from `keyLabels`. While the band plays the change waits for
  "Apply changes" like any other reading change. Analytics event `aam_instrument`.
- Listening on these tunes: `EAR_SHIFT` follows `keyState.inst` (names as the reader reads them); `ANY_OCT()` makes Learn accept
  the right pitch in any octave, because a tenor or alto sounds the line an octave away from the tune file. The listening range
  stays wide (`EAR_FIXED` is 0). No fingering diagrams on these tunes (`IS_SAX` goes by the tune's own instrument).
- Check group `demo`.

## 2026-11-21 · Beta: the instrument button in the public demo
- The demo card (`demoChrome`) no longer builds a `<select>`. Its bar has an empty `.demo-inst` slot and the pill built with the
  page text (`inst-btn`) is moved into it by whichever of the two runs second; `showInst` reaches the pill through the variable
  `pill`, never through the subtitle element. The older choice in localStorage `aam-demo-inst` is read once into `aam-play-as`.
- Trumpet added to the list and to the header icons (`ICON.trumpet`).
- Analytics: `aam_instrument` carries `instrument` (piano, flute, clarinet, trumpet, tenor, alto) and `where` ("demo" or
  "player"). To see the split in reports, `instrument` and `where` must be registered as custom dimensions.
- See the demo's test copy at the lessons page address with `?player=test` added.

## 2026-11-20 (US) · Google Analytics: custom dimensions and a weekly emailed report
- Done in Alex's Analytics property (alexattardmusic.com) through the browser pane, with him signed in: nine event-scoped custom
  dimensions (Who=who, Tune=tune_title, Instrument=instrument, Where=where, Style=style, View=view, How=how, Booklet=pdf,
  Player version=player_version). They apply to events from now on.
- A scheduled email of the Events report (last 28 days, CSV, weekly, 12 months) goes to Alex's own Gmail as "AAM player events
  (weekly for Claude)". The Sunday review reads it (BUILDER.md, step 2a). First one is due Saturday 21 November.
- First reading, 23 Oct to 19 Nov 2026: 291 users and 723 page views on the site; aam_open 21 and aam_practice 10, each from 4
  users (not yet split by student or teacher); demo started 3 times, demo booking button 1; trial_booked 5; form_submit 8.

## 2026-11-21 · Saturday style pass: headings stop short of the tick box
- Rendered from the generators and looked at page by page: Beginner Booklet alto (37 pages), Starter Pack alto (38), Welcome
  Booklet alto (27), Graded Repertoire Level 1 (20); tenor editions compared with alto page by page.
- Fixed at the source: `cell()` in `tools/build_beginner.py` measured a heading only to decide where the subtitle goes, never
  against the tick box. In a half-width cell "C major arpeggio, two octaves" + SCALE ran 7 pt into the box (line 116, page 28).
  `cell()` now works out `ts`, the title size that leaves 4 pt before the box (10.6 pt normally, never under 9 pt), and stops the
  build with a message if 9 pt is still too wide. Only page 28 changed, in all four editions (pixel comparison of every page).
- NOT republished: the four PDFs on the `pdf` branch are the released ones and still show the old page 28. Republishing a
  released booklet is waiting for Alex's answer in the Build Desk (the runbook says republish; the nightly task says nothing may
  reach students). When he says yes: rebuild both Beginner Booklets, then both Starter Packs, with `--publish` and the same codes.
- Seen and left for later Saturdays (one fix a night), most visible first:
  1. Welcome Booklet, Blues pages 23 and 24 (`gen_study.py`): body lines set too tight, so wrapped lines touch the next line
     ("dominant chord.", "climbs to the root."); page 24 has no page header.
  2. Footers differ: Welcome = "Alex Attard Music" + page (the brand rule); Beginner adds the book title and "Edition 4 ·
     November 2026"; Graded Repertoire = "Alex Attard Graded Repertoire · Level 1 · Baroque & Classical" in muted grey with a
     slate page number. Needs one shared footer; the edition line may be wanted, so ask before removing it.
  3. Beginner Booklet pages 30 to 33 (finale, piano score, four scales, rhythm gym) end with a third of the page empty.
  4. Welcome Booklet music pages: the title sits closer to its kicker, and the amber rule lower, than on the text pages.
  5. Beginner cover: the signature "Alex" sits on or just under the bottom edge of the welcome box.
  6. Glossary: "Whole, half and quarter notes" wraps its "Unit 1" tag onto a line of its own.

## 2026-11-21 · Flute Beginner Booklet, first edition (built in one session at Alex's request)
- Alex asked for it "asap", so the six-night plan was done in one sitting. Nothing in it has been played or checked by a flute
  teacher yet: see "Needs Alex" below.
- **How it is built.** No fork. `python3 tools/build_beginner.py flute [--starter] --code XXX-0000 --publish <repo>`. The flute
  reads the same written notes as the saxophone in the same range, so the curriculum is the saxophone book's, line for line (nine
  units, 128 numbered lines, same sources). What differs is data in `tools/beginner_flute.py`: the key diagram (`KEYS`,
  `draw_keys`, `key_map`), the fingerings low C to upper C sharp (`FINGERINGS`, B flat with the thumb as an extra card), the
  two-page chart (`fingering_pages`), the cover drawing (`draw_flute`), the Getting started page (`START`, `CARE`) and the words
  about fingers and air (`NOTE_TIPS`, `BOXES`, `SUBS`, `CHECKS`). `patch(UNITS)` swaps them in and refuses to build if a
  saxophone word is left ("octave key", "reed", "strap", "mouthpiece", "jaw", "bite"...).
- **Note order** is the saxophone book's: B A G; C and D; F E low D; F sharp; upper E F sharp G; B flat and upper F; low C;
  C sharp; upper A B C. Checked against two flute sources that start B, A, G and then C: The Instrumentalist, "First Lessons
  for the Beginning Flutist, part 2" (Oct 2015), and the 8notes Beginner Flute Method. B flat is taught as B plus the right index
  finger; the thumb lever is on the chart only.
- **The saxophone book did not change**: built before and after, every page compared pixel for pixel, text identical.
- **In the player:** shelves `flute-beginner` (Flute Beginner Booklet) and `flute-starter` (Free Flute Starter Pack, a second
  shelf over the same tunes, with the invitation page). 128 tunes `flute-beginner-<line>`, `instrument: "flute"`, concert pitch.
  Both PDFs are on the `pdf` branch. Codes: only in `tools/out/beginner_codes.json` (git-ignored), the Build Desk Library and the
  project doc "Flute Beginner Booklet - status and codes".
- **Player (beta, not released):** the tuner and Learn mode draw the flute fingering (`FLUTE_KEYS`, `FLUTE_BOX`, `FLUTE_FING`,
  written by `tools/export_fingerings.py`; `FG` picks the chart; `HAS_FING`). In the live player a flute line plays, shows the
  cloud and Learn mode names the notes, but no fingering diagram appears until the next release.
- Checks: every flute line at four screen sizes in the test copy and in the live copy (512 views each); new `flute` group in
  `tools/check_features.js`; the PDF download with each code.
- **Needs Alex:** (1) check every fingering on pages 35 and 36 and on the note cards; (2) read the Getting started page and the
  FLUTE SKILL boxes as a flute teacher; (3) is low C in Unit 7 too early for a flute beginner (it needs the footjoint keys)?
  (4) play it through. Same open items as the saxophone book: duet part B and the finale's piano part are unplayed.
- Not done: a flute Welcome Booklet (the last page says "your next book"); a MailerLite form and emails for the flute Starter Pack.

## 2026-11-21 · Flute Welcome Booklet, first edition (same session, at Alex's request)
- Alex: "similar to the sax book but altered slightly to fit an intermediate flute student... start on low C and go up to high G."
- **How it is built.** No fork: `python3 tools/build_book.py flute` -> `tools/out/Flute_Welcome_Booklet.pdf` (27 pages, the same
  page numbers as the saxophone book). `FLUTE` and `LOW` (60 = low C; saxophone 58) at the top of `build_book.py`; the flute's
  long-tone and chromatic lists are `LT_DOWN`, `LT_UP`, `CHR_UP`, `CHR_DOWN`. Chromatic order starts on C. Long tones: middle B
  down to low C, then up to high G (five cells to a line). Chromatic scale: low C to high G and back. Scales, thirds, fours and
  arpeggios: one octave and a bit from each root between low C and B (C has no note below it, so it ends on the root, as B flat
  does on saxophone). Arpeggio pages are one staff size smaller than the saxophone's to keep twelve keys on a page. Licks are
  the same four; the blues is in F (concert pitch).
- **Chart:** `welcome_chart()` in `tools/beginner_flute.py`: low C to high G on three pages, B flat with both fingerings; the
  third octave is `HIGH` (high D to high G). `export_fingerings.py` now sends all 32 notes to the player.
- **In the player:** shelf `flute-welcome`, 21 exercises `flute-welcome-<name>` published by `tools/book_player.py flute <code>
  <repo>`. Exercises that go through the keys are stored in written F with `start_key` -5 (the player moves a pattern -5 to +6
  half steps, so F covers C to B); both key orders begin on C. PDF on the `pdf` branch. Code in `tools/out/beginner_codes.json`,
  the Build Desk Library and the project doc.
- **The saxophone Welcome Booklet did not change** (alto built before and after, every page compared pixel for pixel), and no
  saxophone tune file was rewritten.
- Known: in the player, the C major and C minor loops show the note below the root (low B), which only a flute with a B foot
  has; the printed page ends on the root. The saxophone booklet has the same quirk on B flat (low A).
- Scales are one octave and a bit, as in the saxophone book. Two-octave scales to high G are not in this edition.
- **Needs Alex:** check the third-octave fingerings (page 27) and say whether an intermediate flute student should have
  two-octave scales in this book.

## 2026-11-21 · Three alto studies for a student preparing ABRSM Grade 3 Jazz
- Cold Duck Time (`cold-duck-time-alto`), Mercy, Mercy, Mercy (`mercy-mercy-mercy-alto`) and Autumn Leaves
  (`autumn-leaves-alto`): chord and scale studies with licks, each its own PDF, code and tune. Codes in
  `tools/out/beginner_codes.json` and the project doc "ABRSM Grade 3 Jazz studies - codes".
- **Built from the standard changes, not from the ABRSM book** (Alex did not have the pages to hand): Cold Duck Time in concert
  F (12 bars: F7 Bb7 x4, Dbmaj7, Ebmaj7, F7, F7), Mercy in concert B flat (20 bars; the plain B flat and E flat chords in bars 9
  and 11 are written as 6 chords, F7sus as F7), Autumn Leaves in concert G minor. The ABRSM arrangements may be in other keys
  with shorter solo sections: rebuild from the book's pages when Alex sends them. "Going Home" (arr. Pete Churchill) is not
  built: the chart is needed.
- `gen_study.py`: new spec key `licks_title` (default "ii-V-I Licks") for tunes with no ii-V-I; these two use "Soul Licks" with
  `voice_leading: false`.
- The two soul tunes carry `"band": "bossa"` in their tune files so the band plays even eighth notes. The player has no soul or
  funk style yet: a good next band style.
- Recordings: only one recording of Cold Duck Time itself could be verified (Swiss Movement); its other four are alto players
  in the same style, and the page says so.

## 2026-11-21 · Going Home (Mark Lockheart, arr. Pete Churchill): alto study of the 8-bar solo section, in 3/4
- Built from a photo of the ABRSM Grade 3 alto part. `tools/study_going_home.py [--code XXX-0000 --publish <repo>]`: a
  hand-written study, because `gen_study.py` is 4/4 only. Written key B flat (concert D flat), chord symbols as the part
  prints them. Arpeggios (two lines), scale choices, scale chorus, three licks, a two-time lick chorus, a blank chorus.
- Player: shelf `going-home-alto`, four 3/4 exercises (`-arpeggios`, `-arpeggios-7`, `-scales`, `-licks`), click only: the
  band cannot play 3/4 yet and the student has the book's backing track.
- The earlier note stands: the other three Grade 3 studies were built from standard changes and still need checking against
  the book.

## 2026-11-21 · Beta: the microphone on iPad (a student's check "passed" but Learn mode heard nothing)
- Report from Alex: a student on an iPad tapped through the microphone check, then the player could not hear her saxophone.
- Not reproduced on a device (no iPad here). Found by reading the code and confirmed with two new checks that FAIL on v1.2:
  1. `ear.start()` made the AudioContext inside the getUserMedia promise, after the tap had ended. iPad and iPhone Safari can
     leave such a context suspended; `resume()` outside a tap does not wake it. A suspended context reads as exact zeros.
  2. Step 1 of the check ("stay quiet") accepted exact zeros as a quiet room, so a dead microphone passed step 1.
  3. The first-time check closed the microphone and Learn mode opened a second one (second getUserMedia, second context).
  4. The analyser was not connected to the destination; Safari may not process a chain that does not reach the speakers.
- Fix (test copy): the context is created and resumed synchronously in `start()`; analyser -> gain 0 -> destination;
  `off()` waits 500 ms before stopping so the check hands the live microphone to Learn mode; `tick()` marks `r.dead` after
  1.5 s of a non-running context or exact zeros, arms a one-time `pointerdown` that calls `resume()`, and sends
  `aam_mic_silent` (how = the context state). The tuner and Learn mode show `MIC_SILENT`. Older Safari without
  `getFloatTimeDomainData` falls back to the byte version.
- New check group `mic` in `tools/check_features.js`. Still unverified on a real iPad: ask the student to try the beta link.

## 2026-11-21 · v1.3
- Alex said "ship". Released after the full check (489 tunes x 4 sizes, 117 feature checks): the iPad microphone fix, the
  booklet PDF button first in the list and the `&pdf=1` link, flute fingerings in the tuner and Learn mode, the instrument
  picker on concert-pitch tunes and in the demo, the play bar from the home screen. The four `beta: true` band styles stay in
  the test copy only. The iPad fix is still unconfirmed on a real device: it is on the Needs Alex list.
- Decided by Alex the same day: the Flute Welcome Booklet gets two-octave scales (welcome books are intermediate books). The
  ABRSM pages for the other three studies are tabled (he does not have the books). MailerLite waits for a computer.

## 2026-11-21 · Flute Welcome Booklet, edition 2: two-octave scales
- Alex: "the welcome book for flute should get two octave scales: welcome books are intermediate books".
- Two new pages after the harmonic minor scales (pages 11 and 12; the book is now 29 pages): Two-Octave Major Scales and
  Two-Octave Harmonic Minor Scales, chromatic order. `pat_two_oct` in `build_book.py`: two octaves up and back where the key
  fits under high G (C to G); from A flat to B the scale climbs to the highest note of the key below high G and returns to
  the root. `HIGH` = 91 on flute. Only the flute edition prints them (`if FLUTE` in `main`).
- Player: 24 new exercises, one per key (`flute-welcome-2oct-major-c` ... `-minor-b`), because each key has its own length.
  `page_map()` in `book_player.py` has its own flute numbering; the other 20 exercises kept their slugs.
- The saxophone Welcome Booklet is unchanged (alto compared page by page).

## 2026-11-21 · Beta: Soul Jazz style; the band in 3/4 (Jazz Waltz, Ballad in 3)
- `BAND` has three new entries, all `beta: true`: `soul` (bass rule "soul": root, root on the and of 2, fifth, seventh below, a step into the
  next chord), `waltz` and `waltzb` (`m: 3`, bass rule "waltz"). Models, from knowledge and NOT yet judged by ear: Soul Jazz = Eddie Harris and
  Les McCann "Cold Duck Time", Cannonball Adderley "Mercy, Mercy, Mercy"; Jazz Waltz = Miles Davis "Someday My Prince Will Come", Bill Evans
  "Waltz for Debby". Alex listens in beta, then remove `beta` per style.
- `BPB` now follows `meter` for band tunes too (3 or 4; 2/4 stays exercises only). `m` on a style = its beats per bar; `bandFits(id)` keeps a
  style to tunes in its meter (picker, default, scheduler); `bandLive(id)` adds "not beta, or the test copy". The two hand-tuned styles
  (Medium Swing, Straight Ballad) are 4/4 only.
- Three tune keys, all ignored by older players: `with_band: true` (a tune whose `style` is a click plays with the band once its `band` style
  is live: how a 3/4 tune stays safe in v1.3), `band_new` (use this style in place of `band` once it is live), and on a chord `bass`
  (pitch class of a slash chord's bass note) and `voice` (degree indexes for the piano, e.g. `[3,4,6,1]` for a sus chord).
- Going Home (4 exercises) republished with its real concert chords, `with_band` and `band: "waltzb"`; Cold Duck Time and Mercy, Mercy, Mercy
  have `band_new: "soul"`. In v1.3 all three behave exactly as before (checked with `check_release.js --file release/player.html`).
- Checks (`--only style`): 4/4 offers no waltz; Going Home opens with Ballad in 3, lists only styles in three, each sounds; Cold Duck Time
  opens with Soul Jazz in the test copy and Bossa Nova in a released copy while the style is beta. Soul Jazz sits after Straight Ballad in the
  picker on purpose: the ballad check counts sounds in a fixed window and is sensitive to where in the tune it lands.
- To release a style: delete its `beta: true`, then ship. Not done: `gen_study.py` still writes 4/4 only (Going Home is hand-written).

## 2026-11-21 · Theory arm: note flash cards (beta)
- Plan: project doc "Theory arm - game plan (2026-11-21)". One question engine (generators tagged by level and topic) feeds three things:
  flash cards (built), random practice exams and fixed workbooks (not started). Levels: Prep (age 7), 1 (8), 2 (9) ... 6; adult-looking early.
- `theory/cards.html` is the cards' TEST COPY: its own small app (`#aam-cards`), sharing only abcjs and the fingering data
  (`tools/export_fingerings.py` now writes its FINGERINGS block too). No code screen, no network use beyond abcjs and fonts.
- How it opens: the play page with `?app=cards`. The player's first lines (">>> OTHER APPS ON THIS PAGE") fetch the cards, put them in place
  of `#aam-play`, then `throw` to stop the player's own script (the message says it is not a fault). The test copy loads `theory/cards.html`;
  a released player loads `release/cards.html`, which does NOT exist yet, so students see "could not load" if they guess the address.
  To release the cards: have `tools/release.py` copy `theory/cards.html` to `release/cards.html` (stamp CARDS_VERSION), after Alex says ship.
  A page of its own (/theory, its own loader) is a computer job for later.
- Cards: `KIND` holds the four kinds (name, key, fing, staff); `same` says when two notes are the same answer for that kind, so wrong answers
  are always different pictures. `LEVELS` holds ranges and the number of answers. Memory: localStorage `aam-cards` (settings, best, miss).
- Email sign-up before use (Alex's idea, 21 Nov): not built; recommendation given was one free deck, email for the rest. Needs MailerLite.
- Checks: `--only cards` (8 instrument/card/level mixes draw and fit a phone; a 20-card round scores right; memory is kept).
- Next: key-signature, interval and chord-symbol generators; the syllabus table is in the project doc for Alex to mark up.
- 21 Nov, later: Alex wants theory on its own address, not the play page. `theory/loader.html` is the block to paste once into an Elementor
  HTML widget on a new /theory page: it loads `release/cards.html` (404 = "Theory practice is coming soon") or, with `?beta`, the test copy
  `theory/cards.html`. Steps are in the Computer session guide. Once /theory exists, remove the `?app=cards` hook from the player.

## 2026-11-22 · Beta: Learn mode levels, Forgiving and Strict (nightly builder)
- `LVL` in the player: `easy` (shown as "Forgiving": within 50 cents, 4 frames = 0.16 s, exactly the old behavior) and `strict` (within 30
  cents after the player's own offset, 8 frames = 0.32 s). `learnLvl()` decides: a piano page is always `easy`; else the student's own
  choice (localStorage `aam-lvl`); else `lvl` in the saved microphone check (`aam-ear`); else `easy`.
- The microphone check (tuner, step 2) now also saves `spread` (90th minus 10th percentile of the long note's cents) and `lvl`:
  `strict` when the spread is at most `LVL_STEADY` (20 cents) and the room was not noisy. A check saved before today has no `lvl`, so
  nobody's Learn mode changes until they tap "Check my microphone again" or the Level button.
- Strict, right note but 31 to 50 cents off: not counted, never a wrong note; after 18 frames (0.7 s) the bar says "Right note, but
  flat: bring it up a little." (or sharp). There is no automatic let-through: Skip note and the Level button are the ways on.
- Button `learn-lvl` in the Learn bar ("Level: Forgiving" / "Level: Strict"), hidden on piano pages and when the line is finished.
  Analytics: `aam_learn_level` (how = easy or strict); `level` and `out_of_tune` ride on the learn stop and done events.
- Check group `level` in `tools/check_features.js` (16 checks; skipped for a copy of the player without the button, like `style`).
- NOT judged with a real instrument: 20 cents (who gets Strict) and 30 cents (what Strict accepts) are first guesses. A real
  saxophone's long note may waver more than 20 cents and never be given Strict; Alex to try, then tune the two numbers.
- 22 Nov: Alex made the /theory page (loader pasted). The `?app=cards` shortcut is gone from the player. Cards setup redone as one row of
  equal buttons per choice so it fits a phone screen (check: Start is on screen without scrolling). Alex's decisions the same day: the
  Level 1 blues is the real 12-bar blues with a V-IV turnaround and no ii-V; theory material is piano-focused first; US terms only
  (quarter, half, whole note), no British terms. See project doc "Theory decisions (2026-11-22)".

## 2026-11-22 · Theory workbooks: the Prep book, first full draft
- `python3 tools/build_theory.py` writes `tools/out/Theory_Prep.pdf` (18 pages: cover, 8 units, review). Units 1-2 are in build_theory.py,
  Units 3-8 in theory_prep_units.py. Everything is drawn with ReportLab; clefs and the quarter rest are FreeSerif's music glyphs.
- Alex approved the look on the 4-page sample: Learn box then exercises, the website's blue (#428AD2) as the one accent, large type for Prep.
  `LEVEL_TYPE` in build_theory.py holds the type and staff size per level: Level 1 steps up quickly to a mature page.
- Piano first, US terms only. Finger numbers are NOT in Prep (asked twice, no answer: left out). Not yet read by Alex page by page.
- Not done: answer key, QR codes to the flash-card decks, publishing (it is a file only), Level 1.
- Same day, edition 2 after Alex read the draft ("text size is extreme; size it like the Beginner Booklets; fit more on a page; a better
  cover with a piano"): every page is drawn on a larger sheet and scaled by K = 0.76 (type 11 pt, staff spaces 12 pt). `Page` now FLOWS:
  blocks call `need(h)`, a section heading waits for its first block, `finish(filler, checks)` adds seeded "More practice" rows until the
  unit's last page is full and puts the checklist at its foot. New cover (keyboard with E G B lit, the same three notes on a staff) and a
  contents / how-to-use page. 19 pages. `LEVEL_K` holds the scale for later levels.
- Edition 2, second pass (Alex: "going in the right direction, fit maybe 20% more on each page"): K = 0.71 (type about 10.3 pt), tighter gaps
  between blocks, the checklist may dip into the foot margin sooner than go alone to a new page. 18 pages. He likes the new cover and design.

## 2026-11-22 · Beta: download card and first-visit tour (after Alex's own Starter Pack test)
- Alex signed up on /starter-pack with his own address: the confirmation email, Email 1 and both links work. Still to fix in MailerLite (in
  the Computer session guide): "Musoc" in the confirmation email's sender name, "newsletter" wording, raw links in Email 1, and Email 1 says
  the booklet "comes with a band" although all 128 Starter Pack lines are a click (119) or a drone (9): no line has the band.
- `&pdf=1`: `open(true)` adds `pdf-only` to `.toc-card` (no search, chips, list or foot). `.toc-next` ("Now play along") and the Done button
  both run `leave()`, which starts the tour. `.toc-all` turns the card back into the ordinary list.
- `tour(force)`: steps are found on the page as it is (phone bar or desktop controls), shown beside the control with an outline; no backdrop.
  Shown by itself only when the tune's booklet id contains "starter" and the device has no master code (`newcomer`), or after the download
  card; localStorage `aam-tour` makes it once per device. Analytics: `aam_tour {how: done|skip, step}`.
- Checks: `--only pdf` (22). `AAM_STARTER=<a Starter Pack code>` on the command line adds the real-newcomer check; the code is never stored.
- 22 Nov: **v1.4 released** (Alex: "ship both"): the download card and the first-visit tour are live. Still test-only: the seven beta band
  styles (each `beta: true`) and the theory cards (`release/cards.html` does not exist, so /theory says "coming soon").
- 22 Nov, after v1.4 (Alex's notes from his phone): **beta** has a `next-line` chip (made in `contents()`, appended to `.music-row`, hidden on
  a booklet's last line or a tune with no booklet) and the tour reordered to how a line should be practiced: instrument, Learn, Play,
  tempo, Next, title. A booklet's lines cannot change instrument (only concert-pitch demo tunes have `inst-btn`), so on a booklet the first
  note says to reply to the email for a different pack. Idea not built: let a newcomer switch between the alto, tenor and flute Starter
  Packs from the player; it needs the tenor and flute sign-ups (or their codes in the player, which the code rule forbids).
- 22 Nov (Alex at his computer): MailerLite double opt-in turned OFF for the Starter Pack Alto form (the confirmation email and page cannot
  be edited on the free plan), the form's own success message rewritten, Email 1 reduced to one linked sentence to the download card. He
  tested it: works. **Beta:** `tuner-btn` and `hear` are now `.p-ic` icon buttons in `.pbar` (same data-r, so nothing else changed); Learn
  and Next sit at the right of `.music-row`. The bar is sized for 360 px phones; the tempo slider is hidden between 621 and 1099 px.
- 22 Nov, **beta: one-tap Learn** (Alex: the long-note check is too much for a newcomer). `learnStart` no longer calls `openTuner`. In `ear`:
  with no saved check, `autoFloor` = 1.6 x the quietest tenth of the first 2.4 s (0.006 to 0.02). In `learnHear`: after four accepted notes
  the median deviation is saved as `{off, floor, at, auto: true, lvl: "easy"}` (so the next visit skips nothing and the Tuner opens ready);
  twelve seconds with no pitched sound shows "I can't hear a note yet" and `learn-check`, which clears the saved check and opens the full
  two-step one, then returns to Learn. Checks (`--only learn`): fresh device clean, fresh device weak and 25 cents flat, fresh silent room.
  NOT tried on a real instrument and phone yet: Alex to test with his saxophone.
- 22 Nov, **beta: a clean Learn bar** (Alex: too many buttons). `learn-stop` is always hidden (the `learn-btn` chip shows "Stop" through
  CSS while pressed); `learn-skip` is hidden at each new note and shown by three misses, an out-of-tune warning on Strict, twenty seconds
  on one note, or the can't-hear message; `learn-again` and the new `learn-next` (clicks the `next-line` chip) show when the line is done;
  `learn-lvl` moved to the Band chips row (settings sheet on phones), still shown only while Learn is on. The opening line no longer says
  what the note sounds as on a piano. Checks: `--only learn` (21). Not built: the two stars and the Unit 1 invitation (not yet approved).
- 22 Nov: the speaker (`hear`) moved again at Alex's request, from the play bar to `.key-row` at the foot of the music card, right-hand end,
  beside the line's description. The tuner stays on the bar beside the metronome.
- 22 Nov, three beta fixes from Alex's phone: (1) `TESTQ` keeps `&player=test` in `urlFor` and in the address after the code is removed:
  before, the FIRST move to another line loaded the released player, which is why "the changes disappeared" on Au Clair de la Lune (every
  change is app-wide, none is tied to one tune). (2) a ResizeObserver on `learn-bar` calls `drawScore()` when the bar's height changes
  (the music was cut off under the finished message on his iPhone; headless Chromium does not reproduce the cut, so the check
  "after a clean run on a phone" passes with or without the fix: only his phone proves it). (3) `learn-lvl` shows in the settings whenever
  the line has Learn, labelled "Learn level: ...", and can be set before starting.
- 22 Nov (later): `DEF_REPS = 2` (a tune's own `reps` still wins; "through the keys" still becomes 12). `tuner-btn` is now a chip in the
  Band row (the settings sheet); its click closes the sheet first. Checks reach it with `tunerOpen(page)`. Alex's wider aim, in his words:
  "extremely useful but without the clutter"; a review with further candidates (the key button on fixed-instrument lines, repeats, My
  tunes, the How it works text) was given in chat and is waiting for his choices. Tempo popup idea (Italian terms, a goal linked to the
  booklet) also discussed, not built.

- 22 Nov (evening), Alex said "go ahead" on the whole review. Built in beta: `FIXED_KEY` (`TUNE.keys === "off"` and the tune has an
  `instrument`: a printed booklet line) hides `p-key`, `key-btn` and `cycle`; `.pbar .p-reps` is never displayed (its text is still
  written, the checks read it) and `row-loop` (range, repeats) plus the `hint` line are shown in the settings sheet again;
  `lib-btn` is an icon with the label "My tunes"; the `tips` section holds one button, `tour-btn`, which closes the sheet and fires
  the document event `aam-tour` (the library answers with `tour(true)`); the tempo chips are labelled by `term(bpm)`. Checks: the
  second "bar" block and `setReps` in "apply". Still to do from that talk: goal tempos printed in the booklet and linked to the
  player (next booklet edition). While playing, the "1/2" pass count is no longer visible on a phone: say so if Alex misses it.

## 2026-11-22 · The product bots now build for today's player (étude volumes)
- Alex: "fix the workflow so that all the work done by the bots is up to speed and ties into the newest versions". Found: the CPO
  bot's Blues Études kit exported an old tune shape (one concert tune per étude, `instrument: "woodwind"`, an `editions` field the
  player never read, a `catalog_src.json` that no longer exists), nothing was published, and the bot had no access to this repository.
- New `tools/publish_etudes.py` (see BUILDER.md, "Étude volumes"): reads the kit's `etude_data.py`, writes one tune per étude per
  edition (`be<vol>-<n>-<alto|tenor|flute>`), written pitch, `keys: "off"`, chord scales chosen here (gen_study has no dim7), ties
  merged, grace notes and falls left to the PDF. `--check` writes nothing; `--links` prints QR links; `--codes` publishes.
- Published: Vol. 1 (from the kit's data) and Vol. 2 (from the review doc's music source, 21 Nov state), 48 tunes, 12 library
  entries (`be1-alto`, `be1-alto-sample`, ...). One code per edition and one per sample (Alex rejected "one purchase for all
  editions"). The codes are in the AAM Playbook (Catalog roadmap) and the project doc; the older single codes per volume are retired
  (never printed for anyone). The études' data files are not in this repository.
- A straight-sixteenths beat: the note on the "and" is written 0.0102 beats late so the player's swing (which moves only a note
  within 0.01 of the "and") leaves the run even, and Learn mode (48ths of a beat) still finds it.
- Player, beta: `beats()` snaps each drawn length to 48ths of a beat. abcjs prints lengths to three decimals, so eight triplet
  eighths ended at 2.656 instead of 2.667 and `learnSeq` found no written note for the sound. In the LIVE player (v1.4) 20 of the
  48 études therefore show no Learn button until the next release. Check group "etudes".
- Known and unchanged: tune files in this public repository are readable by anyone who looks; the code only gates the player.
  Before real money depends on it, codes need checking on a server (roadmap step 9).
- Outside the repository, same day: the Build Kit artifact (v7: `play_export.py` now calls this tool; per-edition codes and slugs;
  sample list from `VOLUME["sample"]`), the CPO scheduled tasks' instructions, the aam-csuite skill and the Playbook rules.
- 22 Nov (later): Alex said yes to the seven beta band styles in chat, without a sax to hand ("lets say yes to the beta band styles").
  `beta: true` removed from all seven in the test copy; they go live with the next release. He also said the flute fingerings in the
  Flute Beginner Booklet look good: that covers the 26 cards of `FINGERINGS` (low C to upper C sharp), which the Free Flute Starter
  Pack shares. The Flute Welcome Booklet adds the six `HIGH` cards (high D to high G): those are still unchecked.

## 2026-11-23 · Sample Solo in the chord & scale studies
- Alex: the blank Solo page "doesn't make sense"; in its place a written sample solo, guide tones on beats 4 and 1 in blue, the
  notes between in black, half from arpeggios and half from scales, with text on how a solo is built, and the same solo in the player.
- `gen_study.py`: `guide_targets(bars)` (the old guide-line logic), `sample_solo(bars, seed)` (beats 2 and 3 are four eighth slots;
  a small search picks neighbours in the chord's arpeggio or scale and ends beside the beat-4 guide tone; seeded by the title, so a
  rebuild gives the same solo), section title "Sample Solo", spec keys `sample_solo` (default true; false = the old Your Chorus),
  `yc_split` (bar where the solo goes to a second page), `yc_staff_size`. `LAST["solo"]`.
- `publish_tune.py`: section `samplesolo` (tab "Solo", marks "t" for guide tones), `hide: ["solo"]` on the tune.
- Player, beta: the built-in blank "solo" view is no longer made; `.mk-t` is blue with a legend line. In the live player (v1.4) a
  republished study already shows the Sample Solo as its Solo tab (the blank page is hidden by `hide`), with the notes all black.
- Fly Me to the Moon (piano) rebuilt: 9 pages (the solo takes two, `yc_split` 17, staff 22) and republished, same slug and code.
- Not done: licks inside the sample solo; other studies are not rebuilt; with five tabs on a phone the Solo tab starts off-screen
  (the strip scrolls). The lead-sheet skill's own copy of gen_study is older than this one: the repository copy wins.
- 22 Nov (Alex, same day): "remove the solo tab ... over time we can update the songs individually". Done in the data, so the live
  player (v1.4) shows it at once: `hide` gained "solo" on the 17 tunes that still drew the blank page (studies, the six demo tunes,
  the booklets' blues lines). `publish_tune.py` now always writes `hide: ["solo"]`. Other generators (`make_demo.py`, `book_player.py`
  lick items, `study_going_home.py`) do not yet; the beta player no longer has the blank view at all, so after the next release it
  cannot come back.

## 2026-11-23 · Beta: My music, first step (a MusicXML melody from the student's own device) (nightly builder)
- Roadmap row 2.5. Picked by rule 5 (Monday is a booklet night, but two booklets wait at Ready for Alex; row 1.5 waits for Alex's notes).
- `AAM_MINE` in `player/aam-player.html`, just above `aamLibrary`: `parse(text, fileName)` turns MusicXML (`score-partwise`, the first
  part) into a tune of today's format, the same shape `tools/publish_exercise.py` writes (`style: "click"`, `keys: "off"`, one tonic chord
  per bar, `sections[0].abc.rh` one string per bar, `rh` events at sounding pitch, `meter` when not 4/4) plus `mine: true`. `add(file)`
  reads the file (a `.mxl` is unzipped in the browser with `DecompressionStream("deflate-raw")`), stores the tune and returns its slug.
- Storage: `localStorage["aam-mymusic"] = { order: [slug], tunes: { slug: tune } }`. Slugs are `~` + six random characters, so they can
  never meet a slug in `index.json`. `addMine()` in the library puts them on a free shelf with the id `~my`, title "My music", last in
  the list. Nothing is fetched or sent. `AAM_TRACK` `send` rewrites any event whose `tune` starts with `~` to `my-music` / "My music".
- Reads: treble clef; 2/4, 3/4, 4/4; one key for the whole piece; notes down to a sixteenth, dots, ties, plain triplets (three equal
  notes), a pick-up bar (rests fill the front of bar 1; a short last bar is filled at the end); `<transpose>` -9 alto, -21 bari, -14 tenor,
  -2 clarinet (trumpet or soprano when the part's name says so), 0 flute or piano by name, otherwise no instrument (concert pitch).
  A chord is read as its top note, grace notes are left out, repeats are not followed: each is said under the music (`desc`).
- Refuses, with the reason shown under the button and nothing stored: not MusicXML, two staves, `<backup>` (two voices), another clef,
  another meter, a change of key or meter, a tuplet other than a plain triplet, a note shorter than a sixteenth, a bar that does not
  add up, more than 200 bars, a file over 3 MB, an unknown transposition.
- The button ("Add my own music", `mine-btn`, in the My tunes menu under "Add another PDF") shows only when `PLAYER_VERSION` is
  "test copy". A release copies the whole test copy, so this gate is what keeps it from students: remove it only when Alex says so.
  A device that already holds tunes still lists and plays them in a released player.
- Checks: `node tools/check_features.js --only mine` (16), with test scores in `tools/tests/mymusic/` (a melody written for the check,
  not a published tune). Breaking the Analytics rewrite or the test-copy gate on purpose makes the group fail.
- NOT verified: a real export from MuseScore, Sibelius, Dorico or Finale (only hand-written test files); the file picker on a real
  iPhone (`accept=".musicxml,.mxl,.xml"` may grey files out in iOS Files); the sound of it.
- Next steps for this row, in order: (1) fixes from Alex's first real files; (2) piano: two staves, both hands (`style: "solo"`, `lh`);
  (3) chord symbols (`<harmony>`) so a lead sheet plays with the band; (4) repeats and endings; (5) a MIDI file; (6) the share file
  a teacher can send (the tune JSON as a file, opened with the same button).
- Same night: three commits from a session with Alex arrived on main while this was being built (styles approved, Sample Solo, the
  blank Solo page removed). After the rebase `check_features.js --only cloud` failed, on main without this work too: its last step
  clicked the second tab of `winter-wonderland-piano`, which used to be the blank "Your solo" page (empty right hand). That page no
  longer exists and no tune has a page with an empty right hand, so the step now plays the study's next page (a cloud for each hand)
  and checks that no Solo tab is shown. A session that changes the player's tabs should run `node tools/check_features.js` in full.
- The Build Desk was not updated by that session: at the time of this run it still listed the seven styles as waiting for Alex.

## 2026-11-22 · Score reader, step 1 (`tools/read_score.py`)
- Alex wants complex printed scores recreated for the player, and in time students uploading PDFs. First job: Tchaikovsky's own
  piano version of the Nutcracker Pas de deux (Andante maestoso, 75 bars, pages 152-157 of the Complete Works vol. 54 scan).
- Why: Claude misreads exact pitches in dense scans (bars 12-16 could not be read with confidence by eye). Two engines were tried
  in the cloud workspace, both run there: homr (`pip install homr`, about 50 s a page) and Audiveris 5.11.0 (the ubuntu24.04 .deb
  from its GitHub releases, unpacked with `dpkg -x`, run with `-batch -export`; about 2.5 min for six pages; `AAM_AUDIVERIS` points
  at the launcher). Maven and Gradle hosts are blocked, so Audiveris cannot be built from source there.
- Findings on those six pages: Audiveris counts the bars right (75) and separates voices and chords well, but reads the sixteenth
  triplets as plain sixteenths; homr is very good on running pitches (intro arpeggios 66 of 66) and poor on rhythm and voices, and
  lost count of bars on the last page. Note by note the two agree on 78% (1943 of 2486); 4 bars identical, 14 differ by 1-3 notes.
  Neither engine's rhythm can be used as it stands.
- The tool writes, per bar, both readings, their agreement, flags and a picture of the bar cut from the scan (positions from the
  Audiveris project file), plus `review.html`. Everything goes to `tools/out/scores/` (ignored by git): no score is committed.
- Next: step 2, Claude writes the verified score from the report (pitches from the engines where they agree, the picture where
  they differ, rhythm read from the picture and checked by arithmetic), with the doubtful bars listed for Alex; step 3, a publisher
  for two-hand piano scores into the player; then the upload path (needs a server or a queue: the player is a static page and the
  engines need minutes of computing per page).

## 2026-11-24 · Beta: Jazz Ballad band style (nightly builder)
- Roadmap row 1.5, picked by rule 3 (Tuesday: top Player row; none In progress, 1.5 is the top Queued one).
- `BAND.jballad` ("Jazz Ballad", group Jazz, `beta: true`): `sw` triplet swing like Medium Swing; bass rule `two` (root on 1, fifth on 3, every
  second bar a step into the next chord on 4); drums: ride at about half the Two-Feel's loudness with the skip notes left to chance, hi-hat
  on 2 and 4, a feathered kick on 1 and 3, soft snare notes on 2 and 4 (and sometimes the "and" of 3) standing in for brush strokes, studio
  kit only; comping: whole-bar chords, or a chord on 1 and a second on the "and" of 3, or a short push on 4.
- Sources opened: Piano With Jonny, "How to Play a Two-Feel Bass Line on Piano" (half notes, root on 1, a chord tone on 3, a quarter note
  into the next root); MusicRadar / Computer Music, "How to program a jazzy beat using brushed drum samples" (pedalled hi-hat on 2 and 4, a
  very quiet kick on every beat); Drumeo, "A Drummer's Guide To Jazz" (triplet-based eighths, brushes used on ballads); BYU Percussion,
  "Brushes" (ballads: both hands stir the drum). None of them gives a tempo or a ballad comping rule: the piano part is a judgement call.
- The kit has no brushes (`sounds/v2` is a stick kit). A real brush sweep waits for the sound-set row (3.6).
- It sits last in `BAND` on purpose (after `soul`): the ballad check counts sounds in a fixed window and is sensitive to picker order.
- Check: `style` group, "jazz ballad: in / not in the style picker" (in the test copy; in a released copy only once `beta` is gone). Broken on
  purpose (style moved to an unknown group): the group fails. The generic "each style sounds" step covers its sound.
- NOT judged by ear. Alex listens in beta (any 4/4 band tune, style button under the title, Jazz Ballad), then remove `beta: true`.

## 2026-11-25 · Beta: Gospel Shuffle band style, a 12/8 feel (nightly builder)
- Roadmap row 1.5, picked by rule 5 (Wednesday is a booklet night, but two booklets wait at Ready for Alex, so no new booklet; the one Player
  row In progress is 1.5, and its next step was Gospel Shuffle).
- `BAND.gospel` ("Gospel Shuffle", group Blues, `beta: true`, `kit: ["hhc"]`): the first style whose grid uses thirds of a beat. `swing()` places
  any beat fraction exactly (only .5 gets `sw`), so `1/3`, `2/3`, `5/3` ... are written as JavaScript fractions in the grid, the comping and the
  bass. `sw` is triplet swing (PPQ / 6) so the written "Hear it" line swings in the same triplets.
- Drums: closed hi-hat on all twelve triplets (the beat loudest, the third triplet a little louder than the second), kick on 1 and 3 with a
  chance pick-up into 3 (bar 1) or into 4 (bar 2), snare on 2 and 4, and now and then a ghost on the last triplet of bar 2.
- New bass rule `gospel` in `bandParts`: root on 1, the root again on the last triplet of 2, the fifth on 3, the sixth on 4, and the last
  triplet of 4 a step into the next chord's root. A two-beat chord: root, then that step on its last triplet.
- Comping: bar A holds chords on 1 and 3 and rolls triplet chords on 2 and 4 (with the backbeat); bar B holds 1 and 3 with a triplet pick-up
  before each. Off-beat chords are a little louder (the generic scheduler's "push" rule), which here falls on the triplets.
- Sources opened: The Drum Ninja, "Learn How To Play Blues Drums" (twelve eighths on hi-hat or ride, kick 1 and 3, snare 2 and 4, about 50 bpm);
  Premier Guitar, Joe Gore, "Your Triplet-Beat Cheat Sheet" (hi-hat on the 12 eighths, kick on the four main beats); PianoGroove, "12/8 Grooves
  & Rhythms" (eighth-note triplet chords over a repeating bass) and "Slow Blues Bass Lines" (5th, 6th and 7th to outline the 12/8 pulse);
  Soundbrenner, "Slow blues shuffle" (40 to 70 bpm; it describes a long-short cymbal instead: the sources differ, the twelve-note hi-hat was
  chosen because it is what "12/8 feel" asks for). None gives a gospel bass rule note by note: the pick-up and the step are a judgement call.
- It sits last in `BAND` (after `jballad`) for the same reason Jazz Ballad does: the ballad check is sensitive to picker order.
- Check: `style` group, "gospel shuffle: in / not in the style picker". Broken on purpose (group renamed to one the picker does not know):
  the group fails. The generic "each style sounds" and "name fits on a phone" steps cover its sound and its name.
- NOT judged by ear. Alex listens in beta, then remove `beta: true`. A real 12/8 tune (a meter the band does not read yet) is not needed: the
  style plays a 4/4 tune with each beat felt in three.

## 2026-11-26 · Sound set v3, step 1: sources and licences (nightly builder)
- Roadmap row 3.6. Row 1.5 (band styles) has nothing left to build without Alex: both named styles are in beta and its last step is
  "tune the styles from Alex's notes", and there are no notes yet. It was set to Ready for Alex and the next Player row was taken:
  1.6 waits for the clarinet fingering chart, 3.5 (Jazz Waltz) has been live since v1.5 although its row still says Queued, so 3.6.
- `sounds/v3-sources.md` is the result: what was opened, the licence as each page words it, what is chosen, what is ruled out and
  why, and the next steps in order. No sound file was downloaded or added; the player is unchanged.
- Settled: electric bass = Karoryfer Growlybass (CC0); percussion = FreePats World and Rare Percussion (CC0; no cowbell, guiro or timbales).
- Not settled: the pop kit (Naked Drums, CC BY 4.0, is first choice: its licence file is still to be read), the electric piano
  (Greg Sullivan E-Pianos, CC BY 3.0, instruments unknown), cowbell / guiro / timbales (VCSL is CC0 but its contents were not seen).
- Ruled out: the two jRhodes sets and the Rickenbacker bass (non-commercial), AVL Drumkits and Salamander Drumkit (share-alike).
- Reading other GitHub repositories' pages was refused for most addresses tonight (only the SFZ Instruments site pages and two
  repository front pages opened). The next step starts by testing whether the workspace can download the Growlybass release.

## 2026-11-26 · Christmas Tunes for Flute, first edition (at Alex's request)
- New book: `python3 tools/build_christmas.py` writes `tools/out/Flute_Christmas_Tunes.pdf` (11 pages: cover, What's Inside, eight tunes one to a page, a fingering chart of the notes used). Shelf `flute-christmas`, eight tunes `flute-christmas-<name>`; the code is in the project doc only.
- Tunes, easiest first: Jingle Bells (G), Jolly Old Saint Nicholas (C), Away in a Manger (G), Silent Night (D, in 3/4), We Wish You a Merry Christmas (G), Deck the Halls (F), Joy to the World (D), O Come, All Ye Faithful (G). All inside the Flute Beginner Booklet's notes (low D to upper G).
- Each page: the notes the tune needs with fingerings, chord symbols, a practice tip, a QR code. The music takes the largest staff size that fits, then the lines are opened up to fill the page.
- In the player: style "click" with a piano part in `lh` (bass note and chords from the chord symbols, hand labels Flute / Piano), like the Beginner Booklet's finale. Learn mode and the cloud work as on any single-line tune.
- Sources: melodies checked against "A Collection of Christmas Carols" (B. Bloomfield, public domain, github.com/bbloomf/christmas-carols) and the Mutopia Project; each tune's `src` says which. Wikipedia could not be reached this session.
- **Not checked against notation:** the Jingle Bells chorus. The 1857 print has a different chorus from the one sung today; the book has today's, written from memory. Its verse follows the 1857 print, which differs slightly from the common sung version in bars 7 and 14.
- Ours and unplayed: the keys, the easy rhythms (note lengths doubled in Jingle Bells, Jolly Old Saint Nicholas, Joy to the World), every chord and the piano part. Alex to play them through.

## 2026-11-27 · A failing check on main: the release check's demo-card walk (nightly builder)
- Picked by rule 2. Main as found: `check_features.js` clear (213), `check_release.js` 2 problems: "laptop demo card" and "phone demo card",
  both "did not work: page.waitForSelector: Timeout". Cause: the 26 Nov demo commits put a note ("How my students practice", button
  "Start playing") between the poster and the band and updated `check_features.js`, but not the demo walk in `check_release.js`.
- Fix, in `tools/check_release.js` only: after the poster, wait for the note or the band; tap `.intro .go` when it is there (an older
  copy of the card has none); the band's frame is looked for in the card or in the window over the page (`#aam-demo-modal`).
- The demo itself was not changed. Lesson added to BUILDER.md.
- **Parked, not on main: Sound set v3, step 2 (electric bass).** It was built and partly checked tonight before the failing check came
  to light (the first as-found run had no master code and exited at once). One job a night, so it is not on main: it is on the branch
  `builder/ebass-step2`, one commit on top of tonight's main: `sounds/v3/` (84 electric bass files from Karoryfer Growlybass, CC0, and
  their list), the `v3` block in `tools/build_sounds.py`, the player's on-demand loader (`ebass: true` on a style, or `&bass=electric`
  in the test copy), five "electric bass" lines in the `style` check group (the group passed, 41 of 41; the full checks were NOT run
  on it), and its own STATUS / CHANGELOG / README text. Next Player night on row 3.6: `git merge --ff-only origin/builder/ebass-step2`
  (or cherry-pick it), fix the date and "picked by" line of its STATUS section, run both full checks and the guard, push to main,
  then delete the branch. Do not rebuild it from scratch.

## 2026-11-28 · Saturday style pass: room between the Scale Choices entries on the Welcome Booklet's Blues page
- Picked by rule 3 (Saturday). Main as found was green. Finding 1 of the 21 Nov list, first half.
- Rendered and looked at page by page tonight: the Welcome Booklet only (alto 27 pages; tenor and flute Blues pages). The Beginner
  Booklets, the Starter Packs, Christmas Tunes and Graded Repertoire were NOT rendered tonight (their builds were stopped to keep the
  machine for the Welcome rebuilds and the as-found checks): next Saturday starts with them.
- The cause: in the booklet the Scale Choices entries are set in DejaVu Sans at 11 pt on a narrower page than a lead-sheet study,
  so four of the five wrap onto two lines, and `gen_study.py` put only 0.25 of a staff space between entries: less than the
  line spacing inside an entry, so a wrapped line read as part of the next entry.
- Fix at the source: `gen_study.build()` takes a new optional spec key `s2_gap` (default 0.25, so every lead-sheet study is
  unchanged: `example_blues_alto_spec.json` gives a byte-identical .ly before and after). `blues_pages()` in `tools/build_book.py`
  sets `s2_gap` 0.6 and gives Section 1 a top gap of 0.4 instead of 1.2 (it follows the page's own intro), which is where the room
  comes from.
- New guard in `build_book.py`: the build stops if the Blues is not exactly two pages. It fired tonight: gap 0.7 fits the alto
  edition and makes three pages in tenor and flute. LilyPond decides the page break from its own estimate of the text heights, so
  the limit differs by key; closer staves (`system_spacing`) do not help. Flute is the tightest edition: test it first.
- After: alto compared page by page with the build as found (70 dpi, every pixel): only page 23 differs. Tenor (27 pages) and flute
  (29) page counts unchanged; their Blues pages looked at.
- NOT republished. Saxophone Welcome alto and tenor are released: they wait for Alex's answer on republishing (Needs Alex), with
  the Beginner Booklet's page 28. The Flute Welcome Booklet is a draft: republish it with the next change to it, or when Alex says.
- Still open from finding 1: the Blues' second page has no page header. New, same page: on the scale staff the labels sit against
  each other and the chord names ("Phrygian dominant" runs into "Dorian" in alto and tenor; "Mixolydian" sits on the staff's chord
  line). Take that one next Saturday (in `gen_study.py`: the labels are TextScripts at the Section 2 text size; a smaller label or
  one bar per label line would clear it, and it changes the studies too, so rebuild a study to compare).

## 2026-11-29 · Sound set v3, step 2: the electric bass (nightly builder)
- Roadmap row 3.6, picked by rule 5 (Sunday is a booklet night, but two booklets wait at Ready for Alex, so no new booklet; the one
  Player row In progress is 3.6). Built on 27 Nov and parked on the branch `builder/ebass-step2` (that night's one job was a failing
  check); tonight it was put on top of main as one commit (cherry-picked: main had moved, so no fast-forward), both full checks and the
  guard were run on it. Nothing was rebuilt. The branch `builder/ebass-step2` is still there: this run was not allowed to delete a
  branch. Everything on it is on main; it can be deleted by hand and must not be merged again.
- Checks on 29 Nov, on main plus this commit: `check_release.js` clear (593 tunes, 2894 views), `check_features.js` clear (222).
  Main as found was NOT checked on its own: the as-found run and this one were started side by side, the machine ran out of memory
  (pages crashed, 110 false problems), and both were stopped and run again one at a time on the changed copy only. A green run on main
  plus this commit also covers main as found.
- `sounds/v3/`: `manifest.json` (`version: 3`, `ebass: { notes, layers: 3, rr: 2 }`, its credit) and 84 files `e-<midi>-<layer>-<take>.mp3`
  from Karoryfer Growlybass (CC0). `<midi>` is the sounding pitch, like the upright's `b-` files. `sounds/v2/` is unchanged.
- `tools/build_sounds.py v3 <Growlybass folder>` builds it (no argument: v2 as before). It measures each sample's pitch first: the
  library names its files an octave above the sound, and a wrong table would have put the whole bass an octave out.
- Player (test copy): `sndFetch(file, json, set)` and `sndLoad(files, set)` take a second folder name; `sndNote("e", ...)` plays the
  electric bass; `bs()` uses it when `wantsEbass()` (the style's BAND entry has `ebass: true`, or the test copy was opened with
  `&bass=electric`) and it has arrived, else the upright. `ebassLoad()` fetches `v3/manifest.json`, then one take per note, then the
  rest, once per page; its credit is added to the sounds credit. `SOUND_EBASS` is read at the top of the file because the address is
  tidied before the tune opens. `EGAIN = 1.4` (+3 dB) is a guess.
- To give a style the electric bass (row 3.7): add `ebass: true` to its BAND entry. Nothing else.
- Checks: `style` group, five "electric bass" lines: the files the list names exist with a CC0 credit; a plain tune fetches nothing
  from `sounds/v3`; a released copy ignores `&bass=electric`; the test copy with it fetches the folder, plays at least four bass notes
  on it in nine seconds (counted as the one-channel sounds 3.5 s long, which only the electric bass has: keep that length unique) and
  shows its credit. Broken on purpose (the "test copy only" condition removed): "a released copy ignores" fails.
- NOT judged by ear. Next: step 3, percussion from the FreePats pack (conga, bongos, claves, shaker, tambourine) into `sounds/v3`
  with a `perc` block, on the pattern of the drums.

## 2026-11-30 · Sound set v3, step 3: hand percussion (nightly builder)
- Roadmap row 3.6, picked by rule 5 (Monday is a booklet night, but two booklets wait at Ready for Alex, so no new booklet; the one
  Player row In progress is 3.6). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- `sounds/v3/`: 59 files `k-<sound>-<layer>-<take>.mp3` from the FreePats World Percussion pack (CC0), and a `perc` block in
  `manifest.json`: `{ "<sound>": { layers, rr } }`, the shape of `drums` in `sounds/v2`. Sounds: conga, congahi, congalo, congamute,
  congahimute, congalomute, bongohi, bongolo, bongomute, clave, shaker, tamb, tambshort. One channel, each under 1.3 s (keep that:
  the checks tell percussion from the basses by length). Each credit in the manifest now says which instrument it is `for`.
- `tools/build_sounds.py v3 <Growlybass | -> [<World Percussion | ->]`: `-` keeps that instrument as the manifest in `sounds/v3` has
  it, so the percussion is built without the 160 MB bass download. It measures the three congas (the pack's list has high and low
  swapped) and the two claves takes, and stops if they are not what the table says.
- Player (test copy): a style asks with `perc: true` in its BAND entry and names the sounds in its `drums` grid like any drum
  (`["clave", 0, 0.7, null]`). `drm()` sends those names to `sndPerc()`; `percLoad()` fetches the v3 list (shared with the electric
  bass through `v3List()`), one take of each sound's middle layer, then the rest, once per page; `v3Credit()` adds only that
  instrument's credit. With the classic sounds, or before the files arrive, those hits are silent. Levels (`KGAIN`, default 0.36;
  `KMID`, `KCUT` by number of layers) are guesses. There is no test-copy switch to hear it: nothing plays percussion until a style does.
- Checks: `style` group, five "percussion" lines. The check builds a stand-in style in memory (Bossa Nova with `perc: true` and
  claves for its rim clicks): the files the list names exist, are short and carry a CC0 credit; plain Bossa Nova fetches nothing
  from `sounds/v3`; the stand-in fetches the list and the percussion but not the electric bass, plays at least four clave hits (it waits
  up to 20 s more for them: in a full run the files arrive late), and shows the World Percussion credit without the bass's. Broken on purpose (the two `percLoad()` calls removed):
  three of the five fail.
- NOT judged by ear. An audition recording (every sound, soft then hard) was sent to Alex in the chat; it is not in the repository.
- Next: step 4, the pop kit. First open the licence file of `sfzinstruments/WilkinsonAudio.NakedDrums` (CC BY 4.0: the exact
  credit wording), then kick, snare, closed and open hi-hat, crash and ride into `sounds/v3` under `kit2` (or similar), on the same
  pattern. Its 1.3 GB may not fit the night: fetch single files from the repository rather than the release. Row 3.7 could instead
  start now with a style that needs only today's sounds plus percussion (Salsa without cowbell, guiro or timbales is thin: see
  `sounds/v3-sources.md`, step 5).

## 2026-12-02 · Sight-reading page (test copy, not released)
- `sight/sight.html` is the page; `sight/loader.html` is pasted once into an Elementor HTML widget on /sight-reading (`?beta` loads the test copy; the public address says "coming soon" until `release/sight.html` exists).
- Levels are never typed by hand: since 21 Dec 2026 they come from the sight-reader's own curriculum, `tools/sight_curriculum.py` (80 levels in 8 sections, one ladder for every instrument, a note ladder per instrument; not tied to any booklet). `python3 tools/build_sight.py` rewrites the LEVELS block, then `node tools/calibrate_sight.js` refits the bands.
- The line generator (`makeLine` in the page) is seeded by the line number, so a link (`?i=alto|tenor|flute&l=<level>&b=4|8&n=<number>`) always opens the same line: a teacher can set one.
- Marking is the player's Play it through method (pitch every 40 ms, any octave, equipment delay measured from the take and taken off).
- Release: `python3 tools/release_sight.py` (runs `node tools/check_sight.js`, about 3 minutes), then guard `--release`, commit, push. After its first release it also goes out with every player release.
- Not built: clarinet and piano levels, slurs and articulation in the lines, hearing the take back, a per-student record.

## 2026-12-02 · Score reader: from readings to a verified piece in the player
- Three steps: `tools/read_score.py` (two engines read the PDF), then the bars are WRITTEN into `<out>/verified.json` (by Claude from each bar's picture, with `python3 tools/score_verify.py sheet <out> --bars a-b` as the aid), then `python3 tools/score_verify.py check <out>` tests them and writes `review.html` (`--inline` makes one self-contained file to send to Alex; `--apply corrections.json` takes his fixes from that page).
- A bar is "verified" when every voice adds up and its pitches agree with the engines; "by eye" when the engines were overruled after a second look (the reason is kept in the bar's `eye` note); otherwise "doubt".
- `python3 tools/score_verify.py publish <out> --repo . [--code XXX-0000]` writes the tune (style solo) and lists it on the shelf `score-reader` (code in the project doc "Score reader - verified bars in the player"). The player draws one line of rhythm per hand (two voices in one hand are merged in the order they start); playback keeps every note's real length.
- Nutcracker Pas de deux (public domain): bars 1-10 of 75 are in the player as `score-nutcracker-pas-de-deux`. The writing file is `tools/out/scores/pas-de-deux/write_bars.py` (not committed). Pages 2-6 (bars 11-75) are still to write: thirty-second notes, octaves and passages that cross the hands.
- Only public-domain pieces are published: this repository is public. A student's copyrighted PDF must not be published here.

## 2026-12-03 · Assignment links, first step (nightly builder, test copy only)
- Roadmap row 4, picked by rule 3 (Thursday is a Player night). Row 3.6, the Player row In progress, could not be worked: its next
  step needs files from `sfzinstruments/WilkinsonAudio.NakedDrums`, and tonight this run was refused that repository (the folder
  listing and the API both answered "GitHub access to this repository is not enabled for this session"). Only its `LICENSE` and
  `README.md` opened (see `sounds/v3-sources.md`). Rows 1.6 and 3.7 wait on other rows; 3.5 is already live. Row 4 was next.
- The link: `?t=<line>&how=play|learn|through&bpm=<40 to 240>&bars=<first>-<last>` (plus `&player=test` from the test copy). Bars are
  the numbers printed on the page and apply to Play along only (Learn and Play it through always take the whole line). No code is
  ever put in the link: the student's device already has the booklet; a device that does not gets the usual code screen, and the
  assignment is applied after the code is entered.
- Reading: the library script reads the three values before the address is tidied and leaves them in `window.AAM_ASSIGN`
  (`{ slug, how, bpm, bars }`); `aamBoot` applies them to that line only, once (the block at the end of `aamBoot`). A value that
  makes no sense is dropped (a tempo outside 40 to 240, bars the line does not have, a way of practicing the line does not offer:
  it falls back to Play along). The note is `asg-bar`; Start calls `learnStart()`, `ptStart()` or Play.
- Making: `assign-btn` in Practice settings, shown only when `AAM_TRACK.who === "teacher"` (the device was opened with the
  teacher's code) and not on a tune of the student's own. The dialog `adlg` offers only the ways this line has, and builds the link
  from `state.tempo` and the loop on screen.
- The switch: `ASSIGN_LIVE` (top of the settings block, `false`). The test copy always has the feature; a released player has it
  only when the switch is `true`. Set it when Alex has tried it and says yes.
- Checks: `check_features.js --only assign`, 12 lines (the link's contents and that it holds no code; the student's side for Play
  along with bars, Learn, nonsense values, a piano line asked to Play it through; Start plays; a released copy ignores it).
- Not built: counting in Analytics that an assignment was opened or started; a QR code or a share sheet for the link; the key and
  the band style in the link; several lines in one assignment; any record that the student did it (that is the accounts row, on hold).

## 2026-12-04 · Learn mode follows part B of a duet (nightly builder, test copy only)
- Roadmap row 7, picked by rule 5 (Friday is a booklet night, but two booklets wait at Ready for Alex, so no new booklet). The Player
  row In progress, 3.6, is still blocked on the pop kit's repository (no answer yet); 1.6 and 3.7 wait on other rows; 3.5 and 6 are
  already live; row 7 was the next Player row that could be built.
- A duet is a tune that is not for piano and whose `hand_labels[1]` is exactly "Part B" (`IS_DUET`, beside `LH_SEL`). A solo with a
  piano part ("Saxophone" / "Piano", "Flute" / "Piano") is not a duet and behaves as before.
- Part A still uses the section's `learn` list. Part B has no list in the tune file: `learnSeq("lh")` works it out from the lower
  staff as drawn (`beats()` now lists a duet's `.abcjs-v1` notes in `notes2`, without giving them a playback cloud) and the section's
  `lh` events, the way a piano hand is worked out, with no chords allowed. So no tune was republished and a new duet needs nothing extra.
- `learnStart()` on a duet opens the piano's dialog `hdlg`, reworded once at start-up ("Which part?", Part A, Part B). `learn.hand`
  is "rh" for part A and "lh" for part B; `learnEls()` paints that staff. Start again keeps the part.
- Play it through marks part A whatever was learned last: `ptCan()` and the marking call `learnSeq("rh")`.
- Checks: `check_features.js --only duet`, 21 lines: the dialog's words; part B followed to the end on an alto and a flute duet and
  part A on a tenor duet, with the green notes on that staff and no false wrong-note message; part A's notes do not pass for part B;
  every duet in the library (26) offers both parts; Jupiter is not asked. Broken on a copy (part B's branch removed): 7 fail.
- Also checked tonight: Blues Études Vol. 4 (the CPO's commit of 3 Dec): `check_release.js --only be4-` (24 tunes, 192 views) and
  `check_features.js --only etudes`, both clear.
- Not built: Play it through for part B; a "learn part B against part A played by the player" mode; an assignment link that names the part.


## 2026-12-05 · Saturday style pass: a glossary heading keeps its Unit tag on its line
- Picked by rule 3 (Saturday). No FIX lines, Ideas inbox empty, no ticks, no new comments. Main as found was green.
- Rendered from the generators and looked at page by page tonight, one build at a time (each takes about 8 minutes beside the
  checks, under 2 with `tools/out/beg` already filled): Beginner Booklet alto (37 pages), Saxophone Book 2 alto (36), Flute Beginner
  Booklet (36), Christmas Tunes for Flute (11), Graded Repertoire Level 1 (20). The Starter Pack alto and the Beginner Booklet tenor
  were built and their glossary page looked at. NOT rendered tonight: the three Welcome Booklets (looked at on 28 Nov), Book 2 tenor.
- Fixed at the source (finding 6 of the 21 Nov list): `glossary_page()` in `tools/build_beginner.py`. A heading was set at 8.8 pt
  whatever its length, so "Whole, half and quarter notes" + its "Unit 1" tag was 3.6 pt wider than the 156 pt column and the "1"
  dropped to a line of its own. `_gts()` now works out the heading size that leaves room for the tag (8.8 pt normally, never under
  8 pt; this heading comes out at 8.5 pt), and the tag's space is a no-break space, so "Unit N" can never be split.
- After: alto compared with the build as found (70 dpi, every pixel): only page 34 differs. Book 2 alto: no page differs (none of
  its headings was too wide). Tenor, Starter Pack alto and flute: page counts unchanged, glossary looked at.
- NOT republished. The saxophone Beginner Booklets and Starter Packs are released: page 34 joins page 28 in waiting for Alex's
  answer on republishing (Needs Alex). The Flute Beginner Booklet is a draft: republish it with the next change to it, or when Alex says.
- The 21 Nov list as it stands: 1 half done (28 Nov; still open: the Blues' second page has no header, and the scale-staff labels
  run into each other: take that next, in `gen_study.py`), 2 footers (needs Alex's word on the edition line), 3 half-empty pages
  30 to 33, 4 Welcome music-page titles, 5 the cover signature on the edge of the welcome box, 6 done tonight.
- New, seen tonight and left for later Saturdays: (7) Christmas Tunes for Flute has a fourth footer layout (the book title and
  edition in the middle of the line, not beside "Alex Attard Music"): belongs with finding 2; (8) Christmas Tunes page 4 (Jolly Old
  Saint Nicholas) has four short lines spread over the page with wide gaps, where the other tunes fill theirs; (9) Book 2 pages 17,
  25 and 28 end with a third of the page empty (as finding 3), and "Glossary (continued)" on page 33 uses a third of its page.
- Also checked tonight: Blues Études Vol. 4 draft 2 (the CPO's commit of 4 Dec) is covered by the full as-found run.

## 2026-12-05 · Score reader: the Pas de deux is complete (bars 1-74)
- All 74 bars are written and published. Bar 75 of the readings is the start of the next movement and is left out.
- The written score now lives in the repository: `scores/score-nutcracker-pas-de-deux.verified.json` (public-domain music, our own writing). To rebuild: copy it to `<out>/verified.json` beside the readings, then `check` and `publish`.
- Simplified on purpose (each bar says so in its `eye` note): triplets inside triplets (bars 35, 37, 38, 46) are written as a sixteenth and six thirty-second notes; the seven-note runs (48, 50) as three plus four; tremolos as thirty-second notes; the trills of bars 68-72 as held notes.
- Weakest bars, for Alex's review page: 16, 64-67 and the trill notes of 69-71.
- There is no upload button. `read_score.py` needs minutes of computing per page and the writing step is done by Claude in a session, so a PDF is read by sending it to Claude.

## 2026-12-05 · Classical pieces from exact digital scores
- `tools/score_from_xml.py <file.mxl> --out <dir> --rh N --lh N [--rh-fill N] --slug ... --title ...` writes `verified.json` (marked `exact`) from MusicXML; then `score_verify.py check` and `publish` as for a read score. Use this road whenever a digital edition exists; the two-engine reader is for scans only.
- Source used: OpenScore Lieder (github.com/OpenScore/lieder, CC0): songs for voice and piano, each with an .mxl. Clone sparsely: `git clone --depth 1 --filter=blob:none --sparse`, then `git sparse-checkout set "scores/<Composer>/<set>"`.
- Brahms Lullaby: `classical-brahms-lullaby` (19 bars, E flat, 3/4, quarter = 72). Right hand = the voice part (part 0), left hand = the piano's left hand (part 2), introduction from the piano's right hand (part 1). The written score is `scores/classical-brahms-lullaby.verified.json`.
- **Note check (14 Dec 2026, service version 7 + test copy).** `scan/app.py`: `reading_text(xml)` (homr's reading as one short line a bar), `CHECK_PROMPT`, `ai_check(im, xml)` (started after homr, waited for at most `AAM_AI_CHECK_WAIT` s), `clean_flags` -> `<aam-flags>{v, n (bars the model counts), bars, flags: [[bar, kind, sure]]}` before `</score-partwise>`; health says `version: 7, check: true/false`; log line `read a page: ... check N flagged {kinds}, model counts M bars` (counts only). Player `AAM_MINE.parse`: `pageFlags`, each flagged bar gets `fl` (kind + sure, e.g. `pitch3`) only when the service's bar count is this reading's; `M.chk = {pages, flags, off}`. Events: `aam_my_music` (+ `checked`, `flagged`, `check_off`), `aam_fix_notes` save (+ `checked`, `flagged`, `fixed_flagged`, `fixed_pitch`, `fixed_rhythm`, `total_bars`). Nothing is shown. Checks: group `flags` (5). To read the results: Google Analytics events, and Cloud Run logs. Decide after about 20 scanned pages whether the flags are good enough to show.
- **14 Dec 2026 (test copy).** Bar numbers: in `paint`, the first bar box of each line gets a `text.bar-n` (`mm + TUNE.first_bar`, none below 1), at x 1 (after a section letter at x 0), over the clef. **Open: Play it through on Alex's own audition scan** ("still messed up", 14 Dec). Synthetic right takes of rests / meter changes / two pages / leading rests all score 100% (`ptrests`), so it is not reproduced; needed from Alex: what he sees, whether he was on `?player=test`, a saved take, and the photos of the piece (for fault tracing only, never committed).
- **13 Dec 2026 (test copy, after v1.8.1).** `fingPlace(note)`: the fingering card is `position: fixed` under the Learn bar (left side when `playEl` is under it); the bar never changes height for it. A `ResizeObserver` on `score` re-lays the page when `score.clientHeight` differs from `lastVH` by more than 4 px (at most 4 times in 1.5 s). `ptGrade`: `spans`, `fitAt(d)`, `slide` (the delay, in ticks, at which most heard frames match the written note; smallest delay within 95% of the best; only when it beats no slide by 15%); result carries `behind` (seconds). v1.8.1 (13 Dec): the test-copy-only lock on own music, scanning, Fix notes and Chords & repeats is gone; still test copy only: beta band styles, electric bass trial, assignment links.
- **Room for own tunes (12 Dec 2026, test copy).** `AAM_MINE`: `MEMS` (the store as text, in hand), `write` tries localStorage and on a refusal sets `BIG` and saves to IndexedDB (`aam-player` / `kv` / key `aam-mymusic`), removing the localStorage copy once that lands; `woke` (start-up waits on it before `addMine`), `settle()` (every page move after a save waits on it), `kept()` (rejects in plain words when neither store works). Once `BIG`, a device stays on the large store.
- **AI reading (10 Dec 2026, service version 6 + test copy).** `scan/app.py`: with `ANTHROPIC_API_KEY` set in Cloud Run (never in the repository), `/scan` runs `ai_marks(im)` in a side thread beside homr (model `AAM_AI_MODEL`, default `claude-sonnet-5-5`; prompt `AI_PROMPT`), cleans the answer with `clean_marks` and embeds it as `<aam-marks>` JSON before `</score-partwise>`; health says `version: 6, ai: true/false`; a failed call only loses the marks. Player `AAM_MINE.parse`: `pageMarks` (one per page), `pgBars` (the bars each page made, filled in `stamp`); marks are applied only when a page's flattened bar count (`n` expands multi-bar rests) equals the scanner's; lines with `piece: false` at the start or end are dropped; `M.ai = {ok, miss[], bad, cut}` drives the notes under the music. Not for scanned piano yet. Checks: group `ai` (6). Fixture `tools/tests/mymusic/scan-lead-ai.musicxml`. Untested: the live model call (no key in the workshop).
- **Mixed triplets and multi-bar rests (10 Dec 2026, test copy).** `writeBars`: where a 3:2 note does not start three equal notes, the run of 3:2 notes whose written lengths (`w`) add up to 6, 12, 24 or 48 thirty-seconds is written "(3:2:n" with `L32[w]` for each (`mixed`). Not yet: inferring a mixed triplet the scanner gave no 3 for; Fix notes' `groupOf` still thinks in three equal notes. `unitsFor(view)`: the page's bars grouped into what is drawn (a run of all-rest bars with no signs and one meter is one unit, "Z n" in the ABC), with `.of[j]` the unit of bar j; `abcFor` lays out units per line, `paint` gives every bar of a unit the same box, `beats()` and `chordNames` map abcjs' measure index through it. Only for `TUNE.mine` tunes that hide chord names. Test page `scan-mixed-triplet.musicxml`.
- **Printed charts (8 Dec 2026, test copy).** `TUNE.seq` (replaces `road` for new builds): for each bar PLAYED, the page bar it is. Engine: `SEQ`, `PN` (page bars), `FIRSTK[j]`, `BN(k)` (printed bar number); `measures[k]` is the page bar's box, shared (`litBars(cls, fn)` lights a box when any of its times is on; `measureAt` returns a bar's first time). `beats()` lists drawn notes by bar played (a repeated bar's notes twice); `learnEls()` and `learnPaint()` follow it. `TUNE.signs[j]` = `{ rs, re, v (1 or 2), sg, cd, end }` per page bar; `abcFor` draws bar lines with `barEnd`/`barJoin`/`endNo` ("|:", ":|", "::", "|1", "[2", "||" closing an ending) and `signBar` puts `!segno!`/`!coda!` on the first note and the words under the last. `paint` skips a bar line at the start of a line that has no note of its bar before it. `lineMetrics` lifts chord names over `.abcjs-ending`. Own music: `build` writes the page with `writeBars(M, undefined, identity)` (`Pg`) and the clock with the play order (`W`); `AAM_MINE.renew()` rebuilds saved scans that still have `road`. "The music starts here": `M.cut` (bars left out at the start), kept when a page is added (`addText` compares `again.bars.length` with `was.bars.length + cut`). Free text recognition (tesseract) on an engraved test page read "To Coda" and "D.S. al Coda" well, "Fine" badly, ending numbers and chord qualities not at all: not built.
- **Signs and three-chord bars (8 Dec 2026, test copy).** A bar of the reading may also carry `sg` (segno at its start), `cd` (coda starts here) and `end` ("tocoda", "fine", "ds-coda", "ds-fine", "dc-coda", "dc-fine"). `orderOf` follows them: after the one D.S./D.C. jump (`back`) no repeats, first endings skipped, Fine stops, To Coda goes to the next `cd` bar. From a file, `roadOf` reads `<sound segno|coda|tocoda|fine|dalsegno|dacapo>`; a file's bare D.S./D.C. becomes "-fine" when the piece has a Fine, else "-coda". `chordRow`: three chords in a bar of four are 2+1+1 beats. Panel: `ch-sg`, `ch-cd` (in `MARKS`) and the select `ch-end`. Test page `lead-ds.musicxml`.
- **Lead sheets (7 Dec 2026, test copy).** In `AAM_MINE`: a bar of the reading may carry `ch` (its chords as typed, in the written key: "Dm7 G7", "." holds a beat, empty keeps the chord before), `rs` (a repeat starts here), `re` (a repeat ends here), `v: 1` (a first ending); `M.edited` says a person changed them. `chordOf(token)` gives `{ pc, name, q, bass, degs, scale }` or null; `chordRow(text, beats)` gives the bar's chords with their beats or `{ err }` (the beats must divide evenly); `orderOf(bars)` is the play order (a repeat of the whole tune from bar 1 to the last bar is not written out: the player's own "play 2x" does that). `parse`: `roadOf(measure)` and `stamp(bar)` read repeat signs (scan and file; a forward repeat the scanner writes at the start of a measure opens that bar), and from a file only: endings and `<harmony>` (`KIND`, degrees, bass). A scanned piano piece takes no repeats yet. `writeBars` walks `orderOf` (`out.ord`); `build` makes `tune.bars` from the chords in play order, moves them to concert pitch, and for a tune with chords sets `hide: ["solo"]`, `open_on: "notes"`, no `style` (the band) when the meter is one 4/4 or 3/4; `tune.road` is the play order when it differs from the page. In the player: `ROAD`, `modelBar(j)`, `pageBar(k)`, `roadFits(src)`; Fix notes maps through them. The panel is `chp` (button `ch-btn`, field `ch-text`, `ch-said`, marks `ch-rs`, `ch-re`, `ch-v`), its object `chorder = { on, open }` is checked wherever `fixer` is; it saves with `AAM_MINE.saveFix`. `addText` keeps typed chords and marks when a page is added later (`was.edited`). Root class `crowded` (set before the first layout) gives the tabs their own line on a phone. Test pages: `scan-lead.musicxml` (homr's reading of our own test lead sheet with two repeats), `lead-sheet.musicxml` (hand-made, with harmony and endings). homr facts: repeat signs read correctly on the test page; a real first and second ending gave no `<ending>`, and the Moonlight page gave two that are not there.
- **Scan code remembered; scan-only phrase (7 Dec 2026).** Player (test copy): `scanKeep(code)` stores a code in `localStorage["aam-scan-code"]` unless it is the teacher code (compared by hash with `CAT.master`); it is called when a code in the link or the code box is recognised and when the reader service takes a code. In the scan form `scanCode()` is what is typed, else the stored code, else `sessionCode` (the code this page was opened with, in memory only: this is how the teacher code is used without being kept). `codeShow()` swaps the field (`scan-code-lab`) for the line `scan-kept`; `scan-code-change` sets `sAsk` and shows the field; a 403 from the service calls `scanForget()`. Service (`scan/app.py`, version 5): `SCAN_ONLY` is a set of fingerprints of scan-only phrases (default one phrase; `AAM_SCAN_HASHES`, comma-separated, replaces it), checked before the index. The phrase itself is in the project doc "Photo scanning for students", never in the repository. **The service change is live only after Alex runs the Cloud Build trigger**; `GET /` then says version 5.
- **Piano in the own-music reader (7 Dec 2026, test copy).** In `AAM_MINE.parse`, two staves (`<staves>` over 1, or a note with `<staff>` 2) set `piano` instead of throwing. A piano bar is read voice by voice with a clock in 48ths of a quarter note (`backup` goes back, `forward` and notes go on, `<chord/>` shares the last start): every note is filed by hand and start. `M.piano = true`; a piano bar is `{ it: [], h: [right, left], bpb, kind, sig, f, mn, no, last, c?, rough? }` where a hand is a list of `{ o: start, n: [{ step, alt, oct, midi, d: written length, sd: sounding length (longer when tied on), ti: tied from the bar before (drawn, makes no sound), to: tied over the bar line }] }`; `c` is the pair of clefs when not treble and bass. Ties: `<tie>`/`<tied>`, and in a scan a slur from a note to the same note straight after it (the rest of a tied chord goes with it). `plan` measures a piano bar by the furthest any voice gets. In `writeBars`, `pianoBar` draws each hand as one line: every start is a note or chord drawn up to the hand's next start or its own length; exact triplet groups (also mixed values, and two against three) by arithmetic; a beat that cannot be written is moved onto thirty-seconds or triplet sixteenths, whichever most of it sits on, and the bar is named only when something moved more than 4 units. Each staff keeps its own accidentals and clef (`[K:clef=treble]` in the bar; the first bar's left-hand clef goes in `notation.lh_clef`). `build` writes the library's piano shape (`instrument: "piano"`, `style: "solo"`, `notation.staves: "piano"`, `notation.lh`, `sections[0].lh`, `abc.lh`). Fix notes is hidden for piano (`IS_PIANO`). `learnSeq` has a second pass: a sounding note left over takes the one free written note within 4 units, only when Learn would otherwise be refused. Test pages: `piano-hands.musicxml` (hand-made), `scan-piano.musicxml` and `scan-piano-hard.musicxml` (homr's readings of our own Minuet in G and Moonlight pages), checked against the library tunes in `--only piano`. homr does not read chord symbols (tested on a lead sheet: melody 8 of 8 bars right, no chords in the reply), so a scanned lead sheet is its melody only until chords can be typed in.
- **Scan: other clefs and Learn's grid (6 Dec 2026, test copy).** In `parse` with `opt.scan`, notes after a clef that is not G are rests until a G clef returns (`offClef`, counted in `clefCue`); a file added by hand is still refused. `learnSeq` matches a written note to a sounding note within 2 of its place on the grid of 48 to a beat (`took` keeps a place from being used twice). `addText` returns `lost` (parts that could not be read, with reasons) and writes them at the start of the note under the music. Known: homr invents a time signature at the top of a page that has none and misreads 3/8; a page with many meter changes comes out in rough parts.
- **Fix notes (7 Dec 2026, test copy).** In `AAM_MINE`, `parse` only READS a file into a model `M` (see the comment above `writeBars`): `M.bars[k] = { it, bpb, kind, sig, f, mn, no, last, fx }`, a note in `it` being `{ rest, d, ty, dots, w, step, alt, oct, midi, tie, trip, tup }`. `build(M)` WRITES the tune (`writeBars(M)` for the ABC, sounds and meters; `writeBars(M, k)` for one bar as read, with `map` saying which note each drawn sign is). A bar that does not add up keeps all its notes in the model; only the writing cuts or pads it. A scan's model is stored in `aam-mymusic` under `src[slug]` (about 50 KB for 117 bars). `AAM_MINE.srcOf` (a copy, or made again from the kept pages), `barView`, `saveFix`, and the operations in `AAM_MINE.fix` (`name`, `step`, `len`, `dot`, `trip`, `rest`, `del`, `add`, `beats`, `groupOf`; `tidy` keeps triplets whole and ties honest). The screen is the block marked "Fix notes" before the assignment links: button `fix-btn` (test copy, scanned tunes), panel `fxp` in place of `pbar` (root class `fixing`), the bar drawn in `fx-stage` by its own `ABCJS.renderAbc`, a transparent column over each sign for taps (`fx-hit`), page marks `fx-bad`, `fx-fixed`, `fx-cur` on the bar boxes. `fixer.on` turns bar taps on the page into "open this bar" and switches off hold-to-loop. Nothing in the live player changes until Done (`saveFix`, then the page reloads). In `addText`, a piece read again with one more page takes over the bars marked `fx`. Checks: group `fix` (15), fixture `scan-fix.musicxml`.
- **Start here (7 Dec 2026, test copy).** `state.picked` (a bar was chosen, bar 1 too) with `state.from`; `swapPick()` switches between "from here to the end" (mode whole) and a loop from that bar (`lastLoop` brings the same loop back; with none, `state.pending` waits for the last bar); `clearLoop()` drops both. `loopBadge()` draws the round button (`.loop-g[data-kind=here|loop]`, `.loop-badge` on the chord grid) and the x (`.loop-x`). In `holdEnd`, a hold that ends on the bar it began on is a tap.
- **Bar boxes (7 Dec 2026).** In `paint`, a line's first bar starts after the `abcjs-staff-extra` signs that lie before the line's first bar line; signs later in the line are not counted (they made the width negative). `fitGlove` skips a line whose box is under 8 px high. No WebKit in the workshop: the iPhone fault was worked out from Alex's screenshot (the cover sat 3 px under the top of the box, which only a line with no size can cause) and from the five negative widths, all on lines with a signature later in the line.
- **Meter changes (6 Dec 2026, test copy).** The player's clock is a table of bars: `TUNE.meters` = `[[bar, quarter-note beats, kind], ...]` from each change on (kind "6/8", "3/8", "9/8", "12/8", "2/2" or ""); `BL` (beats in each bar), `BKIND`, `B0` (beats before each bar), `T0` (the lead-in: two of the longest bars), `BT(k)` (tick of bar k), `barOfTick(t)`, `pulsesOf(len, kind)` (where the click falls). A tune without `meters` has every bar `BPB` long and `BT(k)` is `(k + LEAD) * BAR`, as before; `BAR` is used nowhere else now. The metronome is scheduled bar by bar and sounds only from `state.start`; the count-in's clicks (stick, or the metronome's when it is on) are one-shots set in `startFrom` for two bars of the starting bar's meter, kept in `state.cin` for the count on the screen, and switched off once the music starts (`gate`). A tune with `meters` plays even eighths (`FIXED`). Its tempo number is for the opening meter's beat (`TF`); a tempo change inside a piece is not built. Own music: `parse` writes one tune (`meters`, an inline `[M:...]` at each change, each bar's chord with its own `beats`); `addText` no longer cuts a piece into parts (`partsOf`, `range`, `opt.part`, `lost` and the part switcher are gone). For a scan the meters are settled before the bars are read (`plan`): see the comment above it. Library tunes can use `meters` too, but `publish_*` and the guard do not know the field yet.
- **Close (6 Dec 2026, test copy).** `lib-close` closes the My tunes list.
- **Scan page list and waiting screen (6 Dec 2026, test copy).** Photos go into `pages` (`{file, url, xml}`) and are drawn by `drawPages()` in `scan-pages`; `scan-go` only adds photos, `scan-read` sends them in the order shown. `addTo`/`base` number the pages when adding to a scanned tune. A page keeps its reading in `pg.xml`, so a Read after a failure sends only the pages not yet read. `waiting(on, text)` shows `scan-wait` (appended to `#aam-play`, above everything) and holds a screen wake lock; `away` is set when the page is hidden during a read and picks the "page was left" message (`cut()`). The row buttons stop the click from reaching the menu's tap-outside handler: the redraw removes the tapped button, which that handler took for a tap outside and closed the menu.
- **Scans of several pages (6 Dec 2026, test copy).** `parse` takes a list of MusicXML texts; each page resets `div`; the time signature homr supplies at the top of a later page is ignored in scans (a page with none printed came back as 3/4 in the test). `AAM_MINE.addText` keeps `v.scans[id] = { pages, inst, chrom, title, slugs }` in `localStorage["aam-mymusic"]` (about 18 KB a page with homr's comments stripped) and tags tunes with `scanId`; `addPages(slug, more)` reads the piece again with the new pages and replaces the old tune(s) in place; `remove` drops the kept pages with the last tune made from them. The service is still one page a request, so 8 pages take about 8 minutes. Fixtures `scan-p1`, `scan-p2` (homr's reading of our own two-page test piece). `--only mine`: 29 checks.
- **6/8 counts the dotted quarter (6 Dec 2026, test copy).** `TF` (1.5 in 6/8), `shownTempo`, `qt`, `stepTempo`; the tempo wheel lists dotted-quarter values; `state.tempo` and tune files stay in quarter notes (`chart_tempo` 126 is shown as 84). `showCount(bi, per)` counts the click's pulses. Cut time still shows quarter-note tempos. Own music with no tempo in the file starts at 60 clicks a minute (`tempo_presets` [60, 80, 100] times the beat); with a tempo, at that tempo. Alex's rule: a piece starts at 60 unless it says otherwise. NOT done: a count-in or click on all six eighth notes for slow practice (Alex asked for "2 or even 6").
- **Even or swung eighth notes (6 Dec 2026, test copy; Alex chose "option 3").** In the player: `NOBAND`, `FIXED` (6/8), `JAZZY` (slug starts `sax-|flute-|clarinet-welcome-` or contains jazz, blues or lick), `EVEN`, chip `eighths` beside Count-in, choice kept in `localStorage["aam-eighths"]`. A tune file may still say `"feel": "straight"` or `"swing"` and that wins over the slug rule. This changes how about 430 no-band lines sound once released (Beginner Booklets, Book 2, Christmas, graded and score pieces: even). OPEN for Alex: should the Welcome Booklet's scales, thirds and arpeggios start swung (as now) or even? Checks: `--only eighths` (6).
- **Scans are read forgivingly (6 Dec 2026, test copy only).** `parse(text, name, opt)` with `opt.scan` is "loose": `<backup>` voices (cue notes), inferred 5:4 and 3:2 groups when a bar is too long, `L32` lengths down to a thirty-second note, bars that do not add up are cut or padded and listed in `rough`, and `AAM_MINE.addText` splits a page at every change of time signature into separate tunes (`opt.range`, at most 6). Files from "Add my own music" stay strict, except that they too may now use thirty-second notes and tuplets other than triplets when the file marks them. The real phone browser drops a silent request after 60 s: the service streams spaces while it reads (`scan/app.py`, version 4, live). homr reports no `time-modification` for a quintuplet and sometimes none for triplets, and cannot tell cue-size notes from real ones. Fixture: `tools/tests/mymusic/scan-hard.musicxml` (homr's reading of our own hard test page). `--only mine`: 26 checks.
- **Scan a page button (6 Dec 2026, test copy only):** in the My tunes menu inside the `mine` box (so it has the same test-copy gate). `SCAN_URL` in the player is `https://aam-tunes-793937527349.us-west1.run.app/scan`, the address Cloud Run should give the service (it was created with the name `aam-tunes`, not `aam-scan`) in us-west1: CONFIRM it against the address Alex sends. The device keeps only fingerprints of codes and those are public, so the form asks for a code to be typed. `AAM_MINE.addText(xml, name, {scan, inst, chrom, title})` gives a scan its instrument (homr's MusicXML has no `<transpose>`). Photos are sent as a JPEG of at most 2600 px. Checks: `--only mine` (23), with the service faked. NOT done: a way to turn an upside-down photo, the tap-to-fix screen, keeping the photo beside the tune, moving a scan between devices, meter changes.
- **Page reader service written (6 Dec 2026):** `scan/` (Flask + homr 0.7.1, Dockerfile for Cloud Run; see `scan/README.md`). Tested on the workshop machine only: 292 of 292 notes on the simulated photo test, wrong code refused. Alex made the Google Cloud project "Alex Attard Music" (number 793937527349), linked billing, set a $5 budget alert and enabled Cloud Run, Cloud Build and Artifact Registry. NOT done: the image has never been built, the service is not deployed, the player has no "Scan a page" button, no instrument question, no correction screen; meter changes.
- **Photo scanning for students (6 Dec 2026, plan agreed, step 1 done).** Alex wants a student to photograph a part she owns and practice it in the player, kept on her device (project doc "Photo scanning for students - first test and plan"). Workshop test: homr alone read a 52-bar single-line test part 100% right, clean and as a simulated phone photo, in about 40 s a page; Audiveris gave nothing on the photo. homr's MusicXML goes straight into the player's My music reader (checked by hand with 24 scanned bars): it has no `<transpose>`, so a scan arrives as concert pitch and the scan button must ask for the instrument. Step 1 done in the test copy: the reader takes 6/8, cut time and key changes (`check_features.js --only mine`, 19 checks; fixtures `jig-key-change`, `meter-change`, `five-four`). NOT done: meter changes (the engine has one `BAR` length for the whole tune: about 26 places use it, plus the click, count-in and cloud), the reading service on a host, the "Scan a page" button, the correction screen. `tools/read_score.py` stops at its report on single-staff music.
- **Audition practice booklet (6 Dec 2026):** `python3 tools/build_audition.py --code <code> --publish .` builds `tools/out/Alto_Sax_Audition_Piece_1_Practice_Exercises.pdf` (4 pages, a QR code per exercise) and publishes seven exercises on the shelf `audition-piece-1-alto`. Alex asked for his audition solo (a 1958 piece, in copyright) to be transcribed; that was declined, and these original exercises were written instead. Rule kept: never engrave or publish that solo's notes without the publisher's license. The player keeps one meter per tune and has no five-note groups, so exercises 4 and 9 are paper only. The code is in the project doc only. The PDF is not behind the player's download button yet.
- **Printed pages (6 Dec 2026):** `tools/print_score.py <edition.ly> --out tools/out/print/<name>.pdf --slug <slug> --code <code> --title ... --subtitle ... --composer ... --tempo-word ... --credit ... [--patch scores/<slug>.print.json] [--staff 18] [--pages N]` engraves a Mutopia edition itself (so the page has every marking the edition has) with our title block, QR code, printed code and footer stamped on. `--patch` is a list of [pattern, replacement] for lines an old edition writes in a way today's LilyPond refuses. The code is passed on the command line only. First page made: Moonlight Sonata, 1st movement (4 pages; `classical-beethoven-moonlight-1`, 69 bars, C sharp minor; edition is CC BY-SA 2.5, so the credit line must stay on the page and the page may be copied freely). Not done yet: the PDF behind the player's download button (a shelf has one PDF; wait for the classical booklet), and printing pieces that came from a scan or from MusicXML.
- `score_from_ly.py` now takes each note's spelling from the edition (run with a note listener), so "spelled by rule" below only applies to the few notes with no match.
- `tools/score_from_ly.py <piece.ly> --out <dir> --rh upper --lh lower --key Ab --slug ...` does the same from a Mutopia LilyPond file (through LilyPond's MIDI; `--tracks` lists the track names). Black keys outside the key are spelled by rule. Brahms Waltz Op. 39 No. 15: `classical-brahms-waltz-op39-15`, 44 bars, written score in `scores/`.

## 2026-12-06 · Style pass (Sunday): the Welcome Booklet builds again; scale names on its Blues page
- Picked by rule 5, then rule 7. Sunday is a booklet night, but two booklets wait at Ready for Alex, so no new booklet. No Player
  row could be worked: 3.6 is still refused its repositories (the pop kit and the electric piano are both under `sfzinstruments`),
  1.6 and 3.7 wait on other rows, and the rest are Ready for Alex or on Hold. So: the style pass, starting with the three Welcome
  Booklets that the 5 Dec pass did not render.
- Found first: `python3 tools/build_book.py <edition>` stopped in every edition with "Blues pages: 3 pages, expected 2". Cause: the
  29 Nov commit that gave the chord & scale studies their Voice-Leading Chorus (`voice_leading_chorus`, on by default in
  `gen_study.build()`); `blues_pages()` in `build_book.py` builds the booklet's Blues from the same function. Nobody built a Welcome
  Booklet between 29 Nov and tonight. Fix: `blues_pages()` passes `"voice_leading_chorus": False`. The Blues pages then match the
  28 Nov build pixel for pixel (alto, tenor, flute, 100 dpi).
- The one style fix (the rest of finding 1 of the 21 Nov list): the scale names over the Scale Choices staff. Two causes.
  (1) `gen_study` gives that score its own `\layout { #(layout-set-staff-size N) }`. In LilyPond a per-score staff size rebuilds
  the fonts from the defaults, so the booklet's `set-global-fonts` (DejaVu Sans, Poppins) was lost on that one staff: scale names in
  C059 Bold (a serif), chord symbols in Nimbus Sans, and the staff at 19 on a page of 18. `blues_pages()` now removes that line
  (and stops the build if it is not found exactly once). (2) The names were set at the Section 2 text size (11 pt): new optional
  spec key `s2_label_size` in `gen_study.build()` (default: the text size, so every study is unchanged:
  `example_blues_alto_spec.json` gives a byte-identical .ly before and after); the booklet passes 9.
- Rule for the other sections: any `layout-set-staff-size` inside a score in the booklet (`s1_staff_size`, `s3_staff_size`,
  `vl_staff_size`, the lick sections) will lose the book's fonts the same way. The booklet uses none of them today.
- New check: `python3 tools/check_welcome_blues.py` (15 seconds, writes nothing): builds only the Blues pages for alto, tenor and
  flute; fails unless each is two pages and uses only DejaVu Sans, Poppins and the music font. On main as found: 6 problems; on the
  28 Nov tools: 3 (the typefaces); tonight: clear. Run it after any change to `gen_study.py`.
- After: full builds of alto (27 pages), tenor (27) and flute (29) compared with full builds from the 28 Nov tools (70 dpi, every
  pixel): only the Blues' first page differs (page 23; flute 25).
- NOT republished. Saxophone Welcome alto and tenor are released: this page joins the list waiting for Alex's answer on
  republishing (Needs Alex). The Flute Welcome Booklet is a draft: republish it with the next change to it, or when Alex says.
- Open question for Alex (Needs Alex): should the Welcome Booklet's Blues get the Voice-Leading Chorus too? It makes a third Blues
  page, so the contents page and the fingering chart's page numbers move.
- The 21 Nov list as it stands: 1 done except the Blues' second page having no header (it is a continuation page made by
  LilyPond; a header needs a `\pageBreak` and a second `ly_header`, and room is tight in flute); 2 footers (needs Alex's word);
  3 half-empty pages 30 to 33; 4 Welcome music-page titles; 5 the cover signature; 6 done 5 Dec; 7, 8, 9 as listed on 5 Dec.

## 2026-12-07 · Style pass (Monday): the cover's welcome box fits its text and signature
- Picked by rule 5, then rule 7, as on 6 Dec: Monday is a booklet night, two booklets wait at Ready for Alex, and no Player row
  can be worked (3.6 is still refused its repositories; the others are Ready for Alex, on Hold, live, or wait on another row).
- The one fix (finding 5 of the 21 Nov list): `cover()` in `tools/build_beginner.py`. The welcome box had a fixed height (bottom
  at 92 pt) whatever its text. Beside a play-along code the text column is 150 pt narrower, so the text ran to 6 lines (Beginner),
  7 (Starter Pack) or 8 (Book 2) and the signature "Alex" was drawn on the box's edge, under it, or (Book 2) on the footer, with
  the text's last line outside the box. Every edition with a code had it, so every published PDF has it; only the cover without a
  code (4 lines) fitted. Now: the text is measured first; the box grows down to hold it and the signature with 24 pt under the
  signature (never nearer the footer than 64 pt), then up by at most 16 pt; if that is still not enough the text is set smaller
  in steps of 0.3 pt, and the build stops below 10 pt. Sizes that result: Beginner 11.8 pt (unchanged), Starter Pack and Book 2
  a little smaller. The QR block stays centred on the box.
- Checked: the cover alone rendered for 12 variants (alto, tenor, flute; with and without a code; Book 2; Starter Pack) before
  and after, and looked at side by side: the three covers without a code are identical to the pixel. Full builds before and after
  compared page by page at 70 dpi are listed in the Nightly log row for this date.
- A cover can be rendered alone in about 3 seconds: import `build_beginner` with the edition's arguments in `sys.argv`, then
  `book = Book(path); cover(book); book.c.save()`. Note: `build_beginner.py --help` is not a help screen, it starts a full build.
- NOT republished. The saxophone Beginner Booklets are released, the Starter Packs are live, and Book 2 is in the player under
  its own codes: their covers join the pages waiting for Alex's answer on republishing (Needs Alex). The flute drafts: republish
  with the next change to them, or when Alex says.
- The 21 Nov list as it stands: 1 done except the Blues' second page having no header; 2 footers (needs Alex's word); 3 half-empty
  pages 30 to 33; 4 Welcome music-page titles; 5 done tonight; 6 done 5 Dec; 7, 8, 9 as listed on 5 Dec.

## 2026-12-08 · Style pass (Tuesday): one page heading for the Welcome Booklet's music pages
- Picked by rule 3, then rule 7: Tuesday is a Player night, and no Player row can be worked (3.6, the one In progress, is still
  refused its repository, checked again tonight; 1.6 and 3.7 wait on other rows; 3.5 and 6 are live although their rows say
  Queued; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- The one fix (finding 4 of the 21 Nov list): `ly_header()` in `tools/build_book.py`, the heading of every LilyPond page. It was
  written in sizes relative to the page's staff size (`\fontsize #8`, `\vspace`), and the staff size is 16 to 22 in this book, so
  the title came out at 22 pt (flute two-octave pages), 23.6 (scales, thirds, arpeggios, patterns), 26 (Long Tones, licks) or
  30.5 (Chromatic Scale), each hard under its kicker. It is now set in points (`\abs-fontsize`, and a helper `aam-pt` that turns
  points into staff spaces for the page being built): kicker 9 pt 10 pt down, title 26 pt 42 pt down, a 60 x 2.5 pt rule 54 pt
  down, the numbers `header()` uses on the text pages. Measured at 144 dpi on every page of all three editions: the kicker, title
  and rule are on the same rows on every music page, within half a point of the text pages.
- `HDR_BOTTOM = -66`: where the intro starts under the heading. The text pages start their words at -70; -73 was tried to match
  them to the eye and cost a page (below). The header box is declared as starting 1 staff space below its top
  (`\with-dimensions ... -1`) because LilyPond keeps 1 staff space of padding above the first markup of a page.
- Two things the first version broke, both caught by the test builds and fixed before the commit: (1) the saxophone arpeggio
  pages (twelve lines, a label over each, full to the last point) put their twelfth line on a second page: 29 pages for 27. The
  lines there are separate scores, so the room between them is `score-system-spacing`, not `system-system-spacing`: its padding
  is now 0.8 (default 1) on the saxophone arpeggio page only. (2) "Two-Octave Harmonic Minor Scales" (flute) is 480 pt wide at
  26 pt and ran under the page's QR code. `ly_header()` measures the title against the QR corner (424 pt of room) and sets it
  smaller if it must (22.9 pt for that one title), stopping the build below 22 pt.
- A plain `python3 tools/build_book.py <edition>` draws no QR codes (they come from `tools/out/qr_<edition>.json`, written by
  `book_player.py` when publishing), so a collision with a QR code cannot be seen in an ordinary test build. To see one: write a
  throwaway `tools/out/qr_<edition>.json` (`{"code": "XXX-0000", "first": "x", "pages": {"<page>": "any-slug"}}`), build, delete it.
- Checked: alto (27 pages), tenor (27), flute (29) built before and after and compared page by page at 70 dpi: only the pages
  that begin with this heading differ (alto and tenor 5 to 17, 19, 21, 22, 23; flute 5 to 19, 21, 23, 24, 25); the cover, the
  text pages, the continuation pages, the Blues' second page and the fingering chart are identical to the pixel. Every changed
  page looked at. `check_welcome_blues.py`: clear.
- NOT republished. Saxophone Welcome alto and tenor are released: these pages join the list waiting for Alex's answer on
  republishing (Needs Alex). The Flute Welcome Booklet is a draft: republish it with the next change to it, or when Alex says.
- Left as it is, on purpose: "(continued)" headings on the second Four-Note Patterns pages (`cont_header()`, a smaller title to
  keep six keys on the page); the intro paragraph under the heading still follows the staff size (larger on Chromatic Scale).
- The 21 Nov list as it stands: 1 done except the Blues' second page having no header; 2 footers (needs Alex's word); 3 half-empty
  pages 30 to 33; 4 done tonight; 5 done 7 Dec; 6 done 5 Dec; 7, 8, 9 as listed on 5 Dec.

## 2026-12-09 · Style pass (Wednesday): staff paper at the end of the Finale and Rhythm gym pages
- Picked by rule 5, then rule 7: Wednesday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6 is still refused sfzinstruments/WilkinsonAudio.NakedDrums, checked again
  tonight; 1.6 and 3.7 wait on other rows; the rest are Ready for Alex, on Hold or live). No FIX lines, Ideas inbox empty, no ticks,
  no new comments.
- Main as found (it includes the CPO's Blues Etudes Vol. 4 draft 3 of 8 Dec and the player commit of 9 Dec): 407 feature checks
  clear. The release check had 49 views crash at the half screen size ("Page crashed", the machine, not the player), the first
  time with a booklet build running beside it and again alone; the 49 tunes were run again in groups: clear. `--only be4-` (24
  tunes) and `check_features.js --only etudes`: clear.
- The one fix (finding 3 of the 21 Nov list, and the Rhythm gym half of finding 9): `finale_pages()`, `scales_page()` and
  `rhythm_page()` in `tools/build_beginner.py` now call `pg.flush(filler=manuscript)`, as `build_unit()` does, so room left at
  the end of the page becomes staff paper (the filler draws only when 70 pt or more is spare, at most four staves, and never adds a page).
- Checked: alto Beginner Booklet and Book 2 alto built before and after and compared every page at 70 dpi: only the Finale (30) and
  Rhythm gym (33) differ in the Beginner Booklet, only the Rhythm gym (31) in Book 2. Tenor, flute, both Starter Packs and Book 2
  tenor built after: page counts unchanged (37, 36, 38, 37, 36, 38); pages 30 to 33 looked at in flute, tenor and the alto Starter Pack.
- NOT republished, as with the other style fixes: these pages join the list waiting for Alex's answer on republishing.
- Still open on the 21 Nov list: 1 the Blues' second page has no header; 2 and 7 footers (needs Alex's word); 8 Christmas Tunes page 4;
  9 the rest: Book 2 pages that end short mid-unit (17, 25) because the next block does not fit, and "Glossary (continued)" on page 33.

## 2026-12-10 · Style pass (Thursday): Book 2's two-page glossary fills its pages
- Picked by rule 3, then rule 7: Thursday is a Player night, and no Player row can be worked (3.6, the one In progress, still
  waits for the pop kit's repository, which is not among this run's repositories; 1.6 and 3.7 wait on other rows; 3.5 and 6 are
  live; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- Looked at first and left as it is (finding 8 of the list, Christmas Tunes page 4): the four 16-bar tunes (pages 4, 5, 7, 8) share
  one layout, four lines spread evenly at staff size 23. Setting the lines as close as a six-line page's leaves room for one
  staff of staff paper only (128 pt spare, two staves need 136), and tighter lines for the sake of two blank staves is not better
  for a beginner. Tried in `build_christmas.py`, looked at, undone. Finding 8 is closed as "not a fault".
- The one fix (the glossary part of finding 9): `glossary_page()` in `tools/build_beginner.py`. Book 2's glossary (45 entries) is
  split over two pages at the size made for the one-page glossary (7.5 pt), so each page ended more than a third empty. The
  setting is now a function, `_set(entries, f)`, and for Book 2 `f` is the largest of 1.40, 1.38 ... 1.02 at which both pages
  fit (it is 1.40 today: 10.5 pt text, 12.3 pt headings). With `f` above 1 a heading too long for its column takes two lines at
  full size, with its "Unit N" tag tied to the last word, instead of shrinking under the size of the text. Books with a
  one-page glossary run the same code with `f` = 1.0.
- Checked: Book 2 alto built before and after and compared every page at 70 dpi: only 32 and 33 differ; both looked at.
  Book 2 tenor built after: 36 pages, its 32 and 33 looked at. Beginner Booklet alto built before and after: no page differs by a
  pixel (37 pages). Flute (36) and tenor (37) built after: page counts unchanged, the flute glossary looked at. Main as found:
  407 feature checks and the release check (815 tunes, 3906 views) clear.
- NOT republished: Book 2 is in the player under its own codes; pages 32 and 33 join the list waiting for Alex's answer on
  republishing (Needs Alex).
- Still open on the 21 Nov list: 1 the Blues' second page has no header; 2 and 7 footers (needs Alex's word); 9 the rest: Book 2
  pages 17 and 25 end short mid-unit because the next block does not fit.

## 2026-12-11 · Style pass (Friday): the Blues' second page has a heading
- Picked by rule 5, then rule 7: Friday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6, the one In progress, was refused sfzinstruments/WilkinsonAudio.NakedDrums
  again tonight: a scheduled run cannot add repositories; 1.6 and 3.7 wait on other rows; the rest are Ready for Alex, on Hold or
  live). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- The one fix (the last open part of finding 1 of the 21 Nov list): `blues_pages()` in `tools/build_book.py`. The Blues' second page
  (Scale Chorus, Sample Solo) began with no page heading. `gen_study` already breaks the page there with one `\pageBreak`;
  `blues_pages()` now puts `cont_header("Part 7 · Jazz", "Blues in <key>")` after it, the same heading the second Four-Note
  Patterns pages have ("... (continued)"), and stops the build if the study does not have exactly one page break.
- `tools/check_welcome_blues.py` has a third test: page 2 of the Blues must begin with "Blues in D (continued)" (G tenor, F flute).
  Proved on the generator as found (three problems), clear on the new one.
- Checked: alto (27 pages), tenor (27), flute (29) built before and after and compared page by page at 70 dpi: only the Blues'
  second page differs (alto and tenor 24, flute 26); all three looked at: the heading, both sections and the practice tip fit,
  nothing touches. That page carries no QR code (the code sits on the exercise's first page), and the heading ends 240 pt short
  of the QR corner in any case.
- Main as found (it includes the three session commits of 10 Dec: mixed triplets, the F Blues changes, scanner v6): 416 feature
  checks clear. The release check (815 tunes) had one phone page crash and take the 87 views after it with it ("Page crashed",
  the machine, with nothing running beside it); those 138 tunes were run again in four groups: clear.
- NOT republished, as with the other style fixes: Saxophone Welcome alto and tenor are released, so page 24 joins the list waiting
  for Alex's answer on republishing (Needs Alex). The Flute Welcome Booklet is a draft: republish it with the next change to it.
- Still open on the 21 Nov list: 2 and 7 footers (needs Alex's word); 9 the rest: Book 2 pages 17 and 25 end short mid-unit
  because the next block does not fit. Finding 1 is closed.

## 2026-12-12 · Saturday style pass: staff paper on Book 2's short pages inside a unit
- Picked by rule 3 (Saturday). No FIX lines, Ideas inbox empty, no ticks, no new comments. Main as found (last night's commit,
  nothing since): 416 feature checks clear. The release check (815 tunes) ran beside the booklet builds and had phone pages crash
  ("Page crashed", the machine): 115 tunes did not open; they were run again alone in five groups: clear.
- The one fix (the rest of finding 9 of the 21 Nov list): `Page.flush()` in `tools/build_beginner.py`. Staff paper was drawn only
  on the last page of a section. A page inside a unit that ends short because the next tune does not fit stayed empty: Book 2
  pages 11, 14, 17, 20, 23 and 26 were 76 to 82% full. `flush()` now works out `left`, the room still empty under the last block
  after the usual spreading (8 pt a gap at most), and calls the filler on any page where `left` is 70 pt or more. On a last page
  `left` is what `spare` was, so nothing changes there. The filler itself is unchanged (at most four staves, never a new page).
- Checked: every edition the generator makes was built before and after and compared page by page at 70 dpi. Book 2 alto and
  tenor (36 pages each): only 11, 14, 17, 20, 23 and 26 differ; all twelve looked at: one staff on 11, 14, 17, 20, two on 23 and
  26, nothing touches the last tune or the footer. Beginner Booklet alto (37), tenor (37), flute (36) and the alto Starter Pack
  (38): no page differs by a pixel (their shortest page inside a unit is 86% full, which leaves under 70 pt after spreading).
  Tenor and flute Starter Packs built after (38 and 37 pages): they are the same pages plus the invitation.
- Page 25 of Book 2 (87% full) is left as it is: after spreading, less than 70 pt remain, too little for the label and a staff.
- NOT republished: Book 2 is in the player under its own codes; these six pages join 31, 32 and 33 in waiting for Alex's answer
  on republishing (Needs Alex).
- The 21 Nov list as it stands: only 2 and 7 are open (the footers: they need Alex's word on the edition line). Finding 9 is closed.

## 2026-12-13 · Style pass (Sunday): Graded Repertoire's page heading has the series' measurements
- Picked by rule 5, then rule 7: Sunday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6, the one In progress, still waits for the pop kit's repository, which is
  not among this run's repositories; 1.6 and 3.7 wait on other rows; the rest are Ready for Alex, on Hold or live). No FIX lines,
  Ideas inbox empty, no ticks, no new comments.
- The 21 Nov list has only the footers left (they need Alex's word), so a book the recent passes had not rebuilt was rendered and
  looked at page by page: Graded Repertoire Level 1 (20 pages, `tools/make_repertoire_pdf.py`, dummy code).
- The one fix: `heading()` in `tools/make_repertoire_pdf.py`, the heading of the text pages (2 How this book works, 3 What's
  inside, 20 Sources). It was a near copy of `header()` in `tools/build_book.py`: title 27 pt at 44 pt under the margin (26 at
  42 in the other books), rule at 57 (54), text from 82 (70). It now has `header()`'s numbers, and a note says to keep the two in
  step (it cannot simply import `build_book`, which reads the saxophone edition from the command line when loaded). The colour of
  the kicker and the rule stays the strand's. The contents list starts 12 pt under the heading's text line instead of 6, so the
  first title keeps clear of the rule.
- Checked: built before and after and compared page by page at 70 dpi: only 2, 3 and 20 differ; all three looked at (nothing
  touches, the QR code on page 2 is where it was). All 20 pages of the book looked at.
- NOT republished: Graded Repertoire Level 1 is in the player under its own code; pages 2, 3 and 20 join the list waiting for
  Alex's answer on republishing (Needs Alex).
- Seen in the same book and left (one fix a night):
  1. The footer (finding 2 of the 21 Nov list, needs Alex's word): series, level and strand in muted grey, page number in slate
     at y 27; the other books have "Alex Attard Music" in slate and the number in amber at y 28.
  2. Second pages of the four two-page pieces (11, 13, 17, 19) begin with a 9 pt grey line "7 · Minuet in G ... (continued)" set
     above the top margin, where the Welcome Booklet's continuation pages have the kicker and a bold "... (continued)" title.
     The music is engraved from the top margin down, so a real heading needs room made in the engraving of the second page.
- Main as found (it includes two session commits of 12 Dec: own tunes moving to the browser's large store, and the Moonlight
  Sonata's 2nd movement on the Score reader shelf): 420 feature checks clear. The release check (816 tunes) ran while the book
  was being built beside it and the machine ran short of memory ("Page crashed"): 185 tunes did not open at the wide size (Book
  2, the saxophone Welcome tunes, the Pas de deux, Winter Wonderland). They were run again alone in five groups: clear.

## 2026-12-14 · Style pass (Monday): Graded Repertoire's second pages begin with a heading
- Picked by rule 5, then rule 7: Monday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6, the one In progress, was refused sfzinstruments/WilkinsonAudio.NakedDrums
  again tonight; 1.6 and 3.7 wait on other rows; the rest are Ready for Alex, on Hold or live). No FIX lines, Ideas inbox empty,
  no ticks, no new comments.
- The one fix (item 2 of the list left on 13 Dec): the second page of a two-page piece in `tools/make_repertoire_pdf.py`. It began
  with a 9 pt grey line set above the top margin. Now `engrave()` gives LilyPond a page header that is empty space on every page
  but the first (`oddHeaderMarkup`, `CONT` = 40 pt), so the music of the second page starts 40 pt lower, and `cont_heading()` draws
  in that room what `cont_header()` in `tools/build_book.py` gives the Welcome Booklet's continuation pages: the small spaced
  line in the strand's colour ("PIECE 7") and the title in bold slate, 17 pt, "... (continued)" (set smaller, down to 12 pt, if a
  title is wider than the page).
- Checked: Level 1 built before and after (20 pages both) and compared page by page at 70 dpi. Pages 11, 13, 17 and 19 (the
  second pages of pieces 7, 8, 11 and 12) differ, and page 16: LilyPond now shares piece 11's ten lines five and five instead of
  four and six, so its page turn is at bar 21, not 17. Same staff size, still four bars a line. All five pages looked at:
  nothing touches, the heading is clear of the first bar number. One-page pieces: no page differs by a pixel.
- NOT republished: Graded Repertoire Level 1 is in the player under its own code; pages 11, 13, 16, 17 and 19 join the list
  waiting for Alex's answer on republishing (Needs Alex).
- Still open in this book: the footer (finding 2 of the 21 Nov list, needs Alex's word).

## 2026-12-15 · Style pass (Tuesday): room under the contents list in Christmas Tunes for Flute
- Picked by rule 3, then rule 7: Tuesday is a Player night, and no Player row can be worked (3.6, the one In progress, was refused
  sfzinstruments/WilkinsonAudio.NakedDrums again tonight: a scheduled run cannot add repositories; 1.6 and 3.7 wait on other rows;
  3.5 and 6 are live; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- Christmas Tunes for Flute (11 pages, `tools/build_christmas.py`, no code) was rendered and every page looked at: the book the
  recent passes had only looked at for page 4.
- The one fix: `inside_page()`. The heading "How to learn a tune" was drawn a fixed 14 pt under the last contents row, so it sat
  against "G major · 8 notes ..." of O Come, All Ye Faithful, while the page ended with the box 29 px (70 dpi) above the footer rule
  against 15 on every tune page. The steps and the box are now measured first (the box on a scratch canvas with `B.tip_box`, the
  same call that draws it), and the room left above 16 pt over the footer rule (y 40) goes 65% above the heading (at most 26 pt
  more) and the rest above the box (at most 14 more). Today: heading 24 pt under the row, the box ends where the tune pages' boxes do.
- Checked: built before and after and compared page by page at 70 dpi: only page 2 differs; looked at: nothing touches, the box
  ends 17 px over the rule (tune pages 15). The other ten pages looked at before: the four 16-bar carols spread thin (closed 10
  Dec as not a fault); the footer is the book's own (finding 2 of the 21 Nov list, needs Alex's word).
- NOT republished: Christmas Tunes for Flute is in the player under its own code; page 2 joins the list waiting for Alex's answer
  on republishing (Needs Alex).
- Main as found (it includes the session commit of 14 Dec, the note fixer's sharp, flat and natural buttons): 503 feature checks
  clear. The release check (816 tunes) ran alone and the machine still ran short of memory ("Page crashed"): 180 tunes did not
  open at the phone size (Book 2 alto and tenor, the saxophone Welcome tunes, the Pas de deux, Winter Wonderland). They were run
  again alone in five groups: clear.

## 2026-12-16 · Style pass (Wednesday): the audition practice booklet lays out its pages like the other books
- Picked by rule 5, then rule 7: Wednesday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet,
  Flute Welcome Booklet), and no Player row can be worked (3.6, the one In progress, still waits for the pop kit's repository;
  1.6 and 3.7 wait on other rows; the rest are Ready for Alex, on Hold or live). No FIX lines, Ideas inbox empty, no ticks, no
  new comments.
- A book no style pass had rendered: Alto sax audition piece 1, practice exercises (4 pages, `tools/build_audition.py`). Every
  page looked at, with and without a dummy code (QR codes drawn).
- The one fix: `main()` drew each exercise as soon as it fitted and started a new page when the next did not, so the room left
  on a page all fell under its last exercise. Pages are now planned first and drawn after, as `Page.flush()` in
  `tools/build_beginner.py` does: on a page that is not the last, the exercises are spread by the room left (8 pt a gap at most),
  and room of 70 pt or more under the last block (or under the session box on the last page) goes to `BB.manuscript()` with the
  same offsets as the Beginner Booklet, so the house staff paper draws when at least one staff fits (about 82 pt). `FOOT` = 52
  is the line nothing but the footer goes below (it was a bare 52 in two places).
- Measured room left under the last block: page 1 13 pt, 2 47, 3 67, 4 67 (after the session box). So no staff paper on today's
  pages; the filler was drawn once on a scratch canvas from this module (two staves, label, clear of the footer) to prove the
  branch. Each exercise block keeps its own 20 pt bottom padding; that, plus the 12 pt between `FOOT` and the footer rule, is why
  a page can look emptier than its measured room.
- Checked: built before and after and compared page by page at 70 dpi: pages 1, 2 and 3 differ (spacing only), page 4 is the
  same to the pixel. Pages 1 to 3 looked at with QR codes on: nothing touches, every QR code sits beside its own heading, the
  page turns are where they were (exercises 1-2, 3-5, 6-7, 8-9 and the session box).
- NOT republished: the booklet is in the player under its own code; pages 1 to 3 join the list waiting for Alex's answer on
  republishing (Needs Alex).
- Seen in the same book and left (one fix a night): the footer carries the book title and edition line in the middle (finding 2
  of the 21 Nov list: needs Alex's word); the title block is the book's own (25 pt title, amber subtitle and short amber rule),
  not `header()` from `tools/build_book.py`.
- Main as found (it includes the v1.9 release commit and the 15 Dec scanner and note-fixer commits): 504 feature checks clear.
  The full release check crashed from lack of memory (the browser was killed; no result). Run again alone in 21 groups with
  `--only` (counts add up to all 816 tunes): clear. The demo-card walk, which runs only in a full run, was not run tonight
  (no demo file changed since it last passed). New lesson in BUILDER.md: run the release check in groups.

## 2026-12-17 · Style pass (Thursday): the audition practice booklet opens with the series' page heading
- Picked by rule 3, then rule 7: Thursday is a Player night, and no Player row can be worked (3.6, the one In progress, still
  waits for the pop kit's repository: this run's GitHub access is this repository only; 1.6 and 3.7 wait on other rows; 3.5 and
  6 are live; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- The one fix (seen and left on 16 Dec): the title block on page 1 of `tools/build_audition.py`. It was drawn in `main()` as a
  look-alike: title 25 pt on top, "Practice exercises" in amber 13 pt under it, a rule 2 pt thick and 46 long. It is now
  `B.header(c, "Practice exercises", "Alto sax audition piece 1")` from `tools/build_book.py`, the heading of the text pages of
  the Welcome and Beginner Booklets: the kicker in spaced amber capitals, the title at 26 pt, the rule 2.5 pt and 60 long, text
  from 70 pt under the margin.
- The heading is 8 pt taller, and page 1 with the code line in the introduction (five lines; the edition students have) had
  7.1 pt to spare: the first try made a fifth page. The gap between the introduction and exercise 1 is now 14 pt, not 18, so
  page 1 is 4 pt fuller (3.1 pt to spare with the code line, 16.7 without). A plain build has no code line and would not have
  shown the fifth page: build this booklet with a dummy `--code` after any change to page 1 (the 8 Dec lesson again).
- Checked: built before and after, with and without a dummy code, and compared page by page at 70 dpi: only page 1 differs in
  both; pages 2 to 4 are the same to the pixel. Page 1 looked at in both builds at 110 dpi: nothing touches, the QR codes sit
  beside their headings, exercises 1 and 2 are still on page 1.
- NOT republished: the booklet is in the player under its own code; page 1 was already on the list waiting for Alex's answer on
  republishing (Needs Alex).
- Still open in this book: the footer carries the book title and edition line in the middle (finding 2 of the 21 Nov list:
  needs Alex's word).
- Main as found (it includes the 16 Dec session commit, My tunes: remove your own tunes, which last night's run did not cover):
  507 feature checks clear (27 minutes). The release check was run alone in 23 groups with `--only` (counts add up to all 816
  tunes): clear. The demo-card walk, full-run only, was not run (no demo file changed since it last passed).

## 2026-12-18 · Style pass (Friday): US spelling in every printed book, and a check for it
- Picked by rule 5, then rule 7: Friday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6, the one In progress, still waits for the pop kit's repository: this run's
  GitHub access is this repository only; 1.6 and 3.7 wait on other rows; 3.5 and 6 are live; the rest are Ready for Alex or on
  Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- A product no style pass had rendered: the chord & scale study (`tools/gen_study.py`, the committed example
  `tools/example_blues_alto_spec.json`, six pages, built in a scratch folder). Every page looked at. Its heading "How to practise a
  lick" is British; the books and the player are written in US spelling (BUILDER.md, "A player job"; the theory books: US terms
  only). So all ten books were built and their words read out of the PDFs (`pdftotext`): Welcome alto, tenor and flute, Beginner
  alto and flute, Book 2 alto, Christmas Tunes, the audition booklet, Graded Repertoire Level 1, Theory Prep.
- The one fix, at the sources. Four British spellings a student reads:
  1. `gen_study.py`, Section 2: "grey notes pass between them" is now "gray notes". It is in every study and, through
     `blues_pages()` in `build_book.py`, on the Welcome Booklet's Blues page (23 alto and tenor, 25 flute).
  2. `gen_study.py`, the heading over `licks_practice`: "How to practice a lick".
  3. `repertoire/books/level-1-baroque-classical.json`, the tip of `musette-in-d-anh126`: "Practice the left-hand jumps" (page 15).
     The tips are printed only; no tune in `tunes/` holds them.
  4. `tools/example_blues_alto_spec.json`, `lick_chorus_note`: "Each bar is labeled."
  Code comments and LilyPond's own colour name (`#grey`) are not student text and stay.
- New tool: `python3 tools/check_us_spelling.py <pdf> [...]` reads built PDFs page by page and lists British spellings (-our,
  -ise/-yse, -lled, practise, grey, centre, metre, crotchet, quaver ...), with the page and the words around each; it ends with
  `US SPELLING: clear` or the count, and exits 1 on a find. It reads the PDF, not the code, so text from data files is covered.
  Tune titles are skipped through `TITLES` ("Speed the Plough"). Proved on the builds as found (7 finds: the four above, "grey"
  three times), clear on all ten books and the example study after. BUILDER.md, Checks, now names it.
- Checked: Welcome alto (27 pages), tenor (27), flute (29) and Graded Repertoire Level 1 (20) built before and after and compared
  page by page at 70 dpi: only the Blues page (23, 23, 25) and page 15 differ; all four looked at: one word each, no line breaks
  differently, nothing moves. The example study: six pages before and after. `check_welcome_blues.py`: clear.
- NOT republished: the Saxophone Welcome Booklets and Graded Repertoire Level 1 are in the player under their own codes; Welcome
  page 23 and Graded Repertoire page 15 join the list waiting for Alex's answer on republishing (Needs Alex). The Flute Welcome
  Booklet is a draft: republish it with the next change to it.
- Seen and left (one job a night):
  1. The player's Learn-mode key says "Tap a coloured note to see what happened." (`player/aam-player.html`, the test copy and
     live). A Player-night fix with its check in `tools/check_features.js`; `check_us_spelling.py` reads PDFs only.
  2. The chord & scale study is LilyPond's own page: its serif type, no house heading or footer, and with the sizes in the
     committed example the three lines of Sections 4 and 7 are spread down a whole page. That look is the lead-sheet product's
     (built with Alex in sessions); it is not changed here.
- Lesson (BUILDER.md): `fit_study.py` writes its sizes back into the spec it is given; it changed the committed example tonight
  and was undone before anything else. Build a study from a copy of the spec.
- Main as found (it includes the v1.10 release of 17 Dec and the scan service v21 commit, which last night's run did not cover):
  507 feature checks clear (27 minutes). The release check was run alone in 23 groups with `--only` (counts add up to all 816
  tunes): clear. The demo-card walk, full-run only, was not run (no demo file changed since it last passed).

## 2026-12-19 · Saturday style pass: Graded Repertoire's contents list looks like the series' contents list
- Picked by rule 3 (Saturday). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- Every book was built from its generator, one at a time (12 builds: Welcome alto, tenor, flute; Beginner alto, tenor, flute;
  Book 2 alto, tenor; Christmas Tunes; the audition booklet; Theory Prep; Graded Repertoire Level 1 with a dummy code). The Flute
  Welcome (29 pages), Flute Beginner (36), Christmas Tunes (11) and Graded Repertoire Level 1 (20) were looked at page by page.
- The one fix: `contents()` in `tools/make_repertoire_pdf.py` (page 3, "What's inside"). The list was the book's own: a bare
  number in the strand's color, the title in medium weight, a thin leader, the page number in slate. It is now the list of
  `contents_page()` in `tools/build_book.py` and `inside_page()` in `tools/build_christmas.py`: a rounded 24 pt badge in the
  strand's color with the number in white, the title in bold, the muted line under it in DejaVu, the 1.1 pt dotted leader, and
  the page number in the strand's color. Same words, same twelve rows at the same height; nothing else on the page moves.
- Checked: Level 1 built before and after (20 pages both) and compared page by page at 70 dpi: only page 3 differs. Page 3
  looked at at 110 dpi: nothing touches, the flat in "E♭" draws in both lines of row 12. `check_us_spelling.py`: clear.
- NOT republished: Graded Repertoire Level 1 is in the player under its own code; page 3 was already on the list waiting for
  Alex's answer on republishing (Needs Alex).
- Seen and left (one fix a night):
  1. Page headings are in title case in the Welcome Booklets and Christmas Tunes ("What's Inside", "How to Use This Book") and
     in sentence case in the Beginner Booklets, Book 2 and Graded Repertoire ("How this book works", "What's inside"). Which
     one is the house style is Alex's word; nothing changed.
  2. Still open from 18 Dec: the player's Learn-mode key says "Tap a coloured note" (a Player-night fix).
- Main as found (it includes three session commits of 18 and 19 Dec that last night's run did not cover: choosing lines, choosing
  measures and note letters in the test player): 507 feature checks clear (27 minutes). The release check was run alone in 23
  groups with `--only` (counts add up to all 816 tunes): clear. The sessions' own checks, `check_letters.js` (27) and
  `check_lines.js` (57): clear. The demo-card walk, full-run only, was not run (no demo file changed since it last passed).

## 2026-12-20 · Style pass (Sunday): US spelling in the player, and a check for it
- Picked by rule 5, then rule 7: Sunday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6 still waits for the pop kit's repository; 1.6 and 3.7 wait on other rows;
  the rest are Ready for Alex, Hold, or live). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- The one fix, left open since 18 Dec: two British spellings a student reads in the test player (`player/aam-player.html`):
  1. the key under Play it through: "Tap a colored note to see what happened." (was "coloured");
  2. the key under a chord & scale study's improvising line (`marks` with `g`): "Passing tones in gray" (was "grey").
  Code comments and names in the code (`x.licence` in the sounds credit data, `staves` in MusicXML) are not student text and stay.
- New check group `spelling` in `tools/check_features.js` (no browser, under a second): it blanks comments by part (HTML comments
  in the markup, `/* */` in `<style>`, `/* */` and `//` in `<script>`; a plain whole-file `/* */` strip would eat the markup from
  `accept="image/*"` on), skips a match after `.` or before `:` (a name in the code), and runs the word list of
  `check_us_spelling.py`. Proved on the player as found (fails at the two words) and on the live copy (fails the same); clear
  after the fix. `player/demo.html`, `demo-loader.html` and `loader.html` read clear with the same scan.
- The live player keeps the two words until the next release.

## 2026-12-22 · Style pass (Tuesday): Book 2's glossary files "Étude" under E
- Picked by rule 3, then rule 7: Tuesday is a Player night, and no Player row can be worked (3.6, the one In progress, still waits
  for the pop kit's repository: this run's GitHub access is this repository only; 1.6 and 3.7 wait on other rows; 3.5 and 6 are
  live; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new comments.
- Every book was built from its generator, one at a time (12 builds: Welcome alto, tenor, flute; Beginner alto, tenor, flute;
  Book 2 alto, tenor; Christmas Tunes; the audition booklet; Theory Prep; Graded Repertoire Level 1 with a dummy code). Theory Prep
  (18 pages) and Book 2 alto (36) were looked at page by page. `check_us_spelling.py` on all twelve: clear.
- The one fix: the order of the glossary in `glossary_page()` in `tools/build_beginner.py`. The entries were sorted by their
  lower-case letters as the computer stores them, which puts an accented letter after z: in Saxophone Book 2 "Étude" (Unit 1)
  was the last entry of the glossary, after "Two B♭ fingerings" on page 33. A new helper, `_az()`, reads an accented letter as
  its plain letter for the order only, so "Étude" stands between "Enharmonic pairs" and "Fast fingers" on page 32. The printed
  word keeps its accent. With one more entry on page 32 and one fewer on 33 the two pages are set at the size both allow.
  The Beginner Booklets' glossaries have no accented entry and run the same code unchanged.
- Checked: Book 2 alto and tenor built before and after (36 pages each) and compared page by page at 70 dpi: only 32 and 33
  differ; both looked at in both editions at 110 dpi: the order is right, no heading is cut, nothing runs into the footer.
  Beginner alto (37), tenor (37) and flute (36) built before and after: no page differs by a pixel. `check_us_spelling.py`: clear.
- NOT republished: Book 2 is in the player under its own codes; pages 32 and 33 were already on the list waiting for Alex's
  answer on republishing (Needs Alex).
- Seen and left (one fix a night): Theory Prep's units end with a strip of empty paper above the CHECK box on pages 4, 6, 8,
  10, 14 and 16, and above "I finished Prep" on page 18 (the filler stops when one more "More practice" row does not fit).
  Each strip is under a row high, and the book's look is Alex's own, so it was not changed. Still open: page headings in
  title case or sentence case, and the footers (both need Alex's word).
- Main as found (it includes the session commits of 20 to 22 Dec: sight-reading levels and accounts, accounts in the test player,
  and Blues Études Vol. 5 from the CPO, none covered by the last nightly run): 524 feature checks clear (28 minutes; the `etudes`
  group is in them). The release check was run alone in 26 groups with `--only` (`be5-` first; counts add up to all 842 tunes):
  clear. The demo-card walk, full-run only, was not run (no demo file changed since it last passed). Main moved during the night
  (a session's release commit, files in `release/` only: not covered by these checks); rebased, guard again, pushed.


## 2026-12-23 · Theory cards: five topics (TEST COPY, not released)
- `theory/cards.html`: instrument -> topic (Notes, Rhythms, Keys, Classical theory, Jazz theory) -> decks -> cards. Alex's names and order.
- New decks live in `DECK` (each has a topic, a line per level, a one-line tip, `pool(level)` and `card(one, level)`). Pitches are on the line
  of fifths, so spellings come out right. A scale that also fits a chord is never offered as a wrong answer (`fits`).
- Jazz keys start with the ones the instrument reads (concert C F Bb Eb, written). Sounds are at the instrument's real pitch.
- The blues is I I I I IV IV I I V IV I I; Expert is the jazz blues with a minor 2-5 in measure 8. Minor 2-5-1s are m7b5, 7b9, m6.
- Theory corrections wait for a tap and stop the clock. `Hear it, pick it` is ten rhythms, no clock (round "ear" in the scores).
- Next level offered at 15 right a minute for quick decks, 12 for theory decks (90% right), or 18 of 20 (9 of 10 by ear).
- Checks: `check_features.js --only cards` (48), and `tools/dump_theory.js` + `tools/verify_theory.py`: every card against music21.

## 2026-12-23 · Theory level and placement test (TEST COPY, not released)
- `LADDER` in `theory/cards.html`: 20 theory levels made of the decks at their four levels, each deck level used once, easy to hard, for every
  instrument (kept per instrument in `mem.th`, cleared decks in `mem.clr`). A strong round clears a deck; all but one of a level's decks
  (at least two) moves the level up. Practice and later tests never take it down.
- Placement test (Alex's rule: starts very easy, gets harder, three misses in a row end it): one question a level, four answers, "I don't know
  yet" counts as a miss. `placeFrom` places from all the answers, not from the stopping point (see `tools/sim_theory_test.py`).
- Home: a level card with "Play: <next deck>" and "What's in Level N". A round opened there offers the next deck.
- Checks: `check_features.js --only cards` (placement for four made-up students, level up, never down, Back button).

## 2026-12-22 · Theory cards RELEASED (Alex: "looks good ship it")
- `release/cards.html` = the five topics, the placement test and the Theory Level. Released alone with the new `tools/release_cards.py`, because the
  player, sight-reading and account copies had no changes. `tools/release.py` still sends the cards out with every full release.
- Undo: `git checkout da5407a -- release/cards.html`, guard `--release`, commit, push.

## 2026-12-22 · Placement test clock, and Ear training (TEST COPY, not released)
- Placement test: 20 seconds a question, 30 for the slow ones (`SLOW`) and for ear training. Running out is a miss; the clock stops while the page is hidden.
- Ear training: `/theory/?beta&ear` (flag `EARS` in `theory/cards.html`): 13 decks (`EDECK`) in five topics, 15 ear levels, its own scores
  (localStorage `aam-ear`, NOT saved to accounts yet). Cards play by themselves; after a miss every answer can be tapped and heard.
- Checks: `tools/check_ear.js` works out each answer from the notes the card would play; `check_features.js --only cards` covers the screens.
- **Before it ships:** a page and menu entry of its own (/ear), remove "Test version" from the footer, save to the account (data name "ear"),
  add `aam-ear` to the sign-out wipe (`acctWipe` in sight/sight.html and account/header.js) and "ear" to the practice minutes.
  Until then `EARS` is on only while CARDS_VERSION says "test copy", so releasing the cards does not release it.
- 22 Dec, found by Alex: the "Hear it" / "Hear it again" button was drawn but never connected, in the test copy AND in the released theory cards
  (5f436be). Fixed in the test copy; `check_features.js --only cards` now taps it on every deck that shows it and counts the sounds.
  The live page got the same two lines the same day (Alex: "lets ship it"), without the test clock or ear training.

## 2026-12-22 · Ear training gets its own page (TEST COPY; Alex agreed: own page, menu entry, a link from Theory)
- `ear/loader.html` (sets `AAM_APP = "ear"`, then loads the cards app) for a page at /ear-training/; layout `site/ear-training.json`. A draft's preview
  and ?beta load the test copy; without a released ear trainer the page says "coming soon". `/theory/?beta&ear` still works.
- Theory's topic list ends with "Train your ear", ear training's with "Know the theory". Menu: "Ear training" after Theory (five apps).
- Accounts: scores in users/<uid>/data/ear, minutes as "ear"; cleared on sign-out, with the account deleted too. Signing out now also keeps
  cleared decks and levels (`clr`, `th`) when joining the device's scores to the account's.
- **Ship order (matters):** 1. publish `tools/firestore.rules` in the Firebase console. 2. release sight/account/header and cards. 3. publish the page.
  If the header goes first, every practice day that holds "ear" minutes is refused whole.
- WordPress draft made 22 Dec: page 3963 (/ear-training/, status Draft, open to Google once published, unlike /theory/). Preview: /?page_id=3963&preview=true

## 2026-12-22 · Ear training RELEASED (Alex: "yeah it feels good for now lets ship it")
- Order used: Firestore rules published (1:51 pm Pacific; only 'ear' added in two places), page 3963 published, then cards, sight, account and header pushed.
- `player/` was not released: it has no changes. Undo: check out release/{cards,sight,account}.html and account-header.js from 27d911b, guard `--release`,
  push, and set page 3963 back to Draft. The rules can stay (they only allow more names in a student's own records).

## 2026-12-23 · Style pass (Wednesday): the Welcome Booklet's "How to practice it" list is evenly spaced
- Picked by rule 5, then rule 7: Wednesday is a booklet night, but two booklets wait at Ready for Alex (Flute Beginner Booklet, Flute
  Welcome Booklet), and no Player row can be worked (3.6, the one In progress, still waits for the pop kit's repository; 1.6 and 3.7
  wait on other rows; 3.5 and 6 are live; the rest are Ready for Alex or on Hold). No FIX lines, Ideas inbox empty, no ticks, no new
  comments.
- Every book was built from its generator, one at a time (12 builds: Welcome alto, tenor, flute; Beginner alto, tenor, flute;
  Book 2 alto, tenor; Christmas Tunes; the audition booklet; Theory Prep; Graded Repertoire Level 1 with a dummy code). Every build
  was read by a throwaway script (pdfplumber: the font, size and color of every word, and the words in the bottom 45 pt of each
  page). The Saxophone Welcome Booklet, alto (27 pages), was looked at page by page.
- The one fix: `chromatic_tips()` in `tools/build_book.py` (page 6, the list under the Chromatic Scale; LilyPond markup, the only
  bullet list in the series that LilyPond sets). It was a `\column` of `\line`s with a `\vspace` between: LilyPond gives a short
  line at least a full line's height, so a one-line tip had more room under it than a two-line tip, and the gaps were uneven
  (tight after tips 1, 3 and 4, wide after tip 2). The tips also wrapped at 82 staff spaces, short of the right margin the
  paragraph above runs to. Now each tip carries two invisible struts (2.4 above the bullet's baseline, 1.3 below the last word,
  glued to it with `\concat` so it cannot wrap alone) and the list stacks the tips with `baseline-skip` 0; lines inside a tip keep
  3. The wrap is 89. Same words, same amber bullets, same heading. The list is one line shorter (the last tip fits on one line).
- Checked: alto (27 pages), tenor (27) and flute (29) built before and after and compared page by page at 70 dpi: only page 6
  differs in each. Page 6 looked at at 100 dpi in alto and flute (tenor's page 6 is alto's to the pixel): the gaps are equal,
  nothing reaches the footer. Flute built once more with a throwaway `tools/out/qr_flute.json` for page 6: the QR code and the
  list are clear of each other. `check_us_spelling.py` on the three: clear. `check_welcome_blues.py`: clear.
- NOT republished: the Saxophone Welcome Booklets are in the player under their own codes; page 6 joins the list waiting for
  Alex's answer on republishing (Needs Alex). The Flute Welcome Booklet is a draft: republish it with the next change to it, or
  when Alex says.
- Seen and left (one fix a night):
  1. The dots of every ReportLab bullet list are drawn in Helvetica (ReportLab's default bullet font), not DejaVu Sans: Welcome
     pages 3, 4 and 25 (flute 27), Beginner and Book 2 pages 3, 4 and the chart's "How to read" box, Christmas Tunes page 2. A dot
     looks the same in both, so nothing a student sees is wrong; `bulletFontName="DJ"` on the `bullet` styles would make the
     files brand-only. A Saturday job.
  2. The Chromatic Scale list has amber dots; the ReportLab lists have slate dots.
  3. Graded Repertoire's tempo marks and bar numbers are in LilyPond's own serif (C059), the Welcome Blues pages too (known).
  Still open: page headings in title case or sentence case, and the footers (both need Alex's word).
- Main as found (it includes the session commits of 22 and 23 Dec: the player's new header, play bar and Practice settings, the
  theory cards in five topics, the placement test, ear training, and the account fixes, none covered by the last nightly run):
  635 feature checks clear (32 minutes). The release check was run alone in 26 groups with `--only` (`be5-` first; counts add up
  to all 842 tunes): clear. The demo-card walk, full-run only, was not run (no demo file changed since it last passed). Main moved during the night
  (five session commits: the free account opens the scanner, account deletion, wide chord names on small phones in the test
  player, and a release of the account, cards and sight files): not covered by these checks; rebased, guard again, pushed.

## 2026-12-23 · Release v1.12 is live; the Welcome Booklet's scales are in the test copy
- LIVE (commit "Release v1.12"): chord names fit small phones, the scan window offers the free account, deleting an account also deletes its
  planners once scan service v25 is built (until then a 404 from the old service is skipped and the account is still deleted).
- WAITS FOR ALEX'S COMPUTER (browser pane was offline): Cloud Build of v25 (`tools/scan_gate.py` first), page 3833 takes the layout of draft 3972
  (take out `&beta` and `&player=test` from its links), links from the six blog posts, sign-in attempt limit and plugin updates.
- TEST COPY (`?player=test`): exercises with `keys` show the key's name, 12 keys to tap, "Stay in this key" / "All 12 keys" and the other keys
  underneath (`kstrip`, `kmore`, `keysFit`); practice time is filed as `<slug>--<key>` (`practiceName`); My account and `send_planner.py --usage`
  print names with keys. Checks: `check_features.js --only scales`. Not released: waits for Alex's OK, then the full release (about an hour).
- PROPOSED, not built: a Practice button on each homework line, so a scan's minutes count for that line whatever the student names it.

## 2026-12-23 · Protections live on the site, the accounts and the scan service
- Scan service v27 (built from main): limits on every route, counted per caller (`caller()`, `over()`), a daily limit of emails to one address, giant
  pictures refused, the old emailed scanner link closed (`AAM_EMAIL_PASS=1` brings it back). Checks: `check_planner_api.py` (37), scan gate 47 of 47.
- `tools/firestore.rules` published 23 Dec (size limits); tested with a real account: saving works, junk and other people's records are refused.
- Accounts: 8 characters or more enforced by Firebase too; the form refuses easy passwords (`weakPass`) and has a hidden box for robots (`acct-web`).
- WordPress: WPCode snippet 3973 = `site/aam-protect.php` (switch off to undo); sign-in limit in the Advanced Google reCAPTCHA plugin (5 tries in
  15 minutes, then 60 minutes out); WPCode Lite 2.4.3 and Astra 4.14.5.
- Page 3833 (scanner) now uses the free account; draft 3972 holds its old layout as a backup. The six blog posts link to lessons and the free tools.
- `AAM_TEACHER_HASH` is supported but not set: see the project doc "Website security".


## 2026-12-24 · Style pass (Thursday): the dots of the bullet lists are in the body font
- Picked by rule 3, then rule 7: Thursday is a Player night, and no Player row can be worked (3.6, the one In progress, still waits
  for the pop kit's repository; 1.6 and 3.7 wait on other rows; 3.5 and 6 are live; the rest are Ready for Alex or on Hold). No FIX
  lines, Ideas inbox empty, no ticks, no new comments. The fix taken is finding 1 left open on 23 Dec.
- The one fix: the `bullet` style in `tools/build_book.py` now has `bulletFontName="DJ"`. ReportLab draws a paragraph's bullet in
  Helvetica unless told, so the dot of every bullet list was the only Helvetica in the books. Every bullet list in the series
  uses this style or a child of it (`small` in `build_book.py` and `beginner_flute.py`), so the one line reaches the Welcome
  Booklets, the Beginner Booklets, the Starter Pack, Book 2 and Christmas Tunes. The dot is DejaVu Sans's: a shade larger and
  darker, same place, same slate.
- Checked: nine books built before and after, one at a time (Welcome alto 27 pages, tenor 27, flute 29; Beginner alto 39, tenor 39,
  flute 38; Book 2 alto 36, tenor 36; Christmas Tunes 11) and compared page by page at 70 dpi. Only the pages with a bullet list
  differ: Welcome 3, 4 and 25 (flute 27); Beginner 3, 4 and 37; Book 2 3 and 34; Christmas Tunes 2. On each, a script measured
  the differences: as many spots as the page has dots, none wider than a dot (so no word and no line moved). Welcome alto page 3
  and Beginner alto page 37 looked at at 100 dpi. pdfplumber: no Helvetica character left in any of the nine; every dot is
  DejaVu Sans 10 pt. `check_us_spelling.py` on the nine: clear. `check_welcome_blues.py`: clear.
- NOT republished: the released books keep their PDFs; these pages join the list waiting for Alex's answer on republishing
  (Needs Alex). The Flute Beginner and Flute Welcome Booklets are drafts: republish with the next change to them, or when Alex says.
- Seen and left: the Chromatic Scale list (LilyPond) has amber dots, the ReportLab lists slate dots; the Beginner Booklets'
  footer still reads "Edition 4 · November 2026" beside the name (the footers need Alex's word, as before). Still open: page
  headings in title case or sentence case.
- A slip caught before it cost anything: the first build script kept the wrong PDF of each build (the generators leave their
  part files in `tools/out/` beside the book); the builds were run again, keeping the largest file, and the page counts read. When collecting a
  build, copy the book's own file name, never "the PDF in tools/out".
- Main as found (it includes the session commits of 23 and 24 Dec up to "closing the menu leaves the bar where it was": homework
  by playing, speed steps, My students, My account on one screen, the sliding menu, one start button, scans with slurs, and the
  v1.13 to v1.15 releases, none covered by the last nightly run): 649 feature checks clear (35 minutes). The release check was
  run alone in 27 groups with `--only` (`be5-` first; 845 counted for the 842 tunes, three slugs matching two groups): clear. The demo-card walk, full-run only,
  was not run (no demo file changed since it last passed).

## The tool researchers and the Upgrade room (24 December 2026)

Alex: one place for upgrades and thoughts for every tool, with a review screen like the ones used when the features were built. Five weekly researchers (scanner, player and
sound, theory, sight-reading, ear training) work from the private doc "AAM agent instructions" and never change an app. `tools/lab/open.js` opens any app, live or test copy, in a clean browser and can
try a change without touching a file; `tools/lab/record.js` records what the band really sounds like. The room is a private page of Alex's; its address is not written here.
The weekly blog works from the private doc "AAM agent instructions". Pictures for posts go in `blog/img/`.
Seen while making the first pictures: on a phone (390 wide) the demo tunes' Melody tab is cut off, a little in the live player and to a sliver in the test copy. Not fixed yet.

## 24 December 2026: Alex's first answers in the Upgrade room
- The room now drives the nightly builder (BUILDER.md, "The Upgrade room comes first").
- Test copy: `?tuner=1` / `?tuner=alto`; the tab row fits from 360 wide; a Funk style (`beta`), with `darkBass()` for `dark: true`.
- Website drafts and their source: `site/drafts/make_shop.py` (shop by instrument, four gear pages by need, Events prices by currency), `blog/drafts/*.html`, `blog/post-style.css` (goes site-wide for single posts when shipped; the
  copy inside each draft, `<style id="aam-post-preview">`, comes out then).
- The posts link to `/play/?tuner=alto`: they go live after the player release that has it, not before.

## 24 December 2026: shipped from the Upgrade room
- Player v1.17 (one start button, tab row, tuner link). Alex: "lets go ahead and ship what we can from the upgrade room". Funk is still `beta`.
- Website, live: the four gear pages (3056, 3062, 3064, 3066); the shared post style (`blog/post-style.css`, in WPCode's Header box as `<style id="aam-post-style">`); five posts refreshed (3027, 2948, 2898, 2890, 2743); the squeaking post rewritten at its old address (3101); the low-notes post published (3999).
  The old versions are kept in the drafts they came from (4001 to 4004, 3998, 4012 to 4016, titles end "old version, 24 Dec 2026, backup").
- Held: Shop (until a book can be bought) and Events (Alex confirms the prices).

## 2026-12-25 · Today's mix in the theory cards (TEST COPY, not released; Upgrade room card theory-todays-mix)
- Picked by the Upgrade room rule 2b: the approved app card with a `next` and the lowest rank (5), ahead of clarinet sight-reading (6) and Scans that match the page (6.5).
- `theory/cards.html`: `MIX = TESTING && !EARS`. A release of the cards does not release it; to ship it set `MIX = !EARS` (and decide about ear training separately).
- `mixPlan()` builds ten slots from the scores: `weak` (keys of `mem.miss` found in a pool of this instrument, heaviest first, 5 at most), `known` (decks in `mem.clr` and every ladder
  step below the level, 3), `new` (the decks of `G.step`, not yet cleared first). No miss, best or cleared deck for the instrument: all `new`. If today's question (`mem.qd`) is open it
  is slot 1 (`day`, `dayPick()`, four answers) and its answer is written to `mem.qd`.
- In the round (`mixNext`, `mixMark`, hooks in `next`, `answer`, `finish`, `dropRound`): a miss puts a `back` entry 2 or 3 cards on (a note: the same id in another notes deck; a theory
  card: its deck with `last` set, so another card); `G.run` 3 = `G.step` + 1 and the next `known` slot turns `new`; `G.bad` 2 = `G.step` - 1. `S.mode` and `S.level` are put back at the end.
  `makeCard` and `makeTheory` take a fourth argument `must` (the id to deal). Sound decks (`ear: true`) are left out.
- Kept: `mem.mx = { "YYYY-MM-DD": right }`, best of the day, 70 days, merged from the account like `qd`. Only a finished mix is kept. `mem.th` and `mem.clr` are not touched.
- Events: `aam_mix_start`, `aam_mix_done`; `aam_day_done` carries `mix: 1` when the question was answered inside a mix.
- `window.__aamMix()` (test copy only) tells `tools/check_mix.js` where the round stands. The check takes `--file <copy>` to try a broken copy, and `--shots <dir>`.
- Checks: `check_mix.js` 41, `check_today.js` 31 (the theory page after the question now offers the mix), `check_features.js --only cards` 78, `check_ear.js`, `audit_choices.js --gate`
  (220 decks and levels), `check_cards_account.js`: clear. Not run: the release check and the other feature groups (the player, `index.json` and `tunes/` did not change).
- Open: My account's own page does not show the mix yet (it shows the two questions of the day); a student who keeps missing one note can meet it three times in a round.

## 25 December 2026: the weekly article starts from the lessons
Alex: an article after each week of teaching, from what he taught. the private doc "AAM agent instructions" rewritten: written Monday, a card in the Upgrade room, live Tuesday 9:20 am Pacific unless he stops it. The new scheduled task has the WordPress connection; the old one never had it and is switched off.

## 25 December 2026: v1.18 and the Ready to ship cards
- Today's mix is live in the theory cards (v1.18). Alex: "ship the other things in the ready to ship section".
- Website, live: Events with packages (2677) and the gig form (3955, /book-a-gig/); prices follow the country of the connection, no buttons (`site/drafts/events-currency.html`). Shop by instrument (2697). On the gear pages Alex's own books, metronome, tuner and theory cards replace the Amazon ones (`site/drafts/make_shop.py`).
  Old Shop in draft 4000, old Events in draft 3954.
- The rule for his own things: wherever he has a book or free tool, it replaces the Amazon one. Flute keeps Accent on Achievement until his book can be bought; clarinet and piano have no first book of his yet.
- Researchers for the player and for sight-reading run weekly now. The business auditor (the private doc "AAM agent instructions") and the scanner researcher are written but not scheduled yet.
- **"Get this book" (LIVE 25 Dec 2026).** Shop (2697), flute gear (3064) and piano gear (3066) link to /get-a-book/?book=<name> (page 4046, source `site/drafts/get-a-book.json`), which holds Fluent form 8 "Book request" (copied from form 7; `book` is filled from the address; emails Alex, reply goes to the sender; same-page thank-you). Blues Études Vol. 1 says "Tell me when it's ready" (not play-tested). No prices shown. When Stripe is on: put each book's Payment Link in `PAY` in `make_shop.py`, run it, swap the pages again. No test email confirmed yet for form 7 or 8.
- **The Upgrade room is the hub for all agents (25 Dec 2026).** See the private doc "AAM agent instructions", "One hub for every agent". The CEO agent carries his answers to the Board and keeps the "Do first" list.
- **Events with no place names (LIVE 25 Dec 2026).** Alex: nothing location specific; people inquire and he talks about travel by email. Swaps made on Events (2677), the gig page (3955) and gig form 7: `site/drafts/events-anywhere.json`. Keep Malta, Gozo and Europe out of these pages.
- Jetpack shows "WordPress.com requests to your site are being blocked" in wp-admin. That is our own block on xmlrpc.php (`site/aam-protect.php`, part 1). The blog connection was tested the same day and works. Leave both as they are.
- **Shop, second layout (LIVE 25 Dec 2026).** `site/drafts/make_shop_v2.py` writes `shop-v2.html` (Shop, 2697) and `gear-home.html` (page 4053, /shop/gear/). His books only, covers 148 px wide (96 on a phone), instrument buttons; the four gear lists hang under the Gear page. The search box is built and shows by itself from 20 books (`?search=1` shows it now). To add a book: one line in `BOOKS`. To sell one with Stripe: its Payment Link in `PAY` in `make_shop.py`, then run both scripts and swap the pages. `make_shop.py` still makes the four gear pages; its `shop-books.html` is the old Shop, kept to go back to.
- **Forms tested (25 Dec 2026).** Gig (7), book (8), free lesson (3), lesson details (6) and the Starter Pack all reached Alex's Gmail. Form 3's email now replies to the family (`replyTo` = `{inputs.email}`; it was empty). Form 6 has no email field: answer the booking with the same number.
- **Starter Pack page (3699): where to find the email (25 Dec 2026).** Gmail files it under Promotions. The form's widget (63b24b1) is `site/drafts/starter-pack-form.html`: a line under the form, and our own words in MailerLite's thank-you box.
- **Book prices (LIVE 25 Dec 2026).** `PRICE` in `make_shop_v2.py`: Beginner tenor, Book 2 and Flute Beginner 10, Graded Repertoire 1 8, Christmas Tunes for Flute 6 (US dollars). Blues Études: none yet (15 suggested once play-tested). /get-a-book/ now says "I'll email you how to pay, and then your book."
- **Buy buttons (LIVE 25 Dec 2026).** Shop (2697) and the flute and piano gear pages (3064, 3066) link to six Stripe Payment Links, one per book and per edition (Alex wants editions sold separately). Addresses in `PAY` in `make_shop.py`. Managed Payments is on (3.5%; Stripe is the seller of record and handles tax). All use tax code txcd_10302000, one-time US dollar prices, tax added on top. After paying the buyer sees the download link and the book's code (kept only in Stripe). Checked signed out: all buttons present; every download link opened in the live player; every code unlocks its PDF. Not checked: a real purchase. New links in Stripe start with Managed Payments OFF and no category: tick the box and choose the category each time.
- **Stripe business name** is "Alex Attard Music" and the support email is set (25 Dec 2026).
- **Replacing My Music Staff (25 Dec 2026, step 1 of 4).** A private lesson calendar exists as an artifact that only Alex can open; it holds student details, so nothing of it belongs in this repository. My Music Staff is still the real calendar. Next: families and invoices in Stripe's test mode. Built in a chat with Alex, never by the nightly Builder. Record: project doc "Lesson calendar - private test copy, and moving the cards".
- **Replacing My Music Staff, step 2 (25 Dec 2026), test copy, not live:** families accept the studio policies before the first lesson. My students (`account/page.html`, `?beta`) has New student, which makes a private link; the family page is `enroll/welcome.html` (for /welcome/, not on the site yet); the service (`scan/app.py` version 33, `/enroll-*`, text in `scan/policies.json`) keeps the record. **When the live policy page changes, change `scan/policies.json` and its version too.** To go live: Cloud Build of the service, then the page, then the account release. Checks: `tools/check_planner_api.py`, `tools/check_enroll.js`.

## 2026-12-26 · Clarinet sight-reading (TEST COPY, not released; Upgrade room card sight-clarinet)
- Picked by the Upgrade room rule 2b: the approved app card with a `next` an agent can do and the lowest rank (6). The three with a lower rank say "Not for the nightly Builder" in `next`.
- `tools/sight_curriculum.py`: `NOTES["clarinet"]` (written pitches; low E 52 to high F 89) and `NAMES` (level names that differ for an instrument; where `LADDER` names sax and flute, another instrument reads sax). `NAME` now goes down to low E. The sharps and flats arrive at the same levels as in `COMMON`, so `check()` passes with the shared keys.
- The order: 1 G F E · 2 low D · 3 low C · 5 A, low B · 6 low A, low G · 11 F♯ (both) · 13 low F, low E · 14 B, C over the break · 16 low B♭ · 17 D, upper E · 18 upper F · 22 C♯ (both) · 23 upper F♯, G · 24 upper A · 31 E♭ (both), B♭ in the staff · 34 G♯ (three) · 36 upper B · 37 upper B♭, C · 46 high C♯, D · 47 high E♭ · 52 high E, F. Waiting for Alex's check (the card).
- Sources opened for the order (chalumeau first, low notes one at a time, the break after): LCSD Hong Kong clarinet syllabus 2025 (first level: F and G major, A minor, one octave "in the chalumeau register"; a twelfth the level after); London College of Music clarinet syllabus 2019 (Grade 1: G, F major and A minor, one octave; G major two octaves at Grade 2); 8notes Beginner Clarinet Method book 1 (C, D, F, A, F♯, B♭, then low B, low A, low G, low B♭, E♭). ABRSM's and Trinity's sight-reading parameters could not be opened.
- `sight/sight.html`: `INST.clarinet` (`set: "clarinet"`, `below: 2`); `CLARINET_LIVE = false` removes it from any copy whose `SIGHT_VERSION` is not "test copy", so `release_sight.py` (and every player release) leaves students without it. To ship: set it true, release. A save that names an instrument the copy does not have opens on alto (after loading and in `mergeSave`; My account shares `mergeSave` and has no `INST`, hence the `typeof`). The instrument row sets its own column count.
- `tools/calibrate_sight.js` reads each set with an instrument of that set (it was flute or alto). Sax and flute levels and bands are byte for byte as before. Clarinet lines score harder than sax at the same level (ledger lines below the staff); its bands are fitted to its own lines.
- `account/page.html`: a clarinet save shows "Clarinet" and its own level names (it showed the sax level).
- Checks: `check_sight.js` 138 (section 30 is clarinet; `STAMP.on` serves the page as a release would stamp it), `check_account.js` 195. Not run: the release check and the player's feature checks (player, `index.json` and `tunes/` did not change).
- Open: no fingering help for clarinet (no chart yet: Roadmap row 1); a line at a high level can sit wholly in the low register (seen at level 60); the top is high F, the same as saxophone (G is possible). Piano sight-reading: plan not written yet (next step on the card).

## 2026-12-26 · Found in search and AI search
- `site/aam-search.php` (WPCode snippet, PHP, run everywhere): who Alex is in Yoast's data (Person, Service, profiles), the two forwarded lesson addresses out of the sitemap, and an IndexNow notice two minutes after a public page or post is saved (last answer in the option `aam_indexnow_last`). Key file served at `/<key>.txt`. To undo: switch the snippet off.
- robots.txt (a real file, edited in Yoast > Tools > File editor): the 30-second crawl delay removed, sitemap line added. The old text was `User-agent: *` and `Crawl-delay: 30`.
- Yoast descriptions filled in for the four gear pages (3056, 3062, 3064, 3066).

## 2026-12-26 · The writer works from numbers, and a video agent
- the private doc "AAM agent instructions": topics are scored (lessons, what people type, weak answers now, beside our six found articles, a free tool that helps); titles and first 60 words have their own test; once a month one old article gets a mend card.
- New the private doc "AAM agent instructions" and the scheduled video agent (Wednesdays): one script a week with the Shorts marked in it. The playbook and the scripts are private docs; the room has a Video part (`tool: "video"`).

## Every agent knows why (26 Dec 2026)
Alex: "every agent should understand what we are doing this for and why their job is important." The four runbooks (`labs`, `blog`, `video`, `BUILDER.md`) now open with why that job matters and point to the skill
`aam-business-plan`, which holds the reason, the order of work, each agent's part and the rules. Prices, targets and Alex's answers stay in the private plan doc, never here. "Do first" in the Upgrade room is five things at most.

## 2026-12-26 · PDFs and 6/4 in the scanner (TEST COPY, not released; service v34 not built)
- PDFs: `pdfPages(file, most, one)` in the player's scan block. pdf.js 3.11.174 (legacy build, for older iPads) is fetched from jsDelivr, then unpkg, only when a PDF is chosen, with its sha384 checked; `isEvalSupported: false` must stay (this version can run code hidden in a font otherwise). A page is drawn at 2600 px and put in `pg.blob`, so `/lines` and `/scan` get the same bytes. `tools/package.json` has pdfjs-dist for the checks.
- Meters: `sigOf` takes x/4 from 2 to 7 and 3/2; all but 2, 3 and 4 have a kind ("6/4") and go through `TUNE.meters`, as 12/8 did. 5/8 and 7/8 are still refused.
- `scan-fail`: the full-screen message for any scan that ends in an error.
- `lines_pass` returns at once for `<staves>` 2 or more. Truth: `tools/tests/mymusic/liebestraum-64.*` (our own engraving, checked against two editions).
- Free page back: a free `/scan` answer carries `back` (a receipt, per running copy); the player posts it to `/scan-back` with the pass and its own error text when the piece could not be made. The log line "a page read but not opened in the player" says why: look there first when someone says a scan "did nothing".

## 2026-12-27 · What's on your page? (TEST COPY, not released; service v35 not built; Upgrade room card scanner-page-type, part 1)
- Picked by the Upgrade room rule 2b: Alex tapped Build it, and it has the lowest rank (2) of the app cards he tapped.
- Player (`player/aam-player.html`, scan block): `scan-kind` (three `data-kind` buttons: `line`, `chords`, `piano`), shown while the page list has a page. `kindLikely()` picks piano for a piano part, else the last kind on the device (`aam-scan-kind`, only "chords" is remembered; "line" is the default). `send()` adds `kind` to the `/scan` form (a piano part always says piano). Event: `aam_scan_kind` {kind, chosen: 1 when tapped by hand, pages}. The guided first scan does not ask: it sends the likely kind.
- Service (`scan/app.py`, version 35, `kinds: true` in `/`): `kind` is read in `/scan`; anything else, or nothing (an older player), is as before. `piano`: no `lines_pass`, no `ai_ink`, whatever homr's staves count says. `line` and `chords`: every check runs, as before. The log line now starts "read a page: kind <kind> fits" or "differs (one staff, chords)": what homr and the model found against what the person said.
- Why nothing is skipped for `line` yet: `ai_marks` (the model's own reading beside homr) also carries the road map and is the fallback when `ai_annotate` fails, so dropping it for pages without chords has to be measured first (seconds and mistakes per page, the gate's pages, real AI answers). The nightly Builder has no AI key: that measuring is done with Alex's Cloud service, from its log lines after a build, or in a chat.
- Checks: `tools/check_kind.js` (20; `--file <copy>` and `--shots <dir>`; on a copy with the kind not sent and the tie to the instrument cut, 5 fail) and `tools/check_kind_service.py` (10: the real `/scan` route on `page_a_f_repeat`; line, chords, an unknown kind and no kind give the same reading note for note; piano is read once and not asked for hairpins). Scan gate 35 of 35 rows, 658 feature checks, the release check in 26 groups (842 tunes), `check_pdf.js` 28, `check_meters.js` 27.
- `tools/release.py` does not run the two new checks (the builder may not change it): before a release that carries this, run both by hand, or add them to its list in a chat with Alex.

## 2026-12-27 · Phone redesign live, app mode released, metronome in the test copy (chat with Alex)
- Alex said "yes make everything we just talked about and worked on live". Live now: Home's first screen on phones (page 3739, `site/drafts/make_home_wow.py`), Lessons (2012, `make_lessons_v4.py`), the new /practice-apps/ (4089, `make_apps_page.py`). The pages as they were are WordPress drafts 4087 (Lessons) and 4088 (Home).
- Released: `release/account-header.js`, `release/account.html`, `release/cards.html` (v1.18, 27 Dec). The account release is the last release plus the phone styles only: the new-student policies panel and clarinet names in `account/account.html` are still test copy. The player was NOT released: the scanner work of 26-27 Dec waits for a Cloud Build and Alex's own test.
- The theory, ear-training and sight pages carry the same phone order in their first widget's style, so nothing jumps while the header script loads.
- A page made through the REST API needs `_elementor_page_settings: {hide_title: "yes"}` plus Astra's `site-content-layout: page-builder` and `site-post-title: disabled`, or the theme adds margins and a second H1. The site adds 40 px above the first section of every page but Home; `:has(.aamr.les)` takes it off.
- `tools/check_mix.js` fails now and then on "two misses in a row" (old copies too): it depends on chance. Worth fixing.
- Next: the metronome page (`metronome/`, `tools/check_metronome.js`) once Alex says ship, then point the gear and shop links to it; the two-step event form.

## 2026-12-27 · Tuner, staff view (test copy)
- `tunerStaff` in `player/aam-player.html`, a canvas (`t-staff`) fed by the tuner's `heard(r)`. `view(staff)` switches, localStorage `aam-tuner-view`; link `?tuner=<instrument>&view=staff`. A note counts after three slices of 40 ms; the same note stays while the pitch is within 65 cents of it; a drop in level to under 45% is a new tongue. Clefs and signs are taken from abcjs's own drawing. A tenor reads 14 half steps up here (the tune files' reading is 2). Tests read `window.AAM_STAFF.notes()`.
- Checked with made-up sounds only: no real saxophone, clarinet or flute has been through it yet.

## 2026-12-27 · Gig inquiry in two steps (drafts on the site)
- WordPress drafts 4092 (step 1: name, email, date, form 9) and 4091 (step 2: everything else, optional, form 10). The live page 3955 and form 7 are untouched. To ship: publish 4091, put form 9 and the new words on 3955, then send one real inquiry through both steps.

## 2026-12-28 · What's on your page?, part 2 (TEST COPY, not released; service still v35, not built; Upgrade room card scanner-page-type)
- Picked by the Upgrade room rule 2a: a card at `building` with a `next` the builder can do (the other one, the staff tuner, waits for Alex to play into it).
- Skipping `ai_marks` for kind `line` was tried and put back. `tools/scan_gate.py` has a new `--kind line|chords|piano` (every page sent with that answer). With the skip, the "mock flawed" rows of pages A, B, C and E fail: 1st ending at 7-8 (A), segno at 9 (B),
  end repeat at 4 (E), one natural (C, bar 12), and chord rows. The same pages with every chord taken out of the truth and of the scripted AI lose the same three signs, so it is not only about chords. "Correct" and "chords only" rows do not change. The slips are scripted, so this says what
  can be lost, not how often. `ai_marks` runs while homr reads, so the skip would have saved one question a page and no seconds. The service's code is unchanged but for a comment.
- `tools/check_kind_service.py` 13 (three new: those signs are still found for `line`, chordless pages, a slipping AI; they fail on a copy with the skip).
- Player, guided first scan (`first`): step 3, `first-3` (`first-shot` the photo, `first-kind` the three buttons copied from the form, `first-read`, `first-again`). `firstTake` stops there; `first-read` calls `sRead.onclick`. `kindBtns` holds both sets of buttons, `kindWire` wires one,
  `kindPart` is the part before a tap on Piano, given back when it is undone. Event: `aam_first_scan` step "photo" now comes before the question, `aam_scan_kind` after the tap: the difference is who stops there. Any check that puts a file in the guided scan must then tap `first-read`.
- Checks: `check_kind.js` 36 (16 new; two fail on a copy with the two fixes taken out), `check_pass.js` 36, `check_lines.js` 57, `check_meters.js` 27, `check_pdf.js` 29. Scan gate 35 of 35 rows. Release check, full run: 842 tunes, 4162 views, clear. Full feature run: 671 clear and one failure that was on main
  already and is live in v1.20: the "Apply changes" pill overlapped the taller Play button by 8 px on a phone and 18 on a computer. Fixed in the test copy (`.one-start .apply-pill`; measured at six screen sizes); the `apply` group was run again: 9 clear. The full feature run was not repeated after that one style line.
- `check_lines.js` and `check_pass.js` are in no list that runs by itself (`release.py` runs `check_pdf` and `check_meters`): run them by hand after any change to the scan form or the guided scan.

## Find your level, first practice plan (28 Dec 2026, TEST COPY)
- Open: `/theory/?beta&start` (theory/cards.html, test copy only, hands over to `start/start.html`). Rules: `start/rules.json` (doors, scales with their speeds, one band of lines per level, the goal factors). Check: `tools/check_firstplan.js --shots <folder>`.
- Waiting: Alex plays the scale test on a real saxophone, well and like a beginner; his yes to each line of the rules. Then: a service route that makes the plan once per confirmed account from the same rules file (needs his Cloud Build), its own page address, the "your plan is ready" email, flute next.


## 2026-12-29 · Your page beside the notes (TEST COPY, not released; service v37 not built; Upgrade room card scanner-page-beside-notes)
- Picked by the Upgrade room rule 2b: approved, with a `next`, lowest rank of the app cards that are the builder's.
- Service: `bar_places(xml, page_path)` in `scan/app.py`, called on homr's raw text before anything else (`carry_key` and every other parse drop comments, and homr's places are comments). It writes `aam-at="line,x0,x1"` on each
  measure (`"line"` alone when only the line is known) and one `<aam-page>{"v":1,"lines":[[ox,oy,tilt,x0,y0,x1,y1,s],..]}</aam-page>`. homr's places are rough (a note can be a beat off), so the edges are the bar lines
  `_staff_bars` sees between the notes, and half way between the notes only where it sees none. `line_merge` copies `aam-at` onto a line that was read again; `apply_rests` keeps it by itself. A staff added by `recover_staves` has none: the player says "not found on your page" there.
- Player: every bar of a scan has `b.at` = [page, line, x0, x1]; the reading has `M.onPhoto` (lines per page) and `M.lineN`. `AAM_MINE.shots` keeps `shot:<scanId>` in the large store (IndexedDB), one entry a page: `{img, lines}`; `clean()` evens
  the photo out; `remove()` drops it. `lines` is what `/lines` saw, used only when the service gives no places and it saw as many lines as were read. Drawing: `shotDraw` in the Fix notes block. Folded or not: localStorage `aam-fix-page`. Events: `aam_fix_notes` how "page-show" / "page-hide".
- Measured on eight of our own pages turned into phone-like photos by a script (up to 3.3 degrees, slanted, a shadow, a table): 237 of 239 boxes right, 4 measures with the line only. The eight clean pages were looked at box by box: all right. No real phone photo has been tried: the card asks for ten, 95 in 100.
- `player/samples/fix-notes.*`: the sample for `&sample=fix`, test copy only (the code asks for PLAYER_VERSION "test copy"). Its reading came through the real `/scan` route with the AI stood in for, so its first rest says 10 where the page says 15: left like that on purpose.
- `tools/release.py` does not run the two new checks (the builder may not change it): before a release that carries this, run `node tools/check_beside.js` and `python3 tools/check_places.py` by hand.
- Checks run: scan gate 36 of 36 rows; `check_kind.js` 36, `check_pass.js` 36, `check_lines.js` 61, `check_meters.js` 27, `check_pdf.js` 29, `check_kind_service.py` 13, `check_fixer.js` 29, `check_start.js` 100, `check_testmode.js` 17. Release check, full run: 842 tunes, 3965 views, clear. Full feature run: stopped
  on failures that main already had (v1.24, v1.25.1); after the repairs those groups and the eight it had not reached were run by themselves, all clear. The full run was not repeated in one go.
