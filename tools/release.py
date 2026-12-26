#!/usr/bin/env python3
"""Release the player: run the page-by-page check and the feature check on the test copy (player/aam-player.html) and, only if it is all clear,
stamp a version and copy it to release/player.html, which is what the website loads.

  AAM_CODE=<master code> python3 tools/release.py [--version 1.1]     then: python3 tools/guard.py --release && git add -A && git commit && git push

A "ship now" fix while the test copy holds unreviewed work:  --from <copy of the last release plus the fix> --version X.Y.Z --notes <file>
checks and releases that file instead of the test copy and gives the version its own change-log lines (see BUILDER.md).

Without --version it re-releases the current version number (VERSION). With it, VERSION is updated and the "Unreleased" block of CHANGELOG.md
moves under the new version. Only a session with Alex runs this, after he says "ship": the nightly builder never does (see BUILDER.md).

The website's loader shows the release within about five minutes of the push. ?player=test on the page loads the test copy."""
import os, subprocess, sys, datetime, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "player", "aam-player.html")
FROM = []
if "--from" in sys.argv:                                                                      # a "ship now" fix: release this file (a copy of the last release plus the fix), not the test copy
    SRC = os.path.abspath(sys.argv[sys.argv.index("--from") + 1]); FROM = ["--file", SRC]
    assert "--version" in sys.argv and "--notes" in sys.argv, "--from needs --version X.Y.Z and --notes <file with the change-log lines>"
if "var ONE_START = true;" in open(SRC, encoding="utf-8").read() and "--with-start" not in sys.argv:
    sys.exit("NOT released: the one start button is still being worked on (Alex, 23 Dec 2026). Release a copy with ONE_START = false, or add --with-start once he says ship it.")
r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_release.js")] + FROM, cwd=ROOT)
if r.returncode != 0:
    sys.exit("NOT released: the check found problems (above).")
r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_range.js")] + FROM, cwd=ROOT)      # no key asks for a note the instrument does not have
if r.returncode != 0:
    sys.exit("NOT released: a tune asks for a note its instrument does not have (above).")
r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_student.js")] + FROM, cwd=ROOT)      # the menus and the homework bar never disappear, a blocked microphone is answered, a scanned piece gets its credit
if r.returncode != 0:
    sys.exit("NOT released: a student check failed (above).")
for f, what in (("check_pdf.js", "a PDF can't be scanned"), ("check_meters.js", "a time signature or the scan's error screen is broken")):
    if subprocess.run(["node", os.path.join(ROOT, "tools", f)] + FROM, cwd=ROOT).returncode != 0:
        sys.exit("NOT released: %s (above)." % what)
r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_features.js")] + FROM, cwd=ROOT)      # tuner, Learn mode, cloud, contents search, PDF download, play bar
if r.returncode != 0:
    sys.exit("NOT released: a feature check failed (above).")
src = open(SRC, encoding="utf-8").read()
n = len(re.findall(r'var PLAYER_VERSION = "test copy";', src))
assert n == 1, "PLAYER_VERSION line not found"
short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
now = datetime.datetime.now(datetime.timezone.utc)
vfile, clog = os.path.join(ROOT, "VERSION"), os.path.join(ROOT, "CHANGELOG.md")
number = open(vfile).read().strip()
if "--version" in sys.argv:                                                                   # a new version: write VERSION and close the "Unreleased" block of the change log under it
    number = sys.argv[sys.argv.index("--version") + 1].lstrip("v")
    assert re.fullmatch(r"\d+\.\d+(\.\d+)?", number), "version must look like 1.1"
    open(vfile, "w").write(number + "\n")
    log = open(clog, encoding="utf-8").read()
    head = "## Unreleased\n"
    assert log.count(head) == 1, "CHANGELOG.md needs exactly one '## Unreleased' heading"
    fresh = head + "\n### Added\n\n### Fixed\n\n### Prevented\n\n"
    body = log.split(head, 1)[1].split("\n## ", 1)[0]
    if FROM:                                                                                  # the test copy's unreleased work stays unreleased; this version gets its own lines
        notes = open(sys.argv[sys.argv.index("--notes") + 1], encoding="utf-8").read().strip()
        log = log.replace(head + body, head + body.rstrip("\n") + "\n\n## v%s · %s\n\n%s\n" % (number, now.strftime("%Y-%m-%d"), notes), 1)
    else:
        log = log.replace(head + body, fresh + "## v%s · %s\n%s" % (number, now.strftime("%Y-%m-%d"), body if body.startswith("\n") else "\n" + body), 1)
    open(clog, "w", encoding="utf-8").write(log)
ver = "v" + number + " · " + now.strftime("%Y-%m-%d %H:%M") + " UTC" + (" (after " + short + ")" if short else "")
out = src.replace('var PLAYER_VERSION = "test copy";', 'var PLAYER_VERSION = "%s";' % ver)
os.makedirs(os.path.join(ROOT, "release"), exist_ok=True)
open(os.path.join(ROOT, "release", "player.html"), "w", encoding="utf-8").write(out)
demo = open(os.path.join(ROOT, "player", "demo.html"), encoding="utf-8").read()                 # the public demo card goes out with it
open(os.path.join(ROOT, "release", "demo.html"), "w", encoding="utf-8").write(demo)
cards = open(os.path.join(ROOT, "theory", "cards.html"), encoding="utf-8").read()            # the theory flash cards go out with it (/theory loads release/cards.html; ?beta loads theory/cards.html)
assert 'id="aam-cards"' in cards, "theory/cards.html is not the theory app"
assert cards.count('var CARDS_VERSION = "test copy";') == 1, "CARDS_VERSION line not found"
cards = cards.replace('var CARDS_VERSION = "test copy";', 'var CARDS_VERSION = "%s";' % ver)
open(os.path.join(ROOT, "release", "cards.html"), "w", encoding="utf-8").write(cards)
print("Released:", ver, "-> release/player.html, release/demo.html and release/cards.html  (commit and push to make it live)")
if os.path.exists(os.path.join(ROOT, "release", "sight.html")):                               # the sight-reading page, once it has had its own first release (tools/release_sight.py), goes out with every release
    sys.path.insert(0, os.path.join(ROOT, "tools")); import release_sight; release_sight.release()
