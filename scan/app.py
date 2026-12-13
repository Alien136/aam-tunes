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
- "end": what is printed at the end of this bar, one of "" , "tocoda" (To Coda, or a coda sign in the body of the piece where the player jumps), "fine", "ds-coda", "ds-fine", "dc-coda", "dc-fine". "D.C. al Coda" is "dc-coda"; a bare "D.S." is "ds-fine" if the page has a Fine, else "ds-coda"; the same for a bare "D.C.".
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
def reading_text(xml):
    """homr's reading as short text, one line a bar: '3: A4/q C5/q E5/q'. Returns (text, number of bars)."""
    import xml.etree.ElementTree as ET
    root = ET.fromstring(re.sub(r"<aam-marks>.*?</aam-marks>", "", xml, flags=re.S))
    part = root.find("part")
    if part is None: return "", 0
    lines, key = [], 0
    for i, m in enumerate(part.findall("measure"), start=1):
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
                tok = trip + step + ("#" * a if a > 0 else "b" * -a) + octv + "/" + ln
            if n.find("chord") is not None and toks and not toks[-1].endswith(":"): toks[-1] += "+" + tok
            else: toks.append(tok)
        lines.append("%d: %s" % (i, " ".join(toks) if toks else "(nothing read)"))
    return ("key signature: %d %s\n" % (abs(key), "flats" if key < 0 else "sharps") if key else "key signature: none\n") + "\n".join(lines), len(lines)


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
def health(): return cors(jsonify(ok=True, service="aam-scan", version=8, ai=bool(AI_KEY), check=bool(AI_KEY) and AI_CHECK))


@app.errorhandler(413)
def too_big(_e): return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)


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
            p = subprocess.Popen(["homr", "--no-title", page], cwd=work, stdout=log, stderr=subprocess.STDOUT)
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
            while side.is_alive() and time.time() - t0 < TIMEOUT + 30:      # the model is usually done long before homr
                side.join(5)
                if side.is_alive(): yield " "
            marks = got.get("marks")
            t1 = time.time(); chk = threading.Thread(target=lambda: got.update(flags=ai_check(im, xml0)), daemon=True); xml0 = xml; chk.start()      # the note check needs homr's reading, so it starts here
            while chk.is_alive() and time.time() - t1 < AI_CHECK_WAIT:
                chk.join(5)
                if chk.is_alive(): yield " "
            flags = got.get("flags")
            if marks and "</score-partwise>" in xml:
                blob = json.dumps(marks, separators=(",", ":")).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                xml = xml.replace("</score-partwise>", "<aam-marks>" + blob + "</aam-marks></score-partwise>", 1)
            if flags and "</score-partwise>" in xml:
                xml = xml.replace("</score-partwise>", "<aam-flags>" + json.dumps(flags, separators=(",", ":")) + "</aam-flags></score-partwise>", 1)
            kinds = {}
            for f in (flags or {}).get("flags", []): kinds[f[1]] = kinds.get(f[1], 0) + 1
            print("read a page: %d bars, %d notes, %.0f s, marks %s, check %s" % (bars, notes, time.time() - t0, "yes" if marks else "no",
                  ("%d flagged %s, model counts %d bars" % (len(flags["flags"]), json.dumps(kinds, sort_keys=True), flags["n"])) if flags else "no"), flush=True)      # counts only: never the music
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
