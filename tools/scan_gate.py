#!/usr/bin/env python3
"""The scanner's release gate (14 Dec 2026). No scanner or player scan change is reported to Alex until this passes.

    AAM_CODE=<master code> python3 tools/scan_gate.py [--private DIR] [--cache DIR] [--page NAME] [--kind line|chords|piano] [--no-features] [--no-cache] [-v]

--kind sends every page with that answer to "What's on your page?" (28 Dec 2026), as the player does. The pages, the truth and the scripted AI
stay the same, so two runs, with and without, show what an answer changes in the reading.

What it does, in one run:
  1. Finds every truth page: tools/tests/scanpages/<name>.png|jpg + <name>.truth.json in this repository (our own pages, safe to commit), the
     private folder given by --private (default /home/claude/work/scanpages/: copyrighted pages that must never enter the repository, each
     <name>.jpg|png + <name>.truth.json + <name>.answers/*.json, the AI answers recorded from real scans), and the self-test sheet
     scan/selftest.png, whose truth is built from SELFTEST_TRUTH / SELFTEST_NOTES in scan/app.py.
  2. Reads each page ONCE through the real /scan route (scan/app.py in Flask's test client) with the AI mocked (it answers nothing, as when
     the AI is down). homr is the slow part: each homr run is cached by the exact bytes of the images it was given (the page, and every
     enlarged staff line), in --cache (default /home/claude/work/scancache/). Everything after homr (line_merge and the rest of the route)
     runs fresh every time, so a change to app.py is always tested; a change to what homr is shown is read again.
  3. Puts each reading through the test player (player/aam-player.html, AAM_MINE.addText as a scan) once per recorded AI answer, with that
     answer's marks and flags inside the MusicXML as the service sends them, and once with no AI marks. One browser for all of it.
  4. Checks the truth (format below) and prints a table: page x answer -> points passed, failures named. A "service" row checks the
     line-start, bar-repair and repeat-sign rules of scan/app.py on made-up readings (service_checks: homr, the photo and the AI stood in for).
  5. Runs the player's scan feature checks: node tools/check_features.js --only tidy,ai,leadfix,flags,clefs,tuplets.
  Exits 1 on any failure (2 when it could not run). The copyrighted pages' music is never printed beyond the few notes a failure names.

Truth format (<name>.truth.json). Bars are numbered from 1 as printed. Every key is optional except "bars".
  {
   "title": "free text", "meter": "4/4", "key": "C",                 informational only
   "bars": 38,                                                        how many bars the player must end up with
   "notes": [                                                         one point each. A token is a pitch "C#4", "Bb3", "r" (a rest), with an
     {"bar": 8, "ends": "C4/h. C#4/q"},                               optional length "/w /h /q /e /s /t" + dots, "3:" before it for a triplet
                                                                      ("5:" for a quintuplet, 5 in the time of 4);
     {"bar": 12, "ends": "B3"},                                       without a length only the pitch is compared. MIDI numbers work too: [59].
     {"bar": 7, "has": "G#4"},                                        "ends": the bar's last notes; "starts": its first; "is": the whole bar;
     {"bar": 37, "is": "C5/w"}],                                      "has": each token somewhere in the bar. Pitches compare as sounds (C#4 = Db4).
   "unchanged": [34],                                                 bars the player must leave as the scanner read them (no AI fill, no twin)
   "chords": {"1": "Am7", "4": "Cmaj7 C7", "29": ""},                 per bar, as the player keeps them; "" = no chord. Bars not listed: unchecked
   "double": [16, 32],                                                exactly these bars END in a double bar (the last bar's end is not counted)
   "signs": {"tocoda": [26], "coda": [33], "segno": [], "ds": [],     each kind listed: exactly these bars. tocoda/fine/ds/dc: at the END of the
             "dc": [], "fine": [], "rs": [], "re": [],                bar; coda/segno/rs: at its start; re: end repeat; ending1/ending2: every
             "ending1": [], "ending2": []},                           bar under that bracket
   "sections": {"1": "A", "17": "B"},                                 exactly these rehearsal letters
   "seq": ["1-32", "1-26", "33-38"],                                  the whole play order (bar numbers and ranges)
   "jumps": [[32, 1], [26, 33]],                                      or only jumps that must happen (from bar, to bar)
   "noai": ["bars", "notes", "unchanged"]                             the groups checked when no AI answer is given (default: these three;
  }                                                                   also possible: double, chords, signs, sections, seq, jumps)
A page table (the format of the original test pages in tools/tests/scanpages/, made by make_truth.py from their LilyPond source) is read
too: "bars" is then a list of {"bar", "chords", "signs" (the AI prompt's words), "notes"}, with "seq" 0-based. A folder's gate.json may name, per
page, "scanner_misses" (bars homr cannot read right on its own: left out of the no-AI notes check only) and "known" failures of a row,
each with its reason (shown as KNOWN, not counted; the gate says when one starts to pass). Beside such pages, ai_mock.py writes the AI's answers
from the table against the scanner's own bars, so the whole route runs with them (merge_road, the note check): one row per mode,
"mock correct" (a careful reader), "mock flawed" (realistic slips) and "mock chords" (chords and signs, no note check).
Recorded answers (<name>.answers/<label>.json): the marks the player got ({"v":1,"lines":[...]}) or a whole scan report's AI part
({"marks": [..], "flags": [..], "errors": [..]}, as tools/add_report.py writes it).
"""
import argparse, glob, hashlib, html, io, json, os, re, shutil, subprocess, sys, tempfile, time, types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO_PAGES = os.path.join(ROOT, "tools", "tests", "scanpages")
SCAN_PHRASE = "study with alex music"
FEATURE_GROUPS = "tidy,ai,leadfix,flags,clefs,tuplets,pianofix"
NOAI_DEFAULT = ["bars", "notes", "unchanged"]
SIGN_KINDS = ["tocoda", "coda", "segno", "ds", "dc", "fine", "rs", "re", "ending1", "ending2"]


# ---------------------------------------------------------------- pages
def from_table(T, miss=()):
    """A page table (tools/tests/scanpages/*.truth.json) -> the truth format above. Every bar's notes, chords and signs are checked."""
    B = T["bars"]; N = len(B); W = lambda b: b["signs"].split()
    at = lambda *w: [b["bar"] for b in B if any(x in W(b) for x in w)]
    miss = {int(k) for k in miss}
    return {"title": T.get("page"), "meter": T.get("time"), "key": T.get("key"), "bars": N,
            "notes": [{"bar": b["bar"], "is": b["notes"]} for b in B],
            "noai_notes": [{"bar": b["bar"], "is": b["notes"]} for b in B if b["bar"] not in miss],
            "chords": {str(b["bar"]): b["chords"] for b in B}, "double": [n for n in at("dbl") if n < N],
            "signs": {"tocoda": at("tocoda"), "coda": at("coda"), "segno": at("segno"), "ds": at("ds-coda", "ds-fine"), "dc": at("dc-coda", "dc-fine"),
                      "fine": at("fine"), "rs": at("rs"), "re": at("re"), "ending1": at("e1")},
            "sections": {str(b["bar"]): w.split("=", 1)[1] for b in B for w in W(b) if w.startswith("section=")},
            "seq": [i + 1 for i in T["seq"]], "noai": ["bars", "notes"]}


def gate_notes(folder):
    """A folder's gate.json: per page, scanner_misses (bars left out of the no-AI notes check) and known (row label -> point name -> why)."""
    f = os.path.join(folder or "", "gate.json")
    return json.load(open(f)) if folder and os.path.exists(f) else {}


def find_pages(private, only):
    pages = []
    for folder, where in ((REPO_PAGES, "repo"), (private, "private")):
        if not folder or not os.path.isdir(folder): continue
        gn = gate_notes(folder)
        for tf in sorted(glob.glob(os.path.join(folder, "*.truth.json"))):
            stem = tf[:-len(".truth.json")]; name = os.path.basename(stem)
            img = next((stem + e for e in (".png", ".jpg", ".jpeg", ".PNG", ".JPG", ".JPEG") if os.path.exists(stem + e)), None)
            ans = sorted(glob.glob(os.path.join(stem + ".answers", "*.json")))
            truth = json.load(open(tf)); mock = []; g = gn.get(name, {})
            if isinstance(truth.get("bars"), list):
                truth = from_table(truth, g.get("scanner_misses", {}))
                if os.path.exists(os.path.join(folder, "ai_mock.py")): mock = ["correct", "flawed", "chords"]
            pages.append({"name": name, "where": where, "image": img, "truth": truth, "answers": [(os.path.basename(a)[:-5], json.load(open(a))) for a in ans],
                          "mock": mock, "table": tf if mock else None, "folder": folder, "known": g.get("known", {})})
    pages.append({"name": "selftest", "where": "repo", "image": os.path.join(ROOT, "scan", "selftest.png"), "truth": None, "answers": []})
    if only: pages = [p for p in pages if p["name"] in only]
    return pages


def selftest_truth(A):
    """The self-test sheet's truth from app.py's own tables. Its road map is the implied D.C. al Coda (no D.C. printed): to the double bar
    before the Coda, back to the top, to the To Coda, then the Coda."""
    T, N = A.SELFTEST_TRUTH, max(A.SELFTEST_TRUTH)
    has = lambda w: [b for b, (_, s) in sorted(T.items()) if w in s.split()]
    tocoda, coda = has("tocoda"), has("coda")
    t = {"title": "Self-Test Lead Sheet (scan/selftest.ly)", "bars": N, "chords": {str(b): c for b, (c, _) in T.items()},
         "double": [b for b in has("dbl") if b < N], "signs": {"tocoda": tocoda, "coda": coda, "segno": [], "ds": [], "dc": [], "fine": [], "rs": [], "re": [], "ending1": [], "ending2": []},
         "sections": {str(b): s.split("=", 1)[1] for b, (_, s) in T.items() if s.startswith("section=")},
         "notes": [{"bar": b, "is": v} for b, v in sorted(A.SELFTEST_NOTES.items())]}
    if len(tocoda) == 1 and len(coda) == 1: t["seq"] = ["1-%d" % (coda[0] - 1), "1-%d" % tocoda[0], "%d-%d" % (coda[0], N)]
    return t


def ideal_answer(truth, xml):
    """A perfect AI answer for a page, built from its truth and laid out on the scanner's own lines (used for the self-test sheet, which has
    no recorded answers): checks that the player turns a right answer into the right music. None when the scanner's bar count is wrong."""
    sizes, n = [], 0
    for m in re.finditer(r"<measure\b.*?</measure>", xml, re.S):
        if n and re.search(r'<print[^>]*new-system="yes"', m.group(0)): sizes.append(n); n = 0
        n += 1
    sizes.append(n)
    N = truth["bars"]
    if sum(sizes) != N: return None
    sg = {k: set(v) for k, v in truth.get("signs", {}).items()}
    bars = []
    for i in range(1, N + 1):
        end = "tocoda" if i in sg.get("tocoda", ()) else "fine" if i in sg.get("fine", ()) else ""
        bars.append({"n": 1, "ch": truth.get("chords", {}).get(str(i), ""), "rs": i in sg.get("rs", ()), "re": i in sg.get("re", ()),
                     "v": 1 if i in sg.get("ending1", ()) else 2 if i in sg.get("ending2", ()) else 0, "sg": i in sg.get("segno", ()),
                     "cd": i in sg.get("coda", ()), "end": end, "dbl": i in set(truth.get("double", [])), "sec": truth.get("sections", {}).get(str(i), "")})
    lines, k = [], 0
    for s in sizes: lines.append({"piece": True, "bars": bars[k:k + s]}); k += s
    return {"v": 1, "title": truth.get("title"), "tempo": None, "lines": lines}


# ---------------------------------------------------------------- the scanner, with homr cached and the AI mocked
def file_sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for blk in iter(lambda: f.read(1 << 20), b""): h.update(blk)
    return h.hexdigest()


def homr_version():
    try:
        import importlib.metadata as md; return md.version("homr")
    except Exception:
        try: return subprocess.run(["/usr/local/bin/python3.13", "-c", "import importlib.metadata as m; print(m.version('homr'))"], capture_output=True, text=True, timeout=30).stdout.strip()
        except Exception: return "?"


class CachedHomr:
    """Stands in for subprocess.Popen in scan/app.py. A homr call is answered from the cache when homr has read the very same images with the
    same options before; otherwise homr runs (to the end, never killed) and what it wrote is kept. Any other program runs as usual."""
    dir = None; version = "?"; stats = {"hit": 0, "run": 0, "seconds": 0.0}; use = True

    def __new__(cls, args, *a, **kw):
        if not args or (os.path.basename(str(args[0])) != "homr" and not (len(args) > 3 and args[1] == "-c" and "homr.main" in args[2])): return subprocess.Popen(args, *a, **kw)
        return super().__new__(cls)

    def __init__(self, args, cwd=None, stdout=None, stderr=None, **kw):
        cwd = cwd or os.getcwd()
        own = args[3:] if args[1] == "-c" else args[1:]      # homr_cmd: homr with every staff on its own
        paths = [a for a in own if not str(a).startswith("-")]
        opts = [a for a in own if str(a).startswith("-")] + (["single"] if args[1] == "-c" else [])
        key, watch, inputs = hashlib.sha256(("homr %s %s" % (self.version, " ".join(opts))).encode()), [], set()
        for p in paths:
            full = p if os.path.isabs(p) else os.path.join(cwd, p)
            if os.path.isdir(full):
                watch.append(full)
                for f in sorted(os.listdir(full)):
                    if f.lower().endswith((".png", ".jpg", ".jpeg")): key.update(("%s %s;" % (f, file_sha(os.path.join(full, f)))).encode()); inputs.add(os.path.join(full, f))
            else:
                watch.append(os.path.dirname(full)); key.update(("%s %s;" % (os.path.basename(full), file_sha(full))).encode()); inputs.add(full)
        key = key.hexdigest(); store = os.path.join(self.dir, "homr", key)
        self.returncode = 0
        if self.use and os.path.exists(os.path.join(store, "done.json")):
            meta = json.load(open(os.path.join(store, "done.json")))
            for k, rel in meta["files"]:
                shutil.copy(os.path.join(store, "f%d" % k), os.path.join(watch[meta["watch"][k]], rel))
            self.returncode = meta.get("rc", 0); CachedHomr.stats["hit"] += 1
            return
        before = {(w, f): os.stat(os.path.join(w, f)).st_mtime_ns for w in watch for f in os.listdir(w) if os.path.isfile(os.path.join(w, f))}
        t = time.time()
        self.returncode = subprocess.run(args, cwd=cwd, stdout=stdout if stdout is not None else subprocess.DEVNULL, stderr=stderr if stderr is not None else subprocess.STDOUT).returncode
        CachedHomr.stats["run"] += 1; CachedHomr.stats["seconds"] += time.time() - t
        files, wi = [], []
        for i, w in enumerate(watch):
            for f in sorted(os.listdir(w)):
                fp = os.path.join(w, f)
                if not os.path.isfile(fp) or fp in inputs or f.endswith(".log"): continue
                if before.get((w, f)) == os.stat(fp).st_mtime_ns: continue
                files.append((fp, i, f))
        tmp = store + ".tmp%d" % os.getpid(); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        for k, (fp, i, f) in enumerate(files): shutil.copy(fp, os.path.join(tmp, "f%d" % k))
        json.dump({"files": [[k, f] for k, (_, _, f) in enumerate(files)], "watch": [i for (_, i, _) in files], "rc": self.returncode, "args": opts, "at": time.strftime("%Y-%m-%d %H:%M")}, open(os.path.join(tmp, "done.json"), "w"))
        shutil.rmtree(store, ignore_errors=True); os.rename(tmp, store)

    def poll(self): return self.returncode
    def wait(self, timeout=None): return self.returncode
    def kill(self): pass
    def terminate(self): pass


MOCK = {"mode": None, "table": None, "mod": None}      # a page table's scripted AI (ai_mock.py beside it), or None: the AI answers nothing


def load_scanner():
    os.environ["ANTHROPIC_API_KEY"] = "gate-mock"      # the AI path runs, against the mock below
    sys.path.insert(0, os.path.join(ROOT, "scan"))
    import app as A
    sys.path.pop(0)

    def urlopen(req, timeout=0, **kw):
        url = req.full_url if hasattr(req, "full_url") else str(req)
        if "api.anthropic.com" in url:                 # the AI answers with nothing usable, as when it is down or cut off
            ans = "no"
            if MOCK["mode"]:                           # or as ai_mock.py writes it from the page's table
                msg = json.loads(req.data.decode())["messages"][0]["content"][-1]["text"]
                if "ROAD MAP" in msg: ans = MOCK["mod"].road_json(MOCK["table"], MOCK["mode"])
                elif "bar number | chords | signs | flag | print" in msg: ans = MOCK["mod"].annotate(MOCK["table"], msg.split("THE READING:\n", 1)[1], MOCK["mode"])
            return io.BytesIO(json.dumps({"content": [{"type": "text", "text": ans}], "stop_reason": "end_turn"}).encode())
        raise OSError("no network in the scan gate: " + url[:60])
    A.urllib.request.urlopen = urlopen
    A.subprocess = types.SimpleNamespace(**{k: getattr(subprocess, k) for k in dir(subprocess) if not k.startswith("__")})
    A.subprocess.Popen = CachedHomr
    A.PER_DAY = 10 ** 6
    return A


def service_checks(A):
    """Made-up readings (no photo, no homr: both are stood in for) through the service's line-start and bar-repair rules (15 Dec 2026, Alex's
    Donna Lee test2: a recovered line came back with an empty first measure, and the bar repair's numbers ran a bar early from there).
    -> [(point, ok, detail)]"""
    import numpy as np
    from PIL import Image
    P = []
    att = lambda div=2, extra="": "<attributes><divisions>%d</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef>%s</attributes>" % (div, extra)
    nt = lambda st, o, dur, ty, v="1", rest=False: "<note>%s<duration>%d</duration><voice>%s</voice><type>%s</type></note>" % ("<rest/>" if rest else "<pitch><step>%s</step><octave>%d</octave></pitch>" % (st, o), dur, v, ty)
    q4 = lambda st="C": "".join(nt(st, 5, 2, "quarter") for _ in range(4))      # divisions 2: a quarter is 2
    doc = lambda ms: '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">%s</part></score-partwise>' % "".join('<measure number="%d">%s</measure>' % (i + 1, m) for i, m in enumerate(ms))
    NS = '<print new-system="yes"/>'
    # 1. lengths as the player counts them: a second voice of rests that fills the bar beside notes is the part (cue notes); a rest voice
    #    shorter than the bar beside notes that fill it is dropped; an empty measure is no bar
    two = q4() + "<backup><duration>8</duration></backup>" + nt("", 0, 8, "whole", "2", True)
    short = q4() + "<backup><duration>8</duration></backup>" + nt("", 0, 2, "quarter", "2", True)
    x = doc([att() + two, short, "", q4() + nt("D", 5, 1, "eighth")])
    L = A.player_lengths(x)
    P.append(("player_lengths: two voices, an empty measure, a long bar", L == [4.0, 4.0, None, 4.5], str(L)))
    # 2. bars_off: an empty measure at a line start is never sent and is not counted as the line's bar 1
    x = doc([att() + q4(), q4() + "<backup><duration>8</duration></backup>" + nt("", 0, 8, "whole", "2", True), NS + att(), q4("E") + nt("F", 5, 1, "eighth"), q4("G")])
    off, full = A.bars_off(x)
    P.append(("bars_off: a two-voice bar the player reads as 4 beats is not sent; past an empty line-start measure the line's bar 1 is the first real one",
              [(o[0], o[1], o[2]) for o in off] == [(4, 2, 1)], str([(o[0], o[1], o[2], o[4]) for o in off])))
    # 3. recover_staves: a line found and read on its own, homr writing an empty first measure for its bar line, clef and key
    saved = (A.page_frame, A.cut_line, A._staff_at, A.subprocess.Popen)
    def run_recover(lead_page, cut_lead, cut_first, bl=True):
        work = tempfile.mkdtemp(prefix="gate-svc-")
        try:
            lines = [[att() + q4("C"), q4("D")], [NS + att() + q4("D"), q4("C")], [NS + att() + q4("E"), q4("F") + ('<barline location="right"><bar-style>light-heavy</bar-style></barline>' if bl else "")], [NS + att() + q4("A"), q4("B")]]
            if lead_page: lines = [[L[0].split("<note>")[0]] + ["<note>" + L[0].split("<note>", 1)[1]] + L[1:] for L in lines]
            page = doc([m for L in lines for m in L])
            boxes = [(0.5, 0.1, 0.8, 0.05), (0.5, 0.2, 0.8, 0.05), (0.5, 0.3, 0.8, 0.05), (0.5, 0.5, 0.8, 0.05)]      # line 4 of 5 not found
            cut = ([att() + '<barline location="right"><bar-style>light-light</bar-style></barline>'] if cut_lead else []) + [(att() if not cut_lead else "") + cut_first, q4("G")]
            class FakeHomr:
                def __init__(self, args, cwd=None, **kw):
                    d = args[-1]
                    for f in os.listdir(d):
                        if f.endswith(".png"): open(os.path.join(d, f[:-4] + ".musicxml"), "w").write(doc(cut))
                def poll(self): return 0
                def kill(self): pass
            A.page_frame = lambda p, s: np.full((1000, 800, 3), 255, np.uint8)
            A.cut_line = lambda page, box, up, dn, target, sharp=0: (Image.new("RGB", (200, 60), "white"), 0.0)
            A._staff_at = lambda gray, lo, hi, x0, x1, bh: 400.0 if lo <= 400 <= hi else None
            A.subprocess.Popen = FakeHomr
            return A.recover_staves(page, None, boxes, work, time.time() + 60)
        finally:
            A.page_frame, A.cut_line, A._staff_at, A.subprocess.Popen = saved; shutil.rmtree(work, ignore_errors=True)
    def info(x):
        import xml.etree.ElementTree as ET
        ms = ET.fromstring(x.encode()).find("part").findall("measure")
        return ms, [A._empty_measure(m) for m in ms]
    x, bx, note = run_recover(False, True, q4("F"))
    ms, emp = info(x)
    ok = len(ms) == 10 and not any(emp) and ms[6].find("print") is not None and ms[6].find("attributes/divisions") is not None and ms[5].findtext("barline/bar-style") == "light-heavy"
    P.append(("recover_staves: the added line's empty first measure is dropped (10 bars, not 11; its first real bar opens the line with the page's divisions)", ok, "%s; %d measures, empty %s" % (note, len(ms), [i + 1 for i, e in enumerate(emp) if e])))
    x2, _b, note2 = run_recover(False, True, q4("F"), bl=False)
    ms2, _e = info(x2)
    P.append(("recover_staves: a double bar homr put on that empty measure ends the bar before the line", len(ms2) == 10 and ms2[5].findtext("barline/bar-style") == "light-light", note2))
    x, bx, note = run_recover(False, False, nt("", 0, 8, "whole", rest=True))
    ms, emp = info(x)
    P.append(("recover_staves: a first bar of rests is a real bar and stays", len(ms) == 10 and ms[6].find("note/rest") is not None, "%s; %d measures" % (note, len(ms))))
    x, bx, note = run_recover(True, True, q4("F"))
    ms, emp = info(x)
    P.append(("recover_staves: on a page whose own lines open with an empty measure, the added line keeps its own", len(ms) == 15 and emp[9], "%s; %d measures, empty %s" % (note, len(ms), [i + 1 for i, e in enumerate(emp) if e])))
    # 4. line_merge: a cut-out line read with an empty first measure is still a candidate (without it)
    work = tempfile.mkdtemp(prefix="gate-svc-")
    try:
        page = doc([att() + q4("C") + nt("C", 5, 1, "eighth"), q4("D"), NS + att() + q4("E"), q4("F")])      # line 1's bar 1 is 4 1/2 beats
        good = doc([att() + '<barline location="right"><bar-style>light-light</bar-style></barline>', q4("C"), q4("D")])
        class FakeHomr2:
            def __init__(self, args, cwd=None, **kw):
                d = args[-1]
                for f in os.listdir(d):
                    if f.endswith(".png"): open(os.path.join(d, f[:-4] + ".musicxml"), "w").write(good if "_L00" in f else doc([att() + q4("E"), q4("F")]))
            def poll(self): return 0
            def kill(self): pass
        A.page_frame = lambda p, s: np.full((1000, 800, 3), 255, np.uint8)
        A.cut_line = lambda page, box, up, dn, target, sharp=0: (Image.new("RGB", (200, 60), "white"), 0.0)
        A.subprocess.Popen = FakeHomr2
        x, note = A.line_merge(page, None, [(0.5, 0.2, 0.8, 0.05), (0.5, 0.4, 0.8, 0.05)], work, time.time() + 60)
        ms, emp = info(x)
        L = A.player_lengths(x)
        P.append(("line_merge: a line read with an empty first measure is used without it (4 bars, each 4 beats)", len(ms) == 4 and L == [4.0] * 4 and note.startswith("lines: size"), "%s; %s" % (note, L)))
    finally:
        A.page_frame, A.cut_line, A._staff_at, A.subprocess.Popen = saved; shutil.rmtree(work, ignore_errors=True)
    # 4b. a time signature read off a title that sits on a staff, and staves paired on a page that is not piano (31 Dec 2026)
    tp = lambda xs: "".join(xs).join(['<?xml version="1.0"?><score-partwise><part id="P1">', "</part></score-partwise>"])
    tb = lambda n, beats, sig="": '<measure number="%d"><attributes><divisions>2</divisions>%s</attributes>%s</measure>' % (n, sig, ('<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration><type>quarter</type><time-modification><actual-notes>1</actual-notes><normal-notes>1</normal-notes></time-modification></note>') * beats)
    ts = "<time><beats>1</beats><beat-type>4</beat-type></time>"
    y, tn = A.fix_time(tp([tb(1, 1, ts)] + [tb(i, 4) for i in range(2, 14)]), "4/4")
    P.append(("fix_time: 1/4 read off a title, twelve bars of 4 beats and 4/4 printed: 4/4, and no note is lost", "<beats>4</beats>" in y and "<beats>1</beats>" not in y and y.count("<note>") == 49, tn))
    y, tn = A.fix_time(tp([tb(1, 3, ts.replace(">1<", ">3<"))] + [tb(i, 3) for i in range(2, 14)]), "4/4")
    P.append(("fix_time: bars of 3 beats keep 3/4 whatever the AI says", not tn, tn))
    td = tempfile.mkdtemp(prefix="gate-svc-"); mp = os.path.join(td, "page.txt")
    got = []
    for rows in ("0 .5 .1 .8 .03\n1 .5 .3 .8 .1\n", "1 .5 .1 .8 .1\n1 .5 .3 .8 .1\n", "0 .5 .1 .8 .03\n"):
        open(mp, "w").write(rows); got.append(A.mixed_page(mp))
    shutil.rmtree(td, ignore_errors=True)
    P.append(("mixed_page: single and paired staves on one page is a mistake; a piano page and a page of single lines are not", got == [True, False, False], str(got)))
    # 4c. several lines read at the same time (1 Jan 2027): every picture is read once, and a reader that dies is made up for
    lw = tempfile.mkdtemp(prefix="gate-svc-"); seen = []
    for i in range(7): open(os.path.join(lw, "V0_L%02d.png" % i), "w").write(str(i))
    class FakeReader:
        def __init__(self, args, **k):
            d = args[-1]; fs = sorted(f for f in os.listdir(d) if f.endswith(".png")); seen.append(len(fs)); self.returncode = -9 if len(seen) == 2 else 0
            for f in fs[:1] if self.returncode else fs: open(os.path.join(d, f[:-4] + ".musicxml"), "w").write(open(os.path.join(d, f)).read())
        def poll(self): return self.returncode
        def kill(self): pass
    keep_sp, keep_n = A.subprocess, A.READERS; A.subprocess = types.SimpleNamespace(Popen=FakeReader, DEVNULL=None, STDOUT=None); A.READERS = 3
    try: late = A.read_lines(lw, lw, time.time() + 30)
    finally: A.subprocess, A.READERS = keep_sp, keep_n
    right = all(os.path.exists(os.path.join(lw, "V0_L%02d.musicxml" % i)) and open(os.path.join(lw, "V0_L%02d.musicxml" % i)).read() == str(i) for i in range(7))
    shutil.rmtree(lw, ignore_errors=True)
    P.append(("read_lines: 7 pictures over 3 readers, one of them dies: all 7 are read, each to its own name", right and not late and seen == [3, 2, 2, 1], str(seen)))
    # 5. merge_road and repeat signs (15 Dec 2026): two AI readings of a made-up 12-bar page, three lines of four bars, the same chords.
    def road(signs):
        bar = lambda n, o: dict({"n": 1, "ch": ["C", "Dm7", "G7", "C"][n % 4], "rs": False, "re": False, "v": 0, "sg": False, "cd": False, "end": "", "dbl": False, "sec": ""}, **o)
        return {"lines": [{"piece": True, "bars": [bar(i * 4 + k, signs.get(i * 4 + k + 1, {})) for k in range(4)]} for i in range(3)]}
    at = lambda m, k: [i + 1 for i, b in enumerate(b for L in m["lines"] for b in L["bars"]) if b.get(k)]
    m = A.merge_road(road({5: {"rs": True}, 8: {"re": True}}), road({4: {"re": True}, 5: {"rs": True}, 6: {"re": True}, 8: {"re": True}}))
    P.append(("merge_road: an end repeat only the other reading saw is taken where the main reading has no repeat sign before it back to the top (bar 4), "
              "not inside the main reading's own repeat (bar 6)", at(m, "re") == [4, 8] and at(m, "rs") == [5], "re %s, rs %s" % (at(m, "re"), at(m, "rs"))))
    m = A.merge_road(road({}), road({9: {"rs": True, "sec": "B"}}))
    P.append(("merge_road: a start repeat only the other reading saw, with no end repeat or 1st ending after it, is a double bar on the bar before",
              at(m, "rs") == [] and at(m, "dbl") == [8], "rs %s, dbl %s" % (at(m, "rs"), at(m, "dbl"))))
    m = A.merge_road(road({}), road({5: {"rs": True}, 8: {"re": True}}))
    P.append(("merge_road: a start repeat with its end repeat, both only in the other reading, are taken", at(m, "rs") == [5] and at(m, "re") == [8], "rs %s, re %s" % (at(m, "rs"), at(m, "re"))))
    return P


KIND = {"say": None, "try": None}      # --kind: what the person said is on the page, sent with every page; None = nothing said, as an older player


def scan_page(A, client, image):
    with open(image, "rb") as f:
        r = client.post("/scan", data=dict({"code": SCAN_PHRASE, "image": (f, os.path.basename(image))}, **{k: v for k, v in (("kind", KIND["say"]), ("try", KIND["try"])) if v}), content_type="multipart/form-data")
    body = r.get_data(as_text=True).strip()
    try: d = json.loads(body)
    except Exception: return None, "the route answered something that is not JSON: " + body[:120]
    if not d.get("ok"): return None, "the route said: " + str(d.get("error"))
    return re.sub(r"<aam-ai-error>.*?</aam-ai-error>", "", d["musicxml"], flags=re.S), None


def with_answer(xml, ans):
    """The reading as the service sends it with this AI answer inside: <aam-marks> (escaped as app.py does) and <aam-flags>."""
    if ans is None: return xml
    marks, flags = (ans, None) if "lines" in ans else (ans.get("marks"), ans.get("flags"))
    if isinstance(marks, list): marks = next((m for m in marks if m), None)
    if isinstance(flags, list): flags = next((f for f in flags if f), None)
    if marks:
        blob = json.dumps(marks, separators=(",", ":")).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
        xml = xml.replace("</score-partwise>", "<aam-marks>" + blob + "</aam-marks></score-partwise>", 1)
    if flags:
        xml = xml.replace("</score-partwise>", "<aam-flags>" + json.dumps(flags, separators=(",", ":")) + "</aam-flags></score-partwise>", 1)
    return xml


# ---------------------------------------------------------------- checking
PC = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
LQ = {"w": 4, "h": 2, "q": 1, "e": .5, "s": .25, "t": .125}


def token(tk):
    """'C#4/h.' -> (midi or 'r', length in quarters or None); 59 -> (59, None)."""
    if isinstance(tk, int): return tk, None
    tk = str(tk).strip(); tup = {"3:": 2 / 3, "5:": 4 / 5}.get(tk[:2], 1); tk = tk[2:] if tup != 1 else tk      # 3: triplet, 5: quintuplet (5 in the time of 4)
    m = re.match(r"^(r|[A-Ga-g])(#{0,2}|b{0,2})(-?\d)?(?:/([whqest])(\.{0,2}))?$", tk)
    if not m: raise ValueError("cannot read note %r in the truth" % tk)
    if m.group(1) == "r": p = "r"
    else: p = 12 * (int(m.group(3)) + 1) + PC[m.group(1).upper()] + len(m.group(2)) * (1 if "#" in m.group(2) else -1)
    ln = None
    if m.group(4): ln = LQ[m.group(4)] * (1.5 if m.group(5) == "." else 1.75 if m.group(5) == ".." else 1) * tup
    return p, ln


def tokens(spec): return [token(t) for t in (spec if isinstance(spec, list) else str(spec).split())]


def items_of(bar): return [("r" if q["rest"] else q["midi"], q.get("d")) for q in bar.get("it", [])]


def same(want, got): return want[0] == got[0] and (want[1] is None or (got[1] is not None and abs(want[1] - got[1]) < 0.02))


LEN_TY = {"whole": "w", "half": "h", "quarter": "q", "eighth": "e", "16th": "s", "32nd": "t"}


def bar_text(bar):
    out = []
    for q in bar.get("it", []):
        n = "r" if q["rest"] else "%s%s%s" % (q.get("step"), "#" * max(0, q.get("alt") or 0) + "b" * max(0, -(q.get("alt") or 0)), q.get("oct"))
        c = LEN_TY.get(q.get("ty")); ln = (c + "." * (q.get("dots") or 0)) if c else "%gb" % round(q.get("d") or 0, 2)
        out.append(("3:" if q.get("trip") else "") + n + "/" + ln)
    return " ".join(out)


def expand(seq):
    out = []
    for s in seq:
        if isinstance(s, int): out.append(s); continue
        a, _, b = str(s).partition("-"); out += list(range(int(a), int(b or a) + 1))
    return out


def ranges(xs):
    out, i = [], 0
    while i < len(xs):
        j = i
        while j + 1 < len(xs) and xs[j + 1] == xs[j] + 1: j += 1
        out.append(str(xs[i]) if i == j else "%d-%d" % (xs[i], xs[j])); i = j + 1
    return " ".join(out)


def sign_bars(B, kind):
    f = {"tocoda": lambda b: b.get("end") == "tocoda", "fine": lambda b: b.get("end") == "fine", "ds": lambda b: str(b.get("end", "")).startswith("ds"),
         "dc": lambda b: str(b.get("end", "")).startswith("dc"), "coda": lambda b: bool(b.get("cd")), "segno": lambda b: bool(b.get("sg")),
         "rs": lambda b: bool(b.get("rs")), "re": lambda b: bool(b.get("re")), "ending1": lambda b: b.get("v") == 1, "ending2": lambda b: b.get("v") == 2}[kind]
    return [i + 1 for i, b in enumerate(B) if f(b)]


def check(truth, res, ai):
    """[(point, ok, detail)] for one player result."""
    P = []
    if res.get("err"): return [("player read the page", False, res["err"][:120])]
    B, N = res["bars"], truth["bars"]
    groups = None if ai else set(truth.get("noai", NOAI_DEFAULT))
    on = lambda g: groups is None or g in groups
    bar = lambda n: B[n - 1] if 1 <= n <= len(B) else None
    if on("bars"): P.append(("%d bars" % N, len(B) == N, "player has %d" % len(B)))
    if on("notes"):
        for spec in truth.get("notes" if ai or "noai_notes" not in truth else "noai_notes", []):
            n = spec["bar"]; b = bar(n)
            for how in ("is", "ends", "starts", "has"):
                if how not in spec: continue
                want = tokens(spec[how]); name = "bar %d %s %s" % (n, how, spec[how] if not isinstance(spec[how], list) else " ".join(map(str, spec[how])))
                if b is None: P.append((name, False, "no bar %d" % n)); continue
                got = items_of(b) if how == "has" else [g for g in items_of(b) if not (g[0] == "r" and how != "is" and all(w[0] != "r" for w in want))]
                if how == "is": ok = len(got) == len(want) and all(same(w, g) for w, g in zip(want, got))
                elif how == "ends": ok = len(got) >= len(want) and all(same(w, g) for w, g in zip(want, got[-len(want):]))
                elif how == "starts": ok = len(got) >= len(want) and all(same(w, g) for w, g in zip(want, got))
                else: ok = all(any(same(w, g) for g in got) for w in want)
                P.append((name, ok, "player: " + bar_text(b)))
    if on("unchanged"):
        for n in truth.get("unchanged", []):
            b = bar(n); name = "bar %d unchanged" % n
            if b is None: P.append((name, False, "no bar %d" % n)); continue
            why = [w for w, c in (("AI filled", b.get("aiFill")), ("twin of bar %s" % b.get("twin"), b.get("twin")), ("marked fixed", b.get("fx"))) if c]
            if "read" not in b: why.append("no scanner reading kept")
            elif b["read"] != bar_text(b): why.append("read %s, now %s" % (b["read"], bar_text(b)))
            P.append((name, not why, "; ".join(why)))
    if "chords" in truth and on("chords"):
        bad = []
        for k, want in sorted(truth["chords"].items(), key=lambda kv: int(kv[0])):
            b = bar(int(k)); got = " ".join(str((b or {}).get("ch", "")).split())
            if b is None or got != " ".join(want.split()): bad.append("%s %s (want %s)" % (k, got or "-", want or "-"))
        P.append(("chords", not bad, "; ".join(bad[:6]) + (" ... %d bars wrong" % len(bad) if len(bad) > 6 else "")))
    if "double" in truth and on("double"):
        got = [i + 1 for i, b in enumerate(B) if b.get("dbl") and i + 1 < len(B)]
        P.append(("double bars after %s" % ranges(truth["double"]), got == sorted(truth["double"]), "player: " + (ranges(got) or "none")))
    if on("signs"):
        for kind, want in truth.get("signs", {}).items():
            got = sign_bars(B, kind)
            if not want and not got: continue      # an absent sign that stays absent is not a point of its own...
            P.append(("%s at %s" % (kind, ranges(sorted(want)) or "none"), got == sorted(want), "player: " + (ranges(got) or "none")))
        stray = [k for k, w in truth.get("signs", {}).items() if not w and sign_bars(B, k)]
        if truth.get("signs"): P.append(("no other road signs", not [k for k in truth["signs"] if not truth["signs"][k] and sign_bars(B, k)],
                                         "; ".join("%s at %s" % (k, ranges(sign_bars(B, k))) for k in stray)))      # ...but a stray one fails here
    if "sections" in truth and on("sections"):
        got = {str(i + 1): b["sec"] for i, b in enumerate(B) if b.get("sec")}
        P.append(("sections " + " ".join("%s@%s" % (v, k) for k, v in sorted(truth["sections"].items(), key=lambda kv: int(kv[0]))), got == truth["sections"],
                  "player: " + (" ".join("%s@%s" % (v, k) for k, v in sorted(got.items(), key=lambda kv: int(kv[0]))) or "none")))
    order = [i + 1 for i in res["seq"]] if res.get("seq") else list(range(1, len(B) + 1))
    if "seq" in truth and on("seq"):
        want = expand(truth["seq"])
        P.append(("plays " + ", ".join(map(str, truth["seq"])), order == want, "player: " + ", ".join(ranges_list(order))))
    if "jumps" in truth and on("jumps"):
        for a, b in truth["jumps"]:
            P.append(("jumps %d -> %d" % (a, b), any(order[k - 1] == a and order[k] == b for k in range(1, len(order))), "player: " + ", ".join(ranges_list(order))))
    if res.get("pageErrors"): P.append(("no script errors", False, "; ".join(res["pageErrors"])[:150]))
    return P


def ranges_list(xs): return ranges(xs).split(" ") if xs else []


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--private", default="/home/claude/work/scanpages/")
    ap.add_argument("--cache", default="/home/claude/work/scancache/")
    ap.add_argument("--page", action="append", help="only this page (repeatable)")
    ap.add_argument("--try", dest="hard", choices=["1", "2"], help="how hard the reader is told to try (2 Jan 2027); the default says nothing, which is 2")
    ap.add_argument("--kind", choices=["line", "chords", "piano"], help="send every page with this answer to What's on your page?")
    ap.add_argument("--no-features", action="store_true", help="skip check_features.js")
    ap.add_argument("--no-cache", action="store_true", help="run homr again for every page (the results are still stored)")
    ap.add_argument("-v", "--verbose", action="store_true", help="print every point, not just failures")
    a = ap.parse_args()
    if not os.environ.get("AAM_CODE"): print("Set AAM_CODE to the master code (never written in the repository)."); return 2
    t0 = time.time(); os.makedirs(a.cache, exist_ok=True)
    CachedHomr.dir = a.cache; CachedHomr.version = homr_version(); CachedHomr.use = not a.no_cache
    KIND["say"] = a.kind; KIND["try"] = a.hard
    A = load_scanner(); client = A.app.test_client()
    pages = find_pages(a.private, a.page)
    print("scan gate: %d page(s): %s; scanner %s, homr %s" % (len(pages), ", ".join("%s (%s, %d answer%s)" % (p["name"], p["where"], len(p["answers"]), "" if len(p["answers"]) == 1 else "s") for p in pages),
                                                             re.search(r"version=(\d+)", open(os.path.join(ROOT, "scan", "app.py")).read()).group(1), CachedHomr.version), flush=True)
    if a.kind: print("every page is sent as kind \"%s\"" % a.kind, flush=True)
    jobs, meta, rows = [], {}, []
    rows.append(("service", "made-up lines", service_checks(A)))      # the line-start and bar-repair rules, without a photo or homr
    for p in pages:
        if p["name"] == "selftest": p["truth"] = selftest_truth(A)
        if not p["image"]: rows.append((p["name"], "-", [("page image found", False, "no .png/.jpg beside the truth")])); continue
        ts = time.time(); xml, err = scan_page(A, client, p["image"])
        print("  read %s in %.0f s (homr: %d from cache, %d run)" % (p["name"], time.time() - ts, CachedHomr.stats["hit"], CachedHomr.stats["run"]), flush=True)
        if err: rows.append((p["name"], "scan", [("the route read the page", False, err)])); continue
        rd = os.path.join(a.cache, "readings"); os.makedirs(rd, exist_ok=True)
        open(os.path.join(rd, "%s-%s.musicxml" % (p["name"], file_sha(p["image"])[:12])), "w").write(xml)      # outside the repo: for a look when a point fails
        answers = [("no AI", None)] + p["answers"]
        if p["name"] == "selftest":
            ideal = ideal_answer(p["truth"], xml)
            if ideal: answers.append(("ideal (from SELFTEST_TRUTH)", ideal))
            else: rows.append((p["name"], "ideal", [("scanner bar count matches the sheet, so a right AI answer can be laid on it", False, "")]))
        for label, ans in answers:
            jid = "%d" % len(jobs); jobs.append({"id": jid, "xml": with_answer(xml, ans)}); meta[jid] = (p, label, ans is not None)
        if p.get("mock"):                                # the whole route again with the scripted AI (homr comes from the cache)
            import importlib.util
            sp = importlib.util.spec_from_file_location("ai_mock", os.path.join(p["folder"], "ai_mock.py")); mod = importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
            MOCK.update(mod=mod, table=json.load(open(p["table"])))
            for mode in p["mock"]:
                MOCK["mode"] = mode
                try: xm, err = scan_page(A, client, p["image"])
                finally: MOCK["mode"] = None
                if err: rows.append((p["name"], "mock " + mode, [("the route read the page", False, err)])); continue
                jid = "%d" % len(jobs); jobs.append({"id": jid, "xml": xm}); meta[jid] = (p, "mock " + mode, True)
    if jobs:
        tmp = tempfile.mkdtemp(prefix="scangate-")
        try:
            jf, of = os.path.join(tmp, "jobs.json"), os.path.join(tmp, "out.json"); json.dump(jobs, open(jf, "w"))
            ts = time.time(); pr = subprocess.run(["node", os.path.join(ROOT, "tools", "scan_gate_player.js"), jf, of], cwd=os.path.join(ROOT, "tools"), capture_output=True, text=True, timeout=1800)
            if pr.returncode or not os.path.exists(of): print("the player run failed:\n" + (pr.stderr or pr.stdout)[-1500:]); return 2
            print("  player: %d reading(s) in one browser, %.0f s" % (len(jobs), time.time() - ts), flush=True)
            for r in json.load(open(of)):
                p, label, ai = meta[r["id"]]; rows.append((p["name"], label, check(p["truth"], r, ai), p.get("known", {}).get(label, {})))
        finally: shutil.rmtree(tmp, ignore_errors=True)
    failed, known_n = 0, 0
    print("\n%-16s %-28s %s" % ("page", "AI answer", "points"))
    for row in rows:
        name, label, P = row[:3]; kn = row[3] if len(row) > 3 else {}
        isk = lambda pt: any(pt == k or pt.startswith(k + " ") for k in kn)      # a known failure of this row (gate.json), named with its reason
        bad = [x for x in P if not x[1] and not isk(x[0])]; kb = [x for x in P if not x[1] and isk(x[0])]; failed += 1 if bad else 0; known_n += len(kb)
        print("%-16s %-28s %d of %d%s%s" % (name, label, len(P) - len(bad) - len(kb), len(P), "" if bad else "  pass", " (%d known)" % len(kb) if kb else ""))
        for pt, ok, det in (P if a.verbose else [x for x in P if not x[1]]):
            print("%20s %s %s%s" % ("", "ok  " if ok else "KNOWN" if isk(pt) else "FAIL", pt, (" -- " + det) if det and (not ok or a.verbose) else ""))
        for k in kn:
            if not any(not x[1] and (x[0] == k or x[0].startswith(k + " ")) for x in P): print("%20s NOTE known failure %r now passes: take it out of gate.json" % ("", k))
    feat_ok = True
    if not a.no_features:
        ts = time.time(); pr = subprocess.run(["node", os.path.join(ROOT, "tools", "check_features.js"), "--only", FEATURE_GROUPS], cwd=ROOT, capture_output=True, text=True, timeout=1800)
        lines = (pr.stdout + pr.stderr).strip().splitlines()
        summ = next((l for l in reversed(lines) if "feature checks passed" in l), (lines or ["no output"])[-1])
        feat_ok = pr.returncode == 0
        print("%-10s %-28s %s  (%.0f s)" % ("player", FEATURE_GROUPS, summ, time.time() - ts))
        for l in lines:
            if l.strip().startswith("FAIL"): print("%14s %s" % ("", l.strip()[:220]))
        if not feat_ok and not any(l.strip().startswith("FAIL") for l in lines): print("\n".join(lines[-15:]))
    total = len(rows) + (0 if a.no_features else 1); bad_rows = failed + (0 if feat_ok else 1)
    if known_n: print("%d known failure(s) shown as KNOWN, each with its reason in gate.json" % known_n)
    print("\n%s: %d of %d rows pass; homr %d from cache, %d run (%.0f s); %.0f s in all" % ("PASS" if not bad_rows else "FAIL", total - bad_rows, total, CachedHomr.stats["hit"], CachedHomr.stats["run"], CachedHomr.stats["seconds"], time.time() - t0))
    return 1 if bad_rows else 0


if __name__ == "__main__":
    sys.exit(main())
