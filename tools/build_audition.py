#!/usr/bin/env python3
"""Alex Attard Music: Alto sax audition piece 1, practice exercises.

Original exercises that train what an audition solo asks for (a slow 3/4 section at 63 and a 6/8 Allegro at 126, in the written key
of D minor): soft long tones, the scales and arpeggios of the key, two, three, four and five notes to a beat, chromatic runs, 6/8
tonguing patterns, sequences, measured trills and changes of meter. Every note here is ours: nothing is taken from the solo itself,
which the student reads from their own printed copy. The booklet does not name the solo.

  python3 tools/build_audition.py                                   # the PDF, no QR codes
  python3 tools/build_audition.py --code <book code> --publish <repo>

The book's code is never written in the repository."""
import hashlib, json, os, re, subprocess, sys
ARGS = sys.argv[1:]
CODE = ARGS[ARGS.index("--code") + 1] if "--code" in ARGS else None
REPO = ARGS[ARGS.index("--publish") + 1] if "--publish" in ARGS else None
sys.argv = [sys.argv[0], "alto"] + (["--code", CODE] if CODE else [])
import build_beginner as BB                                           # the house look, the QR image and the player's note parser
B = BB.B
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor, white
from reportlab.lib.styles import ParagraphStyle
from PIL import Image

W, H, M = B.W, B.H, B.M
CW = W - 2 * M
SLATE, AMBER, TINT, MUTED, RULE = B.SLATE, B.AMBER, B.TINT, B.MUTED, B.RULE
BOOK_ID, BOOK_TITLE, EDITION = "audition-piece-1-alto", "Alto sax audition piece 1: practice exercises", "Edition 2 · December 2026"
P_TIP = ParagraphStyle("tip", fontName="DJ", fontSize=9.2, leading=12.6, textColor=HexColor(SLATE))

# Every exercise carries dynamics and hairpins (Alex, 6 Dec 2026): a line with none teaches the fingers and not the sound.
TR = lambda a, b: " ".join([a + r"16(\p\<", b] + [a, b] * 4 + [a, b + ")"])    # a measured trill: twelve sixteenth notes, one 6/8 bar, growing
PAT = ["d''8 e'' f'' e'' f'' g''", "f''8 g'' a'' g'' a'' bes''", "a''8 g'' f'' g'' f'' e''"]
def art(bar, how, dyn=""):                                            # one 6/8 bar of six eighth notes in an articulation, a dynamic on its first note
    n = bar.split(); n[0] = n[0].replace("8", "")
    if how == "2+1": o = [n[0] + "8(", n[1] + ")", n[2] + "-.", n[3] + "(", n[4] + ")", n[5] + "-."]
    elif how == "3": o = [n[0] + "8(", n[1], n[2] + ")", n[3] + "(", n[4], n[5] + ")"]
    else: o = [n[0] + "8-."] + [x + "-." for x in n[1:]]
    o[0] += dyn
    return " ".join(o)
ART_DYN = {"2+1": [r"\f", "", "", "d''4. r4."], "3": [r"\p", "", r"\<", r"d''4.\f r4."], "short": [r"\mf", "", r"\>", r"d''4.\p r4."]}

# music: LilyPond, absolute pitch, WRITTEN for alto, bars separated by "|". marks: {bar index: text over that bar}.
EX = [
    dict(title="Long tones, soft starts", key="dm", time="3/4", tempo=63, bpl=8, drone=True,
         music=" | ".join(r"%s2.~\pp\< | %s2\mf\> r4\!" % (n, n) for n in ("d''", "a'", "f'", "d'", "f''", "a''", "d'''", "a'")),
         goal="♩ = 63, with the drone",
         tip="Start each note as softly as you can without the sound cracking, grow to a full medium sound by the bar line, and fade back to nothing "
             "by the rest, with a steady tuner needle the whole way. Breathe in the rest."),
    dict(title="D minor and F major in a slow three", key="dm", time="3/4", tempo=63, presets=[50, 63], bpl=4, marks={0: "D minor", 8: "F major"},
         music=r"d'8(\p\< e' f' g' a' bes') | cis''8( d'' e'' f'' g'' a'') | bes''8(\mf\> a'' g'' f'' e'' d'') | cis''8( bes' a' g' f' e') | d'2.\p | "
               r"d'8(\mp\< f' a' d'' f'' a'') | d'''4(\f\> a''8 f'' d'' a') | f'8( d' f' a' d''4)\p | "
               r"f'8(\mf\< g' a' bes' c'' d'') | e''8( f'' g'' a'' bes'' c''') | d'''8(\f\> c''' bes'' a'' g'' f'') | e''8( d'' c'' bes' a' g') | f'2.\mp | "
               r"f'8(\p\< a' c'' f'' a'' c''') | f'''4(\f\> c'''8 a'' f'' c'') | a'4(\p f'2)",
         goal="♩ = 50, then 63",
         tip="One breath for each slur. Grow as the line climbs and fade as it falls, as marked, and make every eighth note the same length, "
             "so the line sounds sung, not fingered."),
    dict(title="Two, three and four notes to a beat", key="dm", time="3/4", tempo=63, presets=[52, 63], bpl=4,
         music=r"d''4\mf e'' f'' | g''8 f'' e'' d'' cis'' e'' | \tuplet 3/2 { d''8 e'' f'' } \tuplet 3/2 { g''8 a'' g'' } \tuplet 3/2 { f''8 e'' d'' } | "
               r"a'16\< bes' c'' d'' e'' f'' g'' a'' g'' f'' e'' cis'' | d''4\f \tuplet 3/2 { e''8 f'' g'' } a''8 g'' | "
               r"f''16\> e'' d'' cis'' d''4 \tuplet 3/2 { e''8 d'' cis'' } | \tuplet 3/2 { d''8\mp\< f'' a'' } d'''16\f\> c''' bes'' a'' g''8 e'' | d''2.\p",
         goal="♩ = 52, then 63",
         tip="The click does not change: only the number of notes inside it does. Say \"1-and\", \"1-la-li\", \"1-e-and-a\" out loud once before you play, "
             "and land exactly on every beat. Keep the dynamics when the notes get faster."),
    dict(title="Five notes to a beat", key="dm", time="3/4", tempo=63, bpl=4, paper=True,
         music=r"\tuplet 5/4 { d''16(\p\< e'' f'' g'' a'') } \tuplet 5/4 { g''16(\mf\> f'' e'' d'' cis'') } d''4\p | "
               r"\tuplet 3/2 { d''8\< e'' f'' } \tuplet 5/4 { g''16( a'' bes'' a'' g'') } f''4\mf | "
               r"e''16\< f'' g'' a'' \tuplet 5/4 { bes''16(\f\> a'' g'' f'' e'') } \tuplet 3/2 { d''8 cis'' e'' } | d''2.\p",
         goal="♩ = 50, then 63, with a metronome",
         tip="Say a five-syllable word on each beat (\"u-ni-ver-si-ty\") and play one note per syllable, all five the same length. "
             "Do not rush the first three and wait on the last two."),
    dict(title="Chromatic runs, up and down", key="dm", time="2/4", tempo=60, presets=[60, 80, 100], bpl=4, marks={0: "From D", 8: "From A"},
         music=r"d'16(\p\< dis' e' f' fis' g' gis' a' | bes' b' c'' cis'' d'' dis'' e'' f'' | fis'' g'' gis'' a'' bes'' b'' c''' cis''' | d'''4)\f r4 | "
               r"d'''16(\f\> des''' c''' b'' bes'' a'' aes'' g'' | ges'' f'' e'' ees'' d'' des'' c'' b' | bes' a' aes' g' ges' f' e' ees' | d'4)\p r4 | "
               r"a'16(\mp\< ais' b' c'' cis'' d'' dis'' e'' | f'' fis'' g'' gis'' a''4)\f | a''16(\f\> aes'' g'' ges'' f'' e'' ees'' d'' | des'' c'' b' bes' a'4)\p",
         goal="♩ = 60, 80, 100, then as fast as it stays even",
         tip="Sharps going up, flats coming down, as printed solos write them. Use the side C and the chromatic F sharp fingerings. "
             "Spread the crescendo over the whole run: do not arrive at loud by the second bar."),
    dict(title="6/8 tonguing: three ways", key="dm", time="6/8", tempo=84, bpl=4, marks={0: "Slur two, tongue one", 4: "Slur three", 8: "All short"},
         music=" | ".join(" | ".join([art(b, how, ART_DYN[how][k]) for k, b in enumerate(PAT)] + [ART_DYN[how][3]]) for how in ("2+1", "3", "short")),
         goal="♩. = 84, 104, then 126",
         tip="Same notes three times: loud, then soft growing to loud, then medium fading to soft. Keep the air moving through the short notes: "
             "they are light, not pecked. Feel two big beats in every bar."),
    dict(title="Sequences in 6/8", key="dm", time="6/8", tempo=84, bpl=4, marks={0: "D minor", 8: "F major"},
         music=r"a''8(\f\> g'' f'') g''( f'' e'') | f''8( e'' d'') e''( d'' cis'') | d''8(\p\< e'' f'') e''( f'' g'') | f''8( g'' a'') g''( a'' bes'') | "
               r"a''8(\f bes'' a'') g''( a'' g'') | f''8(\> g'' f'') e''( f'' e'') | d''8( cis'' d'') e''( d'' cis'') | d''4.\p r4. | "
               r"f''8(\mf e'' d'') e''( d'' c'') | d''8( c'' bes') c''( bes' a') | bes'8(\< c'' d'') c''( d'' e'') | d''8( e'' f'') e''( f'' g'') | "
               r"a''4.~\f a''8 g''( f'') | e''8(\> f'' g'') f''( e'' d'') | c''8( d'' e'') f''( e'' g'') | f''4.\p r4.",
         goal="♩. = 84, 104, then 126",
         tip="Each three-note cell is the last one moved by a step: read the first note of each group and let the fingers follow the shape. "
             "The dynamics follow the line: softer as it falls, louder as it climbs."),
    dict(title="Measured trills", key="dm", time="6/8", tempo=60, presets=[90, 108, 126], bpl=4,
         music=" | ".join([TR("a''", "bes''"), r"a''2.\f\>", TR("c'''", "d'''"), r"c'''2.\f\>", TR("d'''", "e'''"), r"d'''2.\f\>",
                           r"a''8\mf r r a''16(\< bes'' a'' bes'' a'' g'') | a''4.\f r4."]),
         goal="♩. = 60, 72, then 84",
         tip="Count the trill first: twelve even notes to a bar, growing from soft to loud, then let the long note fade. "
             "When it is even at 84, play the long note as a free trill for its full length and stop it cleanly."),
    dict(title="Changing meter, steady eighth note", key="dm", time="6/8", tempo=84, bpl=5, paper=True,
         music=r"\time 6/8 d''8\f e'' f'' g'' a'' bes'' | \time 2/4 a''16\p\< g'' f'' e'' d'' e'' f'' g'' | \time 3/8 a''8\f g'' f'' | "
               r"\time 6/8 e''8\mf\> f'' g'' f'' e'' d'' | \time 2/4 cis''16\p d'' e'' f'' g'' f'' e'' cis'' | \time 3/4 d''4\< a' d' | "
               r"\time 6/8 d'8 f' a' d'' f'' a'' | \time 3/8 d'''8\f a'' f'' | \time 2/4 d''16\> e'' f'' g'' a'' g'' f'' e'' | \time 3/4 d''2.\p",
         goal="eighth note = 168, then 252, with a metronome clicking eighth notes",
         tip="The eighth note never changes speed: only the grouping does. Tap eighth notes on your knee and say the bar's count "
             "(\"1-2-3-4-5-6\", \"1-and-2-and\", \"1-2-3\") before you play it."),
]
for k, e in enumerate(EX): e["no"] = k + 1; e["slug"] = "audition-1-alto-%d-%s" % (k + 1, re.sub(r"[^a-z0-9]+", "-", e["title"].lower()).strip("-"))

DYN = re.compile(r"\\(pp|mp|mf|ff|p|f|<|>|!)(?![a-zA-Z])")
ABC_NOTE = re.compile(r"[=^_]*[A-Ga-g]")
def with_dynamics(e, abc):
    """The printed dynamics and hairpins, written into the player's ABC bars as decorations on the same notes."""
    out, hair = [], None
    for raw, bar in zip(e["music"].split("|"), abc):
        pre = ""
        if bar.startswith("[M:"): k = bar.index("]") + 2; pre, bar = bar[:k], bar[k:]
        marks = []
        for tok in raw.split():
            if tok in ("~", "}", "{", "\\tuplet", "3/2", "5/4"): continue
            plain = BB.STRIP.sub("", tok)
            if not plain or plain.startswith("r"): continue
            d = ""
            for m in DYN.findall(tok):
                if hair and m != hair: d += "!%s)!" % hair; hair = None
                if m in "<>": d += "!%s(!" % m; hair = m
                elif m != "!": d += "!%s!" % m
            marks.append(d)
        hits = list(ABC_NOTE.finditer(bar)); assert len(hits) == len(marks), (e["title"], raw, bar)
        for h, d in reversed(list(zip(hits, marks))): bar = bar[:h.start()] + d + bar[h.start():]
        out.append(pre + bar)
    if hair:                                                          # a hairpin still open at the end closes on the last note
        mask = lambda b: re.sub(r"![^!]*!|\[M:[^\]]*\]", lambda m: "!" * len(m.group()), b)
        k = max(i for i, b in enumerate(out) if ABC_NOTE.search(mask(b))); h = list(ABC_NOTE.finditer(mask(out[k])))[-1]
        out[k] = out[k][:h.start()] + "!%s)!" % hair + out[k][h.start():]
    return out


def to_tune(e):
    import gen_study as g
    num, den = [int(x) for x in e["time"].split("/")]; bpb = num * 4 // den; group = 1.5 if e["time"] == "6/8" else 1.0
    wkey, minor = BB.key_of(e["key"]); below = BB.BELOW["alto"]; wk = g.parse_note(wkey)
    ev, abc, marks, roots = BB.parse_part(e, e["music"], bpb, wk, below, minor, group); seq = BB.parse_part.seq
    if e["time"] == "6/8": abc[0] = "[M:6/8] " + abc[0]
    abc = with_dynamics(e, abc)
    home, last, chords = (wk.pc - below) % 12, None, []
    for r in roots:
        if r is not None: last = r
        rr = (last if last is not None else home) if e.get("drone") else home
        chords.append([dict(sym=BB.PCS[rr], beats=bpb, root=rr, degs=[0, 2, 4, 5, 7, 9, 11], scale="Ionian (major)")])
    T = round(e["tempo"] * 1.5) if e["time"] == "6/8" else e["tempo"]
    pre = e.get("presets") or ([63, 72, 80] if e.get("drone") else None) or ([T, round(104 * 1.5), round(126 * 1.5)] if e["time"] == "6/8" else [T - 12, T, T + 12] if T == 63 else [T, T + 20, T + 40])
    sec = dict(id="notes", title="Notes", tab="Notes", desc=e["tip"].rstrip("."), rh=ev, lh=[], abc=dict(rh=abc, marks=marks), learn=seq)
    tune = dict(format="aam-tune/1", slug=e["slug"], title="%d · %s" % (e["no"], e["title"]), subtitle=BOOK_TITLE, instrument="alto",
                concert_key=BB.PCS[home] + ("m" if minor else ""), native=g.INSTRUMENTS["alto"][1] % 12, style="drone" if e.get("drone") else "click", keys="off",
                hide=["chords", "solo", "names"], hear=True, first_bar=1, chart_tempo=pre[0] if T == 63 and not e.get("drone") else T, tempo_presets=pre, form=[], bars=chords,
                sections=[sec], notation=dict(key=wkey + ("m" if minor else ""), staves="treble"), page=e.get("page", 1),
                source="Written for this booklet by Alex Attard Music.")
    if bpb != 4: tune["meter"] = [bpb, 4]
    if e["time"] == "6/8": tune["time"] = "6/8"
    return tune


def publish(repo):
    ip = os.path.join(repo, "index.json"); idx = json.load(open(ip))
    h = hashlib.sha256(("aam:" + re.sub(r"[^A-Z0-9]", "", CODE.upper())).encode()).hexdigest()
    clash = [p["id"] for p in idx["pdfs"] if p.get("hash") == h and p["id"] != BOOK_ID]; assert not clash, "that code is already used by " + clash[0]
    slugs = []
    for e in EX:
        if e.get("paper"): continue
        tune = to_tune(e); json.dump(tune, open(os.path.join(repo, "tunes", e["slug"] + ".json"), "w"), ensure_ascii=False, separators=(",", ":"))
        idx["tunes"][e["slug"]] = dict(title=tune["title"], subtitle=tune["subtitle"]); slugs.append(e["slug"])
    old = next((p for p in idx["pdfs"] if p["id"] == BOOK_ID), None)
    kept = [x for x in (old["tunes"] if old else []) if x not in slugs]
    entry = dict(id=BOOK_ID, title=BOOK_TITLE, hash=h, tunes=slugs + kept, contents=[dict(title="Practice exercises", items=slugs)])
    rest = [p for p in idx["pdfs"] if p["id"] != BOOK_ID]; at = next((i for i, p in enumerate(rest) if p.get("free")), len(rest))
    idx["pdfs"] = rest[:at] + [entry] + rest[at:]
    json.dump(idx, open(ip, "w"), ensure_ascii=False, indent=1)
    print("published %d exercises for %s" % (len(slugs), BOOK_TITLE))


# ---------------------------------------------------------------- engraving
def ex_ly(e, size=18):
    bars = [b.strip() for b in e["music"].split("|")]; out = []
    for i, b in enumerate(bars):
        if i in e.get("marks", {}):
            b = re.sub(r"^((?:\\time \S+ )?\S+)", lambda m: m.group(1) + '^\\markup \\with-color "' + AMBER + '" \\sans \\bold \\fontsize #-1 "' + e["marks"][i] + '"', b, count=1)
        out.append(b)
        out.append("\\break" if (i + 1) % e["bpl"] == 0 and i < len(bars) - 1 else "|")
    return ('\\version "2.24.0"\n#(set-global-staff-size %s)\n\\header { tagline = ##f }\n'
            '\\paper { indent = 0 paper-width = 180\\mm line-width = 176\\mm left-margin = 2\\mm top-margin = 4\\mm paper-height = 600\\mm ragged-bottom = ##t ragged-last-bottom = ##t print-page-number = ##f\n'
            '  #(define fonts (set-global-fonts #:roman "DejaVu Sans" #:sans "Poppins" #:factor (/ staff-height pt 20)))\n'
            '  system-system-spacing = #\'((basic-distance . 14) (minimum-distance . 12) (padding . 1.4) (stretchability . 0)) }\n'
            '\\layout { ragged-last = ##f \\context { \\Score \\omit BarNumber \\override TupletBracket.bracket-visibility = ##f } }\n'
            '\\new Staff { \\key d \\minor \\time %s %s \\bar "|." }\n' % (size, e["time"], " ".join(out).rstrip("| ")))


def render(src):
    h = hashlib.md5(src.encode()).hexdigest()[:14]; base = os.path.join(BB.CACHE, "aud" + h); png = base + ".t.png"
    if not os.path.exists(png):
        open(base + ".ly", "w").write(src)
        r = subprocess.run(["lilypond", "-s", "--png", "-dresolution=300", "-o", base, base + ".ly"], capture_output=True, text=True)
        assert os.path.exists(base + ".png"), r.stderr[-800:]
        if "error" in r.stderr.lower() or "warning" in r.stderr.lower(): print("LilyPond:", r.stderr[-500:])
        im = Image.open(base + ".png").convert("RGB"); bb = Image.eval(im.convert("L"), lambda v: 255 - v).getbbox()
        im.crop((0, max(0, bb[1] - 6), im.width, bb[3] + 6)).save(png)
    return png


def footer(c, n):
    c.setStrokeColor(HexColor(RULE)); c.setLineWidth(0.6); c.line(M, 40, W - M, 40)
    c.setFont("Pop-M", 8.5); c.setFillColor(HexColor(SLATE)); c.drawString(M, 28, "Alex Attard Music")
    c.setFont("DJ", 7.4); c.setFillColor(HexColor(MUTED)); c.drawCentredString(W / 2, 28, "Alto sax audition piece 1  ·  practice exercises  ·  " + EDITION)
    c.setFont("Pop-B", 9); c.setFillColor(HexColor(AMBER)); c.drawRightString(W - M, 28, str(n))


QS = 54
FOOT = 52                                                            # nothing is drawn below this line but the footer
def block_h(e, png):
    im = Image.open(png); mh = CW * im.height / im.width
    p, ph = BB.para_h(e["tip"], CW - QS - 44, P_TIP)
    return max(QS + 10, 20 + 13 + ph + 6) + mh + 20, mh, p, ph


def draw_block(c, e, png, y):
    total, mh, p, ph = block_h(e, png)
    c.setFillColor(HexColor(AMBER)); c.circle(M + 11, y - 12, 11, stroke=0, fill=1)
    c.setFillColor(white); c.setFont("Pop-B", 11.5); c.drawCentredString(M + 11, y - 16, str(e["no"]))
    c.setFillColor(HexColor(SLATE)); c.setFont("Pop-B", 13.5); c.drawString(M + 30, y - 16.5, e["title"])
    c.setFillColor(HexColor(AMBER)); B.draw_mixed(c, M + 30, y - 30, e["goal"], "Pop-M", 8.6)
    p.drawOn(c, M + 30, y - 36 - ph)
    qx = W - M - QS
    if e.get("paper") or not CODE:
        if e.get("paper"):
            c.setStrokeColor(HexColor(RULE)); c.setLineWidth(0.8); c.roundRect(qx, y - QS + 6, QS, QS - 8, 5, stroke=1, fill=0)
            c.setFillColor(HexColor(MUTED)); c.setFont("Pop-M", 6.6); c.drawCentredString(qx + QS / 2, y - 21, "On paper"); c.drawCentredString(qx + QS / 2, y - 30, "only")
    else:
        c.drawImage(BB.qr_img(e["slug"]), qx, y - QS + 2, QS, QS)
        c.setFillColor(HexColor(AMBER)); c.setFont("Pop-B", 5.4); c.drawCentredString(qx + QS / 2, y - QS - 4, " ".join("PLAY ALONG"))
    top = y - max(QS + 10, 20 + 13 + ph + 6)
    c.drawImage(png, M, top - mh, CW, mh)
    return total


def main():
    for e in EX:
        if not e.get("paper"): to_tune(e)                             # every exercise must parse before anything is drawn
    pngs = [render(ex_ly(e)) for e in EX]
    out = os.path.join(B.OUT, "Alto_Sax_Audition_Piece_1_Practice_Exercises.pdf")
    c = canvas.Canvas(out, pagesize=letter); c.setTitle(BOOK_TITLE); c.setAuthor("Alex Attard Music")
    # the title block
    # The series' own page heading, B.header() in build_book.py (17 Dec 2026): the small spaced amber line, the title at 26 pt and the
    # amber rule, as on the text pages of the Welcome and Beginner Booklets. It was a look-alike drawn here (title 25 pt on top, the
    # subtitle in amber under it, a shorter and thinner rule).
    top = B.header(c, "Practice exercises", "Alto sax audition piece 1", H - M)
    intro = ("Nine short exercises that train what the audition solo asks for: a soft, sung slow section in three at ♩ = 63 and a light 6/8 Allegro at ♩. = 126. "
             "Do numbers 1 to 5 before you play the slow section and 5 to 9 before the Allegro, then play the solo from your own copy. "
             "Scan a code to open the exercise in the player: it clicks, plays the notes, and listens to you in Learn mode."
             + ("  Code for the whole booklet: <b>%s</b>." % CODE if CODE else ""))
    p, ph = BB.para_h(intro, CW, ParagraphStyle("intro", fontName="DJ", fontSize=9.6, leading=13.6, textColor=HexColor(SLATE)))
    p.drawOn(c, M, top - ph); y = top - ph - 14                      # 14, not 18: the heading is 8 pt taller, and page 1 with the code line had 7 pt to spare
    plan = [("Warm up, 3 minutes", "Exercise 1 with the drone and the tuner."),
            ("Slow section, 7 minutes", "Exercises 2, 3 and 4 at the slower tempo, then once at 63. Then the slow section of the solo, from your copy."),
            ("Fingers, 5 minutes", "Exercise 5: one tempo up from yesterday only if every note was even."),
            ("Allegro, 10 minutes", "Exercises 6, 7 and 8 at 84, then the Allegro of the solo at the same tempo. Move to 104, then 126, over the weeks, not in one day."),
            ("Finish, 5 minutes", "Exercise 9, then both audition excerpts once through without stopping, as if the panel were listening. Record it and listen back.")]
    rows = [BB.para_h("<b>%s.</b>  %s" % r, CW - 36, P_TIP) for r in plan]
    need = 44 + sum(h + 7 for _, h in rows) + 10
    # Pages are planned first and drawn after, as Page.flush() in build_beginner.py does for the other books (15-16 Dec 2026): blocks
    # on a page that is not the last are spread by a few points (8 at most a gap), and 70 pt or more still empty at the foot of a page
    # becomes the house staff paper (BB.manuscript), so no page ends with a large empty band.
    pages, cur, yy = [], [], y
    for e, png in zip(EX, pngs):
        h = block_h(e, png)[0]
        if cur and yy - h < FOOT: pages.append((cur, yy)); cur, yy = [], H - M
        cur.append((e, png)); yy -= h
    box = yy - 10 - need >= FOOT                                     # the session plan goes under the last exercise if it fits
    pages.append((cur, yy - (10 + need if box else 0)))
    for k, (blocks, low) in enumerate(pages):
        page = k + 1; y = y if k == 0 else H - M; last = k == len(pages) - 1
        spare = low - FOOT
        extra = 0.0 if last or len(blocks) < 2 else min(8.0, spare / (len(blocks) - 1))
        for i, (e, png) in enumerate(blocks):
            if i: y -= extra
            e["page"] = page
            y -= draw_block(c, e, png, y)
        if last and box:
            y -= 10
            c.setFillColor(HexColor(TINT)); c.roundRect(M, y - need, CW, need, 8, stroke=0, fill=1)
            c.setFillColor(HexColor(SLATE)); c.setFont("Pop-B", 12.5); c.drawString(M + 18, y - 26, "A 30-minute session")
            yy = y - 40
            for p_, h_ in rows: p_.drawOn(c, M + 18, yy - h_); yy -= h_ + 7
            y -= need
        left = y - FOOT
        if left >= 70: BB.manuscript(c, y - BB.GAP - 4, left - BB.GAP - 4)
        footer(c, page)
        if not last: c.showPage()
    c.save()
    print(out, page, "pages")
    if REPO:
        assert CODE, "give --code with --publish"
        publish(REPO)


if __name__ == "__main__":
    main()
