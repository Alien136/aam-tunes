#!/usr/bin/env python3
"""Print a piece: a public-domain LilyPond edition -> a PDF in the house look with a play-along QR code.

The player's score file keeps only notes and rhythm. The page is engraved from the edition itself, so every slur, dynamic, fingering,
pedal mark and word the edition has is on it. LilyPond engraves the music with no title and no footer; the title block, the QR code,
the play-along code and the footer are stamped on top.

  python3 tools/print_score.py edition.ly --out tools/out/print/<slug>.pdf --slug <slug> --code <XXX-0000> \\
      --title "Moonlight Sonata" --subtitle "Sonata No. 14 in C sharp minor, Op. 27 No. 2 · 1st movement" --composer "Ludwig van Beethoven" \\
      --tempo-word "Adagio sostenuto" --credit "Engraved from the Mutopia Project edition by ..., licensed CC BY-SA 2.5 ..." \\
      [--staff 18] [--patch fixes.json] [--keep-breaks] [--systems N] [--pages N]

--patch: a JSON list of [regular expression, replacement] applied to the edition's text after convert-ly (for a line an old edition
writes in a way today's LilyPond refuses). The code is never written in the repository: it goes on the page and into the QR link only.
"""
import argparse, io, json, os, re, shutil, subprocess, sys, tempfile
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pypdf import PdfReader, PdfWriter

SLATE, AMBER, MUTED, RULE = "#2F3E4E", "#D4922A", "#6B7785", "#D9DEE3"
GF, DJ = "/usr/share/fonts/truetype/google-fonts/", "/usr/share/fonts/truetype/dejavu/"
for name, path in [("Pop-B", GF + "Poppins-Bold.ttf"), ("Pop-M", GF + "Poppins-Medium.ttf"), ("Pop", GF + "Poppins-Regular.ttf"),
                   ("DJ", DJ + "DejaVuSans.ttf"), ("DJ-B", DJ + "DejaVuSans-Bold.ttf"), ("DJ-I", DJ + "DejaVuSans-Oblique.ttf")]:
    pdfmetrics.registerFont(TTFont(name, path))
W, H = letter
M = 43                                             # side margin, points (0.6 in)
HEAD = 118                                         # room kept at the top of page 1 for the title block
FOOT = 40
A_SPACE = HEAD - FOOT + 10                      # blank height, in points, put in front of the music on page 1

PAPER = r"""
#(set-default-paper-size "letter")
#(set-global-staff-size %(staff)s)
\paper {
  top-margin = %(top)s\pt  bottom-margin = %(foot)s\pt  left-margin = %(m)s\pt  right-margin = %(m)s\pt
  indent = 0
  bookTitleMarkup = \markup \null
  scoreTitleMarkup = ##f
  oddHeaderMarkup = \markup \null  evenHeaderMarkup = \markup \null
  oddFooterMarkup = \markup \null  evenFooterMarkup = \markup \null
  print-page-number = ##f
  ragged-bottom = ##f  ragged-last-bottom = ##f  ragged-last = ##f
  %(extra)s
}
\header { tagline = ##f copyright = ##f }
"""


def engrave(ly, staff, patch, keep_breaks, systems, pages, work):
    """The edition, converted to today's LilyPond, with our paper: -> PDF path. Page 1's top room is made by a blank markup."""
    d = os.path.join(work, "src"); shutil.copytree(os.path.dirname(os.path.abspath(ly)), d)
    main = os.path.join(d, os.path.basename(ly))
    for f in os.listdir(d):
        if f.endswith((".ly", ".ily")): subprocess.run(["convert-ly", "-e", "-l", "ERROR", f], cwd=d, capture_output=True)
    t = open(main, errors="ignore").read()
    for pat, rep in patch: t = re.sub(pat, rep, t)
    t = re.sub(r"#\(set-default-paper-size[^\n]*\n", "\n", t); t = re.sub(r"#\(set-global-staff-size[^\n]*\n", "\n", t)
    if not keep_breaks: t = re.sub(r"\\pageBreak\b", "", t)
    t = re.sub(r"(ragged-(?:last-)?bottom|ragged-last)\s*=\s*##[tf]", "", t)                # ours decide how the pages fill
    extra = ("system-count = %d " % systems if systems else "") + ("page-count = %d " % pages if pages else "")
    paper = PAPER % dict(staff=staff, top=FOOT, foot=FOOT + 6, m=M, extra=extra)
    m = re.search(r"\\version[^\n]*\n", t); at = m.end() if m else 0
    # the room for the title block: a blank markup of that height in front of the first score or book
    spacer = "\n\\markup \\vspace #%.2f\n" % (A_SPACE / (staff / 4.0) / 3.0)
    b = re.search(r"^\s*\\(book|score)\b", t[at:], re.M)
    head_at = at + b.start() if b else len(t)
    if b and b.group(1) == "book":                     # inside a \book the spacer goes just inside its brace
        brace = t.index("{", head_at) + 1; t = t[:at] + paper + t[at:brace] + spacer + t[brace:]
    else: t = t[:at] + paper + t[at:head_at] + spacer + t[head_at:]
    open(main, "w").write(t)
    r = subprocess.run(["lilypond", "-s", "-o", os.path.join(work, "music"), main], cwd=d, capture_output=True, text=True)
    out = os.path.join(work, "music.pdf")
    assert os.path.exists(out), "LilyPond could not engrave the edition:\n" + r.stderr[-1500:]
    errs = [l for l in r.stderr.splitlines() if "error" in l.lower()]
    if errs: print("LilyPond reported:\n  " + "\n  ".join(errs[:8]))
    return out


def qr_image(url):
    import qrcode
    q = qrcode.QRCode(border=2, box_size=10, error_correction=qrcode.constants.ERROR_CORRECT_M); q.add_data(url); q.make(fit=True)
    buf = io.BytesIO(); q.make_image(fill_color=SLATE, back_color="white").save(buf, format="PNG"); buf.seek(0); return ImageReader(buf)


def fit(c, text, font, size, width, smallest=7):
    while size > smallest and c.stringWidth(text, font, size) > width: size -= 0.5
    return size


def wrap(c, text, font, size, width):
    lines, cur = [], ""
    for w in text.split():
        if c.stringWidth((cur + " " + w).strip(), font, size) <= width: cur = (cur + " " + w).strip()
        else: lines.append(cur); cur = w
    return lines + ([cur] if cur else [])


def overlay(n, A, url):
    buf = io.BytesIO(); c = canvas.Canvas(buf, pagesize=letter)
    for p in range(1, n + 1):
        if p == 1:
            qs = 72; qx = W - M - qs; top = H - 34
            if url:
                c.drawImage(qr_image(url), qx, top - qs, qs, qs)
                c.setFillColor(HexColor(SLATE)); c.setFont("Pop-M", 7.5); c.drawCentredString(qx + qs / 2, top - qs - 9, "Scan to play along")
                if A.code: c.setFillColor(HexColor(MUTED)); c.setFont("DJ", 7); c.drawCentredString(qx + qs / 2, top - qs - 19, "Code: " + A.code)
            tw = (qx - 14 if url else W - M) - M
            c.setFillColor(HexColor(SLATE)); s = fit(c, A.title, "Pop-B", 26, tw, 16); c.setFont("Pop-B", s); c.drawString(M, top - 24, A.title)
            y = top - 24 - 19
            if A.subtitle: c.setFillColor(HexColor(MUTED)); s2 = fit(c, A.subtitle, "DJ", 10.5, tw); c.setFont("DJ", s2); c.drawString(M, y, A.subtitle); y -= 17
            c.setFillColor(HexColor(SLATE)); c.setFont("Pop-M", 11.5); c.drawString(M, y, A.composer)
            c.setStrokeColor(HexColor(AMBER)); c.setLineWidth(2); c.line(M, y - 9, M + 46, y - 9)
            if A.tempo_word: c.setFillColor(HexColor(SLATE)); c.setFont("DJ-B", 11); c.drawString(M, H - HEAD - 2, A.tempo_word)
        c.setStrokeColor(HexColor(RULE)); c.setLineWidth(0.6); c.line(M, 30, W - M, 30)
        c.setFillColor(HexColor(MUTED)); c.setFont("Pop-M", 8); c.drawString(M, 19, "Alex Attard Music"); c.setFont("DJ", 8); c.drawRightString(W - M, 19, str(p))
        if p == 1 and A.credit:
            c.setFont("DJ", 5.6); lines = wrap(c, A.credit, "DJ", 5.6, W - 2 * M - 150)
            for i, ln in enumerate(lines[:2]): c.drawCentredString(W / 2, 22 - i * 7 + (3.5 if len(lines) > 1 else 0), ln)
        else:
            c.setFont("DJ", 7); c.drawCentredString(W / 2, 19, A.title + (" · " + A.composer if A.composer else ""))
        c.showPage()
    c.save(); buf.seek(0); return PdfReader(buf)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("file"); ap.add_argument("--out", required=True)
    for k in ("slug", "code", "title", "subtitle", "composer", "tempo-word", "credit", "patch"): ap.add_argument("--" + k, default="")
    ap.add_argument("--staff", type=float, default=18); ap.add_argument("--keep-breaks", action="store_true")
    ap.add_argument("--systems", type=int, default=0); ap.add_argument("--pages", type=int, default=0)
    A = ap.parse_args()
    patch = json.load(open(A.patch)) if A.patch else []
    work = tempfile.mkdtemp(prefix="aam-print-")
    try:
        music = PdfReader(engrave(A.file, A.staff, patch, A.keep_breaks, A.systems, A.pages, work)); n = len(music.pages)
        url = "https://alexattardmusic.com/play/?t=%s&c=%s" % (A.slug, re.sub(r"[^A-Z0-9]", "", A.code.upper())) if A.slug and A.code else ("https://alexattardmusic.com/play/?t=" + A.slug if A.slug else "")
        ov = overlay(n, A, url); w = PdfWriter()
        for i, pg in enumerate(music.pages): pg.merge_page(ov.pages[i]); w.add_page(pg)
        w.add_metadata({"/Title": A.title, "/Author": "Alex Attard Music", "/Subject": (A.composer + ". " + A.credit).strip()})
        os.makedirs(os.path.dirname(os.path.abspath(A.out)), exist_ok=True); w.write(A.out)
        print("%s: %d pages%s" % (A.out, n, ", QR " + url.split("&c=")[0] if url else ""))
    finally: shutil.rmtree(work, ignore_errors=True)
