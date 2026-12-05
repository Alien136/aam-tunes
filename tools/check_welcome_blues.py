#!/usr/bin/env python3
"""Check the Welcome Booklet's Blues pages in every edition (alto, tenor, flute). About 15 seconds; writes nothing to the repository.

Run it after ANY change to tools/gen_study.py (the lead-sheet study generator the Blues pages are made from) or to
blues_pages() in tools/build_book.py:

    python3 tools/check_welcome_blues.py

It fails when
- the Blues is not exactly two pages (a new study section that is on by default, or more text, makes a third page and
  `build_book.py` then refuses to build the whole booklet: this happened on 29 Nov 2026 and was found a week later), or
- a page uses a typeface that is not the book's (DejaVu Sans, Poppins, and LilyPond's music font): a staff that sets its own
  size falls back to LilyPond's serif and Nimbus Sans.
"""
import os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ALLOWED = ("DejaVuSans", "Poppins", "Emmentaler")
SNIPPET = r'''
import sys
sys.path.insert(0, %r)
ed, out = sys.argv[1], sys.argv[2]
sys.argv = ["build_book.py", ed]
import build_book as B
B.OUT = out
print(B.run_ly("blues_" + ed, B.blues_pages()))
'''


def main():
    bad = []
    with tempfile.TemporaryDirectory() as tmp:
        for ed in ("alto", "tenor", "flute"):
            r = subprocess.run([sys.executable, "-c", SNIPPET % HERE, ed, tmp], capture_output=True, text=True)
            if r.returncode != 0:
                bad.append("%s: the Blues pages did not build: %s" % (ed, (r.stderr or r.stdout).strip().splitlines()[-1:]))
                continue
            pdf = r.stdout.strip().splitlines()[-1]
            info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
            pages = int([l for l in info.splitlines() if l.startswith("Pages:")][0].split()[1])
            fonts = sorted({l.split()[0].split("+")[-1] for l in subprocess.run(["pdffonts", pdf], capture_output=True, text=True).stdout.splitlines()[2:] if l.strip()})
            odd = [f for f in fonts if not f.startswith(ALLOWED)]
            if pages != 2:
                bad.append("%s: %d pages, expected 2 (a study section that is on by default? switch it off in blues_pages(), or shorten the text)" % (ed, pages))
            if odd:
                bad.append("%s: typeface not in the book's set: %s" % (ed, ", ".join(odd)))
            print("%-5s %d pages  %s" % (ed, pages, " ".join(fonts)))
    for b in bad:
        print("PROBLEM:", b)
    print("WELCOME BLUES: " + ("%d problem(s)" % len(bad) if bad else "clear"))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
