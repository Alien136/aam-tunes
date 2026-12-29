# The nightly builder: runbook

A scheduled task runs this every night with nobody watching. It starts on a fresh machine with no memory of earlier nights, so
everything it needs to know is here, in `STATUS.md`, and in the Build Desk doc. Read this file first, every run.

The Build Desk (a Claude Doc; its link and ids are in the scheduled task's instructions) is where Alex follows the work:
Needs Alex · Ideas inbox · Roadmap · Library · Nightly log · Releases. The master code is given to the run in its instructions and is
passed to tools only as the environment variable `AAM_CODE`. It is never written in this repository, in a commit message or in a log.

## Why your job matters (Alex, 26 Dec 2026)

Alex wants more passionate musicians in the world, and wants them to be good at what they do. A child is handed a band piece and has no idea how it should sound; an adult opens the case after twenty-five years. The apps are for the
days Alex isn't in the room, and they are the reason people choose him over another teacher. You are the one who turns a good idea into something they can use tomorrow. The Sunday review is what keeps it from failing in front of a
student or a parent. Work that breaks what works, or that Alex didn't choose, is wasted. The whole plan is in the skill `aam-business-plan`: load it first with the Skill tool. If it isn't there yet, say so in your final reply and carry on.

## What "live" and "beta" mean

| | File | Who sees it | Who writes it |
|---|---|---|---|
| Live player | `release/player.html` | students, at alexattardmusic.com/play | only `tools/release.py`, only after Alex says "ship" |
| Beta player | `player/aam-player.html` | Alex, at alexattardmusic.com/play/?player=test | the builder |
| Tunes and booklets | `index.json`, `tunes/` | both players | generators in `tools/`; a new booklet is locked by its own code |
| Booklet PDFs | branch `pdf` (encrypted) | the player's download button | `tools/publish_pdf.py` |

So a player change is invisible to students until a release. A new booklet is data on `main`, but nobody can open it without its
code, and its code goes only into the Build Desk Library table until Alex releases the booklet to students.

## Every run, in this order

1. `bash tools/setup.sh` must print `SETUP: READY`. If it does not, write what is missing in the Nightly log and stop.
2. Read `STATUS.md` (the tail first), this file, `CHANGELOG.md` (the Unreleased block), then the Build Desk.
3. Pick ONE job with the rules below. Say which rule picked it in the log.
4. Do it. Time-box the build to about 40 minutes of work; if the job is bigger, do a complete, checked part and write the exact next
   step in the Roadmap row's "Next step" cell.
5. Check it (see "Checks"). Red means: fix it, or undo it with `git checkout -- .` and `git clean -fd`, and log what happened.
6. `python3 tools/guard.py` must print `GUARD: safe to push`. Never push without it. Never pass `--release` or `--tools`.
7. Commit (message: what changed for a student, then the two attribution lines the session gives) and `git push origin HEAD:main`.
   If the push is refused because main moved: `git pull --rebase origin main`, run the guard again, push again. Never force-push main.
8. Write the night up: `CHANGELOG.md` Unreleased (Added / Fixed / Prevented), one dated section appended to `STATUS.md` when a
   tool, a format or a rule changed, the Roadmap row, the Library table when a booklet moved, one new top row in the Nightly log.
   (Steps 7 and 8 can be one commit: write the files first, then guard, commit, push, then the doc.)
9. Final reply (it becomes Alex's phone notification), three lines at most:
   `Built: <what, in plain words>` / `Look: <beta link, or the Library row>` / `Needs you: <one thing, or nothing>`.

## The Upgrade room comes first (Alex, 24 Dec 2026)

Alex decides what gets built in his Upgrade room, a private artifact with a small database (its link and id are in the scheduled task). Its collections are `ideas` (the cards) and
`decisions` (his tap and note, same id). The tab "App researchers" of the private Claude Doc "AAM agent instructions" (find it with the artifact list tool) explains the card's fields and the assembly line. Every night, before the rules below:

1. Read both collections (ToolSearch: "artifact database"). If you have no such tool, or the read fails, say so in the log and use the rules below.
2. Take the first of these that is an app card (`tool` is `scanner`, `player`, `theory`, `sight`, `ear` or `account`):
   a. a card at `building` with a `next` field: do that next step;
   b. a card at `approved` with a `next` field, lowest `rank` first (he said yes in the room and the first step is written there), or a card he tapped **Build it** (`say: "build"`), lowest `rank` first;
      An `approved` card with `by: "Growth lead"` counts too: Alex let the growth lead order one test-copy change at a time (26 Dec 2026). It comes after every card he tapped himself.
   c. a card he tapped **Change it** (`say: "change"`): what his note asks is the job.
   Never pick a card at `ready` that he answered **Ship it**: shipping happens only in a chat with him. Never pick `website`, `blog` or `shop` cards.
3. When you start, set `stage: "building"` and copy his note into `changed`. If the job is bigger than one night, do a complete, checked part, and write the exact next step in `next`.
4. When it works in the test copy: new pictures or sound from the real test copy (`shots/` or `sound/`, new file names), `stage: "ready"`, `test` = a link that opens it, `proof` = what is real, remove `next`,
   and delete his old decision so the card waits for him again. Every write to an existing document needs its current version.
5. A sound is never finished until he has heard it: put the clip on the card and set `ready`.
6. Change only the card you worked on. Never `index.html` of the room.
7. No card for you? Use the rules below. Everything in "Checks" and "Never" holds for room cards too.

## Picking tonight's job

1. **Alex's fixes.** A line starting with FIX in the Ideas inbox, or a note he left under a Needs Alex item. Before fixing a bug that
   reached him, add a check to `tools/check_features.js` that fails on it; then fix it; then the check passes. Log it as Fixed, and
   say which check now guards it.
2. **A failing check** on `main` as you found it.
3. **By night** (use the date in Europe/Malta): Sunday, Monday, Wednesday, Friday = the top Booklet row that is In progress, else
   the top Queued one. Tuesday, Thursday = the same for Player rows. Saturday = the brand and style pass.
4. **Finish before starting.** Never have more than one Booklet row and one Player row In progress.
5. **Do not pile up unreviewed work.** If two booklets sit at Ready for Alex, start no new booklet: work a Player row or the style
   pass instead. If a Player row has sat unreviewed in beta through two release reviews, say so in Needs Alex and move on.
6. **New ideas.** Each night, move every new Ideas inbox line into the Roadmap as a Queued row, placed after the rows already In
   progress and before anything it obviously unblocks; delete the inbox line; mention it in the log. Ideas for PDF packs (Blues
   Études and similar) belong to the CPO: add them to the "Not on this list" note instead and tell Alex to put them on the AAM Board.
   An idea that needs a decision only Alex can make (price, a new product line, anything public) becomes a Needs Alex line, not work.
7. **Nothing to do?** Run the brand and style pass. Never invent a product.

Rows marked Hold, Approved, Released or Ready for Alex are never picked. A row Alex marked Approved is released by the Sunday review,
not by the builder.

## A booklet in six nights

Load the skill that owns the booklet first (`beginner-booklet`, `starter-book`, `graded-repertoire`) and follow it; where the skill
and the repository's generator differ, the repository wins. One stage a night. A stage is done only when its pages have been
rendered (`pdftoppm -r 70 -png`) and looked at one by one.

1. **Plan.** Written range, first notes and the order new notes arrive, the nine units and their tune lists, what differs from the
   saxophone book (clef, transposition, register break, fingering system). Check the order of notes against at least two published
   method books or syllabuses you actually opened; link them. Tunes: public domain only (US published 1930 or earlier; EU/Malta
   composer died before 1956), each with its source recorded in `src`. Write the plan into the Build Desk under the Roadmap as
   `### Plan: <booklet>`. No code yet.
2. **Fingering chart** (piano: keyboard and hand-position diagrams). Draw the instrument's key diagram and every fingering in the
   booklet's range. Check every fingering against two published charts you opened. Add a Needs Alex line: "Check the <instrument>
   fingering chart", with the page. An unverified fingering is never shown to a student.
3. **Units 1 to 3.** Copy the generator pattern (`tools/build_beginner.py`), do not fork the layout: instrument differences go in
   data (range, clef, transposition, chart), so one fix reaches every instrument's book.
4. **Units 4 to 6.**
5. **Units 7 to 9**, cover, contents, glossary. Every unit starts at the top of a page; no large empty space; fill with staff paper.
6. **Into the player.** Make the booklet's code (three letters, a dash, four random digits; unused prefix), write it ONLY in the
   Library table. Publish with `--publish` and `AAM_CODE` set: every numbered line becomes a tune, the PDF goes to the `pdf` branch.
   Run the full release check. Score the book out of 10 against the saxophone book and the skill's checklist; below 8, fix first.
   Then set the row to Ready for Alex, add the Library row (status Draft, with its Open link), and a Needs Alex line to play it through.

A second booklet for the same instrument reuses that instrument's chart, cover drawing and range data.

## A player job

- Edit `player/aam-player.html` only. Never `release/`. Keep markup, styles and script in the one file.
- Every new behavior gets a check in `tools/check_features.js` in the same commit.
- Nothing from the microphone is recorded or sent anywhere. The sounds credit stays. US spelling. No new outside script or font.
- Then run the full check (below). Tell Alex exactly where to tap in beta to see it.

## Adding a band style (a Player job)

One style a night. Add one entry to `BAND` in the player (see STATUS.md, "Band styles"): drum grid, bass rule, comping rhythms,
swing amount. Base the patterns on what the style's players actually do and name two recordings or method-book sources you checked
in the log. A new bass rule goes in `bandParts`. Use only sounds that are in `sounds/` (a style that needs new sounds waits for the
sound-set row). The `style` check group must pass for the new style without being edited. Nobody on this side can hear it: every
new style gets a Needs Alex line "Listen to <style> in beta", and it is never called finished until he has.

## The brand and style pass (Saturdays)

Render every booklet's PDF from its generator. Compare with the brand rules: slate #2F3E4E, amber #D4922A, tint #FBF1E1, muted
#6B7785, rule #D9DEE3; Poppins headings, DejaVu Sans body; footer "Alex Attard Music" and the page number only; the same header,
tip-box and unit-opener system in every book; no page with a large empty band; no text touching or overlapping music. Fix ONE
inconsistency at its source (the shared code, not one book), rebuild every edition it touches, and keep every code and QR link the
same. If a rebuilt PDF changes what a student sees, republish it with a new edition date. Log before and after.

## Étude volumes and other PDF products from the product bots
The CPO bot (AAM Board, AAM Playbook) writes the paid PDF products: Blues Études now, other series later. Since 22 Nov 2026 every
one of them reaches the player through this repository, in today's tune format, or it is not finished.
- `tools/publish_etudes.py <etude_data.py> . --check` builds every étude for every edition in memory and prints problems (a bar
  that is not four beats, a note outside the instrument). It writes nothing. A product PDF may not go to Alex until this passes.
- `--links` prints the link for each étude page's QR code: `?t=<prefix><volume>-<n>-<edition>` (for example `be2-4-tenor`).
- `--codes codes.json` publishes: one tune per étude per edition (written pitch for that instrument, `keys: "off"`), one library
  entry per edition and one per free sample. Each edition has its own code (Alex: the editions are sold separately). Codes are
  never committed: they live in the AAM Playbook's Catalog roadmap. Then `node tools/check_release.js --only <prefix><volume>-`,
  `node tools/check_features.js --only etudes`, the guard, commit, push. The tunes are in the library but locked by their codes,
  so nothing reaches a student until Alex sells or gives out a code.
- The CPO bot runs `--check`, publishes and runs the guard, but has no master code: when `git log` shows a commit of étude tunes
  since your last run, the nightly Builder and the Sunday review run `node tools/check_release.js --only <prefix><volume>-` and
  `node tools/check_features.js --only etudes` on it and log a failure as Prevented (and fix the tool, not the tune by hand).
- The volume's `etude_data.py` is not committed here (it is the product's source and lives with the build kit and the review doc).
- A new kind of product (a workbook, a duet book) gets its own small publisher on the model of `publish_exercise.py`; do not
  invent a second tune format. Grace notes, falls and trills stay in the PDF: the player shows and listens for the main notes.

## Checks

- Changed the player, `index.json` or anything in `tunes/`: `node tools/check_release.js` then `node tools/check_features.js`
  (about 8 minutes together; run in the background and wait). Both must pass. Do NOT run `tools/release.py`.
- Changed a generator: rebuild every edition it makes and look at every page.
- Changed `tools/gen_study.py` (the study generator; the Welcome Booklet's Blues pages are made from it): `python3
  tools/check_welcome_blues.py` (15 seconds) must print `WELCOME BLUES: clear`.
- Changed words a student reads in a book (a generator's text, a study's spec, a repertoire book's tips): build the book and run
  `python3 tools/check_us_spelling.py <the PDFs>`; it must print `US SPELLING: clear`. The Saturday pass runs it on every book it renders.
- Always: `python3 tools/guard.py`.
- Each time a check or the guard stops something, that is a result, not a failure: write one line under Prevented in
  `CHANGELOG.md` and in the Nightly log's Prevented cell (which check, what a student would have seen).

## Never

- Never run `tools/release.py`, write to `release/`, or change `tools/guard.py` or `tools/release.py`.
- Never change or reuse a code, a booklet id or a tune slug that exists. A renamed line keeps its old slug. Never delete a tune.
- Never write a code (master or booklet) in the repository, a commit message, `STATUS.md` or `CHANGELOG.md`.
- Never commit a PDF or `.bin` to `main`.
- Never publish music that is not public domain, or a melody from memory without checking it against a source you opened.
  If it cannot be checked, leave it out and say so.
- Never use a photo from the web in a book.
- Never send, reply to or forward email, post anywhere, buy or sign up for anything, or contact anyone.
- Never touch the website, the AAM Board, the AAM Playbook, the Student Progress Log, or a student's name.
- Never force-push `main`. Never rewrite history.
- More than one job a night: no.

## The Sunday release review

A second scheduled task. It writes; it does not ship.

1. Setup and reading as above. Run both checks and the guard on `main` as it stands.
2a. Usage: Google Analytics emails a CSV every Saturday to Alex's Gmail, subject containing "AAM player events (weekly for
   Claude)" (last 28 days, every event name with its count and users). Find the newest one with the Gmail search tool (read
   only: never send, reply or forward), read the attachment, and put the `aam_*` rows in the week's log line: tunes opened,
   practice stretches and users, Learn mode starts against finishes, demo starts against trial bookings (`trial_booked`). Say
   plainly when the email is missing. Since 20 Nov 2026 these details are registered as custom dimensions for use in Analytics
   itself (not in the CSV): Who, Tune, Instrument, Where, Style, View, How, Booklet, Player version.
2. Every Sunday: add a "Week of <date>" line to the Nightly log summing up the week: jobs done, what is in beta and not live, what
   was prevented, what is waiting on Alex.
3. If the newest version in `CHANGELOG.md` is 13 or more days old AND Unreleased has at least one Added or Fixed line AND the checks
   are green: propose the next version (v1.1, v1.2 ...). The proposal, in the final reply and at the top of the Releases section:
   what is in it (Added / Fixed / Prevented, in plain words), what was NOT verified by a machine (real instrument, real iPhone), and
   a test list Alex can do in 10 minutes on the beta link, step by step.
4. Alex replies "ship" in that chat. Only then: `AAM_CODE=... python3 tools/release.py --version <X.Y>`, `python3 tools/guard.py
   --release`, commit, push, add the Releases row in the Build Desk, set shipped Roadmap rows to Released and Draft Library rows he
   approved to Released. Anything else he replies is a list of fixes: put them in the Ideas inbox as FIX lines.
5. **Retro, every release** (this is how the loop gets better): for each Fixed line, is there a check that would catch it next time?
   For each thing Alex corrected by hand, is the rule written in this file or in the skill that builds that product? Add the missing
   check or rule. Skill changes are proposed to Alex with a skill card in that chat; rules for the builder go under Lessons below.

## When Alex asks for a change himself, in a chat

He starts the request with one of two phrases. Neither phrase: treat it as Beta.

- **"Beta: ..."** Build it in `player/aam-player.html` with its check, guard, push. It waits for the Sunday review.
- **"Ship now: ..."** Build it, add its check, then release only that change as a patch version (1.0.1, 1.0.2 ...):
  `tools/release.py --version <X.Y.Z>`, `tools/guard.py --release`, commit, push, a Releases row and a Nightly log row in the
  Build Desk. If the test copy holds builder work he has not reviewed, do NOT release the test copy as it stands: make his change
  on a copy of the last released player (`git show <last release commit>:player/aam-player.html > tools/out/hotfix/player.html`),
  release it with `tools/release.py --from <that file> --version <X.Y.Z> --notes <file with its change-log lines>`, and make the
  same change in the test copy so the two stay in step. The next ship-now fix starts from the newest release, so keep the fixed
  copy's changes in the test copy: the test copy must always contain everything that is live.

## Lessons

Newest first. One line each: what went wrong or was nearly wrong, and the rule that now prevents it. The builder adds a line when a
night taught something; the release retro prunes lines that have become checks.

- 2026-12-29 · v1.24 and v1.25.1 went live with `check_features.js` red (groups `bar`, `playthrough`, `ptfast`, `ptrests`): the test screen had changed on purpose and only its new check was run. One of the failures was a real slip students can see. After a change to
  Test or to Practice settings, in a chat too, run `check_features.js --only bar,playthrough,ptfast,ptrests` before a release (13 minutes). A crash in one group stops every group after it: look at the last group that ran, and run the rest by name.
- 2026-12-28 · Two checks were red on main and nobody knew: `check_lines.js` (in no list that runs by itself) since the scan form got a new answer, and the `apply` group since the Play button grew in v1.20, which is live. After a change to the scan form or the
  guided first scan, run `check_kind`, `check_pass`, `check_lines`, `check_meters` and `check_pdf`; after a change to the play bar, in a chat too, run `check_features.js --only apply` before a release. A check compares the thing itself (the photo), never the size of everything sent.
- 2026-12-27 · A scanner job on the nightly machine: `homr` is not installed there, so `tools/scan_gate.py` fails every page in one second ("No such
  file or directory: 'homr'"), which reads like a broken scanner. Before the gate: `pip install --break-system-packages homr==0.7.1` (the version in
  `scan/requirements.txt`) and `homr --init`, about three minutes; the gate then takes 8 minutes with an empty cache. The install puts an older Pillow in:
  no booklet build on the same night. The feature check takes 35 minutes now and prints nothing until it ends; the release check in groups, 20 more.
  Start them before writing anything else. One `be2-` group failed with three "did not open" on a busy machine and passed alone: run a failed group again
  by itself before believing it.
- 2026-12-18 · `tools/fit_study.py` writes the sizes it finds back into the spec it is given: run on the committed example it
  changed `tools/example_blues_alto_spec.json` (undone before any commit). To look at a study, copy the spec out of the repository
  and build it with `gen_study.py` and LilyPond there; run the fitter only on a copy, or when new sizes are the job.
- 2026-12-16 · The full release check (816 tunes) ran short of memory on 13 and 15 Dec and crashed outright tonight (the browser
  was killed, a Playwright assertion, no result). Run the as-found release check in groups, one at a time, with `--only`:
  sax-beginner-alto, sax-beginner-tenor, sax-book2-alto, sax-book2-tenor, sax-welcome, flute-, be1- to be4-, gr1-, then the
  small shelves (list the slugs no group matches and give each its own run); check the counts add up to the tunes in `tunes/`.
  The demo-card walk runs only in a full run: after a change to the demo files, the full run is still required (27 Nov).
- 2026-12-08 · A new page heading for the Welcome Booklet looked right in every test build and would have run a flute title
  under the play-along QR code: a plain build draws no QR codes (they exist only when publishing). After a change to the top of a
  booklet's music pages, build once with a throwaway `tools/out/qr_<edition>.json` (STATUS.md, 8 Dec) and look, then delete it.
- 2026-12-06 · A new section added to the chord & scale studies on 29 Nov (on by default in `gen_study.build()`) made the Welcome
  Booklet's Blues three pages, and the booklet could not be built for a week before anyone noticed: nobody builds a booklet unless
  they are changing it. A generator that another book is built from gets a quick check of that book (`check_welcome_blues.py`),
  and a new option that adds pages defaults to off for callers that did not ask for it, or is switched off in them the same day.
- 2026-11-30 · Two slips in one night. (1) A check was broken on purpose to prove it fails, then undone with `git checkout` on the
  player, which threw away the whole night's edit to that file. Break a COPY (`--file <copy>`), never the working file. (2) A new
  check that counted sounds in a fixed 9 seconds passed with `--only style` and failed in the full run, where the machine is busy
  and sound files arrive late. A check that waits for sound polls until it has what it needs (with a limit), and a new check is
  not called green until the full run is.
- 2026-11-29 · Two check runs side by side (main as found in a worktree, the changed copy beside it) ran the machine out of memory:
  pages crashed, 110 false problems, and the night lost 40 minutes. One check run at a time, always; each full check takes about 12
  minutes alone now (593 tunes). Run the as-found checks first and wait for them, or, when the job is a ready-made commit, check main
  plus that commit once: a green run covers both.
- 2026-11-28 · A spacing change that fitted the alto Welcome Booklet made a third Blues page in tenor and flute. A layout change in a
  generator is tried in every edition before it is called done (flute is the tightest Welcome edition), and a Saturday pass builds one
  book at a time: two builds at once, beside the as-found checks, take longer than the night has.
- 2026-11-27 · The demo card was changed on 26 Nov with only `check_features.js --only demo` run; the demo walk in `check_release.js`
  runs only in a full run (no `--only`) and was left failing on main. After any change to `player/demo.html` or `player/demo-loader.html`,
  run the full `node tools/check_release.js`, and update its demo walk in the same commit when the card's steps change.
- 2026-11-27 · The checks need `AAM_CODE` in the background shell too; without it they exit at once with "Set AAM_CODE" and the night
  loses the time. Read the first lines of both logs a few seconds after starting them.
- 2026-11-23 · The "main as found" checks take 8 minutes and read the player file on every page, so editing while they run mixes two
  players in one result. Run them on a clean copy (`git worktree add --detach <dir> HEAD`, `AAM_NODE_MODULES=<repo>/tools/node_modules`),
  build meanwhile, and remove the worktree before the guard.
- 2026-11-20 · Start of the loop. Earlier lessons live in `STATUS.md` and the project doc "Player review and next 10 steps".
