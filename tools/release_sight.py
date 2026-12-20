#!/usr/bin/env python3
"""Release the sight-reading page: run its browser checks on the test copy (sight/sight.html) and, only if they all pass,
stamp a version and copy it to release/sight.html, which is what alexattardmusic.com/sight-reading loads.

  python3 tools/release_sight.py        then: python3 tools/guard.py --release && git add -A && git commit && git push

Only a session with Alex runs this, after he says to ship the sight-reading page. It needs no code: the page is free.
tools/release.py (the player's release) calls this too once the page has been released, so the two stay in step.
Live within about five minutes of the push. ?beta on the page loads the test copy."""
import datetime, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def release():
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_sight.py")], cwd=ROOT)      # the levels always match the curriculum (tools/sight_curriculum.py)
    if r.returncode != 0: sys.exit("NOT released: the levels could not be built from the curriculum.")
    r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_sight.js")], cwd=ROOT)
    if r.returncode != 0: sys.exit("NOT released: a sight-reading check failed (above).")
    src = open(os.path.join(ROOT, "sight", "sight.html"), encoding="utf-8").read()
    assert 'id="aam-sight"' in src, "sight/sight.html is not the sight-reading page"
    assert src.count('var SIGHT_VERSION = "test copy";') == 1, "SIGHT_VERSION line not found"
    short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    ver = "v" + open(os.path.join(ROOT, "VERSION")).read().strip() + " · " + datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M") + " UTC" + (" (after " + short + ")" if short else "")
    os.makedirs(os.path.join(ROOT, "release"), exist_ok=True)
    open(os.path.join(ROOT, "release", "sight.html"), "w", encoding="utf-8").write(src.replace('var SIGHT_VERSION = "test copy";', 'var SIGHT_VERSION = "%s";' % ver))
    print("Released:", ver, "-> release/sight.html  (commit and push to make it live)")

if __name__ == "__main__":
    release()
