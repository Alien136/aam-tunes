#!/usr/bin/env python3
"""Release Theory / Ear training, Sight-reading, My account and the menu script: stamp the test copies and write them to release/.
What stays in the test copy is taken out here, by name, so nothing unreleased slips along: the new-student cards on My account (NEW STUDENTS),
clarinet in sight-reading (CLARINET_LIVE in sight/sight.html), and /theory/?start opening the test copy of the level test.

  python3 tools/release_pages.py 1.26      then run the checks with --live, guard.py --release, commit, push. Only after Alex says "ship".
"""
import os, re, subprocess, sys, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rd = lambda p: open(os.path.join(ROOT, p), encoding="utf-8").read()
def wr(p, t): open(os.path.join(ROOT, p), "w", encoding="utf-8").write(t); print(p, "written (%d KB)" % (len(t.encode()) // 1024))
def one(t, a, b):
    assert t.count(a) == 1, (t.count(a), a[:80]); return t.replace(a, b)
short = subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
ver = "v%s · %s UTC (after %s)" % (sys.argv[1], datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M"), short)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "home_kit.py"), "--check"], check=True)
subprocess.run([sys.executable, os.path.join(ROOT, "tools", "build_account.py")], check=True)

t = one(rd("theory/cards.html"), 'var CARDS_VERSION = "test copy";', 'var CARDS_VERSION = "%s";' % ver)
i = t.index('  if (CARDS_VERSION === "test copy" && /[?&]start'); j = t.index("return;\n  }\n", i) + len("return;\n  }\n")
wr("release/cards.html", t[:i] + '  if (/[?&]start(=|&|$)/.test(location.search)) { location.replace("https://alexattardmusic.com/start/"); return; }      // the level test has its own page (28 Dec 2026)\n' + t[j:])

wr("release/sight.html", one(rd("sight/sight.html"), 'var SIGHT_VERSION = "test copy";', 'var SIGHT_VERSION = "%s";' % ver))

t = rd("account/account.html")
t = one(t, "  function nwAsk() {", "  function nwAsk() { return Promise.resolve();      // NEW STUDENTS: test copy only until Alex says ship\n ")
t = one(t, "if (!plans.length && /[?&]beta(=|&|$)/.test(location.search)) try {", "if (!plans.length) try {")      # the level test's plan has been live since v1.24
if "var CLARINET_LIVE = false;" in rd("sight/sight.html"):
    t = one(t, "/^(alto|tenor|flute|clarinet)$/.test(i); };\n  function drawInst", "/^(alto|tenor|flute)$/.test(i); };      // clarinet: not in the released sight-reading yet\n  function drawInst")
    t, n = re.subn(r', "clarinet": \[[^\]]*\]\};', "};", t); assert n == 1, n
v = re.search(r'released copy, v[^\n]*? \(after \w+\)', rd("release/account.html")); print("account stamp:", v and v.group(0))
wr("release/account.html", t)
h = one(rd("account/header.js"), "(TEST COPY; released copy: release/account-header.js)", "(released copy, %s)" % ver); wr("release/account-header.js", h)
