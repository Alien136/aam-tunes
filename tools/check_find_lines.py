#!/usr/bin/env python3
"""The line chooser's staff finder (scan/app.py find_lines, keep_lines), 18 Dec 2026. No note reading, a few seconds.
Usage: python3 tools/check_find_lines.py
Each of our own test pages must give its known number of lines, level and turned (a phone photo on a table), and blanking must leave
only the chosen lines."""
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("scanapp", os.path.join(HERE, "..", "scan", "app.py")); app = importlib.util.module_from_spec(spec); spec.loader.exec_module(app)
PAGES = {"page_a_f_repeat.png": 6, "page_b_bb_segno.png": 8, "page_c_eb_waltz.png": 4, "page_d_tuplets.png": 4, "page_e_barlines.png": 6,
         "page_f_chromatic.png": 3, "page_g_68.png": 3, "page_d_tuplets_hand.jpg": 4}
bad = n = 0
def expect(c, what):
    global bad, n
    n += 1; bad += 0 if c else 1; print(("ok   " if c else "FAIL ") + what)
def photo(im, ang):      # the page on a dark table, turned and a little soft
    bg = Image.new("RGB", (im.width + 260, im.height + 260), (70, 60, 55)); bg.paste(im, (130, 130))
    return bg.rotate(ang, resample=Image.BICUBIC, fillcolor=(70, 60, 55)).filter(ImageFilter.GaussianBlur(1))
for name, want in PAGES.items():
    im = Image.open(os.path.join(HERE, "tests", "scanpages", name)).convert("RGB")
    got, tilt = app.find_lines(im)
    expect(len(got) == want and abs(tilt) <= 1, "%s: %d lines (found %d, tilt %s)" % (name, want, len(got), tilt))
    expect(all(got[i][1] < got[i + 1][0] for i in range(len(got) - 1)) and all(0 <= v <= 1 for b in got for v in b), "%s: lines in order, inside the page" % name)
    for ang in (-2.5, 4):
        g2, t2 = app.find_lines(photo(im, ang))
        expect(len(g2) == want and abs(t2 + ang - tilt) <= 0.5, "%s turned %s: %d lines, levelled by %s (found %d)" % (name, ang, want, t2, len(g2)))
im = Image.open(os.path.join(HERE, "tests", "scanpages", "page_b_bb_segno.png")).convert("RGB")
for src, label in ((im, "level"), (photo(im, 3), "turned")):
    out, note = app.keep_lines(src, "2,3")
    left, _ = app.find_lines(out)
    expect(len(left) == 2 and "3,4 of 8" in note, "%s page, lines 3 and 4 kept: 2 lines left (%d), note '%s'" % (label, len(left), note))
    all_, _ = app.find_lines(src)
    expect(len(left) == 2 and abs(left[0][0] - all_[2][0]) < 0.01 and abs(left[1][0] - all_[3][0]) < 0.01, "%s page: the lines left are the ones chosen" % label)
for keep, why in (("", "nothing chosen"), ("0,1,2,3,4,5,6,7", "every line chosen"), ("9", "a number the page does not have"), ("x", "nonsense")):
    out, note = app.keep_lines(im, keep); expect(out is im and note == "", "%s: the photo is left as it was" % why)
# measures (19 Dec 2026): each printed page's lines must give the measures its answer sheet lists, exactly when level; turned and soft,
# most lines must still be right (a wrong count only means that line is read whole)
import json
right = total = 0
for name, want in PAGES.items():
    truth = json.load(open(os.path.join(HERE, "tests", "scanpages", name.rsplit(".", 1)[0] + ".truth.json")))["bars_per_line"]
    im = Image.open(os.path.join(HERE, "tests", "scanpages", name)).convert("RGB")
    lines, tilt, bars = app.find_bars(im); got = [len(b) for b in bars]
    if "hand" not in name:
        expect(got == truth, "%s: measures on each line %s (found %s)" % (name, truth, got))
        expect(all(b[i][1] <= b[i + 1][0] + 1e-6 for b in bars for i in range(len(b) - 1)) and all(lines[k][2] - 0.01 <= m[0] < m[1] <= lines[k][3] + 0.01 for k, b in enumerate(bars) for m in b), "%s: measures in order, inside their line" % name)
        for ang in (-2.5, 4):
            g2 = [len(b) for b in app.find_bars(photo(im, ang))[2]]
            total += len(truth); right += sum(1 for x, y in zip(g2, truth) if x == y) if len(g2) == len(truth) else 0
expect(right >= 0.85 * total, "turned and soft: the measures are right on %d of %d lines (85%% needed)" % (right, total))
blank = Image.new("RGB", (1200, 1600), "white"); expect(app.find_lines(blank)[0] == [] and app.find_bars(blank)[2] == [], "a blank page: no lines, nobody is asked")
noise = Image.fromarray((np.random.RandomState(1).rand(900, 700, 3) * 255).astype("uint8")); expect(len(app.find_lines(noise)[0]) == 0, "a picture that is not music: no lines")
print("%d of %d passed" % (n - bad, n)); sys.exit(1 if bad else 0)
