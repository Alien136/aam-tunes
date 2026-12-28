#!/usr/bin/env python3
"""Write the shared home-screen styles (site/home-kit.css) into the Theory / Ear page and the Sight-reading page, between
their HOME KIT markers, with "&" replaced by the page's own box. One source, so the pages keep looking like one family.

  python3 tools/home_kit.py            write both test copies
  python3 tools/home_kit.py --check    exit 1 if a page differs from the source
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {"theory/cards.html": "#aam-cards", "sight/sight.html": "#aam-sight"}
A, B = "/* HOME KIT */\n", "/* END HOME KIT */"
src = open(os.path.join(ROOT, "site", "home-kit.css"), encoding="utf-8").read()
bad = 0
for rel, box in PAGES.items():
    f = os.path.join(ROOT, rel); t = open(f, encoding="utf-8").read(); i = t.index(A) + len(A); j = t.index(B, i)
    head, css = src.split("*/", 1); new = head + "*/" + css.replace("&", box)
    if t[i:j] != new:
        bad += 1
        if "--check" not in sys.argv: open(f, "w", encoding="utf-8").write(t[:i] + new + t[j:])
        print(rel, "differs" if "--check" in sys.argv else "written")
print("home kit:", "the same in both pages" if not bad else "%d page(s)" % bad); sys.exit(1 if bad and "--check" in sys.argv else 0)
