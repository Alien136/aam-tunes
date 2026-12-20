#!/usr/bin/env python3
"""Release the sight-reading page: run its browser checks on the test copy (sight/sight.html) and, only if they all pass,
stamp a version and copy it to release/sight.html (alexattardmusic.com/sight/), with the My account page (release/account.html)
and the menu-bar account button (release/account-header.js).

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
    r = subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_account.py")], cwd=ROOT)              # My account shares the sight page's sign-in code
    if r.returncode != 0: sys.exit("NOT released: the account page could not be built.")
    r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_account.js")], cwd=ROOT)
    if r.returncode != 0: sys.exit("NOT released: an account check failed (above).")
    src = open(os.path.join(ROOT, "sight", "sight.html"), encoding="utf-8").read()
    assert 'id="aam-sight"' in src, "sight/sight.html is not the sight-reading page"
    assert src.count('var SIGHT_VERSION = "test copy";') == 1, "SIGHT_VERSION line not found"
    short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    ver = "v" + open(os.path.join(ROOT, "VERSION")).read().strip() + " · " + datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M") + " UTC" + (" (after " + short + ")" if short else "")
    os.makedirs(os.path.join(ROOT, "release"), exist_ok=True)
    open(os.path.join(ROOT, "release", "sight.html"), "w", encoding="utf-8").write(src.replace('var SIGHT_VERSION = "test copy";', 'var SIGHT_VERSION = "%s";' % ver))
    acc = open(os.path.join(ROOT, "account", "account.html"), encoding="utf-8").read()
    open(os.path.join(ROOT, "release", "account.html"), "w", encoding="utf-8").write(acc.replace("This is the TEST COPY", "Released copy"))
    open(os.path.join(ROOT, "release", "account-header.js"), "w", encoding="utf-8").write(open(os.path.join(ROOT, "account", "header.js"), encoding="utf-8").read().replace("(TEST COPY; released copy: release/account-header.js)", "(released copy, " + ver + ")"))
    print("Released:", ver, "-> release/sight.html, release/account.html, release/account-header.js  (commit and push to make it live)")

if __name__ == "__main__":
    release()
