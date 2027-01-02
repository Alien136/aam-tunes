#!/usr/bin/env python3
"""Which photos the reader cleans up before it reads them (scan/app.py, needs_clean, 2 Jan 2027). Fast: homr is not run.
    python3 tools/check_clean.py      (needs opencv, flask, pillow: the Python that has homr)
Our own pages must be left alone; the same pages made dark, dim, shadowed, shaken or very blurry must be cleaned, and the cleaned picture must come out bright and even, at the same size."""
import glob, os, sys
import cv2, numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, "scan")); os.environ.pop("ANTHROPIC_API_KEY", None)
import app as A
n = bad = 0
def ok(c, t):
    global n, bad
    n += 1; bad += not c; print(("ok   " if c else "FAIL ") + t)
def paper(im):      # an engraved page as a phone sees it in good light
    g = np.asarray(im.convert("L")).astype(np.float32); k = 1300 / max(g.shape); g = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); return 25 + g / 255 * 180
def pic(g): return Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).convert("RGB")
for f in sorted(glob.glob(os.path.join(ROOT, "tools", "tests", "scanpages", "*.png")) + glob.glob(os.path.join(ROOT, "tools", "tests", "scanpages", "*.jpg")) + [os.path.join(ROOT, "scan", "selftest.png")]):
    ok(not A.needs_clean(Image.open(f).convert("RGB")), os.path.basename(f) + ": a good page is left as it is")
rng = np.random.default_rng(1)
for name in ("page_a_f_repeat", "page_d_tuplets", "page_g_68"):
    g = paper(Image.open(os.path.join(ROOT, "tools", "tests", "scanpages", name + ".png"))); h, w = g.shape; grain = rng.normal(0, 2.5, g.shape)
    shade = np.ones_like(g); cv2.fillPoly(shade, [np.array([[int(w * .45), 0], [w, 0], [w, h], [int(w * .7), h]])], .32); shade = cv2.GaussianBlur(shade, (0, 0), 25)
    kern = np.zeros((9, 9), np.float32); kern[:, 4] = 1 / 9
    ok(not A.needs_clean(pic(g + grain)), name + ": in good light, left as it is"); ok(not A.needs_clean(pic(cv2.GaussianBlur(g, (0, 0), 1.0) + grain)), name + ": a touch soft, left as it is")
    for what, p in (("dark", g * .22 + grain), ("dim", g * .37 + grain), ("a shadow", g * shade + grain), ("the camera moved", cv2.filter2D(g, -1, kern) + grain), ("very blurry", cv2.GaussianBlur(g, (0, 0), 2.7) + grain)):
        im = pic(p); c = A.clean_photo(im); l, e, s = A.paper_light(c); ok(A.needs_clean(im) and c.size == im.size and l > 235 and e > .9, "%s, %s: cleaned (paper %.0f, even %.2f)" % (name, what, l, e))
print("%d of %d FAILED" % (bad, n) if bad else "%d photo checks passed" % n); sys.exit(1 if bad else 0)
