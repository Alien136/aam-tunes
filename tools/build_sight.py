#!/usr/bin/env python3
"""Sight-reading page: write its LEVELS from the sight-reading curriculum (tools/sight_curriculum.py).

The sight-reader is its own product (Alex, 21 Dec 2026): its levels come from its own curriculum, not from any booklet.

  python3 tools/build_sight.py            rewrite the block between the LEVELS markers in sight/sight.html
  python3 tools/build_sight.py --print    show the levels and change nothing

Run it again after any change to the curriculum, then tools/calibrate_sight.js to refit the difficulty bands.
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PAGE = os.path.join(ROOT, "sight", "sight.html")
sys.path.insert(0, HERE)
import sight_curriculum as C

def build():
    data = {}
    for inst in C.NOTES:
        ls = C.build(inst); C.check(ls, inst)
        data[inst] = [{k: v for k, v in l.items() if k != "n"} for l in ls]
    return data

if __name__ == "__main__":
    data = build()
    if "--print" in sys.argv:
        for inst, ls in data.items():
            for i, l in enumerate(ls, 1):
                print("%-5s %2d  %-42s | %s" % (inst, i, l["name"], " · ".join(l["summary"])))
        sys.exit()
    src = open(PAGE, encoding="utf-8").read()
    a, b = "/* LEVELS: written by tools/build_sight.py */", "/* END LEVELS */"
    assert src.count(a) == 1 and src.count(b) == 1, "LEVELS markers not found in sight/sight.html"
    i, j = src.index(a) + len(a), src.index(b)
    src = src[:i] + "\n  var LEVELS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n  " + src[j:]
    open(PAGE, "w", encoding="utf-8").write(src)
    print("sight/sight.html: %s" % ", ".join("%s %d levels" % (k, len(v)) for k, v in data.items()))
