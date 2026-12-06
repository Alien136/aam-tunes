#!/usr/bin/env python3
"""Score reader, step 3: from the two engines' readings (tools/read_score.py) to a VERIFIED score in the player.

The engines are good at pitches and poor at rhythm; a person or Claude reading the picture is the opposite. So the verified
score is WRITTEN (by Claude from the bar's picture, or by Alex on the review page) and this tool CHECKS it:
  arithmetic   every voice of every bar adds up to the bar
  pitches      every written note was also read by at least one engine, and no note that BOTH engines read is left out
A bar that passes both is "verified". A bar that fails a pitch check but was looked at again is "by eye" (it carries a note
saying why). Anything else is "doubt" and goes to the top of the review page with its picture.

  python3 tools/score_verify.py sheet   DIR --bars 1-10      what the engines read, in left-to-right order, as a writing aid
  python3 tools/score_verify.py check   DIR [--apply corrections.json]   check DIR/verified.json, write DIR/review.html
  python3 tools/score_verify.py publish DIR --repo . [--code XXX-0000]   the verified bars as a player piece (both hands)

DIR is the folder read_score.py wrote (tools/out/scores/<name>). DIR/verified.json is the score:
  { "title", "composer", "slug", "key": "G", "meter": "4/4", "tempo": 69, "source": "...",
    "bars": { "1": { "rh": "...", "lh": "...", "eye": "why the engines were overruled (optional)" }, ... } }
Each hand is ABC with the SIXTEENTH as the unit (L:1/16): G2 is an eighth, G4 a quarter, G/2 a thirty-second; chords [GBd]2;
rests z; ties -; (3abc is three in the time of two, (6:4:6 six in the time of four; voices of one hand are separated by " & "
and each must fill the bar (use x for a rest that is not printed). Accidentals last for the bar, per voice, as in print.

What the player shows is one line of rhythm per hand (its cursor needs that): notes of two voices in one hand are drawn in
the order they start. What it PLAYS keeps every note's real length. Scores and readings are never committed (tools/out/);
only a public-domain piece's published tune is.
"""
import argparse, hashlib, html, json, os, re, sys, zipfile
from fractions import Fraction as F

LET = "CDEFGAB"; NAT = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
SHARPS, FLATS = "FCGDAEB", "BEADGCF"
KEYS = {"C": 0, "G": 1, "D": 2, "A": 3, "E": 4, "B": 5, "F": -1, "Bb": -2, "Eb": -3, "Ab": -4, "Db": -5,
        "Am": 0, "Em": 1, "Bm": 2, "F#m": 3, "C#m": 4, "G#m": 5, "Dm": -1, "Gm": -2, "Cm": -3, "Fm": -4, "Bbm": -5}
TOK = re.compile(r"\s+|!([^!]+)!|\[K:[^\]]*\]|\{[^}]*\}|\((\d)(?::(\d)?(?::(\d))?)?|\[([^\]]+)\]([\d/]*)(-?)|(\.?)(\^\^|__|[_=^]?)([A-Ga-gzx])([,']*)([\d/]*)(-?)|[()]")
NOTE = re.compile(r"(\^\^|__|[_=^]?)([A-Ga-g])([,']*)")
ACC = {"^": 1, "^^": 2, "_": -1, "__": -2, "=": 0}


def keysig(key):
    n = KEYS[key]
    return {l: 1 for l in SHARPS[:n]} if n > 0 else {l: -1 for l in FLATS[:-n]} if n < 0 else {}


def length(txt):                                   # in sixteenths
    if not txt: return F(1)
    num, slash, den = txt.partition("/")
    return F(int(num) if num else 1, (int(den) if den else 2) if slash else 1)


def parse_voice(text, ks, bar_no, hand):
    """One voice of one hand -> [(start, length, [(letter, accidental, octave, midi)] or None, tie, decorations)] in sixteenths."""
    t, alt, out, tup, pos, deco = F(0), {}, [], None, 0, []
    while pos < len(text):
        m = TOK.match(text, pos)
        if not m: raise ValueError("bar %s %s: cannot read %r" % (bar_no, hand, text[pos:pos + 20]))
        pos = m.end(); tok = m.group(0)
        if m.group(1): deco.append(m.group(1)); continue
        if m.group(2):                                 # (p:q:r  p notes in the time of q, for the next r notes
            p = int(m.group(2)); q = int(m.group(3)) if m.group(3) else {2: 3, 3: 2, 4: 3, 6: 2}.get(p, 2); r = int(m.group(4)) if m.group(4) else p
            tup = [F(q, p), r]; continue
        chord, single = m.group(5), m.group(10)
        if not chord and not single: continue
        dtxt, tie = (m.group(6), m.group(7)) if chord else (m.group(12), m.group(13))
        d = length(dtxt)
        if tup: d *= tup[0]; tup[1] -= 1; tup = tup if tup[1] else None
        if single in ("z", "x"): out.append((t, d, None, False, [single])); t += d; deco = []; continue
        notes = []
        for a, l, o in (NOTE.findall(chord) if chord else [(m.group(9), single, m.group(11))]):
            L = l.upper(); octv = (5 if l.islower() else 4) + o.count("'") - o.count(","); name = (L, octv)
            if a: alt[name] = ACC[a]
            acc = alt.get(name, ks.get(L, 0)); notes.append((L, acc, octv, 12 * (octv + 1) + NAT[L] + acc))
        out.append((t, d, notes, bool(tie), deco + (["staccato"] if m.group(8) else []))); t += d; deco = []
    return out, t


def parse_hand(text, ks, bar_len, bar_no, hand):
    voices, problems = [], []
    for vi, v in enumerate(text.split("&")):
        ev, total = parse_voice(v.strip(), ks, bar_no, hand)
        if total != bar_len: problems.append("%s voice %d is %s sixteenths, not %s" % (hand, vi + 1, total, bar_len))
        voices.append(ev)
    return voices, problems


def midi_of(name):                                 # "F#3", "C-3" (music21 writes a flat as "-")
    m = re.match(r"^([A-G])([#\-]*)(-?\d+)$", name)
    if not m:
        m = re.match(r"^([A-G])(#+|-+)?(\d+)$", name)
    step, acc, octv = m.group(1), m.group(2) or "", int(m.group(3))
    return 12 * (octv + 1) + NAT[step] + acc.count("#") - acc.count("-")


NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
def pname(m): return NAMES[m % 12] + str(m // 12 - 1)


def load(DIR):
    score = json.load(open(os.path.join(DIR, "verified.json"), encoding="utf-8"))
    rp = os.path.join(DIR, "report.json")                    # a score taken from a digital file (tools/score_from_xml.py) has no engine readings
    report = json.load(open(rp, encoding="utf-8")) if os.path.exists(rp) else {"bars": []}
    return score, {b["bar"]: b for b in report["bars"]}


def check_bar(no, bar, eng, ks, bar_len, exact=False):
    """-> dict(status, flags, voices per hand)"""
    flags, hands = [], {}
    for hand in ("rh", "lh"):
        try:
            hands[hand], pr = parse_hand(bar.get(hand, ""), ks, bar_len, no, hand); flags += pr
        except ValueError as e:
            hands[hand] = []; flags.append(str(e))
    mine = {n[3] for h in hands.values() for v in h for ev in v if ev[2] for n in ev[2]}
    arithmetic = not flags
    if eng:
        A = {midi_of(x) for s in eng["staves"] for x in s["audiveris"]}; H = {midi_of(x) for s in eng["staves"] for x in s["homr"]}
        unsupported = sorted(mine - (A | H)); missing = sorted((A & H) - mine) if (A and H) else []
        if not A and not H: flags.append("neither engine read this bar")
        elif not (A and H): flags.append("only one engine read this bar")
        if unsupported: flags.append("written but read by neither engine: " + " ".join(pname(m) for m in unsupported))
        if missing: flags.append("read by both engines but not written: " + " ".join(pname(m) for m in missing))
    elif not exact: flags.append("no engine reading for this bar")
    status = "verified" if not flags else "by eye" if (arithmetic and bar.get("eye")) else "doubt"
    return dict(status=status, flags=flags, hands=hands, arithmetic=arithmetic)


# ---------------------------------------------------------------- sheet: the engines' readings as a writing aid
def columns(measure_xml):
    """Audiveris's notes of one bar, left to right: per staff [(x, [names], type, flags)]."""
    out = {1: [], 2: []}
    for n in re.finditer(r"<note\b([^>]*)>(.*?)</note>", measure_xml, re.S):
        attrs, body = n.group(1), n.group(2)
        x = re.search(r'default-x="(-?[\d.]+)"', attrs); x = float(x.group(1)) if x else None
        staff = int((re.search(r"<staff>(\d)</staff>", body) or [0, "1"])[1]); typ = (re.search(r"<type>([^<]+)</type>", body) or [0, "?"])[1]
        typ = {"whole": "1", "half": "2", "quarter": "4", "eighth": "8", "16th": "16", "32nd": "32"}.get(typ, typ) + "." * body.count("<dot")
        fl = ("t" if "<time-modification>" in body else "") + ("~" if '<tie type="start"' in body else "") + ("g" if "<grace" in body else "")
        fl += ("^" if "<stem" in body and ">up<" in body else "v" if "<stem" in body else "")
        if "<rest" in body: out[staff].append([x if x is not None else -1, ["r"], typ, fl]); continue
        p = re.search(r"<step>([A-G])</step>(?:\s*<alter>(-?\d)</alter>)?\s*<octave>(\d)</octave>", body)
        name = p.group(1) + {"1": "#", "-1": "b", "2": "##", "-2": "bb"}.get(p.group(2) or "", "") + p.group(3)
        if "<chord" in body and out[staff]: out[staff][-1][1].append(name)
        else: out[staff].append([x, [name], typ, fl])
    for st in out: out[st].sort(key=lambda c: c[0])
    return out


def sheet(DIR, first, last):
    report = json.load(open(os.path.join(DIR, "report.json"), encoding="utf-8")); eng = {b["bar"]: b for b in report["bars"]}
    z = zipfile.ZipFile(os.path.join(DIR, "audiveris.mxl")); x = z.read([n for n in z.namelist() if n.endswith(".xml") and "META" not in n][0]).decode()
    part = re.search(r"<part id.*?</part>", x, re.S).group(0); ms = re.findall(r"<measure\b.*?</measure>", part, re.S)
    for no in range(first, last + 1):
        b = eng.get(no); print("=" * 8, "bar", no, "page", b and b["page"], "agreement", b and b["agreement"])
        if no - 1 < len(ms):
            cols = columns(ms[no - 1])
            for st, nm in ((1, "RH"), (2, "LH")):
                print(" A %s: %s" % (nm, "  ".join("%s:%s%s" % ("+".join(c[1]), c[2], c[3]) for c in cols[st])))
        if b:
            for k, nm in ((0, "RH"), (1, "LH")): print(" H %s: %s" % (nm, " ".join(b["staves"][k]["homr"])))


# ---------------------------------------------------------------- flatten: one rhythm line per hand for the player's notation
GRID = 12                                          # grid units per sixteenth (a triplet sixteenth is 8, a thirty-second 6)
PLAIN = [192, 144, 96, 72, 48, 36, 24, 18, 12, 6, 3]      # note values the drawing can show as one note (in grid units)


def spell_token(notes, state, ks):
    def one(n):
        L, acc, octv, _ = n; cur = state.get((L, octv), ks.get(L, 0)); a = ""
        if acc != cur: a = {2: "^^", 1: "^", -1: "_", -2: "__", 0: "="}[acc]; state[(L, octv)] = acc
        return a + (L if octv <= 4 else L.lower()) + "," * max(0, 4 - octv) + "'" * max(0, octv - 5)
    names = [one(n) for n in sorted(notes, key=lambda n: n[3])]
    return "[" + "".join(names) + "]" if len(names) > 1 else names[0]


def len8(units):                                   # grid units -> ABC length with L:1/8 (an eighth is 24 units)
    f = F(units, 24)
    return "" if f == 1 else str(f.numerator) if f.denominator == 1 else ("/%d" % f.denominator if f.numerator == 1 else "%d/%d" % (f.numerator, f.denominator))


def flatten(voices, ks, bar_units):
    """Voices of one hand -> one ABC bar (L:1/8) and the number of note heads groups drawn."""
    starts = {}                                    # onset -> (notes, longest real length, decorations)
    for v in voices:
        held = set()
        for t, d, notes, tie, deco in v:
            if notes:
                fresh = [n for n in notes if n[3] not in held]            # the second half of a tie is not drawn again
                held = {n[3] for n in notes} if tie else set()
                if fresh:
                    s = starts.setdefault(int(t * GRID), [[], 0, []]); s[0] += [n for n in fresh if n[3] not in {x[3] for x in s[0]}]; s[1] = max(s[1], int(d * GRID)); s[2] += deco
                    if tie and int((t + d) * GRID) >= bar_units: s[2] = s[2] + ["tie"]          # tied over the bar line: the tie is drawn, and the next bar shows the note again
            else: held = set()
    onsets = sorted(starts); segs = []             # (start, length, notes or None, decorations)
    inbeat = {}
    for o in onsets: inbeat.setdefault(o // 48, set()).add(o % 48)
    # a beat of eighth-note triplets (three to the quarter note). A sixteenth after the third triplet (a dotted rhythm in another voice, as in
    # the Moonlight Sonata) cannot be drawn on one rhythm line: it is drawn as the second half of the third triplet. The sound keeps the real time.
    tri8 = {b for b, os in inbeat.items() if os & {16, 32} and os <= {0, 16, 32, 36} and (36 not in os or 32 in os)}
    def rest(s0, u):                               # a rest is cut at the beat (and at the half beat inside a triplet), so every group can be written
        while u > 0:
            if s0 // 48 in tri8 and not (s0 % 48 == 0 and u >= 48):
                take = min(u, 16 - s0 % 16); segs.append((s0, take, None, [])); s0 += take; u -= take; continue
            if s0 % 48 == 0 and u in PLAIN: segs.append((s0, u, None, [])); return
            edge = (s0 // 48 + 1) * 48 if s0 % 24 == 0 and s0 % 48 + min(u, 48) > 24 and (s0 % 48 == 0 or u >= 24) else (s0 // 24 + 1) * 24
            take = min(u, edge - s0); segs.append((s0, take, None, [])); s0 += take; u -= take
    pos = 0
    for i, o in enumerate(onsets):
        if o > pos: rest(pos, o - pos)
        nxt = onsets[i + 1] if i + 1 < len(onsets) else bar_units
        show = min(nxt - o, starts[o][1])              # a note is drawn up to the next note of the hand, or for its own length when a rest follows
        late = o // 48 in tri8 and o % 48 == 36
        if o // 48 in tri8 and o % 48 == 32 and nxt == o + 4: segs.append((o, 8, starts[o][0], [x for x in starts[o][2] if x != "tie"]))
        elif late and show <= 12: segs.append((o + 4, 8, starts[o][0], starts[o][2]))
        elif o % 3 == 0 and show % 3 == 0 and not late and not (o // 48 in tri8 and show < 48): segs.append((o, show, starts[o][0], starts[o][2]))
        else:                                          # a note that starts or ends inside a triplet: cut at the half beat (at the beat in eighth-note triplets) and tie the pieces
            s0, u, first = o, show, True
            if late: segs.append((o + 4, 8, starts[o][0], [x for x in starts[o][2] if x != "tie"] + ["tie"])); s0, u, first = o + 12, show - 12, False
            while u > 0:
                step = 48 if s0 // 48 in tri8 else 24
                edge = (s0 // step + 1) * step; take = min(u, edge - s0) if (s0 % step or u % step or u < step) else u
                if step == 48 and s0 % 16 == 0 and take > 16 and take % 48: take = 16 if take < 32 or s0 % 48 else 32
                if s0 % 24 == 0 and take % 3 == 0 and take not in PLAIN: take = max(p for p in PLAIN if p <= take)
                segs.append((s0, take, starts[o][0], ([x for x in starts[o][2] if x != "tie"] if first else []) + (["tie"] if (u - take > 0 or "tie" in starts[o][2]) else []))); s0 += take; u -= take; first = False
        if nxt - o > show: rest(o + show, nxt - o - show)
        pos = nxt
    if pos < bar_units: rest(pos, bar_units - pos)
    segs.sort(key=lambda x: x[0])
    state, parts, i, heads = {}, [], 0, 0
    def emit(start, units, notes, deco, written=None):
        txt = "".join("!%s!" % d for d in deco if d in ("tenuto", "accent", "fermata", ">")) + ("." if "staccato" in deco else "") if notes else ""
        return txt + (spell_token(notes, state, ks) if notes else "z") + len8(written if written is not None else units) + ("-" if notes and "tie" in deco else "")
    while i < len(segs):
        s, u, notes, deco = segs[i]
        plain = s % 3 == 0 and u % 3 == 0
        if plain and u in PLAIN: parts.append((s, emit(s, u, notes, deco))); heads += 1 if notes else 0; i += 1; continue
        if plain:                                  # an odd length: split into values that exist, tied
            first = next(p for p in PLAIN if p <= u and (s % 48 == 0 or p <= 48 - s % 48 or s % 48 + p <= 48))
            parts.append((s, emit(s, first, notes, deco) + ("-" if notes else ""))); heads += 1 if notes else 0
            segs[i] = (s + first, u - first, notes, []); continue
        done = False
        for W in (24, 48, 96, 12):                 # a triplet group: three parts in the time of two (sixteenths, eighths, quarters, thirty-seconds)
            if s % W: continue
            j, tot = i, 0
            while j < len(segs) and tot < W: tot += segs[j][1]; j += 1
            unit = W // 3
            if tot == W and all(x[1] % unit == 0 for x in segs[i:j]) or (W == 48 and tot == W and s // 48 in tri8 and all(x[1] % 8 == 0 for x in segs[i:j])):
                grp = segs[i:j]; n = len(grp)
                parts.append((s, ("(3" if n == 3 else "(3:2:%d" % n) + "".join(emit(x[0], x[1], x[2], x[3], written=x[1] * 3 // 2) for x in grp)))
                heads += sum(1 for x in grp if x[2]); i = j; done = True; break
        if not done: raise ValueError("cannot write a length of %d/%d sixteenth at %d/%d" % (u, GRID, s, GRID))
    txt = ""
    for k, (st, part) in enumerate(parts): txt += (" " if k and st // 48 != parts[k - 1][0] // 48 else "") + part
    return txt, heads


def events(voices, bar_no, bpb, vel=84, open_ties=None):
    out = []
    for v in voices:
        for t, d, notes, tie, deco in v:
            if not notes: continue
            for n in notes:
                key = n[3]
                if open_ties is not None and key in open_ties and abs(open_ties[key][0] + open_ties[key][2] - ((bar_no - 1) * bpb + float(t) / 4)) < 1e-6:
                    ev = open_ties.pop(key); ev[2] = round(ev[2] + float(d) / 4, 4)
                else: ev = [round((bar_no - 1) * bpb + float(t) / 4, 4), n[3], round(float(d) / 4 * (0.5 if "staccato" in deco else 1), 4), vel + (12 if ("accent" in deco or "tenuto" in deco or ">" in deco) else 0)]; out.append(ev)
                if tie and open_ties is not None: open_ties[key] = ev
    return out


# ---------------------------------------------------------------- check + review page
PAGE = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Score review: %(title)s</title>
<script src="https://cdn.jsdelivr.net/npm/abcjs@6.4.4/dist/abcjs-basic-min.js"></script>
<style>body{font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:#14171a;background:#f3f7fa}main{max-width:1100px;margin:0 auto;padding:18px 16px 60px}
h1{font-size:24px;margin:0 0 4px}.sum{color:#536471;margin:0 0 14px}.bar{background:#fff;border:1px solid #d6e6f2;border-radius:12px;padding:12px;margin:0 0 12px;display:grid;gap:10px}
.bar.doubt{border-color:#e0a23b;background:#fffaf0}.head{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.no{font-weight:700;font-size:18px}
.chip{font-size:12.5px;font-weight:600;border-radius:99px;padding:2px 10px}.verified{background:#e2f5ec;color:#0b5c41}.eye{background:#e3f0fb;color:#0c5a8a}.doubt .chip.st{background:#fdeacc;color:#7a4a00}
.cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:start}@media(max-width:760px){.cols{grid-template-columns:1fr}}
img{max-width:100%%;background:#fff;border:1px solid #e3e9ee;border-radius:6px}.fl{color:#8a4b00;font-size:13.5px;margin:0;padding-left:18px}.why{color:#0c5a8a;font-size:13.5px;margin:0}
textarea{width:100%%;font:13px/1.4 ui-monospace,Menlo,Consolas,monospace;border:1px solid #c9d6e0;border-radius:6px;padding:6px;box-sizing:border-box}label{font-size:12.5px;color:#536471;font-weight:600}
button{font:600 14px system-ui;border:1px solid #c9d6e0;background:#fff;border-radius:8px;padding:7px 12px;cursor:pointer}button.go{background:#0c77ba;border-color:#0c77ba;color:#fff}
details{font-size:12.5px;color:#536471}.tools{position:sticky;top:0;background:#f3f7fa;padding:8px 0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;z-index:2}.err{color:#b3261e;font-size:13px}</style>
<main><h1>%(title)s</h1><p class=sum>%(summary)s</p>
<div class=tools><button id=only>Show only the bars in doubt</button><button class=go id=dl>Download my corrections</button><span id=cnt class=sum style="margin:0"></span></div>
<p class=sum>Left: the scan. Right: what was written, drawn again. If they differ, fix the text under the bar (the unit is a sixteenth: G2 is an eighth, [GBd]4 a quarter chord, z a rest, (3abc a triplet, " &amp; " separates two voices in one hand) and the drawing updates. When you are done, download the corrections and send the file to Claude.</p>
<div id=bars></div></main>
<script>
var DATA = %(data)s, KEY = %(key)s, METER = %(meter)s, fixes = {};
function draw(el, b) {
  var conv = function (t) { return t; };
  var abc = "X:1\\nL:1/16\\nM:" + METER + "\\nK:" + KEY + "\\n%%%%score {RH LH}\\nV:RH clef=treble\\nV:LH clef=bass\\n[V:RH] " + (b.rh || "z16") + " |\\n[V:LH] " + (b.lh || "z16") + " |\\n";
  try { ABCJS.renderAbc(el, abc, { responsive: "resize", staffwidth: 460, paddingtop: 4, paddingbottom: 4 }); } catch (e) { el.textContent = "Cannot draw: " + e.message; }
}
var ctx = null;
function play(b) {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
  var t0 = ctx.currentTime + 0.1, spb = 60 / %(tempo)s;
  b.ev.forEach(function (e) { var o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + e[0] * spb, d = Math.max(0.08, e[2] * spb);
    o.type = "triangle"; o.frequency.value = 440 * Math.pow(2, (e[1] - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.01); g.gain.setValueAtTime(0.12, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); });
}
var box = document.getElementById("bars");
DATA.forEach(function (b) {
  var d = document.createElement("div"); d.className = "bar " + (b.status === "doubt" ? "doubt" : ""); d.dataset.s = b.status;
  d.innerHTML = '<div class=head><span class=no>Bar ' + b.no + '</span><span class="chip st ' + (b.status === "by eye" ? "eye" : b.status) + '">' + (b.status === "verified" ? "verified: both checks pass" : b.status === "by eye" ? "checked by eye" : "in doubt") + '</span><button class=pl>Play this bar</button></div>' +
    (b.flags.length ? '<ul class=fl>' + b.flags.map(function (f) { return "<li>" + f.replace(/</g, "&lt;") + "</li>"; }).join("") + "</ul>" : "") + (b.eye ? '<p class=why>Looked at again: ' + b.eye.replace(/</g, "&lt;") + "</p>" : "") +
    '<div class=cols><div>' + (b.pic ? '<img loading=lazy src="' + b.pic + '">' : "") + '</div><div><div class=dr></div><label>Right hand</label><textarea rows=2 class=rh></textarea><label>Left hand</label><textarea rows=2 class=lh></textarea></div></div>' +
    '<details><summary>What the engines read</summary>' + b.eng + "</details>";
  box.appendChild(d); var rh = d.querySelector(".rh"), lh = d.querySelector(".lh"), dr = d.querySelector(".dr"); rh.value = b.rh; lh.value = b.lh; draw(dr, b);
  var ch = function () { var nb = { rh: rh.value, lh: lh.value }; draw(dr, nb); if (rh.value !== b.rh || lh.value !== b.lh) fixes[b.no] = nb; else delete fixes[b.no]; document.getElementById("cnt").textContent = Object.keys(fixes).length ? Object.keys(fixes).length + " bar(s) changed" : ""; };
  rh.oninput = lh.oninput = ch; d.querySelector(".pl").onclick = function () { play(b); };
});
var only = false; document.getElementById("only").onclick = function () { only = !only; this.textContent = only ? "Show every bar" : "Show only the bars in doubt"; [].forEach.call(box.children, function (d) { d.style.display = only && d.dataset.s !== "doubt" ? "none" : ""; }); };
document.getElementById("dl").onclick = function () { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ bars: fixes }, null, 1)], { type: "application/json" })); a.download = "corrections.json"; a.click(); };
</script>"""


def check(DIR, apply=None, quiet=False, inline=False):
    score, eng = load(DIR)
    if apply:
        fx = json.load(open(apply, encoding="utf-8"))["bars"]
        for no, b in fx.items(): score["bars"].setdefault(str(no), {}).update(rh=b["rh"], lh=b["lh"], eye=score["bars"].get(str(no), {}).get("eye") or "corrected on the review page")
        json.dump(score, open(os.path.join(DIR, "verified.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1); print("applied %d correction(s)" % len(fx))
    ks = keysig(score["key"]); num, den = [int(x) for x in score["meter"].split("/")]; bar_len = F(16 * num, den); bpb = 4 * num / den
    res, data, ties = {}, [], {"rh": {}, "lh": {}}
    import base64
    for no in sorted(int(k) for k in score["bars"]):
        bar = score["bars"][str(no)]; r = check_bar(no, bar, eng.get(no), ks, bar_len, score.get("exact")); res[no] = r
        ev = []
        if r["arithmetic"]:
            for h in ("rh", "lh"): ev += [[e[0] - (no - 1) * bpb, e[1], e[2]] for e in events(r["hands"][h], no, bpb)]
        e = eng.get(no); pic = e.get("picture") if e else None
        if pic and inline: pic = "data:image/png;base64," + base64.b64encode(open(os.path.join(DIR, pic), "rb").read()).decode()
        engtxt = "".join("<div><b>%s</b> · Audiveris: %s<br>homr: %s</div>" % ("Right hand" if k == 0 else "Left hand", html.escape(" ".join(s["audiveris"])) or "–", html.escape(" ".join(s["homr"])) or "–") for k, s in enumerate(e["staves"])) if e else ""
        data.append(dict(no=no, status=r["status"], flags=r["flags"], eye=bar.get("eye", ""), rh=bar.get("rh", ""), lh=bar.get("lh", ""), pic=pic, ev=ev, eng=engtxt))
    n = len(res); cnt = {s: sum(1 for r in res.values() if r["status"] == s) for s in ("verified", "by eye", "doubt")}
    total = len(eng) or n; summary = ("Taken from a digital score, not read from a picture. " if score.get("exact") else "") + "%d of %d bars written. %d verified by both checks, %d checked by eye, %d in doubt." % (n, total, cnt["verified"], cnt["by eye"], cnt["doubt"])
    out = os.path.join(DIR, "review-inline.html" if inline else "review.html")
    open(out, "w", encoding="utf-8").write(PAGE % dict(title=html.escape(score["title"]), summary=summary, data=json.dumps(data, ensure_ascii=False), key=json.dumps(score["key"]), meter=json.dumps(score["meter"]), tempo=score.get("tempo", 72)))
    if not quiet:
        print(summary)
        for no, r in sorted(res.items()):
            if r["status"] != "verified": print("  bar %d: %s%s" % (no, r["status"], "".join("\n      - " + f for f in r["flags"])))
        print("review page:", out)
    return score, res


# ---------------------------------------------------------------- publish
def publish(DIR, repo, code=None, shelf="score-reader", shelf_title="Score reader · pieces read from PDF"):
    score, res = check(DIR, quiet=True)
    nos = sorted(res); assert nos == list(range(nos[0], nos[-1] + 1)), "the written bars must be one unbroken stretch"
    bad = [no for no in nos if not res[no]["arithmetic"]]; assert not bad, "bars that do not add up cannot be published: %s" % bad
    ks = keysig(score["key"]); num, den = [int(x) for x in score["meter"].split("/")]; bpb = int(4 * num / den); units = 16 * num // den * GRID
    rh_abc, lh_abc, marks, rh, lh, ties = [], [], [], [], [], {"rh": {}, "lh": {}}
    for i, no in enumerate(nos, 1):
        h = res[no]["hands"]
        a, heads = flatten(h["rh"], ks, units); b, _ = flatten(h["lh"], ks, units); rh_abc.append(a); lh_abc.append(b); marks.append("." * heads)
        rh += events(h["rh"], i, bpb, 88, ties["rh"]); lh += events(h["lh"], i, bpb, 76, ties["lh"])
    key = score["key"]; tonic = key.rstrip("m"); root = (NAT[tonic[0]] + (-1 if tonic.endswith("b") else 1 if tonic.endswith("#") else 0)) % 12; minor = key.endswith("m")
    degs, scale = ([0, 2, 3, 5, 7, 8, 10], "Natural minor") if minor else ([0, 2, 4, 5, 7, 9, 11], "Ionian (major)")
    doubt = [no for no in nos if res[no]["status"] == "doubt"]
    desc = score.get("desc") or "Read from the printed score, bars %d to %d. Both hands are written out; in Practice settings, switch off Right hand or Left hand to hear one at a time" % (nos[0], nos[-1])
    T = score.get("tempo", 72)
    t = {"format": "aam-tune/1", "slug": score["slug"], "title": score["title"], "subtitle": score.get("subtitle") or score["composer"] + " · read from the score", "instrument": "piano", "concert_key": key, "native": 0, "style": "solo",
         "meter": [bpb, 4], "hide": ["chords", "solo", "names"], "first_bar": nos[0], "chart_tempo": T, "tempo_presets": [round(T * 0.6), round(T * 0.8), T], "form": [],
         "bars": [[{"sym": tonic + ("m" if minor else ""), "beats": bpb, "root": root, "degs": degs, "scale": scale}] for _ in nos],
         "sections": [{"id": "music", "title": "Music", "tab": "Music", "desc": desc, "rh": sorted(rh), "lh": sorted(lh), "abc": {"rh": rh_abc, "lh": lh_abc, "marks": marks}}],
         "notation": {"key": key, "staves": "piano", "lh": ["z%d" % (bpb * 2)] * len(nos)}, "source": score.get("source", "") + (" Bars still in doubt: %s." % ", ".join(map(str, doubt)) if doubt else "")}
    json.dump(t, open(os.path.join(repo, "tunes", score["slug"] + ".json"), "w", encoding="utf-8"), ensure_ascii=False)
    ip = os.path.join(repo, "index.json"); idx = json.load(open(ip, encoding="utf-8"))
    idx["tunes"][score["slug"]] = {"title": t["title"], "subtitle": t["subtitle"]}
    old = [x for x in idx["pdfs"] if x["id"] == shelf]
    if old: old[0]["tunes"] = sorted(set(old[0]["tunes"]) | {score["slug"]})
    else:
        assert code, "the first piece on the shelf needs --code"
        entry = {"id": shelf, "title": shelf_title, "hash": hashlib.sha256(("aam:" + re.sub(r"[^A-Z0-9]", "", code.upper())).encode()).hexdigest(), "tunes": [score["slug"]]}
        idx["pdfs"] = [x for x in idx["pdfs"] if x["id"] != "demo"] + [entry] + [x for x in idx["pdfs"] if x["id"] == "demo"]
    json.dump(idx, open(ip, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("%s: bars %d-%d, %d notes right hand, %d left%s" % (score["slug"], nos[0], nos[-1], len(rh), len(lh), "; in doubt: %s" % doubt if doubt else ""))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("cmd", choices=["sheet", "check", "publish"]); ap.add_argument("dir")
    ap.add_argument("--bars", default="1-999"); ap.add_argument("--apply"); ap.add_argument("--repo", default="."); ap.add_argument("--code"); ap.add_argument("--inline", action="store_true")
    A = ap.parse_args()
    if A.cmd == "sheet": a, b = [int(x) for x in A.bars.split("-")]; sheet(A.dir, a, b)
    elif A.cmd == "check": check(A.dir, A.apply, inline=A.inline)
    else: publish(A.dir, A.repo, A.code)
