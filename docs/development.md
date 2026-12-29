# Development

How the apps are changed, checked and released.

## Test copy and live copy

| App | Test copy | Live copy |
|---|---|---|
| Player and scanner screens | `player/aam-player.html` | `release/player.html` |
| Theory and ear training | `theory/cards.html` | `release/cards.html` |
| Sight-reading | `sight/sight.html` | `release/sight.html` |
| Metronome | `metronome/metronome.html` | `release/metronome.html` |
| My account | `account/page.html`, built into `account/account.html` by `tools/build_account.py` | `release/account.html` |
| Level test | `start/start.html` | `release/start.html` |

Work happens in the test copies. `release/` is written only by the release tools. The website loads the live copies from this repository, so a push to `main` that changes `release/` reaches students in about five minutes.

Each app is one file: markup, styles and script together, with no build step. The parts that Theory, Ear training, Sight-reading and My account share come from `site/home-kit.css` and `site/home-kit.js`; `tools/home_kit.py` writes them into the pages.

## Set up a machine

```bash
bash tools/setup.sh
```

It installs LilyPond and the Python and Node packages, and prints `SETUP: READY` or what is still missing. Playwright and the Poppins and DejaVu fonts have to be there already.

## Checks

The checks open the real apps in a browser at phone size and use them the way a student does. Most are named after what they look at: `tools/check_homework.js`, `tools/check_metronome.js`, `tools/check_letters.js`.

```bash
node tools/check_levels.js --live                # one small check, on the live copies
node tools/check_features.js --only cards        # one group of the player's checks
python3 tools/scan_gate.py                       # the scanner, against a set of test pages
python3 tools/count_marks.py                     # what a scan keeps of every marking on five printed pages
python3 tools/guard.py                           # before every push
```

A few checks open locked books and need the teacher's code in `AAM_CODE`. The code is never written in the repository.

- New behavior comes with a check in the same change.
- A bug that reached a student gets a check that fails on it before it gets fixed.
- After a change to a generator, every edition it makes is rebuilt and looked at, page by page.
- After a change to the scanner, the scan gate has to pass.

`tools/guard.py` compares the work with `main` and refuses a push that would delete a tune, change a book's code, commit a PDF, touch the live copies by accident or publish a code.

## Releasing

```bash
python3 tools/release_pages.py <version>         # theory, ear training, sight-reading, account
python3 tools/release.py --version <version>     # the player; also updates VERSION and CHANGELOG.md
python3 tools/guard.py --release
```

Nothing is released without Alex's word. A feature that isn't ready stays behind a flag in its test copy, so it can't slip into a release.

## House rules

- Phone first: a screen has to work at 390 pixels wide, with nothing cut off.
- What the microphone hears is measured on the device and never uploaded.
- American spelling, plain words, note names as the student's instrument reads them.
- No student's name, email or story anywhere in this repository.
- `main` is never force-pushed.
