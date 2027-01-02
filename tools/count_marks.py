#!/usr/bin/env python3
"""What a scan keeps of what is printed: every marking on five test pages, counted (30 Dec 2026). It changes nothing: it is a measuring tape.

    AAM_CODE=<master code> python3 tools/count_marks.py [--cache DIR] [--page NAME] [-v] [--json FILE]

1. What is printed: each page's LilyPond source is engraved and a small listener writes down every marking with the note it belongs to, so the list
   comes from the page itself and not from a hand count. Repeats, endings, segno and coda are drawn by hand in the sources: they are in SIGNS below.
2. What the scan keeps: the picture goes through the real scan service (scan/app.py, homr real and cached, as in scan_gate.py) and then the test player,
   and the marks are read from the music the player draws.
      "alone"     the AI answers nothing: what the note reader finds by itself.
      "with help" the AI's questions are answered RIGHT, by script. This is the most a scan can show today, not how often the AI is right.
   A mark counts as kept only on its own note. A slur, tie or hairpin needs both ends right.
Needs homr (pip install homr==1.0.0 as in scan/requirements.txt, homr --init). The first run takes a few minutes; later ones use the cache."""
import argparse, difflib, json, os, re, shutil, subprocess, sys, tempfile
sys.dont_write_bytecode = True
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, "tools"))
import scan_gate as G
SP = "tools/tests/scanpages/"
PAGES = {"chaconne": "scores/holst-first-suite/chaconne_alto.ly", "page_a_f_repeat": SP + "page_a_f_repeat.ly", "page_b_bb_segno": SP + "page_b_bb_segno.ly",
         "page_f_piano_ink": SP + "page_f_piano_ink.ly", "page_h_every_mark": SP + "page_h_every_mark.ly"}
# drawn by hand in the sources, so the listener cannot hear them: (sign, printed bar as numbered by LilyPond)
SIGNS = {"page_a_f_repeat": [("start repeat", 1), ("1st ending", 7), ("end repeat", 8), ("2nd ending", 9), ("double bar", 10)],
         "page_b_bb_segno": [("double bar", 8), ("segno", 9), ("to coda", 20), ("double bar", 24), ("double bar", 28), ("D.S./D.C.", 28), ("coda", 29)],
         "page_h_every_mark": [("start repeat", 9), ("1st ending", 11), ("end repeat", 12), ("2nd ending", 13), ("double bar", 14)]}
# printed once at the top, or beside the music: (kind, words); looked for in what the player shows
HEAD = {"chaconne": [("title", "First Suite in E"), ("subtitle", "Chaconne"), ("composer", "Holst"), ("instrument name", "Alto Saxophone")],
        "page_a_f_repeat": [("title", "Harbour Steps"), ("composer", "test page A"), ("lyrics", "Lamps")],
        "page_b_bb_segno": [("title", "Lantern Street"), ("composer", "test page B")],
        "page_f_piano_ink": [("title", "Evening Walk"), ("composer", "Test page")],
        "page_h_every_mark": [("title", "Harbor Lights"), ("subtitle", "for solo instrument"), ("composer", "test page H")]}
LISTEN = r'''\version "2.24.0"
#(define (aam-say eng . v)
  (let* ((c (ly:translator-context eng)) (m (ly:context-current-moment c)) (s (ly:context-find c 'Staff)))
   (format (current-output-port) "AAM|~a|~a|~a|~a|~a\n" (if s (ly:context-id s) "") (ly:context-property c 'currentBarNumber)
    (exact->inexact (+ (/ (ly:moment-main-numerator m) (ly:moment-main-denominator m)) 0)) (ly:moment-grace-numerator m) (string-join (map (lambda (x) (format #f "~a" x)) v) "|"))))
#(define (aam-p e k) (ly:event-property e k))
#(define aam-ear (make-engraver (listeners
  ((note-event eng e) (aam-say eng "note" (ly:pitch-steps (aam-p e 'pitch)) (exact->inexact (ly:moment-main (ly:duration-length (aam-p e 'duration)))))
     (for-each (lambda (a) (aam-say eng "on" (ly:event-property a 'class) (ly:event-property a 'articulation-type) (ly:event-property a 'digit))) (aam-p e 'articulations)))
  ((articulation-event eng e) (aam-say eng "art" (aam-p e 'articulation-type)))
  ((fingering-event eng e) (aam-say eng "finger" (aam-p e 'digit)))
  ((slur-event eng e) (aam-say eng "slur" (aam-p e 'span-direction)))
  ((tie-event eng e) (aam-say eng "tie"))
  ((absolute-dynamic-event eng e) (aam-say eng "dyn" (aam-p e 'text)))
  ((crescendo-event eng e) (aam-say eng "hair" "<" (aam-p e 'span-direction)))
  ((decrescendo-event eng e) (aam-say eng "hair" ">" (aam-p e 'span-direction)))
  ((text-script-event eng e) (aam-say eng "word" (markup->string (aam-p e 'text))))
  ((breathing-event eng e) (aam-say eng "breath"))
  ((glissando-event eng e) (aam-say eng "gliss"))
  ((ottava-event eng e) (aam-say eng "ottava" (aam-p e 'ottava-number)))
  ((multi-measure-rest-event eng e) (aam-say eng "longrest" (exact->inexact (ly:moment-main (ly:duration-length (aam-p e 'duration))))))
  ((tempo-change-event eng e) (aam-say eng "tempo" (markup->string (let ((t (aam-p e 'text))) (if (null? t) "" t))) (aam-p e 'metronome-count)))
  ((ad-hoc-mark-event eng e) (aam-say eng "letter" (markup->string (aam-p e 'text))))
  ((rehearsal-mark-event eng e) (aam-say eng "letter" "(auto)")))))
\layout { \context { \Voice \consists #aam-ear } }
'''
ART = {"staccato": "dot", "tenuto": "tenuto", "accent": "accent", "marcato": "marcato", "staccatissimo": "wedge", "portato": "tenuto + dot", "fermata": "fermata", "trill": "trill"}
ORDER = ["note", "slur", "tie", "dot", "tenuto", "tenuto + dot", "accent", "marcato", "wedge", "fermata", "trill", "ornament (turn, mordent)", "loudness (p, mf, f)", "hairpin", "word", "breath mark",
         "fingering", "grace note", "8va", "slide", "rehearsal letter", "tempo word", "metronome number", "start repeat", "end repeat", "1st ending", "2nd ending", "segno", "to coda", "coda",
         "D.S./D.C.", "double bar", "long rest", "title", "subtitle", "composer", "instrument name", "lyrics"]


def printed(name, work):
    """Engraves the page. -> (picture, {staff: [note steps]}, [(kind, staff, note, end note or words)], bar -> first note of it or after it)"""
    src = os.path.join(ROOT, PAGES[name]); ear = os.path.join(work, "ear.ly"); open(ear, "w").write(LISTEN)
    out = subprocess.run(["lilypond", "-dno-point-and-click", "-dinclude-settings=" + ear, "-o", os.path.join(work, name), src], capture_output=True, text=True)
    if out.returncode: sys.exit("LilyPond could not engrave %s:\n%s" % (name, out.stderr[-800:]))
    png = os.path.join(ROOT, SP, name + ".png")
    if not os.path.exists(png): subprocess.run(["pdftoppm", "-r", "153", "-png", "-singlefile", os.path.join(work, name + ".pdf"), os.path.join(work, name)], check=True); png = os.path.join(work, name + ".png")
    ev = [x.split("|")[1:] for x in out.stdout.splitlines() if x.startswith("AAM|")]
    notes, marks = {}, []; at = {}                            # at: (staff, moment) -> note
    for s, bar, t, gr, k, *v in ev:
        if k == "note" and gr == "0":
            L = notes.setdefault(s, []); key = (s, t)
            if key in at: L[at[key]]["st"] = max(L[at[key]]["st"], int(v[0]))      # a chord: its top note
            else: at[key] = len(L); L.append({"st": int(v[0]), "bar": int(bar), "t": float(t)})
    here = lambda s, t: at.get((s, t)); nxt = lambda s, t: next((i for i, n in enumerate(notes[s]) if n["t"] >= float(t) - 1e-6), None); before = lambda s, t: max([i for i, n in enumerate(notes[s]) if n["t"] < float(t) - 1e-6] or [0])
    slur, hair, octv = {}, {}, {}
    for s, bar, t, gr, k, *v in ev:
        if s not in notes: continue
        if gr != "0":
            if k == "note": marks.append(("grace note", s, nxt(s, t), ""))
            continue
        i = here(s, t)
        if k == "on":                                         # written inside a chord
            if "tie" in v[0]: k = "tie"
            elif "fingering" in v[0]: k, v = "finger", [v[2]]
            elif "articulation" in v[0]: k, v = "art", [v[1]]
        if k == "art": marks.append((ART.get(v[0], "ornament (turn, mordent)"), s, i, v[0] if v[0] not in ART else ""))
        elif k == "finger": marks.append(("fingering", s, i, v[0]))
        elif k == "tie" and ("tie", s, i, i + 1) not in marks: marks.append(("tie", s, i, i + 1))
        elif k == "slur":
            if v[0] == "-1": slur[s] = i
            elif s in slur: marks.append(("slur", s, slur.pop(s), i))      # an end with no beginning is not printed
        elif k == "dyn": marks.append(("loudness (p, mf, f)", s, i, v[0]))
        if k == "hair" and v[1] == "-1": hair[s] = (v[0], i)
        elif (k == "dyn" or (k == "hair" and v[1] == "1")) and s in hair and hair[s][1] != i: h, a = hair.pop(s); marks.append(("hairpin", s, a, "%s %d" % (h, before(s, t))))
        elif k == "word": marks.append(("word", s, i, v[0]))
        elif k == "breath": marks.append(("breath mark", s, before(s, t), ""))
        elif k == "gliss": marks.append(("slide", s, i, ""))
        elif k == "ottava" and v[0] not in ("0", "()"): octv[s] = (nxt(s, t), v[0])
        elif k == "ottava" and s in octv: a, w = octv.pop(s); marks.append(("8va", s, a, "%s %d" % ("8vb" if w[0] == "-" else "8va", before(s, t))))
        elif k == "longrest" and int(re.sub(r"\D", "", "%d" % round(float(v[0])))) >= 1 and float(v[0]) > 1.01: marks.append(("long rest", s, nxt(s, t), v[0]))
        elif k == "tempo":
            if v[0]: marks.append(("tempo word", s, nxt(s, t), v[0]))
            if v[1].isdigit(): marks.append(("metronome number", s, 0, v[1]))
        elif k == "letter": marks.append(("rehearsal letter", s, nxt(s, t), v[0].strip(), notes[s][nxt(s, t)]["bar"] - int(bar)))      # and the bars of rest between the letter and its next note
    first = next(iter(notes)); n_auto = 0; res = []
    for m in marks:
        if m[0] == "rehearsal letter":
            if m[3] == "(auto)": m = m[:3] + ("ABCDEFGH"[n_auto],) + m[4:]; n_auto += 1
            else: m = m[:3] + ((re.findall(r"\[([A-Z])\]", m[3]) or [""])[0],) + m[4:]      # a letter in a box
            if m[3] not in tuple("ABCDEFGH"): continue        # a coda or segno drawn as a mark: in SIGNS
        res.append(m)
    F = notes[first]
    for sign, bar in SIGNS.get(name, []): res.append((sign, first, next(i for i, n in enumerate(F) if n["bar"] >= bar) if sign not in ("end repeat", "double bar", "to coda", "D.S./D.C.") else max(i for i, n in enumerate(F) if n["bar"] <= bar), ""))
    return png, notes, res


# ---------------------------------------------------------------- the AI, answered right by script
TOK = re.compile(r"^(?:\d+:)?([A-G])([#b]*)(-?\d)")
def steps_of(tok): return max([("CDEFGAB".index(m.group(1)) + 7 * (int(m.group(3)) - 4)) for m in (TOK.match(x) for x in re.split(r"[+]", re.sub(r"^\d+:", "", tok.split("/")[0]))) if m] or [None], key=lambda x: -99 if x is None else x)
def lay(a, b):
    """note of a -> note of b, by the order of the pitches"""
    out = {}
    for t, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if t == "equal" or (t == "replace" and i2 - i1 == j2 - j1): out.update(zip(range(i1, i2), range(j1, j2)))
    return out


class RightAnswers:
    """Stands where ai_mock.py stands: the road map, the signs and the hairpins and words as printed, on the bars the note reader made."""
    def __init__(self, name, notes, marks): self.bar = 0.75 if name == "chaconne" else 1; self.name, self.first, self.marks = name, next(iter(notes)), marks; self.steps = [n["st"] for n in notes[self.first]]
    def rows(self, text):
        spots, bars, L = [], [], []
        for x in text.splitlines():
            m = re.match(r"^(\d+):(.*)$", x)
            if m:
                b = int(m.group(1)); bars.append(b); k = 0
                for t in m.group(2).split():
                    if "/" in t and not re.sub(r"^\d+:", "", t).startswith("r/"):
                        k += 1; spots.append((b, k)); L.append(steps_of(t))
        return spots, bars, lay(self.steps, L)
    def signs(self, text):
        spots, bars, to = self.rows(text); W = {b: [] for b in bars}; put = lambda i, w: to.get(i) is not None and w not in W[spots[to[i]][0]] and W[spots[to[i]][0]].append(w)
        word = {"start repeat": "rs", "end repeat": "re", "segno": "segno", "to coda": "tocoda", "coda": "coda", "double bar": "dbl", "D.S./D.C.": "ds-coda"}; one = {}
        for k, s, i, v, *back in self.marks:
            if s != self.first: continue
            if k in word: put(i, word[k])
            elif k == "rehearsal letter" and i in to: W.get(spots[to[i]][0] - back[0], []).append("section=" + v)
            if k in ("1st ending", "end repeat", "2nd ending", "double bar"): one.setdefault(k, spots[to[i]][0] if i in to else None)
        if one.get("1st ending") and one.get("end repeat"):
            for b in bars:
                if one["1st ending"] <= b <= one["end repeat"]: W[b].append("e1")
        if one.get("2nd ending"): W[one["2nd ending"]].append("e2"); W.get(one["2nd ending"] + 1, []).append("e2")
        return W
    def annotate(self, T, text, mode):
        W = self.signs(text); num = next((v for k, s, i, v, *_ in self.marks if k == "metronome number"), "none"); title, by = (next((w for k, w in HEAD[self.name] if k == x), "none") for x in ("title", "composer"))
        return "\n".join(["TITLE: " + title, "COMPOSER: " + by, "TEMPO: " + num] + ["%d | | %s | | " % (b, " ".join(W[b])) for b in sorted(W)])
    def road_json(self, T, mode): return "no"
    def rests(self, ask):
        """The numbers over the long rests, line by line: as many on each line as the reader found there."""
        nums = [str(round(float(v) / self.bar)) for k, s, i, v, *_ in self.marks if k == "long rest"]; out = []
        for li, n in re.findall(r"^line (\d+): a note-reading program found (\d+)", ask, re.M): out.append("line %s | %s" % (li, ", ".join(nums[:int(n)]))); nums = nums[int(n):]
        return "\n".join(out)
    def ink(self, text):
        spots, bars, to = self.rows(text); out = []
        for k, s, i, v, *_ in self.marks:
            if s != self.first or i not in to: continue
            b, n = spots[to[i]]
            if k == "hairpin":
                h, z = v.split(); z = to.get(int(z))
                if z is not None: out.append("%s | %d | %d | %d | %d" % (h, b, n, *spots[z]))
            elif k == "8va":
                h, z = v.split(); z = to.get(int(z))
                if z is not None: out.append("%s | %d | %d | %d | %d" % (h, b, n, *spots[z]))
            elif k in ("word", "tempo word"): out.append("word | %d | %d | %s" % (b, n, v))
        return "\n".join(out) or "none"


# ---------------------------------------------------------------- what the player draws
PLAY = r"""
const fs = require("fs"), { chromium } = require("playwright"), { wire, CODE } = require(process.argv[4] + "/tools/wire.js");
(async () => { const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), out = [], b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1200, height: 1600 } }); await wire(ctx); const p = await ctx.newPage();
  for (const j of jobs) { await p.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test"); await p.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText, null, { timeout: 30000 });
    const r = await p.evaluate(async j => { try { const nm = (AAM_MINE.headOf ? AAM_MINE.headOf(j.xml).title : "") || "Scanned page", a = AAM_MINE.addText(j.xml, nm, { title: nm, scan: true, inst: j.piano ? "piano" : "concert", chrom: 0 }), M = AAM_MINE.srcOf(a.slug); await AAM_MINE.kept(); const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug];
      return { slug: a.slug, rh: t.sections[0].abc.rh, lh: t.sections[0].abc.lh || [], ott: t.sections[0].ott || [], seq: t.seq || null, tempo: t.tempo || M.tempo || null, title: t.title, bars: M.bars.map(b => { const o = {}; ["ch", "rs", "re", "v", "sg", "cd", "end", "dbl", "sec"].forEach(k => { if (b[k]) o[k] = b[k]; }); return o; }) }; } catch (e) { return { err: String(e && e.message || e) }; } }, j);
    if (!r.err) { await p.goto("https://alexattardmusic.com/play/?t=" + r.slug + "&player=test"); await p.waitForSelector(".abcjs-note", { timeout: 20000 }); await p.waitForTimeout(1500); r.page = await p.evaluate(() => document.querySelector("#aam-play").innerText + " " + [...document.querySelectorAll('[data-r="score"] text')].map(e => e.textContent).join(" "));
      if (j.shot) { const s = await p.$('[data-r="score"]'); await s.screenshot({ path: j.shot }); } }
    r.id = j.id; out.push(r); }
  await b.close(); fs.writeFileSync(process.argv[3], JSON.stringify(out)); })().catch(e => { console.error(e); process.exit(1); });
"""
ABC = re.compile(r'!([^!]*)!|"([^"]*)"|\[[KML]:[^\]]*\]|\((\d)(?::\d*)*|(\()|(\))|(\.)(?=[\[\^_=a-gA-G!(.])|(\[[^\]]+\]|[\^_=]*[a-gA-G][,\']*)([\d/]*)(-?)|(z)[\d/]*')
def st_abc(x): return max("CDEFGAB".index(m.group(1).upper()) + (7 if m.group(1).islower() else 0) + 7 * m.group(2).count("'") - 7 * m.group(2).count(",") for m in re.finditer(r"([a-gA-G])([,']*)", x))
NAMES = {">": "accent", "^": "marcato", "tenuto": "tenuto", "wedge": "wedge", "fermata": "fermata", "trill": "trill", "breath": "breath mark"}
def drawn(bars, ott=()):
    """The ABC of one hand, bar by bar as on the page -> (note steps, marks, the first note of each printed bar, its last)."""
    steps, marks, first, last, slurs, hair, tie = [], [], {}, {}, [], None, None
    for bi, abc in enumerate(bars):
        pre = []; first[bi] = len(steps)
        for m in ABC.finditer(abc):
            deco, txt, trip, op, cl, dot, note, ln, ti, rest = m.groups()
            if deco is not None: 
                if deco in ("<)", ">)"): 
                    if hair: pre.append(("close", ""))
                else: pre.append(("deco", deco))
            elif txt is not None: 
                if txt[:1] == "^": pre.append(("word", txt[1:]))
            elif op: pre.append(("open", ""))
            elif dot: pre.append(("deco", "."))
            elif cl:
                if slurs: marks.append(("slur", slurs.pop(), len(steps) - 1))
            elif note:
                i = len(steps); steps.append(st_abc(note)); ds = [v for k, v in pre if k == "deco"]; arts = [NAMES.get(d) for d in ds if d in NAMES]
                if "." in ds: arts = [a for a in arts if a != "tenuto"] + ["tenuto + dot" if "tenuto" in arts else "dot"]
                marks += [(a, i, "") for a in arts] + [("loudness (p, mf, f)", i, d) for d in ds if re.fullmatch(r"[pmfsz]+", d)] + [("word", i, w) for k, v in pre if k == "word" for w in v.split(";")]      # two words over one note: "tempo;dolce"
                for k, v in pre:
                    if k == "open": slurs.append(i)
                    if k == "close" and hair: marks.append(("hairpin", hair[1], "%s %d" % (hair[0], i))); hair = None
                    if k == "deco" and v in ("<(", ">("): hair = (v[0], i)
                if tie is not None: marks.append(("tie", tie, i)); tie = None
                if ti: tie = i
                pre = []
        last[bi] = len(steps) - 1
    for b0, n0, b1, n1, v in ott:                             # an 8va: its notes are drawn where they are printed and sound an octave away
        a, z = first[b0] + n0, first[b1] + n1; marks.append(("8va", a, "%s %d" % ("8va" if v > 0 else "8vb", z)))
        for i in range(a, z + 1): steps[i] += 7 * v
    return steps, marks, first, last


def compare(name, notes, marks, r):
    """-> {kind: [printed, kept]}, extras {kind: n}, and the marks that were lost"""
    n, lost, extra = {}, [], {}; staves = list(notes); add = lambda k, ok, what: (n.setdefault(k, [0, 0]), n[k].__setitem__(0, n[k][0] + 1), n[k].__setitem__(1, n[k][1] + bool(ok)), None if ok else lost.append("%s: %s" % (k, what)))
    for h, s in enumerate(staves):
        got, gm, first, last = drawn(r["lh"] if h else r["rh"], () if h else r["ott"]); want = [x["st"] for x in notes[s]]; to = lay(want, got); gm = list(gm); B = r["bars"]
        inbar = lambda j: next((b for b in sorted(first) if first[b] <= j <= last[b]), None)
        for i, st in enumerate(want): add("note", i in to and got[to[i]] == st, "bar %d" % notes[s][i]["bar"])
        def has(kind, i, v=""):
            if i not in to: return False
            x = (kind, to[i], v)
            if x in gm: gm.remove(x); return True
            return False
        for k, ms, i, v, *back in marks:
            if ms != s: continue
            what = "bar %d %s" % (notes[s][i]["bar"], v if isinstance(v, str) else ""); j = to.get(i); bb = B[inbar(j)] if j is not None and inbar(j) is not None and inbar(j) < len(B) else {}
            if k in ("slur", "tie"): ok = v in to and has(k, i, to[v])
            elif k in ("hairpin", "8va"): ok = int(v.split()[1]) in to and has(k, i, "%s %d" % (v.split()[0], to[int(v.split()[1])]))
            elif k == "word": ok = has(k, i, v)
            elif k == "tempo word": ok = has("word", i, v)
            elif k == "metronome number": ok = r["tempo"] == int(v)
            elif k == "rehearsal letter": b0 = inbar(j) - back[0] if j is not None else -1; ok = 0 <= b0 < len(B) and B[b0].get("sec") == v
            elif k == "start repeat": ok = bb.get("rs")
            elif k == "end repeat": ok = bb.get("re")
            elif k == "1st ending": ok = bb.get("v") == 1
            elif k == "2nd ending": b0 = inbar(j) if j is not None else 0; ok = b0 and B[b0 - 1].get("v") == 1 and B[b0 - 1].get("re")      # the player draws the 2 where a first ending has just been repeated
            elif k == "segno": ok = bb.get("sg")
            elif k == "coda": ok = bb.get("cd")
            elif k == "to coda": ok = bb.get("end") == "tocoda"
            elif k == "D.S./D.C.": ok = str(bb.get("end", "")).startswith(("ds", "dc"))
            elif k == "double bar": ok = bb.get("dbl")
            elif k == "long rest": ok = None
            else: ok = has(k, i, v if k == "loudness (p, mf, f)" else "")
            if k == "long rest":                              # the empty bars just before the next note
                b0 = inbar(to[i]) if i in to else None; run = 0
                while b0 is not None and b0 - 1 - run in first and last[b0 - 1 - run] < first[b0 - 1 - run]: run += 1
                ok = run >= round(float(v) / (0.75 if name == "chaconne" else 1)); what += " (%d empty bars there)" % run
            add(k, ok, what)
        for k, *_ in gm: extra[k] = extra.get(k, 0) + 1
    for k, w in HEAD[name]: add(k, w.lower() in (r.get("page") or "").lower(), w)
    return n, extra, lost


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0]); ap.add_argument("--cache", default="/home/claude/work/scancache/"); ap.add_argument("--page", action="append"); ap.add_argument("-v", "--verbose", action="store_true"); ap.add_argument("--json"); ap.add_argument("--shots")
    a = ap.parse_args()
    if not os.environ.get("AAM_CODE"): print("Set AAM_CODE to the master code (never written in the repository)."); return 2
    os.environ["AAM_INK"] = "1"; os.makedirs(a.cache, exist_ok=True); G.CachedHomr.dir = a.cache; G.CachedHomr.version = G.homr_version(); A = G.load_scanner(); client = A.app.test_client(); work = tempfile.mkdtemp(prefix="marks-")
    was = A.urllib.request.urlopen; now = {"ai": None}
    def urlopen(req, timeout=0, **kw):                        # the hairpins and words question, which the gate's stand-in does not know
        if now["ai"] and "api.anthropic.com" in getattr(req, "full_url", ""):
            msg = json.loads(req.data.decode())["messages"][0]["content"][-1]["text"]
            if "multi-bar rest" in msg and msg.startswith("Each picture"): return G.io.BytesIO(json.dumps({"content": [{"type": "text", "text": now["ai"].rests(msg)}], "stop_reason": "end_turn"}).encode())
            if "List only three things" in msg: return G.io.BytesIO(json.dumps({"content": [{"type": "text", "text": now["ai"].ink(msg.split("THE READING:\n", 1)[1])}], "stop_reason": "end_turn"}).encode())
        return was(req, timeout=timeout, **kw)
    A.urllib.request.urlopen = urlopen
    try:
        P, jobs = {}, []
        for name in a.page or PAGES:
            png, notes, marks = printed(name, work); P[name] = (notes, marks); ai = RightAnswers(name, notes, marks); G.KIND["say"] = "piano" if len(notes) > 1 else None
            for how in ("alone", "help"):
                now["ai"] = ai if how == "help" else None; G.MOCK.update(mode="right" if how == "help" else None, mod=ai, table=None); xml, err = G.scan_page(A, client, png); G.MOCK["mode"] = None
                if err: sys.exit("%s: %s" % (name, err))
                jobs.append({"id": name + "/" + how, "xml": xml, "piano": len(notes) > 1, "shot": os.path.join(a.shots, "%s-%s.png" % (name, how)) if a.shots else None})
                if a.shots: open(os.path.join(a.shots, "%s-%s.musicxml" % (name, how)), "w").write(xml)
            print("read %s" % name, flush=True)
        jf, of, pf = (os.path.join(work, x) for x in ("jobs.json", "out.json", "play.js")); json.dump(jobs, open(jf, "w")); open(pf, "w").write(PLAY)
        env = dict(os.environ); run = subprocess.run(["node", pf, jf, of, ROOT], capture_output=True, text=True, env=env, timeout=900)
        if run.returncode: sys.exit("the player run failed:\n" + run.stderr[-1500:])
        R = {r["id"]: r for r in json.load(open(of))}; total = {}; pages = {}
        for name, (notes, marks) in P.items():
            for how in ("alone", "help"):
                r = R[name + "/" + how]
                if r.get("err"): sys.exit("%s %s: the player said: %s" % (name, how, r["err"]))
                n, extra, lost = compare(name, notes, marks, r); pages[name + "/" + how] = {"n": n, "extra": extra, "lost": lost}
                for k, (w, g) in n.items(): t = total.setdefault(k, {"printed": 0, "alone": 0, "help": 0, "extra": 0}); t[how] += g; t["printed"] += w if how == "alone" else 0
                for k, e in extra.items(): total.setdefault(k, {"printed": 0, "alone": 0, "help": 0, "extra": 0})["extra"] += e if how == "help" else 0
                if a.verbose:
                    print("\n%s, %s: extra %s" % (name, how, extra or "none")); print("   lost: " + "; ".join(x for x in lost))
        print("\n%-26s %8s %8s %10s %12s" % ("marking", "printed", "alone", "with help", "not printed"))
        for k in ORDER + [x for x in total if x not in ORDER]:
            if k in total: t = total[k]; print("%-26s %8d %8d %10d %12d" % (k, t["printed"], t["alone"], t["help"], t["extra"]))
        M = [t for k, t in total.items() if k != "note"]; print("%-26s %8d %8d %10d %12d" % ("every marking (no notes)", *[sum(t[x] for t in M) for x in ("printed", "alone", "help", "extra")]))
        if a.json: json.dump({"total": total, "pages": pages}, open(a.json, "w"), indent=1)
    finally: shutil.rmtree(work, ignore_errors=True)
    return 0


if __name__ == "__main__": sys.exit(main())
