#!/usr/bin/env python3
"""Release the theory cards alone: run their browser checks and check every card's answer against music21 on the test copy (theory/cards.html) and,
only if all of it passes, stamp a version and copy it to release/cards.html (alexattardmusic.com/theory/).

  AAM_CODE=<master code> python3 tools/release_cards.py     then: python3 tools/guard.py --release && git add -A && git commit && git push

For a day when only the cards changed; the player, the demo, sight-reading and accounts are not touched. Only a session with Alex runs this,
after he says "ship". tools/release.py still sends the cards out with every full release. Needs `pip install music21`.
Live within about five minutes of the push. ?beta on the page loads the test copy."""
import datetime, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
run = lambda *a: subprocess.run(list(a), cwd=ROOT).returncode
if run("node", "tools/check_features.js", "--only", "cards"): sys.exit("NOT released: a card check failed (above).")
if run("node", "tools/dump_theory.js") or run(sys.executable, "tools/verify_theory.py"): sys.exit("NOT released: a card has a wrong answer (above).")
src = open(os.path.join(ROOT, "theory", "cards.html"), encoding="utf-8").read()
assert 'id="aam-cards"' in src and src.count('var CARDS_VERSION = "test copy";') == 1, "theory/cards.html is not the theory test copy"
short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
ver = "v" + open(os.path.join(ROOT, "VERSION")).read().strip() + " · " + datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M") + " UTC (after " + short + ")"
open(os.path.join(ROOT, "release", "cards.html"), "w", encoding="utf-8").write(src.replace('var CARDS_VERSION = "test copy";', 'var CARDS_VERSION = "%s";' % ver))
print("Released:", ver, "-> release/cards.html  (commit and push to make it live)")
