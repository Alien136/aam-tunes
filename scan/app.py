"""Alex Attard Music: the page reader. A photo of one page of printed music goes in, MusicXML comes out.

POST /scan   multipart form: image (a photo or scan of ONE page, JPEG or PNG), code (a play-along code), turn (0, 90, 180 or 270, optional)
             -> {"ok": true, "musicxml": "...", "bars": n, "notes": n, "seconds": s}   or   {"ok": false, "error": "a plain sentence"}
GET  /       -> {"ok": true, "service": "aam-scan"}   (a health check)

The reading is done by homr (https://github.com/liebharc/homr, AGPL-3.0), run unchanged as its own program.
Nothing is kept: the photo and the reading live in a temporary folder that is removed before the answer is sent, and nothing about the
music is written to the log. Only someone with a valid play-along code can use it (the same hashes the player checks, read from the
public index, or a scan-only phrase listed below by its hash), and each code has a daily allowance, so a stranger cannot run up the bill.
"""
import base64, hashlib, io, json, os, re, shutil, subprocess, tempfile, threading, time, urllib.request
from flask import Flask, jsonify, request
from PIL import Image, ImageOps

INDEX_URL = os.environ.get("AAM_INDEX", "https://raw.githubusercontent.com/Alien136/aam-tunes/main/index.json")
ORIGINS = set(os.environ.get("AAM_ORIGINS", "https://alexattardmusic.com,https://www.alexattardmusic.com").split(","))
PER_DAY = int(os.environ.get("AAM_PER_DAY", "40"))            # pages a code may read in a day
# Scan-only phrases: easy to remember, and they open nothing in the player, so the worst a guessed one costs is this service's capped use
# (Alex, 7 Dec 2026). Only fingerprints are written here, as for every code; the phrases themselves are in the project notes.
SCAN_ONLY = set(filter(None, os.environ.get("AAM_SCAN_HASHES", "63cca7ca9c9adc43c9b2d107a1350f5977a203643ba131267461004fe70ad48f").split(",")))
MAX_BYTES = 12 * 1024 * 1024
MAX_SIDE, MIN_SIDE = 2600, 2250                               # a larger photo is made smaller first; a smaller one is enlarged
TIMEOUT = int(os.environ.get("AAM_TIMEOUT", "240"))

# What homr cannot read (10 Dec 2026): chord names, 1st and 2nd endings, segno, coda, Fine, D.S./D.C., the tempo, and which staves belong to
# another piece on the same page. With a key in ANTHROPIC_API_KEY the same photo is also shown to a Claude model, which lists those bar by bar;
# the list rides along inside the MusicXML as <aam-marks> (JSON), and the player lines it up with homr's bars. Without a key, or when the call
# fails, the page is read as before. The photo goes to Anthropic's API for this and is not kept here.
AI_KEY = os.environ.get("ANTHROPIC_API_KEY", "").strip()
AI_MODEL = os.environ.get("AAM_AI_MODEL", "claude-sonnet-5-5")
AI_TIMEOUT = int(os.environ.get("AAM_AI_TIMEOUT", "75"))
AI_PROMPT = """This is a photo of one page of printed music. Read its ROAD MAP and CHORD SYMBOLS only, never the notes. Answer with one JSON object and nothing else:

{"title": "the piece's title or null", "tempo": the metronome number for a quarter note if one is printed (e.g. 128), else null,
 "lines": [ {"piece": true, "bars": [ {"n": 1, "chords": "", "rs": false, "re": false, "ending": 0, "segno": false, "coda": false, "end": "", "double": false, "section": ""} ]} ]}

Rules:
- "lines": every staff line (system) on the page, top to bottom. A grand staff (piano, two staves braced together) is ONE line.
- "piece": true for the main piece on the page. If the page also shows the end of another piece above the title, or the start of another piece below, those lines get "piece": false.
- "bars": every bar of the line, left to right. A pick-up bar counts as a bar. "n" is 1, except for a multi-bar rest (a thick bar with a number over it): one entry with "n" equal to that number.
- "chords": the chord symbols printed over that bar, as plain text separated by spaces, e.g. "Am7", "Dm7 G7". Write them like this: Cmaj7 (for a triangle or M7), Cm7 (for C-7 or Cmi7), Cm7b5 (for a slashed circle), Cdim7 (for a small circle), C7b9, C7#9, C6, Csus, C/E, with # and b for sharps and flats. Two chords in a bar of four beats are assumed to take two beats each; if they do not, write one token per beat and use "." for a beat where the chord before goes on, e.g. "C . . G7". No chord printed: "".
- "rs": a start-repeat sign (thick-thin bar line with two dots after it) at the START of this bar. "re": an end-repeat sign (dots, thin-thick) at the END of this bar.
- "ending": 1 for every bar under a first-ending bracket, 2 for every bar under a second-ending bracket, else 0.
- "segno": the segno sign is at the start of this bar. "coda": the coda SECTION starts at this bar (the coda sign at the start of the final section), not the "To Coda" jump sign.
- "end": what is printed at the end of this bar, one of "" , "tocoda" (To Coda, or a coda sign in the body of the piece where the player jumps; a coda sign printed at the START of a bar means the jump is at the end of the bar BEFORE it), "fine", "ds-coda", "ds-fine", "dc-coda", "dc-fine". "D.C. al Coda" is "dc-coda"; a bare "D.S." is "ds-fine" if the page has a Fine, else "ds-coda"; the same for a bare "D.C.".
- "double": true when the bar line at the END of this bar is a double bar line (two thin lines, or the thin-thick final bar line), and it is not a repeat sign.
- "section": the rehearsal letter or name printed at the START of this bar, usually in a box ("A", "B", "Intro"), else "".
- Count carefully: the number of bars in each line matters more than anything else. If something is unclear, leave it empty rather than guess."""


def ai_marks(im):
    """The page's chords and road map from a Claude model, as a dict, or None. Never raises."""
    if not AI_KEY: return None
    try:
        small = im.copy(); small.thumbnail((1568, 1568), Image.LANCZOS); buf = io.BytesIO(); small.save(buf, "JPEG", quality=85)
        body = json.dumps({"model": AI_MODEL, "max_tokens": 6000, "messages": [{"role": "user", "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
            {"type": "text", "text": AI_PROMPT}]}]}).encode()
        req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=body, method="POST",
                                     headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        out = json.load(urllib.request.urlopen(req, timeout=AI_TIMEOUT))
        text = "".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text")
        m = re.search(r"\{.*\}", text, re.S)
        return clean_marks(json.loads(m.group(0))) if m else None
    except Exception as e:
        detail = ""
        try: detail = e.read().decode("utf-8", "ignore")[:200]
        except Exception: pass
        print("ai reading failed: %s %s" % (str(e)[:120].replace("\n", " "), detail.replace("\n", " ")), flush=True)      # never the key, never the music
        return None


# ---- The note check (14 Dec 2026, version 7). After homr has read the notes, a Claude model is shown the photo AND homr's reading, bar
# by bar, and lists the bars where the print and the reading differ. Nothing is changed by it and the student sees nothing: the flags
# ride along with the reading so the player can later count how often a flagged bar was put right by hand. That tells us whether the
# model's eye is worth showing, and which kinds of bar homr gets wrong. Only counts are logged here: never the music, never the photo.
AI_CHECK = os.environ.get("AAM_AI_CHECK", "1") != "0"
AI_CHECK_WAIT = int(os.environ.get("AAM_AI_CHECK_WAIT", "40"))     # seconds the answer may hold the reply back; after that the reading goes out without flags
KINDS = {"pitch", "rhythm", "missing", "extra", "other"}
CHECK_PROMPT = """This is a photo of one page of printed music, and below it a machine's reading of the notes on that page, bar by bar. Bars are numbered
from 1 at the top left of the page, in reading order. In the reading a note is written as pitch/length: C5/q is the C above middle C, a quarter note
(w whole, h half, q quarter, e eighth, s sixteenth, t thirty-second; a dot after the length is a dotted note; # sharp, b flat, as SOUNDING on the staff
with the key signature already applied; r is a rest; notes joined by + sound together; "3:" before a note marks a triplet; LH: starts the lower staff).

Compare the reading with the print and list the bars where the PITCHES or NOTE LENGTHS of the main notes differ. Ignore grace notes, small cue notes,
slurs, ties, dynamics, fingerings, words, chord symbols, repeat signs and pencil marks. If the bar numbering itself is out of step (the reading has a bar the
print does not, or misses one), flag the first bar where that happens as "missing" or "extra" and stop there. Flag a bar only when you can see the
difference; when in doubt leave it out.

Answer with one JSON object and nothing else:
{"bars_on_page": number of bars you count on the printed page, "flags": [{"bar": bar number, "kind": "pitch" or "rhythm" or "missing" or "extra" or "other", "sure": 1 to 3, "print": "that bar as printed, in the same notation as the reading"}]}
"kind" is "missing" when the reading has a rest where the print has a note. In "print" write every note and rest of the bar in order, so its lengths add up to
the bar. At most 30 flags. An empty list is a fine answer.

THE READING:
"""
LEN = {"whole": "w", "half": "h", "quarter": "q", "eighth": "e", "16th": "s", "32nd": "t", "64th": "t"}
def reading_text(xml, with_lines=False):
    """homr's reading as short text, one line a bar: '3: A4/q C5/q E5/q', with 'line 2' headers when with_lines.
    A stretch homr put in a clef other than treble is named as if in treble (by staff place) when that puts its notes where the rest of
    the part lives: the player does the same, and the model must see the names the player will use. Returns (text, number of bars)."""
    import xml.etree.ElementTree as ET
    root = ET.fromstring(re.sub(r"<aam-(marks|flags)>.*?</aam-(marks|flags)>", "", xml, flags=re.S))
    part = root.find("part")
    if part is None: return "", 0
    L7, STEPN = "CDEFGAB", {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    BOT = {"G": 32, "F": 24, "C": 28}
    measures = part.findall("measure")
    # first pass: which stretch every note is in, and whether the stretch is re-read
    stretch_of, stretches, base, cur = {}, [], [], None
    for m in measures:
        for el in list(m):
            if el.tag == "attributes":
                c = el.find("clef")
                if c is not None:
                    sg = (c.findtext("sign") or "G").strip(); ln = int((c.findtext("line") or "2").strip() or 2)
                    cur = None if sg == "G" else {"shift": (30 - (BOT[sg] - 2 * (ln - 1))) if sg in BOT else None, "md": [], "di": []}
                    if cur is not None: stretches.append(cur)
                continue
            if el.tag != "note" or el.find("rest") is not None or el.find("grace") is not None: continue
            st = (el.findtext("pitch/step") or "").strip(); oc = el.findtext("pitch/octave")
            if st not in STEPN or oc is None: continue
            try: a = int(float(el.findtext("pitch/alter") or 0))
            except Exception: a = 0
            md = 12 * (int(oc) + 1) + STEPN[st] + a
            if cur is not None: stretch_of[id(el)] = cur; cur["md"].append(md); cur["di"].append(L7.index(st) + 7 * int(oc))
            else: base.append(md)
    med = lambda v: sorted(v)[len(v) // 2] if v else None
    home = med(base) or 72
    for sx in stretches:
        sx["use"] = 0
        a = med(sx["md"])
        if a is not None and sx["shift"]:
            to = med([12 * ((d + sx["shift"]) // 7 + 1) + STEPN[L7[(d + sx["shift"]) % 7]] for d in sx["di"]])
            if abs(to - home) + 3 < abs(a - home): sx["use"] = sx["shift"]
    lines, key, line_no = [], 0, 0
    for i, m in enumerate(measures, start=1):
        pr = m.find("print")
        if i == 1 or (pr is not None and (pr.get("new-system") == "yes" or pr.get("new-page") == "yes")):
            line_no += 1
            if with_lines: lines.append("line %d" % line_no)
        k = m.find("attributes/key/fifths")
        if k is not None and (k.text or "").strip().lstrip("-").isdigit(): key = int(k.text)
        toks, staff_now = [], "1"
        for n in m.findall("note"):
            if n.find("grace") is not None or n.find("cue") is not None: continue
            st = (n.findtext("staff") or "1").strip()
            if st != staff_now: toks.append("LH:" if st == "2" else "RH:"); staff_now = st
            ln = LEN.get((n.findtext("type") or "").strip(), "?") + "." * len(n.findall("dot"))
            trip = "3:" if n.find("time-modification") is not None else ""
            if n.find("rest") is not None: tok = trip + "r/" + ("bar" if ln.startswith("?") else ln)
            else:
                step = (n.findtext("pitch/step") or "?").strip(); alt = n.findtext("pitch/alter"); octv = (n.findtext("pitch/octave") or "").strip()
                try: a = int(float(alt)) if alt is not None else 0
                except Exception: a = 0
                sx = stretch_of.get(id(n))
                if sx and sx["use"] and step in STEPN and octv.isdigit():
                    d = L7.index(step) + 7 * int(octv) + sx["use"]; nstep = L7[d % 7]; noct = str(d // 7)
                    kf = (1 if key > 0 and "FCGDAEB".index(step) < key else -1 if key < 0 and "BEADGCF".index(step) < -key else 0)
                    kn = (1 if key > 0 and "FCGDAEB".index(nstep) < key else -1 if key < 0 and "BEADGCF".index(nstep) < -key else 0)
                    a = a if a != kf else kn; step, octv = nstep, noct
                tok = trip + step + ("#" * a if a > 0 else "b" * -a) + octv + "/" + ln
            if n.find("chord") is not None and toks and not toks[-1].endswith(":"): toks[-1] += "+" + tok
            else: toks.append(tok)
        lines.append("%d: %s" % (i, " ".join(toks) if toks else "(nothing read)"))
    return ("key signature: %d %s\n" % (abs(key), "flats" if key < 0 else "sharps") if key else "key signature: none\n") + "\n".join(lines), len(measures)


def clean_flags(d, bars):
    """Only bar numbers on the page, known kinds, 1 to 3 for how sure; one flag a bar."""
    out, seen = [], set()
    for f in (d.get("flags") or [])[:30]:
        try: b = int(f.get("bar"))
        except Exception: continue
        if b < 1 or b > bars or b in seen: continue
        kind = str(f.get("kind") or "other").lower(); kind = kind if kind in KINDS else "other"
        try: sure = max(1, min(3, int(f.get("sure") or 1)))
        except Exception: sure = 1
        pr = re.sub(r"[^A-Ga-gr0-9#/.+: whqest]", "", str(f.get("print") or ""))[:160].strip()
        seen.add(b); out.append([b, kind, sure] + ([pr] if pr else []))
    try: n = int(d.get("bars_on_page"))
    except Exception: n = 0
    return {"v": 1, "n": n if 0 < n < 400 else 0, "bars": bars, "flags": out}


def ai_check(im, xml):
    """The bars where a Claude model sees the print and homr's reading differ, as a dict, or None. Never raises."""
    if not AI_KEY or not AI_CHECK: return None
    try:
        text, bars = reading_text(xml)
        if not bars or len(text) > 60000: return None
        small = im.copy(); small.thumbnail((1568, 1568), Image.LANCZOS); buf = io.BytesIO(); small.save(buf, "JPEG", quality=85)
        body = json.dumps({"model": AI_MODEL, "max_tokens": 3000, "messages": [{"role": "user", "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
            {"type": "text", "text": CHECK_PROMPT + text}]}]}).encode()
        req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=body, method="POST",
                                     headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        out = json.load(urllib.request.urlopen(req, timeout=AI_TIMEOUT))
        ans = "".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text")
        m = re.search(r"\{.*\}", ans, re.S)
        return clean_flags(json.loads(m.group(0)), bars) if m else None
    except Exception as e:
        detail = ""
        try: detail = e.read().decode("utf-8", "ignore")[:200]
        except Exception: pass
        print("ai check failed: %s %s" % (str(e)[:120].replace("\n", " "), detail.replace("\n", " ")), flush=True)      # never the key, never the music
        return None


# ---- One AI pass over homr's own bars (14 Dec 2026, version 9). Two calls that each counted the page's bars for themselves disagreed with
# homr on almost every lead sheet (the model merged bars on the lines where chords sit close; homr split long notes at line ends), and
# chords were lost wherever the counts differed. Now the model is shown homr's reading, line by line and bar by bar, and fills in what is
# printed over EACH of homr's bars, so the two always line up; in the same answer it flags the bars whose notes differ from the print.
ANNOTATE_WAIT = int(os.environ.get("AAM_AI_ANNOTATE_WAIT", "150"))
REQUEST_LIMIT = int(os.environ.get("AAM_REQUEST_LIMIT", "280"))
AI_MAX_TOKENS = int(os.environ.get("AAM_AI_MAX_TOKENS", "16000"))
AI_EFFORT = os.environ.get("AAM_AI_EFFORT", "low")      # "" leaves the model's own default
_no_effort = []
LINES_ON = os.environ.get("AAM_LINES", "1") != "0"      # line-by-line reading (14 Dec 2026); AAM_LINES=0 switches it off      # seconds a whole scan may take: Cloud Run and gunicorn stop a request at 300   # seconds the reply may wait for it; after that the parallel road-map reading is used
ANNOTATE_PROMPT = """This is a photo of one page of printed music, and below it a machine's reading of the notes, line by line and bar by bar, numbered
as the machine counted them. Use the MACHINE'S bar numbers, even where its count is wrong: it may run two printed bars together or add one.
A note tied across a bar line is two printed bars. Notes are written pitch/length: C5/q is the C above middle C, a quarter note (w whole, h half,
q quarter, e eighth, s sixteenth, t thirty-second; a dot after the length is a dotted note; # sharp, b flat as printed, the key signature applied;
r is a rest; "3:" marks a triplet note; + joins notes that sound together).

For EVERY bar of the reading write ONE line, in this exact form, with four | signs:
bar number | chords | signs | flag | print
- chords: the chord symbols printed over that bar, in order, separated by one space, spelled C Cm C7 Cmaj7 Cm7 Cm7b5 Cdim7 C6 Cm6 C9 C7b9 C7#9 C13
  Csus4 Bb7 F#m7 C/E. A minor 7 printed "C-7" or "Cmi7" is Cm7; a triangle is maj7; a slashed circle is m7b5. Ignore chords in brackets or parentheses.
  No chord printed over the bar: leave it empty.
- signs: any of these words, separated by spaces, or empty:
  section=A (a boxed rehearsal letter at the start of the bar)   rs (start-repeat sign at the start)   re (end-repeat sign at the end)
  e1 or e2 (under a first or second ending bracket)   segno   coda (the CODA SECTION starts here: the coda sign at the start of the separate last section)
  tocoda (the player jumps to the coda at the END of this bar: a coda sign or "To Coda" in the body of the piece; a coda sign printed at the START of a
  bar means the jump is at the end of the bar BEFORE it)   fine   ds-coda ds-fine dc-coda dc-fine (D.S./D.C. at the end of the bar)
  dbl (the bar line at the END of the bar is a double bar line, not a repeat)   other (the bar belongs to another piece on the page)
- flag: empty when the bar's notes match the print. Otherwise one of: pitch, rhythm, missing (the reading has a rest where the print has a note),
  extra (a bar that is not on the page at all; a note held across a bar line, tied, is two real bars), other; then a space and 1, 2 or 3 for how sure.
  Ignore grace notes, slurs, ties, dynamics, lyrics and pencil marks.
- print: when flagged, the bar as printed, in the machine's notation, every note and rest so the lengths add up. Otherwise empty.

First write two lines: TITLE: the piece's title   and   TEMPO: a metronome number, or none. Then one line per bar, nothing else.
Example lines:
8 | Am7 A7 | | missing 3 | C4/h. C#4/q
16 | Bm7b5 E7 | dbl | |
19 | Em7 | | |
24 | C6 | dbl | |
25 | Em7 | coda | |

THE READING:
"""


ANNOTATE_SYSTEM = ("You are the reading check inside a music teacher's practice app. A student or teacher photographed their own copy of a page of sheet "
                   "music so they can practise from it in the app; a note-reading program has already read it. Your job is to check that reading bar by "
                   "bar against the photo. Answer only in the line format asked for, one line per bar, with no table, no heading and no other text.")
LITE_FROM = "- print: when flagged, the bar as printed, in the machine's notation, every note and rest so the lengths add up. Otherwise empty."
LITE_TO = "- print: always leave empty this time; still flag bars that differ from the print."


SIGN_WORDS = {"rs", "re", "e1", "e2", "segno", "coda", "dbl", "other"}


def parse_annotation(ans, text, bars):
    """The model's lines -> (marks, flags, error). One bad line loses only that bar (a JSON answer lost the whole page to one stray
    character: 'Expecting , delimiter', fly test5, 14 Dec 2026). Bars the model left out get nothing."""
    line_at, ln = [], 0
    for x in text.splitlines():
        if x.startswith("line "): ln = int(x.split()[1])
        elif re.match(r"^\d+:", x): line_at.append(ln)
    title, tempo, got = None, None, {}
    for raw in ans.splitlines():
        r = re.sub(r"^[-*•|\s]*(?:bar\s*)?(\d+)\s*[.:)]?\s*(?=\|)", r"\1 ", raw.strip().strip("`").strip(), flags=re.I)      # "- 8 | …", "Bar 8 | …", "| 8 | … |", "8. | …"
        if r.upper().startswith("TITLE:"):      # the model sometimes writes its answer, then a corrected one in full (14 Dec 2026): the last one counts
            title = r[6:].strip()[:80] or None; got = {}; continue
        if r.upper().startswith("TEMPO:"):
            mt = re.search(r"\d+", r); tempo = int(mt.group(0)) if mt and 30 <= int(mt.group(0)) <= 300 else None; continue
        parts = [x.strip() for x in r.split("|")]
        if len(parts) < 2 or not re.match(r"^\d+$", parts[0]): continue
        n = int(parts[0])
        if not 1 <= n <= bars: continue      # a bar written twice: the later line counts
        while len(parts) < 5: parts.append("")
        chords, signs, flag, pr = parts[1], parts[2].split(), parts[3].split(), "|".join(parts[4:]).strip()
        chords = " ".join(re.sub(r"(?<=[A-G#b])(?:-|mi|min)(?=\d|$)", "m", re.sub(r"(?<=[A-G#b])(?:△|\^|Δ|M)7", "maj7", c)).replace("ø7", "m7b5").replace("ø", "m7b5")
                          for c in chords.replace("(", " (").split() if not c.startswith("("))
        b = {"chords": chords, "rs": "rs" in signs, "re": "re" in signs, "ending": 1 if "e1" in signs else 2 if "e2" in signs else 0,
             "segno": "segno" in signs, "coda": "coda" in signs, "double": "dbl" in signs, "other": "other" in signs,
             "end": next((w for w in signs if w in ENDS and w), ""), "section": next((w.split("=", 1)[1] for w in signs if w.lower().startswith("section=")), "")}
        if flag and flag[0].lower() in KINDS:
            try: sure = max(1, min(3, int(flag[1]))) if len(flag) > 1 else 1
            except Exception: sure = 1
            b["flag"] = [flag[0].lower(), sure, re.sub(r"[^A-Ga-gr0-9#/.+: whqest]", "", pr)[:160].strip()]
        got[n] = b
    if len(got) < max(1, bars // 2): return None, None, "only %d of %d bars answered" % (len(got), bars)
    lines, flags, others = [], [], []
    for i in range(1, bars + 1):
        b = got.get(i, {})
        one = clean_marks({"lines": [{"bars": [{**b, "n": 1}]}]})["lines"][0]["bars"][0]
        while len(lines) < line_at[i - 1]: lines.append({"piece": True, "bars": []}); others.append(0)
        lines[line_at[i - 1] - 1]["bars"].append(one); others[line_at[i - 1] - 1] += 1 if b.get("other") else 0
        if b.get("flag"): flags.append([i] + b["flag"][:2] + ([b["flag"][2]] if b["flag"][2] else []))
    for L, o in zip(lines, others): L["piece"] = not (L["bars"] and o == len(L["bars"]))
    marks = {"v": 1, "title": title, "tempo": tempo, "lines": lines}
    return marks, {"v": 1, "n": bars, "bars": bars, "flags": flags}, ("%d of %d bars answered" % (len(got), bars) if len(got) < bars else None)


def merge_road(main, other):
    """The lined-up reading's marks, plus the road-map signs the other reading saw and this one missed (fly test10, 14 Dec 2026: the
    lined-up reading missed Fly Me's To Coda, which the other one had found). Only lines with the same number of bars in both are used.
    A To Coda, Coda, segno, D.S. or D.C. is taken only when the main reading has none of that kind on the whole page; double bars and
    section letters are added bar by bar."""
    if not other or not main: return main
    try:
        allb = [b for L in main["lines"] for b in L["bars"]]
        has = {"tocoda": any(b.get("end") == "tocoda" for b in allb), "dsdc": any(str(b.get("end") or "").startswith(("ds", "dc")) for b in allb),
               "fine": any(b.get("end") == "fine" for b in allb), "cd": any(b.get("cd") for b in allb), "sg": any(b.get("sg") for b in allb)}
        added = 0
        for L1, L2 in zip(main["lines"], other.get("lines") or []):
            if len(L1["bars"]) != len(L2.get("bars") or []): continue
            for a, b in zip(L1["bars"], L2["bars"]):
                e = b.get("end") or ""
                if e and not a.get("end"):
                    kind = "tocoda" if e == "tocoda" else "fine" if e == "fine" else "dsdc"
                    if not has[kind]: a["end"] = e; has[kind] = True; added += 1
                if b.get("cd") and not has["cd"] and not a.get("cd"): a["cd"] = True; has["cd"] = True; added += 1
                if b.get("sg") and not has["sg"] and not a.get("sg"): a["sg"] = True; has["sg"] = True; added += 1
                if b.get("dbl") and not a.get("dbl") and not a.get("re"): a["dbl"] = True; added += 1
                if b.get("sec") and not a.get("sec"): a["sec"] = b["sec"]; added += 1
        if added: print("road map: %d sign(s) taken from the other reading" % added, flush=True)
    except Exception as ex:
        print("road map merge failed: %s" % str(ex)[:80], flush=True)
    return main


def ai_annotate(im, xml, effort=None):
    """(marks, flags, error): the model's chords, road map and note check for each of homr's bars. Never raises."""
    if not AI_KEY: return None, None, "no key", ""
    try:
        text, bars = reading_text(xml, with_lines=True)
        if not bars or len(text) > 60000: return None, None, "no reading", ""
        small = im.copy(); small.thumbnail((1568, 1568), Image.LANCZOS); buf = io.BytesIO(); small.save(buf, "JPEG", quality=85)
        pic = {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}}
        t0 = time.time()

        def ask(prompt):
            # Thinking counts toward max_tokens (fly test8, 14 Dec 2026: "stop: max_tokens; answer began: nothing" on a 38-bar page with
            # 6000): the model is asked to think little, and given room for its thinking and the answer both.
            q = {"model": AI_MODEL, "max_tokens": AI_MAX_TOKENS, "system": ANNOTATE_SYSTEM,
                 "messages": [{"role": "user", "content": [pic, {"type": "text", "text": prompt + text}]}]}
            eff = AI_EFFORT if effort is None else ("" if effort == "none" else effort)
            if eff and not _no_effort: q["output_config"] = {"effort": eff}
            req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=json.dumps(q).encode(), method="POST",
                                         headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
            try:
                out = json.load(urllib.request.urlopen(req, timeout=max(20, ANNOTATE_WAIT - (time.time() - t0))))
            except urllib.error.HTTPError as e:
                body = ""
                try: body = e.read().decode("utf-8", "ignore")
                except Exception: pass
                if e.code == 400 and "output_config" in q and ("effort" in body or "output_config" in body):      # this model does not take it: once more without
                    _no_effort.append(1); print("ai annotate: effort not accepted, asking without it", flush=True)
                    return ask(prompt)
                raise
            return "".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text"), out.get("stop_reason") or ""

        ans, stop = ask(ANNOTATE_PROMPT)
        marks, flags, err = parse_annotation(ans, text, bars)
        if marks is None:      # nothing usable (fly test6, 14 Dec 2026: "only 0 of 38 bars answered"): say what came back, then ask once for chords and signs only
            err = "%s (stop: %s; answer began: %s)" % (err, stop, re.sub(r"\s+", " ", ans)[:160] or "nothing")
            if time.time() - t0 < ANNOTATE_WAIT - 30:
                ans2, stop2 = ask(ANNOTATE_PROMPT.replace(LITE_FROM, LITE_TO))
                m2, f2, e2 = parse_annotation(ans2, text, bars)
                if m2 is not None:
                    return m2, f2, "notes not checked: first answer unreadable, %s" % err, ans + "\n----\n" + ans2
                err += "; retry: %s (stop: %s; began: %s)" % (e2, stop2, re.sub(r"\s+", " ", ans2)[:120] or "nothing")
        elif stop == "max_tokens" and not err: err = "answer cut short"
        return marks, flags, err, ans
    except Exception as e:
        detail = ""
        try: detail = e.read().decode("utf-8", "ignore")[:200]
        except Exception: pass
        why = ("timeout" if "timed out" in str(e) else str(e)[:80]).replace("\n", " ")
        print("ai annotate failed: %s %s" % (why, detail.replace("\n", " ")), flush=True)      # never the key, never the music
        return None, None, why, ""


ENDS = {"", "tocoda", "fine", "ds-coda", "ds-fine", "dc-coda", "dc-fine"}
def clean_marks(d):
    """Only the fields the player knows, in the types it expects; anything else from the model is dropped."""
    lines = []
    for ln in (d.get("lines") or [])[:40]:
        bars = []
        for b in (ln.get("bars") or [])[:40]:
            try: n = max(1, min(64, int(b.get("n") or 1)))
            except Exception: n = 1
            ch = str(b.get("chords") or "")
            for x, y in (("\u266d", "b"), ("\u266f", "#"), ("\u0394" + "7", "maj7"), ("\u25b3" + "7", "maj7"), ("\u00f8" + "7", "m7b5"), ("\u0394", "maj7"), ("\u25b3", "maj7"), ("\u00f8", "m7b5"), ("\u00b0", "dim"), ("|", " ")): ch = ch.replace(x, y)
            ch = re.sub(r"[^A-Za-z0-9#/+. \-]", "", ch)[:60].strip()
            e = str(b.get("end") or "").lower(); en = b.get("ending")
            bars.append({"n": n, "ch": ch, "rs": bool(b.get("rs")), "re": bool(b.get("re")), "v": en if en in (1, 2) else 0,
                         "sg": bool(b.get("segno")), "cd": bool(b.get("coda")), "end": e if e in ENDS else "",
                         "dbl": bool(b.get("double")), "sec": re.sub(r"[^A-Za-z0-9 ]", "", str(b.get("section") or ""))[:12].strip()})
        if bars: lines.append({"piece": ln.get("piece") is not False, "bars": bars})
    t = d.get("tempo"); t = int(t) if isinstance(t, (int, float)) and 30 <= t <= 300 else None
    title = re.sub(r"[<>&\"]", "", str(d.get("title") or ""))[:80].strip() or None
    return {"v": 1, "title": title, "tempo": t, "lines": lines} if lines else None


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_BYTES + 65536
_lock = threading.Lock()
_codes = {"at": 0.0, "hashes": set()}
_used = {}                                                    # (day, code hash) -> pages read; per running copy, so the allowance is approximate


def valid(code):
    """The hash of a code that opens something in the player, or of a scan-only phrase, or None."""
    h = hashlib.sha256(("aam:" + re.sub(r"[^A-Z0-9]", "", str(code or "").upper())).encode()).hexdigest()
    if h in SCAN_ONLY: return h
    with _lock:
        if time.time() - _codes["at"] > 600:
            try:
                idx = json.load(urllib.request.urlopen(INDEX_URL, timeout=15))
                _codes["hashes"] = {p["hash"] for p in idx.get("pdfs", []) if p.get("hash")} | ({idx["master"]} if idx.get("master") else set())
                _codes["at"] = time.time()
            except Exception:
                if not _codes["hashes"]: return None
        return h if h in _codes["hashes"] else None


def cors(resp):
    o = request.headers.get("Origin", "")
    if o in ORIGINS or re.match(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$", o):
        resp.headers["Access-Control-Allow-Origin"] = o; resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"; resp.headers["Access-Control-Allow-Headers"] = "Content-Type"; resp.headers["Access-Control-Max-Age"] = "3600"
    resp.headers["Cache-Control"] = "no-store"
    return resp


def no(msg, status=400): return cors(jsonify(ok=False, error=msg)), status


@app.after_request
def always_cors(resp): return cors(resp)                      # every answer, errors included: without this a browser shows a failure as "could not be reached"


@app.errorhandler(Exception)
def crashed(e):
    code = getattr(e, "code", 500) if isinstance(getattr(e, "code", None), int) else 500
    print("request failed (%s): %s" % (code, str(e)[:200].replace("\n", " ")), flush=True)
    return no("The reader had a problem with that page (%s). Try once more; if it happens again, tell your teacher." % code, code)


@app.route("/", methods=["GET"])
def health(): return cors(jsonify(ok=True, service="aam-scan", version=15, effort=AI_EFFORT or "default", lines=LINES_ON, ai=bool(AI_KEY), check=bool(AI_KEY) and AI_CHECK, selftest=os.path.exists(SELFTEST)))


@app.errorhandler(413)
def too_big(_e): return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)


# ---- Self-test (14 Dec 2026). Runs the whole reading on a lead sheet of our own (selftest.png, engraved from selftest.ly: no one's
# copyrighted music) and returns the timings, the scanner's reading, the model's raw answer and a score against the known answer, so the
# live pipeline can be checked without anyone scanning a page. Needs the scan phrase; counts against its pages for the day.
SELFTEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "selftest.png")
SELFTEST_TRUTH = {   # bar -> (chords, signs) as printed on selftest.png
    1: ("Am7", "section=A"), 2: ("Dm7", ""), 3: ("G7", ""), 4: ("Cmaj7 C7", ""), 5: ("Fmaj7", ""), 6: ("Bm7b5", ""), 7: ("E7", ""), 8: ("Am7 A7", ""),
    9: ("Dm7", ""), 10: ("G7", ""), 11: ("Cmaj7", ""), 12: ("Em7 A7", ""), 13: ("Dm7", ""), 14: ("G7", ""), 15: ("C6", ""), 16: ("Bm7b5 E7", "dbl"),
    17: ("Am7", "section=B"), 18: ("Dm7", "tocoda"), 19: ("Em7", ""), 20: ("A7", ""), 21: ("Dm7", ""), 22: ("G7", ""), 23: ("C6", ""), 24: ("C6", "dbl"),
    25: ("Em7", "coda"), 26: ("A7", ""), 27: ("Dm7 G7", ""), 28: ("C6", ""), 29: ("", "")}
SELFTEST_NOTES = {8: "C4/h. C#4/q", 12: "G4/h. C#4/q", 7: "G#4/q B4/q D5/q E5/e D5/e", 20: "G4/h. G#4/q"}


def knock_out(xml, n):
    """Turn the last pitched note of the n-th bar into a rest: the scanner's commonest miss, so the self-test checks the AI puts it back."""
    ms = list(re.finditer(r"<measure\b.*?</measure>", xml, re.S))
    if len(ms) < n: return xml
    m = ms[n - 1]; seg = m.group(0)
    notes = list(re.finditer(r"<note\b(?:(?!</note>).)*?<pitch>.*?</pitch>.*?</note>", seg, re.S))
    if not notes: return xml
    k = notes[-1]; nt = re.sub(r"<pitch>.*?</pitch>", "<rest/>", k.group(0), flags=re.S); nt = re.sub(r"<accidental>.*?</accidental>|<tie[^>]*/>|<notations>.*?</notations>", "", nt, flags=re.S)
    seg = seg[:k.start()] + nt + seg[k.end():]
    return xml[:m.start()] + seg + xml[m.end():]


# ---- Line by line (14 Dec 2026). On Alex's Fly Me to the Moon page homr read the C sharp in bar 8 as a rest and missed the double bar at
# bar 16 when it read the whole page, and read both right when line 2 and line 4 were cut out and enlarged. So after the page is read, every
# staff line (where homr found it) is cut out at two sizes and read again, all in one homr run; line by line the reading that holds the most
# is kept, and a double bar any reading saw is kept. Nothing here uses the AI, so it works the same on any page.
LINE_SIZES = ((1.0, 2.0, 80),)      # space above and below the staff (in staff heights), and the staff's height in pixels. A second size (1.6, 1.6, 108) was tried on Fly Me and never won


def _tokens(bar):
    """'C4/h. 3:E4/e r/q' -> [(start, length, is_rest, pitch)] in quarter notes."""
    L = {"w": 4, "h": 2, "q": 1, "e": .5, "s": .25, "t": .125}; out, at = [], 0.0
    for tk in bar.split():
        tr = tk.startswith("3:"); tk = tk[2:] if tr else tk
        m = re.match(r"^([^/]+)/([whqest])(\.{0,2})$", tk)
        if not m: return None
        d = L[m.group(2)] * (1.5 if m.group(3) == "." else 1.75 if m.group(3) == ".." else 1) * (2 / 3 if tr else 1)
        out.append((round(at, 3), round(d, 3), m.group(1) == "r", m.group(1).split("+")[0])); at += d
    return out


def _bars_by_line(text):
    lines, cur = [], None
    for x in text.splitlines():
        if x.startswith("line "): cur = []; lines.append(cur)
        elif re.match(r"^\d+:", x) and cur is not None: cur.append(x.split(": ", 1)[1] if ": " in x else "")
    return lines


def _line_score(mine, others, full):
    """How much a reading of one line holds: bars whose lengths add up, and notes where another reading has a rest of the same place."""
    sc = 0
    for i, b in enumerate(mine):
        t = _tokens(b) or []
        if t and abs(t[-1][0] + t[-1][1] - full) < .02: sc += 2
        for o in others:
            u = _tokens(o[i]) if i < len(o) else None
            if not u: continue
            us = {(x[0], x[1]): x for x in u}
            for x in t:
                y = us.get((x[0], x[1]))
                if y and x[2] != y[2]: sc += -1 if x[2] else 1
    return sc


def _attrs_at(measures):
    """The divisions, key, time and clef in force at the start of each measure."""
    state, out = {}, []
    for m in measures:
        out.append(dict(state))
        for a in m.findall("attributes"):
            for tag in ("divisions", "key", "time", "clef"):
                e = a.find(tag)
                if e is not None: state[tag] = e
    return out


def read_boxes(path):
    """homr's --write-staff-positions file -> [(cx, cy, w, h)] (fractions of the page), top to bottom."""
    try:
        bx = [tuple(float(v) for v in ln.split()[1:5]) for ln in open(path) if len(ln.split()) >= 5]
        return sorted(bx, key=lambda b: b[1])
    except Exception:
        return []


def line_merge(xml, src, boxes, work, deadline):
    """(xml, note): the page reading with each line replaced by its best line-by-line reading. Any failure returns the page reading."""
    import xml.etree.ElementTree as ET, copy
    try:
        root = ET.fromstring(xml.encode("utf-8")); part = root.find("part")
        ms = part.findall("measure")
        starts = [0] + [i for i, m in enumerate(ms) if i and m.find("print") is not None and m.find("print").get("new-system") == "yes"]
        if len(boxes) != len(starts) or len(starts) < 2: return xml, "lines: %d found, %d read" % (len(boxes), len(starts))
        W, H = src.size; files = []; lw = os.path.join(work, "lines"); os.makedirs(lw, exist_ok=True)      # a folder: homr reads each file on its own (a list of files it joins into one piece)
        for k, (cx, cy, bw, bh) in enumerate(boxes):
            sh = bh * H
            for v, (up, dn, target) in enumerate(LINE_SIZES):
                top, bot = max(0, int(cy * H - sh / 2 - up * sh)), min(H, int(cy * H + sh / 2 + dn * sh))
                c = src.crop((0, top, W, bot)); f = target / max(sh, 1)
                c = c.resize((max(1, round(c.width * f)), max(1, round(c.height * f))), Image.BICUBIC)
                pad = Image.new("RGB", (c.width + 80, c.height + 400), "white"); pad.paste(c, (40, 200))
                fn = os.path.join(lw, "L%02d_%d.png" % (k, v)); pad.save(fn); files.append(fn)
        p = subprocess.Popen(["homr", "--no-title", lw], cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
        while p.poll() is None:
            if time.time() > deadline: p.kill(); return xml, "lines: out of time"
            time.sleep(1)
        page_lines = _bars_by_line(reading_text(xml, with_lines=True)[0])
        tm = root.find(".//time"); full = 4.0
        if tm is not None:
            try: full = int(tm.findtext("beats")) * 4 / int(tm.findtext("beat-type"))
            except Exception: pass
        keyp = root.findtext(".//key/fifths")
        new_ms, used = [], []
        for k in range(len(starts)):
            a, b = starts[k], (starts[k + 1] if k + 1 < len(starts) else len(ms))
            cand = [("page", ms[a:b], page_lines[k] if k < len(page_lines) else [], _attrs_at(ms)[a:b])]
            for v in range(len(LINE_SIZES)):
                fx = os.path.join(lw, "L%02d_%d.musicxml" % (k, v))
                if not os.path.exists(fx): continue
                cx_ = open(fx, encoding="utf-8").read(); cr = ET.fromstring(cx_.encode("utf-8")).find("part")
                cms = cr.findall("measure") if cr is not None else []
                if len(cms) != b - a or (keyp is not None and ET.fromstring(cx_.encode("utf-8")).findtext(".//key/fifths") not in (None, keyp)): continue
                cl = _bars_by_line(reading_text(cx_, with_lines=True)[0]); cl = [x for L in cl for x in L]
                if len(cl) != b - a: continue
                cand.append(("size%d" % (v + 1), cms, cl, _attrs_at(cms)))
            scores = [_line_score(c[2], [o[2] for o in cand if o is not c], full) for c in cand]
            best = max(range(len(cand)), key=lambda i: (scores[i], -i))
            name, chosen, _, at = cand[best]; used.append(name)
            chosen = [copy.deepcopy(m) for m in chosen]
            for j, m in enumerate(chosen):      # a double bar any reading saw at the end of this bar
                if m.find("barline[@location='right']/bar-style") is not None: continue
                for c in cand:
                    bl = c[1][j].find("barline[@location='right']")
                    if bl is not None and bl.findtext("bar-style") in ("light-light", "light-heavy", "heavy-heavy"):
                        m.append(copy.deepcopy(bl)); break
            first = chosen[0]
            for e in first.findall("print") + first.findall("attributes"): first.remove(e)
            att = ET.Element("attributes")
            st = at[0]
            for tag in ("divisions", "key", "time", "clef"):
                e = st.get(tag)
                src_first = cand[best][1][0].find("attributes/" + tag)
                if src_first is not None: e = src_first
                if e is not None: att.append(copy.deepcopy(e))
            first.insert(0, att)
            if k: pr = ET.Element("print"); pr.set("new-system", "yes"); first.insert(0, pr)
            new_ms += chosen
        for m in ms: part.remove(m)
        for i, m in enumerate(new_ms, 1): m.set("number", str(i)); part.append(m)
        out = ET.tostring(root, encoding="unicode")
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + out, "lines: " + " ".join(used)
    except Exception as e:
        return xml, "lines: failed %s" % str(e)[:80]


@app.route("/selftest", methods=["GET"])
def selftest():
    if not valid(request.args.get("code")): return no("Add ?code= with the scan phrase.", 403)
    if not os.path.exists(SELFTEST): return no("No self-test page in this build.", 404)

    eff = request.args.get("effort"); eff = eff if eff in ("low", "medium", "high", "none") else None      # read here: the answer is made after the request ends
    try: runs = max(1, min(5, int(request.args.get("runs", "1"))))
    except Exception: runs = 1

    def run():
        t0 = time.time(); work = tempfile.mkdtemp(prefix="aam-self-")
        try:
            page = os.path.join(work, "page.png"); im = Image.open(SELFTEST).convert("RGB")
            if max(im.size) < MIN_SIDE: k = MIN_SIDE / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            im.save(page)
            src = Image.open(SELFTEST).convert("RGB")
            p = subprocess.Popen(["homr", "--no-title", "--write-staff-positions", page], cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
            while p.poll() is None:
                time.sleep(2); yield " "
                if time.time() - t0 > TIMEOUT: p.kill(); yield json.dumps({"ok": False, "error": "homr took too long"}); return
            t_homr = time.time() - t0
            out = os.path.join(work, "page.musicxml")
            if not os.path.exists(out): yield json.dumps({"ok": False, "error": "homr gave no reading"}); return
            xml = knock_out(open(out, encoding="utf-8").read(), 8)      # bar 8's C sharp blanked, as the scanner drops it on Real Book pages
            t_l = time.time(); lres = {}
            th0 = threading.Thread(target=lambda: lres.update(r=line_merge(xml, src, read_boxes(os.path.join(work, "page.txt")), work, time.time() + 200)), daemon=True); th0.start()
            while th0.is_alive(): th0.join(3); yield " "
            xml, line_note = lres.get("r") or (xml, "lines: none"); t_lines = time.time() - t_l
            text, bars = reading_text(xml, with_lines=True)
            # ?effort=low|medium|high|none and ?runs=1..5 (14 Dec 2026): the AI is not the same twice, so its road map is measured over
            # several runs per setting before a setting is chosen. The scanner and line reading run once; only the AI is repeated.
            want = {"dbl": [i for i, t in SELFTEST_TRUTH.items() if "dbl" in t[1]], "coda": [i for i, t in SELFTEST_TRUTH.items() if "coda" == t[1]],
                    "tocoda": [i for i, t in SELFTEST_TRUTH.items() if t[1] == "tocoda"], "sec": [i for i, t in SELFTEST_TRUTH.items() if "section" in t[1]]}
            results = []; t1 = time.time()
            for rn in range(runs):
                if time.time() - t0 > REQUEST_LIMIT - 40: results.append({"run": rn + 1, "skipped": "out of time"}); break
                got = {}; tr = time.time()
                th = threading.Thread(target=lambda: got.update(a=ai_annotate(im, xml, eff)), daemon=True); th.start()
                while th.is_alive() and time.time() - tr < ANNOTATE_WAIT + 5: th.join(3); yield " "
                marks, flags, err, raw = got.get("a") or (None, None, "timeout", "")
                per = [b for L in (marks or {}).get("lines", []) for b in L["bars"]]
                one = {"run": rn + 1, "seconds": round(time.time() - tr), "error": err}
                if len(per) == bars:
                    ok_ch = sum(1 for i, b in enumerate(per, 1) if i in SELFTEST_TRUTH and b["ch"] == SELFTEST_TRUTH[i][0])
                    have = {"dbl": [i for i, b in enumerate(per, 1) if b.get("dbl")], "coda": [i for i, b in enumerate(per, 1) if b.get("cd")],
                            "tocoda": [i for i, b in enumerate(per, 1) if b.get("end") == "tocoda"], "sec": [i for i, b in enumerate(per, 1) if b.get("sec")]}
                    fl = {f[0]: f for f in (flags or {}).get("flags", [])}; f8 = fl.get(8) or []
                    one.update({"chords_right": "%d of %d" % (ok_ch, len(SELFTEST_TRUTH)), "signs_right": have == want, "signs_have": have,
                                "csharp_bar8": "by the line reading" if "C#4/q" in next((x for x in text.splitlines() if x.startswith("8: ")), "") else "by the AI" if len(f8) > 3 and f8[1] == "missing" and "C#4/q" in f8[3] else "NOT put back"})
                else: one["bars_differ"] = "AI %d, scanner %d" % (len(per), bars)
                if rn == 0: one["ai_answer"] = raw[:8000]
                results.append(one)
            yield json.dumps({"ok": True, "lines": line_note, "effort": eff or AI_EFFORT or "default", "model": AI_MODEL, "signs_want": want,
                              "seconds": {"scanner": round(t_homr), "lines": round(t_lines), "ai_all_runs": round(time.time() - t1), "total": round(time.time() - t0)},
                              "summary": {"runs": len(results), "signs_right": sum(1 for r in results if r.get("signs_right")), "chords_29": sum(1 for r in results if r.get("chords_right") == "29 of 29")},
                              "runs": results, "reading": text}, indent=1)
        except Exception as e:
            yield json.dumps({"ok": False, "error": str(e)[:200]})
        finally:
            shutil.rmtree(work, ignore_errors=True)
    return cors(app.response_class(run(), mimetype="application/json"))


@app.route("/scan", methods=["POST", "OPTIONS"])
def scan():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    h = valid(request.form.get("code"))
    if not h: return no("That play-along code was not recognised, so the page was not read.", 403)
    day = time.strftime("%Y-%m-%d", time.gmtime())
    with _lock:
        for k in [k for k in _used if k[0] != day]: del _used[k]
        if _used.get((day, h), 0) >= PER_DAY: return no("This code has read its %d pages for today. Try again tomorrow." % PER_DAY, 429)
        _used[(day, h)] = _used.get((day, h), 0) + 1
    f = request.files.get("image")
    if not f: return no("No photo arrived. Choose a photo of one page of music.")
    raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES: return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)
    try:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))); im.load(); im = im.convert("RGB")
    except Exception:
        return no("That file is not a photo the reader can open. Use a JPEG or PNG picture of the page.")
    turn = request.form.get("turn", "0")
    if turn in ("90", "180", "270"): im = im.rotate(-int(turn), expand=True)       # the page turned clockwise by that much
    if min(im.size) < 500: return no("That picture is too small to read. Fill the photo with the page and take it again.")
    src = im.copy()      # the photo as sent: the lines are cut from it, not from the enlarged copy
    if max(im.size) > MAX_SIDE: im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    elif max(im.size) < MIN_SIDE:                                # a small photo is enlarged to the size the reader was tested at (292 of 292 notes right on a 1348 px photo enlarged to 2250)
        k = MIN_SIDE / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    work = tempfile.mkdtemp(prefix="aam-scan-"); t0 = time.time()
    page = os.path.join(work, "page.png"); im.save(page)

    def reading():
        """The answer is sent as it is made: a space every few seconds while the page is read, then the JSON. A phone gives up on a
        request that is silent for 60 seconds (seen on the first real scan: read in 64 s, and the phone had already stopped waiting)."""
        try:
            got = {}
            side = threading.Thread(target=lambda: got.update(marks=ai_marks(im)), daemon=True); side.start()      # the chords and the road map, read while homr reads the notes
            log = open(os.path.join(work, "homr.log"), "w")
            p = subprocess.Popen(["homr", "--no-title", "--write-staff-positions", page], cwd=work, stdout=log, stderr=subprocess.STDOUT)
            while p.poll() is None:
                if time.time() - t0 > TIMEOUT:
                    p.kill(); yield json.dumps(dict(ok=False, error="Reading that page took too long. Try a sharper photo with less around the edges.")); return
                time.sleep(1)
                if int(time.time() - t0) % 5 == 0: yield " "
            log.close(); out = os.path.join(work, "page.musicxml")
            if not os.path.exists(out):
                tail = open(os.path.join(work, "homr.log"), errors="ignore").read()[-300:].replace("\n", " ")
                print("homr gave no reading (exit %s): %s" % (p.returncode, tail), flush=True)
                yield json.dumps(dict(ok=False, error="The reader could not find music on that page. Lay the page flat, light it evenly, fill the photo with it, and try again.")); return
            xml = open(out, encoding="utf-8").read()
            bars, notes = xml.count("<measure "), len(re.findall(r"<note>(?!<rest)", xml))
            if not notes: yield json.dumps(dict(ok=False, error="The reader found staves but no notes. Take the photo again, closer and sharper.")); return
            if LINES_ON:      # every staff line read again on its own, enlarged (see line_merge)
                t_l = time.time()
                lm = threading.Thread(target=lambda: got.update(lines=line_merge(xml, src, read_boxes(os.path.join(work, "page.txt")), work, t0 + REQUEST_LIMIT - 70)), daemon=True); lm.start()
                while lm.is_alive():
                    lm.join(4)
                    if lm.is_alive(): yield " "
                xml, line_note = got.get("lines") or (xml, "lines: none")
                line_note += " (%.0f s)" % (time.time() - t_l)
                bars, notes = xml.count("<measure "), len(re.findall(r"<note>(?!<rest)", xml))
            else: line_note = "lines: off"
            while side.is_alive() and time.time() - t0 < TIMEOUT + 30:      # the model is usually done long before homr
                side.join(5)
                if side.is_alive(): yield " "
            marks = got.get("marks")
            t1 = time.time(); xml0 = xml
            chk = threading.Thread(target=lambda: got.update(ann=ai_annotate(im, xml0)), daemon=True); chk.start()      # one pass over homr's own bars: chords, road map and note check
            budget = min(ANNOTATE_WAIT + 5, max(30, REQUEST_LIMIT - (time.time() - t0)))      # never past the request limit, or the whole reading is lost
            while chk.is_alive() and time.time() - t1 < budget:
                chk.join(5)
                if chk.is_alive(): yield " "
            a_marks, flags, a_err, _raw = got.get("ann") or (None, None, "timeout after %d s" % int(time.time() - t1), "")
            if a_marks: marks = merge_road(a_marks, marks)      # the reading lined up with homr's bars wins; signs only the other one saw are kept
            if "</score-partwise>" in xml: xml = xml.replace("</score-partwise>", "<aam-lines>" + re.sub(r"[^A-Za-z0-9 :()._-]", "", line_note)[:200] + "</aam-lines></score-partwise>", 1)
            if a_err and "</score-partwise>" in xml: xml = xml.replace("</score-partwise>", "<aam-ai-error>" + re.sub(r"[^A-Za-z0-9 :()._,;'?!-]", "", a_err)[:400] + "</aam-ai-error></score-partwise>", 1)
            if marks and "</score-partwise>" in xml:
                blob = json.dumps(marks, separators=(",", ":")).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                xml = xml.replace("</score-partwise>", "<aam-marks>" + blob + "</aam-marks></score-partwise>", 1)
            if flags and "</score-partwise>" in xml:
                xml = xml.replace("</score-partwise>", "<aam-flags>" + json.dumps(flags, separators=(",", ":")) + "</aam-flags></score-partwise>", 1)
            kinds = {}
            for f in (flags or {}).get("flags", []): kinds[f[1]] = kinds.get(f[1], 0) + 1
            print("read a page: %d bars, %d notes, %.0f s, %s, marks %s%s, check %s" % (bars, notes, time.time() - t0, line_note, "yes" if marks else "no",
                  " (lined up)" if a_marks else (" (counted, annotate: %s)" % a_err),
                  ("%d flagged %s" % (len(flags["flags"]), json.dumps(kinds, sort_keys=True))) if flags else "no"), flush=True)      # counts only: never the music
            yield json.dumps(dict(ok=True, musicxml=xml, bars=bars, notes=notes, marks=bool(marks), checked=bool(flags), seconds=round(time.time() - t0, 1)))
        except Exception as e:
            print("reading failed: %s" % str(e)[:200].replace("\n", " "), flush=True)
            yield json.dumps(dict(ok=False, error="The reader had a problem with that page. Try once more; if it happens again, tell your teacher."))
        finally:
            shutil.rmtree(work, ignore_errors=True)

    resp = app.response_class(reading(), mimetype="application/json"); resp.headers["X-Accel-Buffering"] = "no"
    return resp

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
