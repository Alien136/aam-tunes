#!/usr/bin/env python3
"""Write the shared home-screen styles (site/home-kit.css) and the one instrument for every app (site/home-kit.js) into the
Theory / Ear page, the Sight-reading page and My account, between their HOME KIT markers, with "&" replaced by the page's own box. One source, so the pages keep looking like one family.

  python3 tools/home_kit.py            write both test copies
  python3 tools/home_kit.py --check    exit 1 if a page differs from the source
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {"theory/cards.html": "#aam-cards", "sight/sight.html": "#aam-sight", "account/page.html": "#aam-sight"}
A, B = "/* HOME KIT */\n", "/* END HOME KIT */"
JA, JB = "/* HOME KIT JS */\n", "  /* END HOME KIT JS */"
read = lambda *p: open(os.path.join(ROOT, *p), encoding="utf-8").read()
src, js = read("site", "home-kit.css"), read("site", "home-kit.js")
fcss, fjs = read("site", "frame-kit.css"), read("site", "frame-kit.js")
FA, FB, FJA, FJB = "/* FRAME KIT */\n", "/* END FRAME KIT */", "/* FRAME KIT JS */\n", "  /* END FRAME KIT JS */"      # the frame of the apps: only in the pages that have its markers
CA, CB, cov = "/* COVER KIT JS */\n", "  /* END COVER KIT JS */", read("site", "cover-kit.js") + read("site", "example-kit.js") + read("site", "excerpt-kit.js")      # the record covers, drawn from the tune itself
TA, TB, tk = "/* TUNE KIT JS */\n", "  /* END TUNE KIT JS */", read("site", "tune-kit.js")      # the tune a right answer plays
SA, SB, tcss = "/* TUNE KIT */\n", "/* END TUNE KIT */", read("site", "tune-kit.css")
pic = js[js.index("var PIC = {") + 10:js.index("};", js.index("var PIC = {")) + 1]; pic = "(function () { var " + js[js.index("S = '<svg"):js.index(", K = ", js.index("S = '<svg"))] + "; return " + pic + "; })()"      # the instruments, as the home kit draws them
KA, KB, KJA, KJB = "/* BOOK KIT */\n", "/* END BOOK KIT */", "/* BOOK KIT JS */\n", "  /* END BOOK KIT JS */"      # the covers of the books: My account, and the player's music menu on a phone (which also takes the page drawings)
bcss, bjs = read("site", "book-kit.css"), read("site", "book-kit.js").replace("/*PIC*/{}/*END PIC*/", pic)
pages_css = [l for l in fcss.split("\n") if l.startswith("& .fh-cv .sr-pg {")][0] + "\n"
def put(t, a, b, s): i = t.index(a) + len(a); return t[:i] + s + t[t.index(b, i):]
bad = 0
f = os.path.join(ROOT, "player/aam-player.html"); t = was = read("player/aam-player.html")
t = put(t, KA, KB, (bcss + pages_css).replace("& ", "#aam-play ").replace(".fh-cv", ".sh-cv") + read("site", "scan-kit.css").replace("& ", "#aam-play ")); t = put(t, KJA, KJB, read("site", "cover-kit.js") + read("site", "excerpt-kit.js") + bjs + read("site", "scan-kit.js"))
if t != was:
    bad += 1
    if "--check" not in sys.argv: open(f, "w", encoding="utf-8").write(t)
    print("player/aam-player.html", "differs" if "--check" in sys.argv else "written")
for rel, box in PAGES.items():
    f = os.path.join(ROOT, rel); t = was = read(rel)
    head, css = src.split("*/", 1); i = t.index(A) + len(A); t = t[:i] + head + "*/" + css.replace("&", box) + t[t.index(B, i):]
    i = t.index(JA) + len(JA); t = t[:i] + js + t[t.index(JB, i):]
    if FA in t:
        head, css = fcss.split("*/", 1); i = t.index(FA) + len(FA); t = t[:i] + head + "*/" + css.replace("&", box) + t[t.index(FB, i):]
        i = t.index(FJA) + len(FJA); t = t[:i] + fjs + t[t.index(FJB, i):]
    if CA in t: i = t.index(CA) + len(CA); t = t[:i] + cov + t[t.index(CB, i):]
    if SA in t: head, css = tcss.split("*/", 1); i = t.index(SA) + len(SA); t = t[:i] + head + "*/" + css.replace("&", box) + t[t.index(SB, i):]
    if TA in t: i = t.index(TA) + len(TA); t = t[:i] + tk + t[t.index(TB, i):]
    if KA in t: t = put(t, KA, KB, bcss.replace("& ", box + " ")); t = put(t, KJA, KJB, bjs)
    if t != was:
        bad += 1
        if "--check" not in sys.argv: open(f, "w", encoding="utf-8").write(t)
        print(rel, "differs" if "--check" in sys.argv else "written")
print("home kit:", "the same in every page" if not bad else "%d page(s)" % bad); sys.exit(1 if bad and "--check" in sys.argv else 0)
