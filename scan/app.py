"""Alex Attard Music: the page reader. A photo of one page of printed music goes in, MusicXML comes out.

POST /scan   multipart form: image (a photo or scan of ONE page, JPEG or PNG), code (a play-along code, or "pass:" + a free pass), turn (0, 90, 180 or 270, optional)
             -> {"ok": true, "musicxml": "...", "bars": n, "notes": n, "seconds": s}   or   {"ok": false, "error": "a plain sentence"}
POST /pass   form: email (and test=1 for a link to the test player) -> {"ok": true}; a link holding a free pass is mailed to that address
POST /planner        form: code (the teacher code), email, student, date (YYYY-MM-DD), title, items (JSON list of homework lines), pdf (file)
                     -> {"ok": true, "id": "...", "account": true|false}: the planner goes into the account signed up with that email (it waits
                     there if the student has no account yet). POST /planner-list (code, email) and /planner-delete (code, id) check and undo.
GET  /       -> {"ok": true, "service": "aam-scan"}   (a health check)

The reading is done by homr (https://github.com/liebharc/homr, AGPL-3.0), run unchanged as its own program.
Nothing is kept: the photo and the reading live in a temporary folder that is removed before the answer is sent, and nothing about the
music is written to the log. Only someone with a valid play-along code can use it (the same hashes the player checks, read from the
public index, or a scan-only phrase listed below by its hash), and each code has a daily allowance, so a stranger cannot run up the bill.
"""
import base64, datetime, hashlib, hmac, io, json, os, re, secrets, shutil, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request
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
AI_MODEL = os.environ.get("AAM_AI_MODEL", "claude-sonnet-5-6")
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
  A double bar line with no dots after the clef and key at the start of a line is not "rs": it is the same bar line as the end of the line before, so it is "double" on that line's last bar.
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
        q = {"model": AI_MODEL, "max_tokens": AI_MAX_TOKENS, "messages": [{"role": "user", "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
            {"type": "text", "text": AI_PROMPT}]}]}
        if AI_EFFORT and not _no_effort: q["output_config"] = {"effort": AI_EFFORT}
        body = json.dumps(q).encode()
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
with the key signature already applied; r is a rest; notes joined by + sound together; "3:" before a note marks a triplet, "5:" a group of five; LH: starts the lower staff).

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
def as_printed(part):
    """The notes under an 8va or 8vb go back to where they stand on the page (homr 1.0.0 reads the sign itself, and MusicXML gives such notes
    as they sound: 2 Jan 2027). Changes the tree it is given. By time, because a second voice is written after the sign has ended."""
    now = 0
    for m in part.findall("measure"):
        t, at, ev, notes = 0.0, 0.0, [(-1, now)], []
        for el in m:
            dur = float(el.findtext("duration") or 0)
            if el.tag == "backup": t -= dur
            elif el.tag == "forward": t += dur
            elif el.tag == "direction":
                s = el.find("direction-type/octave-shift")
                if s is not None and s.get("type") != "continue": ev.append((t, {"down": 1, "up": -1}.get(s.get("type"), 0) if (s.get("size") or "8") == "8" else 0))
            elif el.tag == "note":
                if el.find("chord") is None:
                    at = t
                    if el.find("grace") is None: t += dur
                notes.append((el, at))
        for el, a in notes:
            v = [e[1] for e in ev if e[0] <= a + 0.001][-1]; o = el.find("pitch/octave")
            if v and o is not None: o.text = str(int(o.text) - v)
        now = ev[-1][1]


LEN = {"whole": "w", "half": "h", "quarter": "q", "eighth": "e", "16th": "s", "32nd": "t", "64th": "t"}
def reading_text(xml, with_lines=False):
    """homr's reading as short text, one line a bar: '3: A4/q C5/q E5/q', with 'line 2' headers when with_lines.
    A stretch homr put in a clef other than treble is named as if in treble (by staff place) when that puts its notes where the rest of
    the part lives: the player does the same, and the model must see the names the player will use. Returns (text, number of bars)."""
    import xml.etree.ElementTree as ET
    root = ET.fromstring(re.sub(r"<aam-(marks|flags)>.*?</aam-(marks|flags)>", "", xml, flags=re.S))
    part = root.find("part")
    if part is None: return "", 0
    try: as_printed(part)      # the model compares this text with the page
    except Exception as ex: print("octave signs left as they sound: %s" % str(ex)[:60], flush=True)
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
            # "3:" a triplet note; another group homr marked ("5:" five in the time of four) is written with its own number (15 Dec 2026: a
            # quintuplet was shown to the model as five triplet notes)
            tmo = n.find("time-modification"); ta = (tmo.findtext("actual-notes") or "").strip() if tmo is not None else ""
            trip = "" if tmo is None else "3:" if ta in ("3", "") else ta + ":" if ta in TUP_NORMAL else "3:"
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


# ---- The key and clef printed on the first line only (14 Dec 2026, v15). A Real Book page prints the clef and key signature on its first
# line and nowhere else. homr reads each line on its own: where none is printed it writes a key of no sharps or flats (and often a bass
# clef), so every flat of the key was lost from line 2 on (test pages in F, Bb and Eb: 6 of 24, 17 of 32 and 8 of 17 bars wrong), and the
# line-by-line re-read was refused on every such page (its key "differed"). A key of none at the start of a line, while a key with sharps or
# flats is in force, is taken as not printed: the key in force goes on, and every note there that had no sign of its own is given it. A line
# homr read in another clef is put in treble by where its notes sit, when that puts them where the rest of the part lives (the rule the
# player and reading_text used, now applied once, here). A real change to C major at the start of a line would be read in the old key: the
# AI's note check flags those bars. Piano (two staves) is left as read.
def _keyalt(L, f): return 1 if f > 0 and "FCGDAEB".index(L) < f else -1 if f < 0 and "BEADGCF".index(L) < -f else 0


def carry_key(xml, key_in=None):
    """(xml, note). key_in: the key in force before this reading starts (a line cut out of the page). Any failure returns xml as it was."""
    import xml.etree.ElementTree as ET
    try:
        root = ET.fromstring(xml.encode("utf-8")); part = root.find("part")
        if part is None or part.find("measure/attributes/staves") is not None or any((n.findtext("staff") or "1").strip() != "1" for n in part.iter("note")): return xml, ""
        L7, STEPN, BOT = "CDEFGAB", {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}, {"G": 32, "F": 24, "C": 28}
        ms = part.findall("measure")
        # the clef stretches, and which are read again in treble (as reading_text decides)
        stretch_of, stretches, base, cur = {}, [], [], None
        for m in ms:
            for el in list(m):
                if el.tag == "attributes":
                    c = el.find("clef")
                    if c is not None:
                        sg = (c.findtext("sign") or "G").strip(); ln = int((c.findtext("line") or "2").strip() or 2)
                        cur = None if sg == "G" else {"shift": (30 - (BOT[sg] - 2 * (ln - 1))) if sg in BOT else None, "md": [], "di": [], "clefs": [c]}
                        if cur is not None: stretches.append(cur)
                    continue
                if el.tag != "note" or el.find("rest") is not None: continue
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
            sx["use"] = 0; a = med(sx["md"])
            if a is not None and sx["shift"]:
                to = med([12 * ((d + sx["shift"]) // 7 + 1) + STEPN[L7[(d + sx["shift"]) % 7]] for d in sx["di"]])
                if abs(to - home) + 3 < abs(a - home): sx["use"] = sx["shift"]
        read_key, true_key, kept, reclef = 0, (key_in or 0), 0, 0
        doubt = 0      # measures read in another clef than a treble first line: line_merge reads those lines again with line 1's clef in front (stamp_clef)
        if (part.findtext("measure/attributes/clef/sign") or "G").strip() == "G":
            for m in ms:
                if any(id(n) in stretch_of for n in m.findall("note")): m.set("aam-clef", "1"); doubt += 1
        for i, m in enumerate(ms):
            pr = m.find("print"); new_line = i == 0 or (pr is not None and pr.get("new-system") == "yes")
            for k in m.findall("attributes/key"):
                try: f = int((k.findtext("fifths") or "0").strip())
                except Exception: continue
                read_key = f
                if f == 0 and true_key != 0 and new_line and (i > 0 or key_in):      # not printed: the key in force goes on
                    k.find("fifths").text = str(true_key); kept += 1
                else: true_key = f
            for c in m.findall("attributes/clef"):
                sx = next((s for s in stretches if c in s["clefs"]), None)
                if sx and sx["use"]:
                    for ch in list(c): c.remove(ch)
                    ET.SubElement(c, "sign").text = "G"; ET.SubElement(c, "line").text = "2"; reclef += 1
            if read_key == true_key and not any(stretch_of.get(id(n), {}).get("use") for n in m.findall("note")): continue
            signs = {}
            for n in m.findall("note"):
                p = n.find("pitch")
                if p is None: continue
                st = (p.findtext("step") or "").strip(); oc = (p.findtext("octave") or "").strip()
                if st not in STEPN or not oc.lstrip("-").isdigit(): continue
                try: a = int(float(p.findtext("alter") or 0))
                except Exception: a = 0
                acc = a if a != _keyalt(st, read_key) else None                   # a sign printed on the note (homr writes no <accidental>)
                sx = stretch_of.get(id(n)); d = L7.index(st) + 7 * int(oc) + (sx["use"] if sx and sx["use"] else 0)
                ns, no = L7[d % 7], d // 7
                kv = _keyalt(ns, true_key)
                if acc is not None:
                    # a flat (or sharp) printed where the key already has one only cancels a natural earlier in the bar: a natural homr
                    # could not see, as no key was printed (test page A, bar 13: B natural, then B flat)
                    if acc == kv and kv and read_key != true_key:
                        for q in signs.get(("k", ns, no), []):
                            pq = q.find("pitch"); al = pq.find("alter")
                            if al is not None: pq.remove(al)
                            q.attrib.pop("aam-key", None)
                    signs[(ns, no)] = acc; signs[("k", ns, no)] = []
                na = signs.get((ns, no), kv)
                for ch in list(p): p.remove(ch)
                ET.SubElement(p, "step").text = ns
                if na: ET.SubElement(p, "alter").text = str(na)
                ET.SubElement(p, "octave").text = str(no)
                if (ns, no) not in signs and kv and read_key != true_key:          # the key's sign, carried from the first line: the player may
                    n.set("aam-key", "1"); signs.setdefault(("k", ns, no), []).append(n)      # check it against the chord
        if not kept and not reclef and not doubt: return xml, ""
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode"), "key kept on %d line(s), %d clef(s) read as treble" % (kept, reclef)
    except Exception as e:
        print("carry_key failed: %s" % str(e)[:80], flush=True)
        return xml, ""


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
SIGNS_ON = os.environ.get("AAM_SIGNS", "1") != "0"      # signs one line reading saw taken into the kept one (15 Dec 2026, see merge_signs)
CLEF_FIX = os.environ.get("AAM_CLEF_FIX", "1") != "0"      # line 1's clef put in front of a line read in another (31 Dec 2026); AAM_CLEF_FIX=0 switches it off
LINES_ON = os.environ.get("AAM_LINES", "1") != "0"      # line-by-line reading (14 Dec 2026); AAM_LINES=0 switches it off      # seconds a whole scan may take: Cloud Run and gunicorn stop a request at 300   # seconds the reply may wait for it; after that the parallel road-map reading is used
ANNOTATE_PROMPT = """This is a photo of one page of printed music, and below it a machine's reading of the notes, line by line and bar by bar, numbered
as the machine counted them. Use the MACHINE'S bar numbers, even where its count is wrong: it may run two printed bars together or add one.
A note tied across a bar line is two printed bars. Notes are written pitch/length: C5/q is the C above middle C, a quarter note (w whole, h half,
q quarter, e eighth, s sixteenth, t thirty-second; a dot after the length is a dotted note; # sharp, b flat as printed, the key signature applied;
r is a rest; "3:" marks a triplet note, "5:" a note of a group of five; + joins notes that sound together).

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
  A double bar with no dots after the clef and key at the start of a line is NOT rs: it is the bar line ending the line before, so write dbl on that bar.
- flag: empty when the bar's notes match the print. Otherwise one of: pitch, rhythm, missing (the reading has a rest where the print has a note),
  extra (a bar that is not on the page at all; a note held across a bar line, tied, is two real bars), other; then a space and 1, 2 or 3 for how sure.
  Ignore grace notes, slurs, ties, dynamics, lyrics and pencil marks.
- print: when flagged, the bar as printed, in the machine's notation, every note and rest so the lengths add up. Otherwise empty.

First write four lines: TITLE: the piece's title as printed, or none   then   COMPOSER: the composer's name as printed near the title, without dates
and not the arranger, or none   then   TEMPO: a metronome number, or none   then   TIME: the time signature printed at the start
(4/4, 3/4, 6/8, 2/2 ..., C for the common-time sign, cut for the cut-time sign). Then one line per bar, nothing else.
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


def sign_words(t):
    """The signs column as the prompt's words, however the model dressed them (adversarial a26/a27: "**tocoda**", "To Coda", "Coda",
    "DBL", "Section=A" were all lost, and the To Coda with them)."""
    t = re.sub(r"[*`_\[\]()]", " ", t)
    t = re.sub(r"\bto[\s-]*coda\b", "tocoda", t, flags=re.I); t = re.sub(r"\bd\.?\s*([sc])\.?\s*(?:al\s*)?-?\s*(coda|fine)\b", r"d\1-\2", t, flags=re.I)
    t = re.sub(r"\bdouble(?:\s*bar(?:\s*line)?)?\b", "dbl", t, flags=re.I); t = re.sub(r"\bsection\s*[:=]?\s*", "section=", t, flags=re.I)
    return [w if w.startswith("section=") else w.lower() for w in (x.strip(".") for x in re.split(r"[\s,;]+", t)) if w]      # "re, dbl" too


NO_HEAD = re.compile(r"(none|null|n/?a|nil|unknown|untitled|unnamed|unclear|illegible|not (?:shown|visible|printed|given|found|present|legible|readable|applicable|available|clear|sure|stated|provided|listed|identified)\b.*|no (?:title|composer|name)(?: (?:is |was )?(?:shown|visible|printed|given|found|present|legible|readable|applicable|available|clear|sure|stated|provided|listed|identified)\b.*| on .*)?|(the )?(title|composer|name)\b.*\b(?:not (?:shown|visible|printed|given|found|present|legible|readable|applicable|available|clear|sure|stated|provided|listed|identified)|cut off|missing|unclear|illegible)\b.*)[.!]*$", re.I)


def head_words(s):
    """A title or a composer's name as printed, or None: a model that sees none says so in its own words, and that is not a name (31 Dec 2026)."""
    s = re.sub(r"\s+", " ", re.sub(r"[<>*`_|\x00-\x1f]+", " ", str(s or ""))).strip().lstrip("# ")
    s = re.sub(r"^[(\[]([^()\[\]]*)[)\]]\.?$", r"\1", re.sub("^[\"\u201c](.*)[\"\u201d]$", r"\1", s)).strip()
    return None if not re.search(r"\w", s) or NO_HEAD.match(s) else s[:80].strip()


def parse_annotation(ans, text, bars):
    """The model's lines -> (marks, flags, error). One bad line loses only that bar (a JSON answer lost the whole page to one stray
    character: 'Expecting , delimiter', fly test5, 14 Dec 2026). Bars the model left out get nothing."""
    line_at, ln = [], 0
    for x in text.splitlines():
        if x.startswith("line "): ln = int(x.split()[1])
        elif re.match(r"^\d+:", x): line_at.append(ln)
    title, by, tempo, got, time_sig = None, None, None, {}, None
    for raw in ans.splitlines():
        r = re.sub(r"^[-*•|\s]*(?:bar\s*)?(\d+)\s*[.:)]?\s*(?=\|)", r"\1 ", raw.strip().strip("`").strip(), flags=re.I)      # "- 8 | …", "Bar 8 | …", "| 8 | … |", "8. | …"
        mh = re.match(r"[*#\s]*(TITLE|COMPOSER)\s*[*]*\s*:(.*)$", r, re.I)
        if mh:      # the model sometimes writes its answer, then a corrected one (14 Dec 2026): its lines count, bar by bar.
            if mh.group(1).upper() == "TITLE": title = head_words(mh.group(2))
            else: by = head_words(mh.group(2))
            continue      # A rewrite of only some bars must not wipe the rest (it lost a whole page, adversarial a24)
        if r.upper().startswith("TIME:"):
            ts = r[5:].strip().lower().replace("\u00a2", "cut").replace("common", "c")
            m_ = re.search(r"(\d{1,2})\s*/\s*(\d{1,2})", ts)
            time_sig = "%s/%s" % m_.groups() if m_ else "4/4" if re.match(r"^c\b", ts) else "2/2" if ts.startswith("cut") else None
            continue
        if r.upper().startswith("TEMPO:"):
            mt = re.search(r"\d+", r); tempo = int(mt.group(0)) if mt and 30 <= int(mt.group(0)) <= 300 else None; continue
        parts = [x.strip() for x in r.split("|")]
        if len(parts) < 2 or not re.match(r"^\d+$", parts[0]): continue
        n = int(parts[0])
        if not 1 <= n <= bars: continue      # a bar written twice: the later line counts
        while len(parts) < 5: parts.append("")
        chords, signs, flag, pr = parts[1], sign_words(parts[2]), parts[3].replace(",", " ").split(), "|".join(parts[4:]).strip()      # "re, dbl" and "missing, 3" too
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
    marks = {"v": 1, "title": title, "by": by, "tempo": tempo, "time": time_sig, "lines": lines, "miss": [i for i in range(1, bars + 1) if i not in got]}      # miss: for merge_road only
    return marks, {"v": 1, "n": bars, "bars": bars, "flags": flags}, ("%d of %d bars answered" % (len(got), bars) if len(got) < bars else None)


# ---- Bars that do not add up (14 Dec 2026, Alex's Donna Lee page: a handwritten bebop chart; 12 of 32 bars the scanner read came to the
# wrong number of beats, and the main AI pass flagged none of them). Those bars only are sent to the model again, with an enlarged picture
# of each staff line they are on, and the model writes each one out as printed. A bar it gives back that adds up exactly becomes a "rhythm"
# flag, sure 3, with the bar as printed; the player then uses it in place of the scanner's bar (fixFromPrint) and names it to check.
# Bars that do add up but whose line readings differed in a pitch (marked by merge_signs, 15 Dec 2026) are sent after them, up to REPAIR_MAX
# in all; an answer for one comes back as a "pitch" flag, sure 3, and the player takes from it at most two pitches a whole step or less away,
# the rhythm as read (fixFromPrint): a sign the scanner missed or took from the wrong reading is put right, nothing bigger.
REPAIR_EFFORT = os.environ.get("AAM_AI_REPAIR_EFFORT", "medium")
REPAIR_MAX = 16


def _empty_measure(m):
    """A measure with no note and no rest in it (grace notes and cue notes aside): the player makes no bar of it."""
    return not any(n.find("grace") is None and n.find("cue") is None for n in m.findall("note"))


def player_lengths(xml):
    """Each measure's length in quarter notes as the player counts it (None: an empty measure, of which the player makes no bar). The player
    takes one voice of a bar with two (see aam-player.html, 'two voices on the staff'): a rest voice shorter than the bar beside notes that
    fill it is dropped; a rest voice beside notes that do not is kept (cue notes); otherwise the first voice. Lengths come from <duration>, as
    the player reads them (15 Dec 2026: the bar repair counted both voices' notes from the reading text, and sent bars the player never
    thought wrong, while the player kept the AI's bar off them)."""
    import xml.etree.ElementTree as ET
    root = ET.fromstring(re.sub(r"<aam-(marks|flags)>.*?</aam-(marks|flags)>", "", xml, flags=re.S)); part = root.find("part")
    if part is None: return []
    m0 = re.search(r"<beats>(\d+)</beats>\s*<beat-type>(\d+)</beat-type>", xml)
    full = int(m0.group(1)) * 4 / int(m0.group(2)) if m0 else 4.0
    out, div = [], 1
    for m in part.findall("measure"):
        items, last = [], None
        for el in m:
            if el.tag == "attributes" and el.findtext("divisions"):
                try: div = int(el.findtext("divisions")) or 1
                except Exception: pass
            elif el.tag == "forward":
                items.append([last[0] if last else "1", float(el.findtext("duration") or 0) / div, True])
            elif el.tag == "note" and el.find("grace") is None and el.find("cue") is None and el.find("chord") is None:
                last = [(el.findtext("voice") or "1").strip(), float(el.findtext("duration") or 0) / div, el.find("rest") is not None]; items.append(last)
        if not items: out.append(None); continue
        vs = []
        for it in items:
            if it[0] not in vs: vs.append(it[0])
        if len(vs) > 1 and m.find("backup") is not None:      # with no <backup> the notes follow one another: one line, whatever voice numbers they carry (the player too)
            byv = [[it for it in items if it[0] == v] for v in vs]
            sounds = [any(not it[2] for it in g) for g in byv]
            ln = lambda g: sum(it[1] for it in g)
            si = sounds.index(True) if True in sounds else -1; ri = sounds.index(False) if False in sounds else -1
            if ri >= 0 and si >= 0 and ln(byv[ri]) < full - 0.02 and abs(ln(byv[si]) - full) < 0.03: items = byv[si]
            elif ri >= 0 and si >= 0: items = byv[ri]
            else: items = byv[0]
        out.append(round(sum(it[1] for it in items), 3))
    return out


def bars_off(xml, pitch=False):
    """[(bar number, line number, place in the line, the reading, beats)] for bars whose length is not the time signature's, and bars
    with a group of five or more that homr marked as a tuplet; with pitch, for the other bars that line_merge marked aam-pitch (its
    readings differ in a pitch, see merge_signs). Lengths are measured as the player measures them (player_lengths), so the service and the player agree on which bars do not add up. The place in the line counts
    the bars printed there: an empty measure homr wrote (a line start's bar line, clef and key) is skipped and never sent (15 Dec 2026,
    Alex's Donna Lee test2: line 5 came back with an empty first measure, the model was asked for "bar 1 of the line" at that empty
    measure and "bar 2" for the line's first real bar, wrote out printed bars 1 and 2, and each landed a bar early in the player)."""
    text, n = reading_text(xml, with_lines=True)
    full = 4.0
    m = re.search(r"<beats>(\d+)</beats>\s*<beat-type>(\d+)</beat-type>", xml)
    if m: full = int(m.group(1)) * 4 / int(m.group(2))
    marked = {i for i, mm in enumerate(re.findall(r"<measure\b[^>]*>", xml), 1) if 'aam-pitch="1"' in mm} if pitch else set()
    lens = player_lengths(xml)
    out, no = [], 0
    for li, L in enumerate(_bars_by_line(text), 1):
        j = 0
        for b in L:
            no += 1
            ln = lens[no - 1] if no - 1 < len(lens) else None
            if ln is None: continue      # an empty measure: no bar of the page
            j += 1
            # a group of five (or six, seven) homr marked itself is asked about too, though it adds up: a triplet beside plain notes is far
            # more common than a quintuplet, and homr reads a 3 as a 5 (15 Dec 2026, Alex's Donna Lee bar 1)
            off = abs(ln - full) > 0.03 or bool(re.search(r"(^|\s)[5-9]:", b))
            if (off and not pitch) or (pitch and not off and no in marked): out.append((no, li, j, b, ln))
    return out, full


def repair_order(bad, full):
    """Bars of the wrong length first, then bars that add up but hold a group of five or more (critic 15 Dec 2026: a page of sextuplets
    used up the repair's 16 bars and the one bar that really did not add up was left out)."""
    return sorted(bad, key=lambda b: b[4] is not None and abs(b[4] - full) <= 0.03)


def ai_repair(src, work, xml, wait):
    """[[bar, "rhythm", 3, printed]] for bars that do not add up, written out by the model from a close picture of their line. Never raises."""
    if not AI_KEY or wait < 15: return [], ""
    try:
        bad, full = bars_off(xml)
        bad = repair_order(bad, full)[:REPAIR_MAX]      # bars of the wrong length first, then bars that only hold a group of five or more (critic 15 Dec 2026)
        pit = bars_off(xml, pitch=True)[0][:REPAIR_MAX - len(bad)]      # bars whose line readings differ in a pitch (a sign one saw), after those
        if not bad and not pit: return [], ""
        kind = {b[0]: "rhythm" for b in bad}; kind.update({b[0]: "pitch" for b in pit}); bad = sorted(bad + pit)
        boxes = json.load(open(os.path.join(work, "boxes.json")))
        page = page_frame(os.path.join(work, "page.png"), src)
        lines = sorted(set(b[1] for b in bad)); content = []
        for li in lines:
            if li - 1 >= len(boxes): return [], "repair: lines and staves differ"
            c, _t = cut_line(page, boxes[li - 1], 1.2, 2.2, 110, 0)
            buf = io.BytesIO(); c.convert("RGB").save(buf, "JPEG", quality=88)
            content.append({"type": "text", "text": "Picture of line %d:" % li})
            content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}})
        # The two checks (15 Dec 2026, Alex's Donna Lee bar 1: printed as a half rest, a triplet and two eighth notes, it came back from the model
        # as a half rest and four eighth notes, one note lost and no triplet, and it added up, so it was taken).
        ask = ("Each picture above is one staff line of a page of music. A note-reading program read the bars listed below, and its reading of each does "
               "not add up to the bar's length (%s quarter notes), holds a group it read as five, or two of its readings of the bar differ in a sharp, "
               "flat or natural. For each listed bar, look at that bar in the picture of its line (bars counted from the "
               "left of the line, a bar is the space between two bar lines) and write it exactly as printed, in the same notation: pitch/length, C5/q is the "
               "C above middle C, a quarter note (w whole, h half, q quarter, e eighth, s sixteenth; a dot after the length is a dotted note; # sharp, b flat; "
               "the key signature applied; r a rest; 3: before each note of a triplet; tied notes written as their own lengths). Every note and rest, so the "
               "lengths add up to the bar. One line per bar: `bar number | the bar as printed`, nothing else.\n"
               "Two checks before you answer each bar:\n"
               "- Tuplet numbers: look above and below every group of notes for a small 3 (often with a bracket or a slur over the group). The program "
               "nearly always misses it. Mark each note of such a group with 3:. Three eighth notes under a 3 fill one beat. "
               "A group the program read as five (5:) is checked the same way: it is often a triplet beside plain notes.\n"
               "- Count the noteheads in the bar in the picture and make your bar have exactly that many notes. The program's count is given after its "
               "reading; where yours differs, look at the bar again before you answer.\n\n" % (("%g" % full)))
        heads = lambda b: sum(1 for tk in (b or "").split() if not re.sub(r"^\d:", "", tk).startswith(("r/", "LH:", "RH:")))
        why = lambda no, ln: (" (its readings differ in a sharp, flat or natural: check every sign in the bar, and the key signature)" if kind[no] == "pitch"
                              else "" if ln is None else " (%g quarter notes)" % ln)
        ask += "\n".join("bar %d (line %d, bar %d of the line): the program read %s%s, %d notes" % (no, li, j, b or "(nothing)", why(no, ln), heads(b))
                          for no, li, j, b, ln in bad)
        content.append({"type": "text", "text": ask})
        q = {"model": AI_MODEL, "max_tokens": AI_MAX_TOKENS, "system": ANNOTATE_SYSTEM.replace("one line per bar", "one line per listed bar"),
             "messages": [{"role": "user", "content": content}]}
        if REPAIR_EFFORT and REPAIR_EFFORT != "none" and not _no_effort: q["output_config"] = {"effort": REPAIR_EFFORT}
        req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=json.dumps(q).encode(), method="POST",
                                     headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        out = json.load(urllib.request.urlopen(req, timeout=max(10, wait)))
        ans = "".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text")
        want = {b[0] for b in bad}; got = {}
        for raw in ans.splitlines():
            m = re.match(r"^\W*(?:bar\s*)?(\d+)\s*[|:]\s*(.+?)\s*$", raw.strip(), re.I)
            if not m or int(m.group(1)) not in want: continue
            pr = re.sub(r"[^A-Ga-gr0-9#/.+: whqest]", "", m.group(2)).strip()
            t = _tokens(pr)
            if t and abs(t[-1][0] + t[-1][1] - full) < 0.03: got[int(m.group(1))] = pr      # a later line for the same bar wins
        return [[no, kind[no], 3, pr] for no, pr in sorted(got.items())], "repair: %d of %d bars written out" % (len(got), len(bad)) + (" (%d for a sign)" % len(pit) if pit else "")
    except Exception as e:
        print("ai repair failed: %s" % str(e)[:100], flush=True)
        return [], "repair: failed"


REST_FIX = os.environ.get("AAM_AI_RESTS", "1") != "0"


def rest_runs(xml):
    """[(first measure, measures, line, lead)] for each multi-bar rest homr wrote. homr can only write a rest of 2 to 10 bars (its
    vocabulary stops at rest_10m), so a printed 15 comes out as 10 (17 Dec 2026, Alex's Holst Chaconne: a 15-bar rest read as 11, a
    stray one-rest measure and a 10). lead: 1 when the measure just before the run holds nothing but rests that do not fill the bar
    (that stray measure), which belongs to the same printed rest."""
    ms = re.findall(r"<measure\b[^>]*>.*?</measure>", xml, re.S)
    full = 4.0
    m = re.search(r"<beats>(\d+)</beats>\s*<beat-type>(\d+)</beat-type>", xml)
    if m: full = int(m.group(1)) * 4 / int(m.group(2))
    dv = re.search(r"<divisions>(\d+)</divisions>", xml); dv = int(dv.group(1)) if dv else 1
    out, li, i = [], 1, 0
    while i < len(ms):
        if "new-system" in ms[i] and i: li += 1
        r = re.search(r"<multiple-rest>(\d+)</multiple-rest>", ms[i])
        if r:
            n = max(1, int(r.group(1))); n = min(n, len(ms) - i)
            lead = 0
            if i and "<pitch>" not in ms[i - 1] and "new-system" not in ms[i] and 'measure="yes"' not in ms[i - 1]:
                ln = sum(int(d) for d in re.findall(r"<duration>(\d+)</duration>", ms[i - 1])) / dv
                if 0 < ln < full - 0.03 and not re.search(r"<multiple-rest>", ms[i - 1]) and not any(o[0] + o[1] - 1 == i for o in out): lead = 1
            out.append((i + 1, n, li, lead))
            for k in range(1, n):
                if i + k < len(ms) and "new-system" in ms[i + k]: li += 1
            i += n; continue
        i += 1
    return out


def apply_rests(xml, runs, printed):
    """The xml with each run made as long as the number printed over it, measures renumbered. printed: one number per run, or None to leave it."""
    ms = re.findall(r"<measure\b[^>]*>.*?</measure>", xml, re.S)
    if not ms: return xml, 0
    head, tail = xml[:xml.index(ms[0])], xml[xml.rindex(ms[-1]) + len(ms[-1]):]
    done = 0
    for (first, n, _li, lead), want in sorted(zip(runs, printed), reverse=True):
        if not want or want == n + lead or not 2 <= want <= 99: continue
        a = first - 1
        one = re.sub(r"<attributes>\s*<measure-style>\s*<multiple-rest>\d+</multiple-rest>\s*</measure-style>\s*</attributes>", "", ms[a])
        one = re.sub(r"<measure-style>\s*<multiple-rest>\d+</multiple-rest>\s*</measure-style>", "", one)
        plain = re.sub(r"<print\b[^>]*/>", "", re.sub(r"<attributes>.*?</attributes>", "", one, flags=re.S))      # a bar of rest and nothing else
        top = re.sub(r"<multiple-rest>\d+</multiple-rest>", "<multiple-rest>%d</multiple-rest>" % want, ms[a])
        if lead:      # the stray measure before the run is part of the printed rest: what it carries (clef, key, time) moves onto the run's first bar
            at = re.search(r"<attributes>.*?</attributes>", ms[a - 1], re.S); pr = re.search(r"<print\b[^>]*/>", ms[a - 1])
            extra = (pr.group(0) if pr else "") + (at.group(0) if at else "")
            top = re.sub(r"(<measure\b[^>]*>)", lambda mm: mm.group(1) + extra, top, count=1)
        ms[a - lead:a + n] = [top] + [plain] * (want - 1); done += 1
    k = [0]
    def num(mm):
        k[0] += 1; return re.sub(r'number="[^"]*"', 'number="%d"' % k[0], mm, count=1)
    return head + "".join(num(m_) for m_ in ms) + tail, done


def ai_rests(src, work, xml, wait):
    """(xml, note): the numbers printed over the multi-bar rests, read by the model from a close picture of each line, and the rests made
    that long. Asked only where homr wrote a multi-bar rest, and used only when the model sees as many on the line as homr did. Never raises."""
    if not REST_FIX or not AI_KEY or wait < 12: return xml, ""
    try:
        runs = rest_runs(xml)
        if not runs: return xml, ""
        boxes = json.load(open(os.path.join(work, "boxes.json")))
        page = page_frame(os.path.join(work, "page.png"), src)
        lines = sorted(set(r[2] for r in runs))[:8]; content = []
        for li in lines:
            if li - 1 >= len(boxes): return xml, "rests: lines and staves differ"
            c, _t = cut_line(page, boxes[li - 1], 1.2, 2.2, 110, 0)
            buf = io.BytesIO(); c.convert("RGB").save(buf, "JPEG", quality=88)
            content.append({"type": "text", "text": "Picture of line %d:" % li})
            content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}})
        per = {li: sum(1 for r in runs if r[2] == li) for li in lines}
        content.append({"type": "text", "text": (
            "Each picture above is one staff line of a page of printed music. A multi-bar rest is a thick horizontal bar on the staff with a number "
            "printed above it: the number of bars of rest. For each line, give the numbers printed over its multi-bar rests, from left to right. "
            "Read each digit carefully (a 15 is not an 11, a 7 is not a 1). Do not count ordinary one-bar rests. One line of answer for each picture, "
            "in this form and nothing else:\nline <number> | <the numbers, separated by commas, or none>\n\n"
            + "\n".join("line %d: a note-reading program found %d multi-bar rest%s here" % (li, per[li], "" if per[li] == 1 else "s") for li in lines))})
        q = {"model": AI_MODEL, "max_tokens": 4000, "messages": [{"role": "user", "content": content}]}      # 400 until 31 Dec 2026: a model that always thinks (Sonnet 5.6) spends that before it answers
        if AI_EFFORT and not _no_effort: q["output_config"] = {"effort": AI_EFFORT}
        req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=json.dumps(q).encode(), method="POST",
                                     headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        out = json.load(urllib.request.urlopen(req, timeout=max(8, wait)))
        ans = "".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text")
        return use_rests(xml, runs, ans)
    except Exception as e:
        print("ai rests failed: %s" % str(e)[:100], flush=True)
        return xml, "rests: failed"


def use_rests(xml, runs, ans):
    """The model's answer put to use: a line's numbers are taken only when there are as many as homr's rests on that line."""
    seen = {}
    for raw in ans.splitlines():
        m = re.match(r"^\W*line\s*(\d+)\s*[|:]\s*(.*)$", raw.strip(), re.I)
        if m: seen[int(m.group(1))] = [int(v) for v in re.findall(r"\d+", m.group(2))]
    printed = []
    for li in sorted(set(r[2] for r in runs)):
        mine = [r for r in runs if r[2] == li]; got = seen.get(li)
        printed += got if got and len(got) == len(mine) else [None] * len(mine)
    order = sorted(runs, key=lambda r: (r[2], r[0]))
    out, done = apply_rests(xml, order, printed)
    return out, "rests: %d of %d set from the print" % (done, len(runs)) if done else "rests: %d checked" % sum(v is not None for v in printed)


def fix_time(xml, printed):
    """(xml, note): homr reads only the bottom number of a time signature and works the top one out from the bar lengths, so a 4/4 it reads
    as "/2" comes out 2/2 (14 Dec 2026, both of Alex's Donna Lee pages). When the AI read the printed signature and it gives bars of the same
    length (2/2 and 4/4, 3/4 and 6/8), the printed one is used. Bars of another length are left alone: then the signature is not the mistake."""
    try:
        m = re.match(r"^(\d{1,2})/(\d{1,2})$", printed or "")
        if not m: return xml, ""
        pb, pt = int(m.group(1)), int(m.group(2))
        if pt not in (1, 2, 4, 8, 16, 32) or not 1 <= pb <= 32: return xml, ""
        sigs = re.findall(r"<time[^>]*>\s*<beats>(\d+)</beats>\s*<beat-type>(\d+)</beat-type>\s*</time>", xml)
        if not sigs: return xml, ""
        hb, ht = int(sigs[0][0]), int(sigs[0][1])
        if (hb, ht) == (pb, pt): return xml, ""      # already right
        if hb * pt != pb * ht:      # a different bar length: only when the bars themselves take the printed side
            # "Donna Lee" in the Real Book (31 Dec 2026): its title is lettered on a staff of its own, homr read that as music in 1/4, and the player refused the piece
            L = [v for v in player_lengths(xml) if v]; near = lambda b, t: sum(abs(v - b * 4.0 / t) < .01 for v in L)
            if len(L) < 8 or near(pb, pt) * 2 < len(L) or near(hb, ht) * 5 > len(L): return xml, ""
            return re.sub(r"<time(?:\s[^>]*)?>.*?</time>", "<time><beats>%d</beats><beat-type>%d</beat-type></time>" % (pb, pt), xml, flags=re.S), "time %d/%d read as %d/%d, by the bars" % (pb, pt, hb, ht)
        out = re.sub(r"<time([^>]*)>\s*<beats>%d</beats>\s*<beat-type>%d</beat-type>\s*</time>" % (hb, ht),
                     lambda mm: "<time>" + "<beats>%d</beats><beat-type>%d</beat-type></time>" % (pb, pt), xml)
        return out, "time %d/%d read as %d/%d" % (pb, pt, hb, ht)
    except Exception:
        return xml, ""


def merge_road(main, other):
    """The lined-up reading's marks, plus the road-map signs the other reading saw and this one missed (fly test10, 14 Dec 2026: the
    lined-up reading missed Fly Me's To Coda, which the other one had found).
    Lines are paired first (v16): the two readings count lines each their own way (the other one may list a line homr never read, or a
    coda after a gap as a line of its own), and a lead sheet has four bars on nearly every line, so "same number of bars" alone put a To
    Coda one line off. Lines are paired with the shift (0, +-1, +-2 lines) that makes their chords agree; with no chords to go by, only when
    both have as many lines. A pair of lines with the same bar count whose chords mostly differ is not the same line, and nothing is taken.
    A To Coda, Coda, segno, D.S. or D.C. is taken only when the main reading has none of that kind on the whole page; double bars are added
    bar by bar, and a section letter only when the main reading has no letter of that name. Start and end repeats are taken when the main
    reading has none on the page (an end repeat also where the main reading has no repeat sign since the last end repeat or the top) (a start repeat only when an end repeat or a 1st ending closes it; else it is taken as a double bar on the
    bar before), a first or second ending when it has none of that number or has one on the bar beside it. Chords are
    taken for bars the main reading never answered (its answer cut short) and for a line where it gave no chord at all; such a line whose
    bar count is one off is taken whole from the other reading, and the player lines it up by the notes (adversarial a19/a32). Where the two
    readings disagree (two or more bars of a line with other chords, or a To Coda, D.S., segno or Coda in another bar) the bar is marked
    "q" for the student to check; nothing is changed by that."""
    miss = set(main.pop("miss", None) or []) if main else set()
    if not other or not main: return main
    try:
        allb = [b for L in main["lines"] for b in L["bars"]]
        has = {"tocoda": any(b.get("end") == "tocoda" for b in allb), "dsdc": any(str(b.get("end") or "").startswith(("ds", "dc")) for b in allb),
               "fine": any(b.get("end") == "fine" for b in allb), "cd": any(b.get("cd") for b in allb), "sg": any(b.get("sg") for b in allb)}
        letters = {b.get("sec") for b in allb if b.get("sec")}
        no_rs, no_re = not any(b.get("rs") for b in allb), not any(b.get("re") for b in allb)
        no_v = {k: not any(b.get("v") == k for b in allb) for k in (1, 2)}
        kind = lambda e: "tocoda" if e == "tocoda" else "fine" if e == "fine" else "dsdc"
        ol, ml = other.get("lines") or [], main["lines"]
        first_ch = lambda b: (b.get("ch") or "").split()[0] if b.get("ch") else ""

        def agree(B1, B2):
            pr = [(first_ch(a), first_ch(b)) for a, b in zip(B1, B2) if first_ch(a) and first_ch(b)]
            return sum(x == y for x, y in pr), len(pr)
        best = None
        for d in (0, 1, -1, 2, -2):
            prs = [(L1, ol[i + d]) for i, L1 in enumerate(ml) if 0 <= i + d < len(ol) and len(L1["bars"]) == len(ol[i + d].get("bars") or [])]
            ok = sum(agree(a["bars"], b.get("bars") or [])[0] for a, b in prs); n = sum(agree(a["bars"], b.get("bars") or [])[1] for a, b in prs)
            if n and 2 * ok >= n and (best is None or ok > best[1]): best = (d, ok)
        copy_ok = True
        if best is None:      # no shift makes the chords agree: lines are paired as they stand only when both have as many lines, and then
            if len(ol) != len(ml): return main      # nothing is taken from the other reading; its disagreeing chords are only passed on
            copy_ok = not any(agree(L1["bars"], L2.get("bars") or [])[1] for L1, L2 in zip(ml, ol)); best = (0, 0)
        shift = best[0]
        # where the two readings put a To Coda, D.S., segno or Coda in other bars (only lines of the same length are compared)
        pairs = [(a, b) for i, L1 in enumerate(ml) if 0 <= i + shift < len(ol) and len(L1["bars"]) == len(ol[i + shift].get("bars") or [])
                 for a, b in zip(L1["bars"], ol[i + shift]["bars"])]
        kinds = {"tocoda": lambda x: x.get("end") == "tocoda", "dsdc": lambda x: str(x.get("end") or "")[:2] in ("ds", "dc"), "sg": lambda x: bool(x.get("sg")), "cd": lambda x: bool(x.get("cd"))}
        for f in kinds.values():
            m1 = [i for i, (a, b) in enumerate(pairs) if f(a)]; m2 = [i for i, (a, b) in enumerate(pairs) if f(b)]
            if m1 and m2 and m1 != m2:
                for i in m1: pairs[i][0]["q"] = ((pairs[i][0].get("q") or "") + " road").strip()
        added, first, took_rs = 0, 1, []

        def open_back(a):
            """True when the main reading has no repeat sign from the last end repeat before bar a (or the top) up to a: an end repeat the other
            reading saw there closes a stretch the main reading left with no repeat at all, and is taken (15 Dec 2026, critic's page E: a lone
            end repeat at bar 4, back to the top, missed by one reading while the page's other repeat, 17-20, was seen by both)."""
            fl = [x for L in ml for x in L["bars"]]
            i = next((k for k, x in enumerate(fl) if x is a), None)
            if i is None or a.get("rs"): return False
            for x in reversed(fl[:i]):
                if x.get("re"): return True
                if x.get("rs"): return False
            return True
        for li, L1 in enumerate(ml):
            B1 = L1["bars"]; nums = list(range(first, first + len(B1))); first += len(B1)
            if not 0 <= li + shift < len(ol): continue
            B2 = ol[li + shift].get("bars") or []
            bare = all(n in miss for n in nums) or not any(b.get("ch") for b in B1)
            if len(B1) != len(B2):
                if copy_ok and bare and abs(len(B1) - len(B2)) == 1 and any(b.get("ch") for b in B2) and all(b.get("n", 1) == 1 for b in B2):
                    nl = json.loads(json.dumps(B2))
                    for b in nl:      # the other reading's signs of a kind the main reading already has are left behind
                        if b.get("end") and has[kind(b["end"])]: b["end"] = ""
                        if b.get("cd") and has["cd"]: b["cd"] = False
                        if b.get("sg") and has["sg"]: b["sg"] = False
                        if b.get("sec") in letters: b["sec"] = ""
                    for k in ("cd", "sg", "sec", "rs"):
                        if B1 and B1[0].get(k) and not nl[0].get(k): nl[0][k] = B1[0][k]
                    for k in ("end", "dbl", "re"):
                        if B1 and B1[-1].get(k) and not nl[-1].get(k): nl[-1][k] = B1[-1][k]
                    for b in nl:
                        if b.get("end"): has[kind(b["end"])] = True
                        if b.get("cd"): has["cd"] = True
                        if b.get("sg"): has["sg"] = True
                        if b.get("sec"): letters.add(b["sec"])
                    own_rs = bool(B1 and B1[0].get("rs"))      # the main reading's own start repeat on the line's first bar stays as it is
                    took_rs.extend(b for j, b in enumerate(nl) if b.get("rs") and not (j == 0 and own_rs))
                    L1["bars"] = nl; added += 1
                continue
            R1, R2 = [b.get("ch") or "" for b in B1], [b.get("ch") or "" for b in B2]
            if copy_ok and "" in R1 and "" not in R2 and len(R1) > 1 and (R1[1:] == R2[:-1] and not R1[0] or R1[:-1] == R2[1:] and not R1[-1]):
                for a, c in zip(B1, R2): a["ch"] = c      # the main reading's chords slipped a bar, one left empty: the other reading's full line (adversarial a20)
                added += 1
            diff = [a for a, b in zip(B1, B2) if (a.get("ch") or "").replace(" ", "") != (b.get("ch") or "").replace(" ", "")]
            if len(diff) >= 2 and not bare:
                for a, b in zip(B1, B2):      # the other reading's chords go with them: the player can tell by the notes which fit (v16)
                    if a in diff: a["q"] = ((a.get("q") or "") + " ch").strip(); a["alt"] = b.get("ch") or ""
            c = agree(B1, B2)
            if not copy_ok or (c[1] and 2 * c[0] < c[1]): continue      # this pair of lines does not hold the same chords: not the same line
            for a, b, n in zip(B1, B2, nums):
                if b.get("rs") and no_rs and not a.get("rs"): a["rs"] = True; took_rs.append(a); added += 1
                if b.get("re") and not a.get("re") and (no_re or open_back(a)): a["re"] = True; a["dbl"] = False; added += 1
                k = b.get("v") or 0
                if k in (1, 2) and not a.get("v"):
                    j = next((i for i, x in enumerate(allb) if x is a), None)
                    if j is not None and (no_v[k] or any(0 <= i < len(allb) and allb[i].get("v") == k for i in (j - 1, j + 1))): a["v"] = k; added += 1
                e = b.get("end") or ""
                if e and not a.get("end"):
                    if not has[kind(e)]: a["end"] = e; has[kind(e)] = True; added += 1
                if b.get("cd") and not has["cd"] and not a.get("cd"): a["cd"] = True; has["cd"] = True; added += 1
                if b.get("sg") and not has["sg"] and not a.get("sg"): a["sg"] = True; has["sg"] = True; added += 1
                if b.get("dbl") and not a.get("dbl") and not a.get("re"): a["dbl"] = True; added += 1
                if b.get("sec") and not a.get("sec") and b["sec"] not in letters: a["sec"] = b["sec"]; letters.add(b["sec"]); added += 1
                if b.get("ch") and not a.get("ch") and (bare or n in miss): a["ch"] = b["ch"]; added += 1
        # A start repeat taken from the other reading must be closed: by an end repeat or a 1st ending after it, before the next start repeat
        # (15 Dec 2026, Alex's Donna Lee: a double bar at the start of a line, after the clef and key, read as a start repeat). A start repeat
        # alone is not a repeat: it most likely is a double bar, so it is taken as a double bar on the bar before (the player's rule too).
        if took_rs:
            flat = [b for L in ml for b in L["bars"]]
            heads = [L["bars"][0] for L in ml if L["bars"]]
            for a in took_rs:
                i = next((k for k, x in enumerate(flat) if x is a), None)
                if i is None: continue
                if not any(a is h for h in heads): continue      # mid-line: a real start repeat whose end may be on the next page (the player checks across pages)
                closed = False
                for x in flat[i:]:
                    if x is not a and x.get("rs"): break
                    if x.get("re") or x.get("v") == 1: closed = True; break
                if not closed:
                    a["rs"] = False; added -= 1
                    if i > 0 and not flat[i - 1].get("re") and not flat[i - 1].get("dbl"): flat[i - 1]["dbl"] = True; added += 1      # the bar line it stood on, as the double bar it most likely is
        if added: print("road map: %d sign(s) or chord(s) taken from the other reading" % added, flush=True)
    except Exception as ex:
        print("road map merge failed: %s" % str(ex)[:80], flush=True)
    return main


def ai_annotate(im, xml, effort=None, wait=None):
    """(marks, flags, error): the model's chords, road map and note check for each of homr's bars. Never raises.
    effort: the self-test's ?effort= (None: AI_EFFORT). wait: the seconds the reply will wait for it (less than ANNOTATE_WAIT on a slow
    page): no second question is asked that could not come back in time."""
    wait = ANNOTATE_WAIT if wait is None else wait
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
                out = json.load(urllib.request.urlopen(req, timeout=max(20, wait - (time.time() - t0))))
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
            if time.time() - t0 < wait - 30:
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


# ---- Hairpins and words (24 Dec 2026, Alex: "I really want a student to be able to scan a piece and have it all come out correct with slurs and
# dynamics etc"). The note reader gives slurs, p and f, dots and accents, but no hairpins and no words (rit., a tempo, dolce). A question of its own,
# asked beside the note check so nothing waits for it and the note check's wording stays as it was tested. One-line parts only. Off until AAM_INK=1 is set: it is one more paid question a page, and Alex decides when.
INK_ON = os.environ.get("AAM_INK", "0") == "1"
INK_PROMPT = """This is a photo of one page of printed music, and below it a machine's reading of the notes, line by line and bar by bar. Use the MACHINE'S bar
numbers. In each bar count its notes from left to right, 1, 2, 3 ... (rests are not counted; a tied note counts).

List only three things that are PRINTED on the page (never pencil marks):
1. Hairpins: the long open wedges for getting louder or softer. One line each:
   < | first bar | first note | last bar | last note      for louder (the wedge opens to the right)
   > | first bar | first note | last bar | last note      for softer (the wedge closes to the right)
   Give the note the wedge starts under and the note it ends under. A short accent over ONE note is not a hairpin.
2. Words for tempo and expression, such as rit., a tempo, dolce, cresc., dim., Allegro. One line each:
   word | bar | note | the word as printed
   Leave out the title, names, lyrics, chord symbols, p, mf, f and other letters for loudness, and bar numbers.
3. Octave signs: 8va (often only a small 8) over the notes, or 8vb (or 8va bassa) under them, with a dashed line as far as the last note it covers. One line each:
   8va | first bar | first note | last bar | last note    for a sign over the staff (played an octave higher)
   8vb | first bar | first note | last bar | last note    for a sign under the staff (played an octave lower)
   Give the first and the last note under the dashed line. A finger number, a bar number, a rest's number or the small 8 of a clef is not an octave sign.
If there is none of these, answer: none. No other text.

THE READING:
"""
INK_WORDS = set("""a accel accelerando adagio agitato al allargando allegretto allegro andante andantino animato assai attacca ballad ben breath brightly brillante brio bright calando
calm cantabile cedez coda col come con cresc crescendo decresc decrescendo deciso dim diminuendo dolce dolcissimo doloroso e energico espr espress espressivo expressively fast fine
flowing fuoco funk gently giocoso giusto gracefully grandioso grave grazioso in it largamente larghetto largo latin legato leggiero lento less light lightly l'istesso liberamente
lively lunga ma maestoso majestically marc marcato march medium meno mezza misterioso moderate moderately moderato molto more morendo mosso moto non partial perdendosi pesante
piu poco ponderoso presto prestissimo prima primo quasi quickly rall rallentando rit ritard ritardando ritenuto rock rubato scherzando semplice sempre senza simile slow slower
slowly smorzando smoothly solo soli sonore sostenuto sotto spirito spiritoso stacc staccato steadily straight strict string stringendo subito sub sweetly swing tempo ten tenderly
teneramente tenuto tranquillo troppo tutti un vivace vivo voce volta waltz warmly with the and very not too""".split())
ROAD_WORDS = {"al", "fine", "the"}      # Fine by itself is a road sign: the note check reads it and the page draws it, so it is not a word as well. "rit. al Fine" is a word


def parse_ink(ans, text, bars):
    """The model's lines -> {"hair": [[sign, bar, note, bar, note]], "words": [[bar, note, text]],
    "oct": [["8va" or "8vb", bar, note, bar, note]]} or None. Only bars and notes that are in the
    reading, only known words of music: a wrong guess is left out, not drawn."""
    have = {}
    for x in text.splitlines():
        m = re.match(r"^(\d+):(.*)$", x)
        if m: have[int(m.group(1))] = len([t for t in m.group(2).split() if "/" in t and not re.sub(r"^\d+:", "", t).startswith("r/")])
    def spot(b, n):
        b, n = int(b), int(n)
        return (b, max(1, min(have[b], n))) if have.get(b) else None
    hair, words, octs = [], [], []
    for raw in ans.splitlines():
        p = [x.strip() for x in raw.strip().strip("`").strip().strip("|").split("|")]
        try:
            if len(p) >= 5 and p[0] in "<>" and p[0]:
                a, z = spot(p[1], p[2]), spot(p[3], p[4])
                if a and z and a < z and z[0] - a[0] <= 8: hair.append([p[0], a[0], a[1], z[0], z[1]])
            elif len(p) >= 5 and p[0].lower() in ("8va", "8vb"):      # one note alone can have the sign
                a, z = spot(p[1], p[2]), spot(p[3], p[4])
                if a and z and a <= z and z[0] - a[0] <= 16: octs.append([p[0].lower(), a[0], a[1], z[0], z[1]])
            elif len(p) >= 4 and p[0].lower() == "word":
                a = spot(p[1], p[2]); w = re.sub(r"[^A-Za-z0-9 .'-]", "", p[3].replace("\u00f9", "u").replace("\u00e9", "e")).strip()[:40]
                said = re.findall(r"[a-z']+", w.lower())
                if a and said and all(t in INK_WORDS for t in said) and not ("fine" in said and ROAD_WORDS.issuperset(said)): words.append([a[0], a[1], w])
        except (ValueError, KeyError): continue
    hair.sort(key=lambda h: (h[1], h[2])); keep = []
    for h in hair:                                            # two wedges never overlap on one staff
        if not keep or (h[1], h[2]) >= (keep[-1][3], keep[-1][4]): keep.append(h)
    octs.sort(key=lambda h: (h[1], h[2])); ok = []
    for h in octs:                                            # nor do two octave signs: not even on one note
        if not ok or (h[1], h[2]) > (ok[-1][3], ok[-1][4]): ok.append(h)
    out = {"v": 1, "hair": keep[:60], "words": words[:40]}
    if ok: out["oct"] = ok[:20]
    return out if keep or words or ok else None


def ai_ink(im, xml, wait):
    """The hairpins, words and octave signs of a one-line page, or None. Never raises."""
    if not AI_KEY or not INK_ON or "<staves>2" in xml or wait < 20: return None
    try:
        text, bars = reading_text(xml, with_lines=True)
        if not bars or len(text) > 60000: return None
        small = im.copy(); small.thumbnail((1568, 1568), Image.LANCZOS); buf = io.BytesIO(); small.save(buf, "JPEG", quality=85)
        q = {"model": AI_MODEL, "max_tokens": AI_MAX_TOKENS, "messages": [{"role": "user", "content": [
            {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}},
            {"type": "text", "text": INK_PROMPT + text}]}]}
        if AI_EFFORT and not _no_effort: q["output_config"] = {"effort": AI_EFFORT}
        req = urllib.request.Request("https://api.anthropic.com/v1/messages", data=json.dumps(q).encode(), method="POST",
                                     headers={"x-api-key": AI_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json"})
        out = json.load(urllib.request.urlopen(req, timeout=wait))
        return parse_ink("".join(b.get("text", "") for b in out.get("content", []) if b.get("type") == "text"), text, bars)
    except Exception as e:
        print("ai ink failed: %s" % str(e)[:80].replace("\n", " "), flush=True); return None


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
                _codes["master"] = idx.get("master") or ""
                _codes["at"] = time.time()
            except Exception:
                if not _codes["hashes"]: return None
        return h if h in _codes["hashes"] else None


# ---- Free passes (17 Dec 2026). A visitor with no play-along code types an email address; a link is mailed to it (MailerSend); the link
# carries a signed pass that reads FREE_PER_DAY page a day. Only a real inbox gets a pass, so every address that scans is one that works.
# Nothing is stored here: the pass itself holds the address and its last day, signed with a key made from the mail key. The counts below
# live in this running copy only, so they start again when Cloud Run starts a new copy: the daily numbers are a brake, not a wall
# (the hard limits stay the one running copy, the spend limit on the AI key and the kill switch).
MS_KEY = os.environ.get("MAILERSEND_API_KEY", "").strip()
PASS_FROM = os.environ.get("AAM_PASS_FROM", "scanner@alexattardmusic.com")
PASS_LINK = os.environ.get("AAM_PASS_LINK", "https://alexattardmusic.com/play/")
PASS_DAYS = int(os.environ.get("AAM_PASS_DAYS", "90"))
FREE_PER_DAY = int(os.environ.get("AAM_FREE_PER_DAY", "1"))              # pages one address may read in a day
FREE_ALL_PER_DAY = int(os.environ.get("AAM_FREE_ALL_PER_DAY", "40"))     # pages all free passes together may read in a day
MAILS_PER_DAY = int(os.environ.get("AAM_MAILS_PER_DAY", "90"))           # MailerSend's free plan sends 100 a day
_pass_key = hashlib.sha256(("aam-pass:" + MS_KEY).encode()).digest()
_asked = {}                                                   # (hour, "e:"+address hash | "i:"+caller) -> links asked for; ("d", day) -> links mailed that day
EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(\.[A-Za-z0-9-]{1,63}){1,4}$")


def make_pass(email, now=None):
    body = base64.urlsafe_b64encode(json.dumps([email, int((now or time.time()) + PASS_DAYS * 86400)], separators=(",", ":")).encode()).decode().rstrip("=")
    return body + "." + hmac.new(_pass_key, body.encode(), hashlib.sha256).hexdigest()[:40]


def read_pass(tok, now=None):
    """The address a pass was mailed to, or None when it is not ours or has run out."""
    try:
        if not MS_KEY: return None
        body, sig = str(tok or "").strip().split(".", 1)
        if not re.match(r"^[A-Za-z0-9_-]{8,400}$", body) or not hmac.compare_digest(sig, hmac.new(_pass_key, body.encode(), hashlib.sha256).hexdigest()[:40]): return None
        email, until = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
        return email if until > (now or time.time()) and EMAIL_RE.match(email) else None
    except Exception:
        return None


def send_pass(email, link):
    """Mails the link. True when MailerSend took it."""
    text = ("Here is your link to the free scanner from Alex Attard Music:\n\n%s\n\nOpen it on the phone or computer you will practice with. "
            "It reads one page of printed music a day for %d days: take a photo of the page, hear it, slow it down, and let it listen while you learn the notes.\n\n"
            "If you did not ask for this, ignore this email: nothing was signed up.\n\nAlex Attard\nhttps://alexattardmusic.com" % (link, PASS_DAYS))
    html = ("<p>Here is your link to the free scanner from Alex Attard Music.</p><p><a href=\"%s\" style=\"display:inline-block;background:#E2B552;color:#15181D;font-weight:700;"
            "padding:14px 24px;border-radius:999px;text-decoration:none\">Start scanning</a></p><p>Open it on the phone or computer you will practice with. It reads one page of printed "
            "music a day for %d days: take a photo of the page, hear it, slow it down, and let it listen while you learn the notes.</p>"
            "<p>If you did not ask for this, ignore this email: nothing was signed up.</p><p>Alex Attard<br><a href=\"https://alexattardmusic.com\">alexattardmusic.com</a></p>" % (link, PASS_DAYS))
    return mail(PASS_FROM, email, "Your free scanner link", text, html)


def mail(sender, email, subject, text, html):
    """One email through MailerSend. True when it was taken."""
    req = urllib.request.Request("https://api.mailersend.com/v1/email", method="POST", headers={"Authorization": "Bearer " + MS_KEY, "Content-Type": "application/json", "Accept": "application/json"},
                                 data=json.dumps({"from": {"email": sender, "name": "Alex Attard Music"}, "to": [{"email": email}], "subject": subject, "text": text, "html": html}).encode())
    try:
        with urllib.request.urlopen(req, timeout=20) as r: return 200 <= r.status < 300
    except Exception as e:
        body = ""
        try: body = e.read().decode("utf-8", "ignore")[:300]
        except Exception: pass
        print("mail failed (%s): %s" % (getattr(e, "code", type(e).__name__), re.sub(r"[\w.+-]+@[\w.-]+", "<address>", body).replace("\n", " ")), flush=True)      # never the address
        return False


MAX_PIXELS = 120_000_000                                      # no phone page comes near this; a small file that unpacks into a giant picture would fill the memory


def open_photo(raw):
    im = Image.open(io.BytesIO(raw))
    if im.width * im.height > MAX_PIXELS: raise ValueError("too many pixels")
    im = ImageOps.exif_transpose(im); im.load()
    return im.convert("RGB")


# ---- Limits (23 Dec 2026). Counted in this running copy, like the daily counts above.
_tries = {}                                                   # (what, caller) -> times, newest last


def caller():
    """Who is asking: the address Google's front end saw, which is the LAST one in the header; anything before it was typed by the caller.
    A home has a whole /64 of IPv6 addresses, so those count as one."""
    ip = (request.headers.get("X-Forwarded-For", "").split(",")[-1].strip() or request.remote_addr or "?")[:60]
    try:
        import ipaddress
        a = ipaddress.ip_address(ip)
        return str(ipaddress.ip_network(ip + "/64", strict=False).network_address) if a.version == 6 else ip
    except ValueError: return ip


def over(what, most, seconds=3600, add=True):
    """True when this caller did `what` `most` times in the last `seconds`. Otherwise it counts this time (add) and says False."""
    k, now = (what, caller()), time.time()
    with _lock:
        if len(_tries) > 5000:
            for x in [x for x, v in _tries.items() if v[-1] < now - 86400]: del _tries[x]
        got = [t for t in _tries.get(k, ()) if t > now - seconds]
        if len(got) >= most: return True
        if add: got.append(now)
        if got: _tries[k] = got[-500:]
        else: _tries.pop(k, None)
        return False


WRONG_CODES = 12                                              # wrong codes one caller may try in an hour


def cors(resp):
    o = request.headers.get("Origin", "")
    if o in ORIGINS or re.match(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$", o):
        resp.headers["Access-Control-Allow-Origin"] = o; resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"; resp.headers["Access-Control-Allow-Headers"] = "Content-Type"; resp.headers["Access-Control-Max-Age"] = "3600"
    resp.headers["Cache-Control"] = "no-store"; resp.headers["X-Content-Type-Options"] = "nosniff"; resp.headers["Referrer-Policy"] = "no-referrer"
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
def health(): return cors(jsonify(ok=True, service="aam-scan", version=47, tries=True, kinds=True, places=True, enroll=bool(POLICIES), lessons=bool(LES_FEED), ink=INK_ON, choose=True, passes=bool(MS_KEY), effort=AI_EFFORT or "default", lines=LINES_ON, ai=bool(AI_KEY), check=bool(AI_KEY) and AI_CHECK, selftest=os.path.exists(SELFTEST)))


# ---- Planners (20 Dec 2026). Alex's planner chat sends each lesson's planner (the PDF and its homework lines) into the student's account,
# matched by the email the student signs up with. Only the teacher code may send (its fingerprint is the index's "master"). The PDF goes to the
# project's private bucket under planners/<email>/, the record to Firestore planners/<id>; the rules (tools/firestore.rules,
# tools/storage.rules) let only a signed-in student with that confirmed email read them and tick the homework. Nothing goes to the repository.
PLANNER_BUCKET = os.environ.get("AAM_BUCKET", "alex-attard-music.firebasestorage.app")
_fbx = {}


TEACHER_HASH = os.environ.get("AAM_TEACHER_HASH", "").strip().lower()      # fingerprint of the teacher's own long key for student records; empty = the master code still works


def teacher(code):
    if over("teacher", WRONG_CODES, add=False): return False
    ok = teacher_ok(code)
    if not ok: over("teacher", WRONG_CODES)
    return ok


def teacher_ok(code):
    if TEACHER_HASH: return hmac.compare_digest(hashlib.sha256(("aam-teacher:" + str(code or "").strip()).encode()).hexdigest(), TEACHER_HASH)
    h = hashlib.sha256(("aam:" + re.sub(r"[^A-Z0-9]", "", str(code or "").upper())).encode()).hexdigest()
    valid(code)                                               # refreshes the index (and its master fingerprint) when it is old
    with _lock:
        return bool(_codes.get("master")) and hmac.compare_digest(h, _codes["master"])


def fbx():
    """Firestore, the bucket and Auth, through the service's own Google account (no key file)."""
    if not _fbx:
        import firebase_admin
        from firebase_admin import auth, firestore, storage
        if not firebase_admin._apps:
            firebase_admin.initialize_app(options={"projectId": os.environ.get("AAM_PROJECT", "alex-attard-music"), "storageBucket": PLANNER_BUCKET})
        _fbx.update(db=firestore.client(), bucket=storage.bucket(), auth=auth, fs=firestore)
    return _fbx


GO_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,80}$")


def clean_go(g):
    """What a homework line's Practice button opens (23 Dec 2026): {"to":"tune","slug","key"?,"bpm"?}, {"to":"scan"}, {"to":"app","app"}, {"to":"none"}, or None (the student chooses)."""
    if not g: return None
    if not isinstance(g, dict): raise ValueError("go must be an object")
    to = g.get("to")
    once = {"once": True} if g.get("once") else {}            # to do one time, not every day
    def rule(name, lo, hi, out):                              # how the line gets done: min (minutes), pass (% of the notes), times (rounds)
        if g.get(name):
            n = int(g[name])
            if not lo <= n <= hi: raise ValueError(name)
            out[name] = n
        return out
    if to == "app" and g.get("app") in ("theory", "ear", "sight"): return rule("times", 1, 20, dict({"to": "app", "app": g["app"]}, **once))
    if to == "none": return {"to": to}
    if to == "scan": return rule("times", 1, 20, rule("min", 1, 60, rule("pass", 30, 100, dict({"to": to}, **once))))
    if to == "tune" and GO_RE.match(str(g.get("slug") or "")):
        out = dict({"to": "tune", "slug": g["slug"]}, **once)
        if g.get("key"):
            if not re.match(r"^[A-G][b#]?m?$", str(g["key"])): raise ValueError("key")
            out["key"] = str(g["key"])
        if g.get("bpm"):
            n = int(g["bpm"])
            if not 30 <= n <= 300: raise ValueError("bpm")
            out["bpm"] = n
        if g.get("bars"):
            b = re.match(r"^(\d{1,4})-(\d{1,4})$", str(g["bars"]))
            if not b or int(b[1]) > int(b[2]): raise ValueError("bars")
            out["bars"] = str(g["bars"])
        return rule("times", 1, 20, rule("min", 1, 60, rule("pass", 30, 100, out)))
    raise ValueError("unknown go")


def planner_mail(who, title, n):
    """'Your homework is ready', to a student whose account exists and is confirmed. True when it was taken."""
    name = re.sub(r"\s+", " ", str(getattr(who, "display_name", "") or "")).strip()[:40]
    if name == "there" or re.search(r"[<>/@:]|www\.", name): name = ""
    link = ACCT_LINK.split("?")[0]
    hello, line = "Hi %s," % name if name else "Hi,", "Your homework from the last lesson is ready%s. Tap Practice beside each line and it opens what you need." % (": %d things to practice" % n if n > 1 else "")
    after = "You get this email because your teacher sent a planner to your account."
    esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    text = "\n\n".join((hello, line, link, after, "Alex Attard\nhttps://alexattardmusic.com"))
    html = ("<div style=\"font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#15181D;max-width:520px\"><p>%s</p><p>%s</p><p style=\"margin:26px 0\"><a href=\"%s\" style=\"display:inline-block;"
            "background:#E2B552;color:#15181D;font-weight:700;padding:14px 26px;border-radius:999px;text-decoration:none\">Open my homework</a></p><p style=\"color:#5B6470;font-size:14px\">%s</p>"
            "<p>Alex Attard<br><a href=\"https://alexattardmusic.com\" style=\"color:#0C77BA\">alexattardmusic.com</a></p></div>" % (esc(hello), esc(line), esc(link), esc(after)))
    return mail(ACCT_FROM, who.email, "Your homework is ready", text, html)


CARRY_KEEP = ("best", "bpm", "n", "clean", "from")            # what a student has already earned on a line goes with it


def carry_line(x, c, email):
    """An unfinished line of an earlier planner, for the new one (23 Dec 2026): c = {"id": planner, "line": number from 0, "t"?: new words, "go"?: new link or goal}.
    -> (the new line, the old planner's reference, its number). What was earned stays; the minutes start again; "carried" counts the weeks."""
    if not isinstance(c, dict): raise ValueError("carry")
    ref = x["db"].collection("planners").document(str(c.get("id") or "x")); d = ref.get(); k = int(c.get("line"))
    items = (d.get("items") or []) if d.exists and d.get("email") == email else []
    if not 0 <= k < len(items): raise ValueError("carry")
    old = items[k]; go = clean_go(c["go"]) if c.get("go") else old.get("go")
    t = re.sub(r"\s+", " ", str(c.get("t") or old.get("t") or "")).strip()[:300]
    new = {"t": t, "done": False, "carried": int(old.get("carried") or 0) + 1}
    idle = max(0, min(20, int(c.get("idle") or 0)))           # weeks in a row without practice on it, as the teacher's tool counted them
    if idle: new["idle"] = idle
    if go: new["go"] = go
    same = isinstance(go, dict) and isinstance(old.get("go"), dict) and all(go.get(f) == old["go"].get(f) for f in ("to", "slug", "key", "bars"))
    if same or (not go and not old.get("go")):
        for f in CARRY_KEEP:
            if old.get(f): new[f] = old[f]
        if old.get("done"): new.pop("n", None)                # a finished "3 times" starts again
        g = (go or {}).get("bpm")
        if g and new.get("clean") and new["clean"] >= g: new.pop("clean")      # a goal they already play is earned again, not given
    return new, ref, k


@app.route("/planner", methods=["POST"])
def planner_route():
    if not teacher(request.form.get("code")): return jsonify(ok=False, error="Only the teacher code can send planners."), 403
    email = (request.form.get("email") or "").strip().lower()
    if not EMAIL_RE.match(email) or len(email) > 254: return jsonify(ok=False, error="That doesn't look like the student's email address."), 400
    date = (request.form.get("date") or "").strip()
    if not re.match(r"^20\d\d-[01]\d-[0-3]\d$", date): return jsonify(ok=False, error="date must be YYYY-MM-DD."), 400
    student = re.sub(r"\s+", " ", request.form.get("student") or "").strip()[:60]
    title = re.sub(r"\s+", " ", request.form.get("title") or "").strip()[:120] or "Practice planner"
    note = tidy(request.form.get("note"), 260)                # what the teacher said to the student in the lesson, for the first slide on My account (v38)
    try: items = json.loads(request.form.get("items") or "[]")
    except Exception: return jsonify(ok=False, error="items must be a JSON list of homework lines."), 400
    if not isinstance(items, list) or len(items) > 40 or not all(isinstance(x, (str, dict)) for x in items): return jsonify(ok=False, error="items must be a list of up to 40 lines."), 400
    rows, moved = [], {}                                      # a line is its words, {"t": words, "go": what its Practice button opens}, or {"carry": {...}}: an unfinished line of an earlier planner
    for x in items:
        if isinstance(x, dict) and x.get("carry"):
            try: r, ref, k = carry_line(fbx(), x["carry"], email)
            except (ValueError, TypeError, KeyError): return jsonify(ok=False, error="A carried line isn't in an earlier planner of this student."), 400
            rows.append(r); moved.setdefault(ref.id, (ref, []))[1].append(k); continue
        t = re.sub(r"\s+", " ", str(x.get("t") or "") if isinstance(x, dict) else x).strip()[:300]
        if not t: continue
        try: g = clean_go(x.get("go")) if isinstance(x, dict) else None
        except (ValueError, TypeError): return jsonify(ok=False, error="The Practice link of this line isn't one the page knows: " + t[:60]), 400
        rows.append(dict({"t": t, "done": False}, **({"go": g} if g else {})))
    f = request.files.get("pdf"); data = f.read() if f else b""
    if not data.startswith(b"%PDF") or len(data) > 10 * 1024 * 1024: return jsonify(ok=False, error="Attach the planner as a PDF (up to 10 MB)."), 400
    x = fbx(); pid = date + "-" + base64.b32encode(os.urandom(5)).decode().lower().rstrip("=")
    path = "planners/%s/%s.pdf" % (email, pid)
    x["bucket"].blob(path).upload_from_string(data, content_type="application/pdf")
    x["db"].collection("planners").document(pid).set({"email": email, "student": student, "date": date, "title": title, "teacher": "Alex Attard",
        "items": rows, "path": path, "seen": False, "created": x["fs"].SERVER_TIMESTAMP, **({"note": note} if note else {})})
    for ref, ks in moved.values():                            # the old planner says where the line went
        old = [dict(i) for i in ref.get().get("items") or []]
        for k in ks: old[k]["moved"] = True
        ref.update({"items": old})
    try: who = x["auth"].get_user_by_email(email); has = True
    except Exception: who, has = None, False
    mailed = False
    if request.form.get("notify") == "1" and MS_KEY and has and getattr(who, "email_verified", False):      # one email per planner, only to a confirmed account
        try: mailed = bool(planner_mail(who, title, len(rows)))
        except Exception as e: print("planner mail failed (%s)" % type(e).__name__, flush=True)
    return jsonify(ok=True, id=pid, account=has, mailed=mailed)


@app.route("/planner-go", methods=["POST"])
def planner_go_route():
    """Adds or changes the Practice buttons of a planner already sent: gos = {"<line number from 0>": go}. The words and the ticks stay."""
    if not teacher(request.form.get("code")): return jsonify(ok=False, error="Only the teacher code can do that."), 403
    ref = fbx()["db"].collection("planners").document((request.form.get("id") or "").strip()); d = ref.get()
    if not d.exists: return jsonify(ok=False, error="No planner with that id."), 404
    items = [dict(i) for i in d.get("items") or []]
    try:
        for k, g in json.loads(request.form.get("gos") or "{}").items():
            g = clean_go(g); it = items[int(k)] if 0 <= int(k) < len(items) else None
            if it is None: raise ValueError("line")
            if g: it["go"] = g
            else: it.pop("go", None)
    except (ValueError, TypeError, AttributeError): return jsonify(ok=False, error="A line number or a Practice link isn't right."), 400
    ref.update({"items": items})
    return jsonify(ok=True, items=len(items))


@app.route("/planner-list", methods=["POST"])
def planner_list_route():
    if not teacher(request.form.get("code")): return jsonify(ok=False, error="Only the teacher code can do that."), 403
    email = (request.form.get("email") or "").strip().lower()
    docs = fbx()["db"].collection("planners").where("email", "==", email).stream()
    out = sorted(({"id": d.id, "date": d.get("date"), "title": d.get("title"), "seen": d.get("seen"), "done": sum(1 for i in d.get("items") or [] if i.get("done")), "items": len(d.get("items") or [])} for d in docs), key=lambda r: r["date"] or "", reverse=True)
    return jsonify(ok=True, planners=out[:20])


@app.route("/planner-delete", methods=["POST"])
def planner_delete_route():
    if not teacher(request.form.get("code")): return jsonify(ok=False, error="Only the teacher code can do that."), 403
    pid = (request.form.get("id") or "").strip(); x = fbx()
    ref = x["db"].collection("planners").document(pid); d = ref.get()
    if not d.exists: return jsonify(ok=False, error="No planner with that id."), 404
    try: x["bucket"].blob(d.get("path")).delete()
    except Exception: pass
    ref.delete(); x["db"].collection("choices").document(pid).delete()
    return jsonify(ok=True)


@app.route("/account-planners-delete", methods=["POST", "OPTIONS"])
def account_planners_delete_route():
    """A student deleting their account (22 Dec 2026): every planner sent to their address goes too, the record and the PDF. Only for the signed-in
    student's own, confirmed address: an unconfirmed sign-in could be anyone who typed that address."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    tok = str(request.form.get("token") or "").strip()
    if not tok or len(tok) > 4000: return no("Sign in first.", 401)
    x = fbx()
    try: info = x["auth"].verify_id_token(tok)
    except Exception: return no("Sign in again, then try once more.", 401)
    email = str(info.get("email") or "").strip().lower()
    if not info.get("email_verified") or not EMAIL_RE.match(email): return no("Confirm your email first: click the link we sent you.", 403)
    n = 0
    for d in list(x["db"].collection("planners").where("email", "==", email).stream()):
        path = str(d.get("path") or "")
        if path.startswith("planners/%s/" % email):
            blob = x["bucket"].blob(path)
            if blob.exists(): blob.delete()                   # a PDF that can't be removed stops here with an error: the record stays, so a second try finds it
        x["db"].collection("planners").document(d.id).delete(); x["db"].collection("choices").document(d.id).delete(); n += 1
    print("planners deleted with an account: %d" % n, flush=True)      # a count only: never the address
    return cors(jsonify(ok=True, deleted=n))


# ---- The first plan (28 Dec 2026, Alex: "level the person and give them a free planner"). The level test on the site (start/start.html) sends what it found; the plan is made here from the same
# rules file (start/rules.json), never from the words of whoever calls. One for each account, and none for a student who already has a planner. No AI is involved.
START_URL = os.environ.get("AAM_START", "https://raw.githubusercontent.com/Alien136/aam-tunes/main/start/rules.json")
_start = {"at": 0.0, "rules": None}


def start_rules():
    with _lock:
        if time.time() - _start["at"] > 600:
            try: _start.update(rules=json.load(urllib.request.urlopen(START_URL, timeout=15)), at=time.time())
            except Exception:
                if not _start["rules"]: raise
        return _start["rules"]


def first_result(raw):
    """What the test found, checked field by field. Raises ValueError."""
    r = json.loads(raw or "{}"); R = start_rules()
    if not isinstance(r, dict): raise ValueError("result")
    one = lambda k, allowed: r.get(k) if r.get(k) in allowed else (_ for _ in ()).throw(ValueError(k))
    num = lambda k, hi: min(hi, max(0, float(r.get(k) or 0)))
    song = re.sub(r"\s+", " ", str(r.get("song") or "")).strip()[:60]
    if re.search(r"[<>@]|https?:|www\.|\.(com|net|org|ru|cn)\b", song, re.I): song = ""          # a name, never a link
    return {"door": one("door", [d["id"] for d in R["doors"]]), "who": one("who", [w["id"] for w in R["who"]]), "goal": one("goal", [g["id"] for g in R["goals"]]), "inst": one("inst", ["alto", "tenor"]),
            "level": int(num("level", 8)), "read": int(num("read", 8)), "weak": r.get("weak") if r.get("weak") in ("notes", "speed") else "", "style": r.get("style") if r.get("style") in ("classical", "jazz") else "", "nps": round(num("nps", 12), 2), "song": song}


def first_items(x):
    """The lines of the first week: the same as make() in start/start.html (tools/check_firstplan_api.py compares the two)."""
    R, G = start_rules(), start_rules()["goal"]; half = lambda v: int(v / 2 + .5) * 2                 # to an even number, a half goes up
    b = R["bands"][0] if x["door"] == "never" else next(b for b in R["bands"] if b.get("levels") and b["levels"][0] <= x["level"] <= b["levels"][1] and (not b.get("style") or b["style"] == (x["style"] or "classical")))
    behind = x["door"] != "never" and x["read"] < x["level"]; rows = []
    for l in b["lines"]:
        if l.get("weak"): l = R["weak"]["reading" if behind else "else"]
        if l.get("app"): rows.append({"t": l["t"], "done": False, "go": {"to": "app", "app": l["app"]}}); continue
        go = {"to": "tune", "slug": l["slug"].replace("{e}", x["inst"]), "min": l["min"]}; row = {"t": l["t"], "done": False, "go": go}
        if l.get("pass"): go["pass"] = min(l["pass"], 70) if x["door"] == "back" else l["pass"]
        if l.get("per") and x["nps"]:
            v = x["nps"] * 60 / l["per"] * (G["notes"] if x["weak"] == "notes" else G["speed"] if x["weak"] == "speed" else G["fine"]) * (G["back"] if x["door"] == "back" else 1)
            go["bpm"] = max(50, min(160, half(v))); row["from"] = max(40, half(go["bpm"] * .8))
        rows.append(row)
    if x["song"] and x["door"] != "never":
        o = {"t": R["song"]["band" if x["goal"] == "band" else "t"].replace("{s}", x["song"]), "done": False, "go": {"to": "scan", "min": R["song"]["min"], "pass": R["song"]["pass"]}}
        k = max([i for i, l in enumerate(b["lines"]) if l.get("pass")] or [-1])
        if k < 0: rows.insert(len(rows) - 1, o)
        else: rows[k] = o
    return rows


@app.route("/plan-first", methods=["POST", "OPTIONS"])
def plan_first_route():
    """token (the student's own sign-in) + result (what the level test found) + date. Makes the first planner in their account, once. A brand-new account gets one email: it confirms the address and opens the plan.
    An unconfirmed address can't read the planner: the database rules see to that."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    tok = str(request.form.get("token") or "").strip()
    if not tok or len(tok) > 4000: return no("Sign in first.", 401)
    x = fbx()
    try: info = x["auth"].verify_id_token(tok)
    except Exception: return no("Sign in again, then try once more.", 401)
    email, uid = str(info.get("email") or "").strip().lower(), str(info.get("uid") or info.get("user_id") or "")
    if not EMAIL_RE.match(email) or len(email) > 254 or not re.match(r"^[A-Za-z0-9]{1,60}$", uid.replace("-", "")): return no("Sign in first.", 401)
    if len(request.form.get("result") or "") > 3000: return no("That result isn't one the page makes.")
    try: r = first_result(request.form.get("result")); rows = first_items(r)
    except (ValueError, TypeError, KeyError, StopIteration): return no("That result isn't one the page makes.")
    except Exception as e: print("first plan failed (%s)" % type(e).__name__, flush=True); return no("The plan could not be made just now.", 502)
    date, now = str(request.form.get("date") or ""), datetime.date.today()
    if date not in [(now + datetime.timedelta(days=k)).isoformat() for k in (-1, 0, 1)]: date = now.isoformat()      # the student's own day
    plans, pid = x["db"].collection("planners"), "first-" + uid; ref = plans.document(pid)
    if not ref.get().exists:
        if any(True for _ in plans.where("email", "==", email).stream()): return cors(jsonify(ok=True, id=None, has=True))          # a student with homework from Alex keeps that
        ref.set({"email": email, "student": "", "date": date, "title": "Your first week", "teacher": "Alex Attard Music", "items": rows, "path": "", "seen": False, "auto": True, "result": r, "created": x["fs"].SERVER_TIMESTAMP})
        print("first plan made: %s level %d" % (r["door"], r["level"]), flush=True)                                             # never the address
    sent = False
    if MS_KEY and not info.get("email_verified"):
        stop = mail_brake(email)
        if stop: return no(*stop)
        try: sent = first_mail(email, r["who"], rows, action_link("verify", x["auth"].generate_email_verification_link(email)))
        except Exception as e: print("first plan mail failed (%s)" % type(e).__name__, flush=True)
        if not sent: mail_unbrake(); return no("The email could not be sent just now.", 502)
    return cors(jsonify(ok=True, id=pid, mailed=sent))


# ---- Accounts (21 Dec 2026). A signed-in student with a confirmed email gets the free scanner without the emailed link: the sign-in
# token is checked here and the same pass as the email would carry comes back (same daily limit per address). The teacher reads a
# student's practice minutes (users/<uid>/days, written by the account core in account/header.js) with tools/send_planner.py --usage.
@app.route("/account-pass", methods=["POST", "OPTIONS"])
def account_pass_route():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    if not MS_KEY: return no("Free scanning is not switched on yet.", 503)
    if over("pass", 40): return no("Too many tries. Wait an hour, then try again.", 429)
    tok = str(request.form.get("token") or "").strip()
    if not tok or len(tok) > 4000: return no("Sign in first.", 401)
    try: info = fbx()["auth"].verify_id_token(tok)
    except Exception: return no("Sign in again, then try once more.", 401)
    email = str(info.get("email") or "").strip().lower()
    if not info.get("email_verified") or not EMAIL_RE.match(email): return no("Confirm your email first: click the link we sent you.", 403)
    return cors(jsonify(ok=True, **{"pass": make_pass(email)}))


# Account emails (22 Dec 2026): "confirm your email" and "choose a new password", from the studio's own address, with links that open the
# studio's own account page. Google's own versions send the student to a bare Google page that failed on a phone, and Google does not let a
# new project change that address (EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED). The page falls back to Google's email when this answers with an error.
ACCT_FROM = os.environ.get("AAM_ACCT_FROM", "accounts@alexattardmusic.com")
ACCT_LINK = os.environ.get("AAM_ACCT_LINK", "https://alexattardmusic.com/account/")


def acct_mail(kind, email, name, link):
    hello = "Hi %s," % name if name else "Hi,"
    if kind == "verify":
        subject, line, button = "Confirm your email for Alex Attard Music", "Thanks for making an account. Confirm your email and your practice is saved from then on.", "Confirm my email"
        after = ("Your account works in all five free practice apps: the scanner, the play-along, theory, ear training and sight-reading.", "If you did not make this account, ignore this email.")
    else:
        subject, line, button = "Choose a new password for Alex Attard Music", "Here is the link to choose a new password for your account.", "Choose a new password"
        after = ("The link works once, for one hour.", "If you did not ask for this, ignore this email: your password stays the same.")
    text = "\n\n".join((hello, line, link) + after + ("Alex Attard\nhttps://alexattardmusic.com",))
    esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    html = ("<div style=\"font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#15181D;max-width:520px\"><p>%s</p><p>%s</p><p style=\"margin:26px 0\"><a href=\"%s\" style=\"display:inline-block;"
            "background:#E2B552;color:#15181D;font-weight:700;padding:14px 26px;border-radius:999px;text-decoration:none\">%s</a></p><p>%s</p><p style=\"color:#5B6470;font-size:14px\">%s</p>"
            "<p style=\"color:#5B6470;font-size:14px\">Button not working? Copy this link into your browser:<br><a href=\"%s\" style=\"color:#0C77BA;word-break:break-all\">%s</a></p>"
            "<p>Alex Attard<br><a href=\"https://alexattardmusic.com\" style=\"color:#0C77BA\">alexattardmusic.com</a></p></div>"
            % (esc(hello), esc(line), esc(link), button, esc(after[0]), esc(after[1]), esc(link), esc(link)))
    return mail(ACCT_FROM, email, subject, text, html)


def mail_brake(email):
    """Counts one account email to this address, from this caller, today -> None, or (what to say, status) when it is too many."""
    hour, day = int(time.time() // 3600), time.strftime("%Y-%m-%d", time.gmtime())
    ke, ki, kd = (hour, "ae:" + hashlib.sha256(email.encode()).hexdigest()), (hour, "ai:" + caller()), ("d", day)
    kw = ("d", day, ke[1])                                    # this address, today
    with _lock:
        for k in [k for k in _asked if k[0] not in (hour, "d") or (k[0] == "d" and k[1] != day)]: del _asked[k]
        if _asked.get(ke, 0) >= 4 or _asked.get(ki, 0) >= 12 or _asked.get(kw, 0) >= 8: return "We just sent you a few. Check your inbox and spam folder; you can ask again in an hour.", 429
        if _asked.get(kd, 0) >= MAILS_PER_DAY: return "No more emails today.", 503                 # the page then uses Google's own email
        for k in (ke, ki, kd, kw): _asked[k] = _asked.get(k, 0) + 1


def mails_today(): return _asked.get(("d", time.strftime("%Y-%m-%d", time.gmtime())), 0)


def mail_unbrake():                                           # it did not go out after all: today's total gives it back
    kd = ("d", time.strftime("%Y-%m-%d", time.gmtime()))
    with _lock: _asked[kd] = max(0, _asked.get(kd, 1) - 1)


def action_link(kind, raw):
    """Google's link turned into one that opens the My account page, or "" when there is no code in it."""
    code = (urllib.parse.parse_qs(urllib.parse.urlparse(raw).query).get("oobCode") or [""])[0]
    return code and ACCT_LINK + "?mode=" + ("verifyEmail" if kind == "verify" else "resetPassword") + "&oobCode=" + urllib.parse.quote(code, safe="") + ("&beta" if request.form.get("test") == "1" else "")


def first_mail(email, who, rows, link):
    """'Your first week is ready': one email, which also confirms the address. Only our own words: nothing the caller typed."""
    if not link: return False
    mins = sum(r["go"].get("min", 5) for r in rows)
    subject, line = ("Their first week is ready", "Their first week is ready: %d things to practice, about %d minutes a day.") if who == "child" else ("Your first week is ready", "Your first week is ready: %d things to practice, about %d minutes a day.")
    line = line % (len(rows), mins); after = ("Tap Practice beside each line and it opens. This button also confirms your email, so the plan is kept.", "On another device, open alexattardmusic.com/account and tap Forgot password to choose one.", "If you did not ask for this, ignore this email.")
    text = "\n\n".join(("Hi,", line, link) + after + ("Alex Attard\nhttps://alexattardmusic.com",))
    esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    html = ("<div style=\"font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#15181D;max-width:520px\"><p>Hi,</p><p>%s</p><p style=\"margin:26px 0\"><a href=\"%s\" style=\"display:inline-block;"
            "background:#E2B552;color:#15181D;font-weight:700;padding:14px 26px;border-radius:999px;text-decoration:none\">Open %s plan</a></p><p>%s</p><p style=\"color:#5B6470;font-size:14px\">%s</p><p style=\"color:#5B6470;font-size:14px\">%s</p>"
            "<p>Alex Attard<br><a href=\"https://alexattardmusic.com\" style=\"color:#0C77BA\">alexattardmusic.com</a></p></div>" % (esc(line), esc(link), "the" if who == "child" else "my", esc(after[0]), esc(after[1]), esc(after[2])))
    return mail(ACCT_FROM, email, subject, text, html)


@app.route("/account-mail", methods=["POST", "OPTIONS"])
def account_mail_route():
    """kind=verify + token (the student's own sign-in): mails the confirmation link. kind=reset + email: mails a new-password link; the
    answer is the same whether or not that address has an account."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    if not MS_KEY: return no("Account emails are not switched on.", 503)
    kind, name = request.form.get("kind"), ""
    if kind == "verify":
        tok = str(request.form.get("token") or "").strip()
        if not tok or len(tok) > 4000: return no("Sign in first.", 401)
        try: info = fbx()["auth"].verify_id_token(tok)
        except Exception: return no("Sign in again, then try once more.", 401)
        email = str(info.get("email") or "").strip().lower(); name = re.sub(r"\s+", " ", str(info.get("name") or "")).strip()[:40]
        if name == "there" or re.search(r"[<>/@:]|www\.", name): name = ""      # "there" = no name given; anything like a link is not put in a mail
        if info.get("email_verified"): return cors(jsonify(ok=True, already=True))
    elif kind == "reset": email = str(request.form.get("email") or "").strip().lower()
    else: return no("Say which email: verify or reset.")
    if len(email) > 254 or not EMAIL_RE.match(email): return no("That does not look like an email address. Check it and try again.")
    stop = mail_brake(email)
    if stop: return no(*stop)
    auth = fbx()["auth"]
    try: raw = auth.generate_email_verification_link(email) if kind == "verify" else auth.generate_password_reset_link(email)
    except Exception as e:
        mail_unbrake()
        why = type(e).__name__
        if kind == "reset" and why in ("UserNotFoundError", "EmailNotFoundError"): return cors(jsonify(ok=True))
        print("account link failed (%s)" % why, flush=True)
        return no("The email could not be sent just now.", 502)
    link = action_link(kind, raw)
    if not link or not acct_mail(kind, email, name, link):
        mail_unbrake()
        return no("The email could not be sent just now.", 502)
    print("account mail sent: %s (%d today)" % (kind, mails_today()), flush=True)      # a count only: never the address
    return cors(jsonify(ok=True))


def same_name(s):
    """The first name: "Maya" and "Maya L." are one student."""
    return (str(s or "").split() or [""])[0].lower()


def joined(who):
    """The day an account was made, or None."""
    ms = getattr(getattr(who, "user_metadata", None), "creation_timestamp", None)
    return datetime.datetime.fromtimestamp(ms / 1000, datetime.timezone.utc).date().isoformat() if ms else None


def practice_days(x, uid, n):
    """A student's last n days with practice, newest first."""
    today, col = datetime.date.today(), x["db"].collection("users").document(uid).collection("days"); out = []
    names = [(today - datetime.timedelta(days=i)).isoformat() for i in range(-1, n)]      # from tomorrow: a student east of UTC can already be on the next day
    got = {s.id: s for s in x["db"].get_all([col.document(d) for d in names])}            # one trip for all of them; they come back in any order
    for d in names:
        snap = got.get(d)
        if snap is not None and snap.exists:
            v = snap.to_dict() or {}
            out.append({"day": d, "player": int(v.get("player") or 0), "theory": int(v.get("theory") or 0), "ear": int(v.get("ear") or 0), "sight": int(v.get("sight") or 0),
                        "scans": int(v.get("scans") or 0), "hw": {str(k): int(t or 0) for k, t in (v.get("hw") or {}).items()}, "tunes": {k: int(t or 0) for k, t in (v.get("tunes") or {}).items()}})
    return out


PLAYED = ("player", "theory", "ear", "sight")


def played(days, start, end="9999"):
    """Between one planner and the next -> (days with a minute or more, seconds)."""
    ds = [sum(d[k] for k in PLAYED) for d in days if (start or "") <= d["day"] < end]
    return sum(1 for t in ds if t >= 60), sum(ds)


DAYS_ENOUGH = 3                                               # days in the week after which a line counts as worked through


def hint(i):
    """What to do with a line when the next planner is made (Alex's rules, 23 Dec 2026): keep, drop, ask (not touched two weeks running) or "" (nothing left to decide)."""
    if i["moved"]: return ""
    if i["done"] and 0 < len(i["days"]) < DAYS_ENOUGH: return "keep"      # done on one or two days only: homework is for every day (24 Dec 2026)
    if i["done"]: return "keep" if i["goal"] and not (i["clean"] and i["clean"] >= i["goal"] * 0.97) else ""
    if i["secs"] >= 60 or not i["carried"] and (i["best"] or i["times"] or i["clean"]): return "keep"
    if i["to"] in (None, "none"): return "keep"               # no Practice button: the app can't see it, so it never counts against the student
    return "ask" if i["idle"] else "keep"


def planner_lines(p, days):
    """A planner's homework line by line, with the minutes on each."""
    out = []
    for n, i in enumerate(p.get("items") or []):
        g = i.get("go") if isinstance(i.get("go"), dict) else {}
        o = {"t": i.get("t"), "done": bool(i.get("done")), "how": i.get("how") if i.get("done") else None, "best": i.get("best"), "times": i.get("n"), "bpm": i.get("bpm"), "goal": g.get("bpm"), "to": g.get("to"), "clean": i.get("clean"), "from": i.get("from"),
             "go": i.get("go"), "carried": int(i.get("carried") or 0), "idle": int(i.get("idle") or 0), "days": [str(d) for d in i.get("days") or [] if re.match(r"^20\d\d-\d\d-\d\d$", str(d))][-90:], "moved": bool(i.get("moved")), "secs": sum(d["hw"].get("%s_%d" % (p.id, n), 0) for d in days), "heard": sum(d["hw"].get("%s_%dh" % (p.id, n), 0) for d in days)}
        o["tests"] = tests_of(i); o["hint"] = hint(o); out.append(o)
    return out


def tests_of(i):
    """The Tests a student took on a homework line, oldest first (31 Dec 2026, Alex: "what kind of scores they are getting when/if they use the test mode"). The student's own browser wrote them, so only what fits is passed on."""
    out = []
    for t in (i.get("log") if isinstance(i.get("log"), list) else [])[-20:]:
        if not isinstance(t, dict) or not re.match(r"^20\d\d-\d\d-\d\d$", str(t.get("d"))) or isinstance(t.get("s"), bool) or not isinstance(t.get("s"), (int, float)) or not 0 <= t["s"] <= 100: continue
        o = {"day": str(t["d"]), "score": int(round(t["s"])), "whole": bool(t.get("w"))}
        if isinstance(t.get("b"), (int, float)) and not isinstance(t.get("b"), bool) and 10 <= t["b"] <= 400: o["bpm"] = int(round(t["b"]))
        if isinstance(t.get("k"), str) and t["k"].strip(): o["part"] = t["k"].strip()[:40]
        out.append(o)
    return out


def choices(x, pid):
    """What the teacher tapped on the Students page for a planner's lines: {"2": {"do": "goal", "bpm": 90}}. Only this service can read or write them."""
    d = x["db"].collection("choices").document(pid).get()
    return dict((d.to_dict() or {}).get("lines") or {}) if d.exists else {}


def student_report(email, n, whose=""):
    """whose: only the planners made out to that student (brothers and sisters can share a parent's address)."""
    x = fbx()
    try: who = x["auth"].get_user_by_email(email); uid = who.uid
    except Exception: return dict(ok=True, account=False, days=[])
    out = practice_days(x, uid, n)
    lib = x["db"].collection("users").document(uid).collection("data").document("library").get()
    books = sorted(((b or {}).get("title") or k) for k, b in ((lib.to_dict() or {}).get("pdfs") or {}).items()) if lib.exists else []
    daily = {}
    levels = {}                                               # where the student stands: theory and ear per instrument, sight-reading per level set
    for name in ("theory", "ear"):
        s = x["db"].collection("users").document(uid).collection("data").document(name).get()
        v = ((s.to_dict() or {}).get("v") or {}) if s.exists else {}
        lv = dict(v.get("th") or {}); lv.update({k: max(n, lv.get(k, 0)) for k, n in (v.get("now") or {}).items()})     # placed at, or raised since by practice
        if lv: levels[name] = {str(k): int(n) for k, n in lv.items()}
        qd = {str(k): int(bool(r)) for k, r in (v.get("qd") or {}).items() if re.match(r"^20\d\d-\d\d-\d\d$", str(k))}      # the question of the day: right or not, by day
        if qd: daily[name] = qd
    s = x["db"].collection("users").document(uid).get()
    sv = ((s.to_dict() or {}).get("sight") or {}) if s.exists else {}
    if sv.get("placed") and isinstance(sv.get("level"), dict): levels["sight"] = {str(k): int(v) + 1 for k, v in sv["level"].items() if isinstance(v, (int, float))}
    hw = None                                                 # the newest planner, line by line, with the minutes practiced on each since it was sent
    ps = sorted((d for d in x["db"].collection("planners").where("email", "==", email).stream() if not whose or same_name(d.get("student")) == same_name(whose)), key=lambda d: (d.get("date") or "", d.id), reverse=True)
    weeks = []                                                # the last planners, newest first: how each week went
    for k, p in enumerate(ps[:12]):
        ds, secs = played(out, p.get("date"), ps[k - 1].get("date") or "9999" if k else "9999"); rows = planner_lines(p, out)
        for i, c in choices(x, p.id).items() if not k else ():
            if i.isdigit() and int(i) < len(rows): rows[int(i)]["choice"] = c
        weeks.append({"id": p.id, "date": p.get("date"), "title": p.get("title"), "seen": bool(p.get("seen")), "items": rows, "days": ds, "secs": secs})
    if weeks: hw = weeks[0]
    return dict(ok=True, account=True, homework=hw, weeks=weeks, daily=daily, days=out, books=books, levels=levels, confirmed=bool(getattr(who, "email_verified", False)), joined=joined(who))


@app.route("/usage", methods=["POST"])
def usage_route():
    if not teacher(request.form.get("code")): return jsonify(ok=False, error="Only the teacher code can do that."), 403
    email = (request.form.get("email") or "").strip().lower()
    if not EMAIL_RE.match(email): return jsonify(ok=False, error="That doesn't look like the student's email address."), 400
    try: n = max(1, min(90, int(request.form.get("days") or 14)))
    except ValueError: n = 14
    return jsonify(student_report(email, n))


# ---- the Students page (23 Dec 2026): the teacher, signed in on My account with a confirmed address, sees every student's week. Who may is decided
# here from the sign-in token, never by the page. The list holds fingerprints of the addresses; AAM_TEACHERS (comma-separated) replaces it.
TEACHERS = set(h for h in re.split(r"[,\s]+", os.environ.get("AAM_TEACHERS", "bf7a270fcc9fe14636941e0c44798d70a2f3e6b56e0d98cfdfe8ab916ef973fa").lower()) if h)


def studio():
    """The signed-in teacher -> None, or the refusal to send back."""
    tok = str(request.form.get("token") or "").strip()
    if not tok or len(tok) > 4000: return no("Sign in first.", 401)
    try: info = fbx()["auth"].verify_id_token(tok)
    except Exception: return no("Sign in again, then try once more.", 401)
    email = str(info.get("email") or "").strip().lower()
    if not info.get("email_verified") or hashlib.sha256(email.encode()).hexdigest() not in TEACHERS: return no("This page is for the teacher.", 403)
    return None


@app.route("/studio", methods=["POST", "OPTIONS"])
def studio_route():
    """Without a student: every student with a planner, one line each, then every account that has none yet ("new"), newest first (24 Dec 2026, Alex:
    "i dont see briana"). With student=<email> (and name): that student's last planners, line by line."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    bad = studio()
    if bad: return bad
    x, one = fbx(), (request.form.get("student") or "").strip().lower()
    if one:
        if not EMAIL_RE.match(one): return no("That doesn't look like a student's address.")
        return cors(jsonify(student_report(one, 90, (request.form.get("name") or "")[:80])))
    mine = {}
    for d in x["db"].collection("planners").stream():
        e = d.get("email"); k = (e, same_name(d.get("student")))      # two students on one parent's address are two rows
        if e and (k not in mine or (d.get("date") or "", d.id) > (mine[k].get("date") or "", mine[k].id)): mine[k] = d
    out = []
    for (e, _), p in mine.items():
        try: who = x["auth"].get_user_by_email(e)
        except Exception: who = None
        days = practice_days(x, who.uid, 28) if who else []; rows = planner_lines(p, days); ds, secs = played(days, p.get("date")); on = [d["day"] for d in days if sum(d[k] for k in PLAYED) >= 60]
        out.append({"email": e, "name": p.get("student") or "Student", "date": p.get("date"), "title": p.get("title"), "seen": bool(p.get("seen")), "account": bool(who), "confirmed": bool(getattr(who, "email_verified", False)),
                    "done": sum(1 for i in rows if i["done"]), "items": len(rows), "days": ds, "secs": secs, "last": on[0] if on else None, "ask": sum(1 for i in rows if i["hint"] == "ask"),
                    "untouched": sum(1 for i in rows if not i["done"] and i["secs"] < 60 and i["to"] not in (None, "none")), "chosen": len(choices(x, p.id)),
                    "tests": sum(len(i["tests"]) for i in rows), "average": round(sum(t["score"] for i in rows for t in i["tests"]) / max(1, sum(len(i["tests"]) for i in rows)))})
    out.sort(key=lambda r: (r["date"] or "", r["name"]), reverse=True)
    have, fresh = {e for e, _ in mine}, []
    for u in x["auth"].list_users().iterate_all():
        e = str(u.email or "").strip().lower()
        if e and e not in have and not u.disabled and hashlib.sha256(e.encode()).hexdigest() not in TEACHERS: fresh.append((joined(u) or "", e, u))
    fresh.sort(key=lambda t: t[:2], reverse=True)
    for day, e, u in fresh[:60]:                              # the newest 60: each one costs a look at its last 28 days
        days = practice_days(x, u.uid, 28); ds, secs = played(days, ""); on = [d["day"] for d in days if sum(d[k] for k in PLAYED) >= 60]; name = re.sub(r"\s+", " ", str(u.display_name or "")).strip()[:40]
        out.append({"email": e, "name": e.split("@")[0] if name in ("", "there") else name, "new": True, "date": None, "joined": day or None, "account": True, "confirmed": bool(u.email_verified), "seen": False,
                    "done": 0, "items": 0, "days": ds, "secs": secs, "last": on[0] if on else None, "ask": 0, "untouched": 0, "chosen": 0})
    return cors(jsonify(ok=True, students=out, accounts=len(fresh)))


@app.route("/studio-choice", methods=["POST", "OPTIONS"])
def studio_choice_route():
    """Keep, drop or a new goal for one line of the newest planner; do="" takes the choice back. The planner tool reads them for the next planner."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    bad = studio()
    if bad: return bad
    x, pid, do = fbx(), (request.form.get("id") or "").strip(), (request.form.get("do") or "").strip()
    if not re.match(r"^[0-9a-z-]{8,40}$", pid) or do not in ("keep", "drop", "goal", ""): return no("Not understood.")
    d = x["db"].collection("planners").document(pid).get()
    if not d.exists: return no("That planner is gone.", 404)
    try:
        k = int(request.form.get("line")); it = (d.get("items") or [])[k] if k >= 0 else None; bpm = int(request.form.get("bpm") or 0)
    except (ValueError, TypeError, IndexError): return no("That line isn't in the planner.")
    if it is None: return no("That line isn't in the planner.")
    if do == "goal" and not (40 <= bpm <= 240 and isinstance(it.get("go"), dict) and it["go"].get("to") == "tune"): return no("A goal is 40 to 240, for a tune.")
    got = choices(x, pid); got.pop(str(k), None)
    if do: got[str(k)] = {"do": "goal", "bpm": bpm} if do == "goal" else {"do": do}
    x["db"].collection("choices").document(pid).set({"lines": got})
    return cors(jsonify(ok=True, lines=got))


# ---- Lessons (30 Dec 2026, Alex: "get that calendar released and load it up with the time we have so far ... they cant make changes or do make-ups but we can atleast get
# that up and go ready"). View only. The times come from the studio calendar's own private feed (an .ics address), so a change made there shows here by itself. The
# address is like a key: it is set in Cloud Run as AAM_LESSON_FEED, never in the repository, and never sent to a browser. A student gets only the lessons with their own
# name, and the name comes from the planners the teacher sent to their confirmed address, never from what somebody typed when signing up.
LES_FEED = re.sub(r"^webcal://", "https://", os.environ.get("AAM_LESSON_FEED", "").strip())
LES_KEEP, LES_BACK, LES_AHEAD = 600, 60, 120                  # seconds one reading of the feed is used; days back and ahead
_les = {"at": 0.0, "rows": None}


def les_parse(raw, today=None):
    """The feed -> [{"id", "date", "t", "len", "text"}] in Pacific time, repeats written out, cancelled and all-day entries left out."""
    import icalendar, recurring_ical_events, zoneinfo
    pt = zoneinfo.ZoneInfo("America/Los_Angeles"); today = today or datetime.datetime.now(pt).date(); out = []
    cal = icalendar.Calendar.from_ical(raw)
    for e in recurring_ical_events.of(cal, skip_bad_series=True).between(today - datetime.timedelta(days=LES_BACK), today + datetime.timedelta(days=LES_AHEAD)):
        a = e.get("DTSTART"); a = a.dt if a else None
        if not isinstance(a, datetime.datetime) or str(e.get("STATUS") or "").upper() == "CANCELLED": continue
        b = e.get("DTEND"); d = e.get("DURATION"); b = b.dt if b else a + d.dt if d else a + datetime.timedelta(minutes=30)
        if a.tzinfo is None: a, b = a.replace(tzinfo=pt), b.replace(tzinfo=pt) if b.tzinfo is None else b
        mins = round((b - a).total_seconds() / 60); a = a.astimezone(pt)
        if not 5 <= mins <= 300: continue
        who = e.get("ATTENDEE") or []; who = who if isinstance(who, list) else [who]
        text = " \n ".join([str(e.get("SUMMARY") or ""), str(e.get("DESCRIPTION") or "")] + [str(getattr(w, "params", {}).get("CN", "")) for w in who])[:2000]
        out.append({"id": hashlib.sha256(("%s|%s|%s" % (e.get("UID"), a.isoformat(), mins)).encode()).hexdigest()[:12], "date": a.date().isoformat(), "t": a.strftime("%H:%M"), "len": mins, "text": text})
    out.sort(key=lambda r: (r["date"], r["t"], r["id"])); return out


def les_rows():
    """The studio's lessons, read again after ten minutes. When the feed can't be reached, the last reading is good for a day."""
    if _les["rows"] is not None and time.time() - _les["at"] < LES_KEEP: return _les["rows"], _les["at"]
    try:
        if not LES_FEED.startswith("https://"): raise ValueError("not an https address")
        with urllib.request.urlopen(urllib.request.Request(LES_FEED, headers={"User-Agent": "aam-lessons"}), timeout=25) as r: raw = r.read(8_000_001)
        if len(raw) > 8_000_000: raise ValueError("too large")
        _les.update(rows=les_parse(raw), at=time.time())
    except Exception as e:
        print("lesson feed failed (%s)" % type(e).__name__, flush=True)      # never the address
        if _les["rows"] is None or time.time() - _les["at"] > 86400: raise
    return _les["rows"], _les["at"]


def les_names(x):
    """Every student the teacher has sent a planner to -> {(address, "maya", "l"): "Maya"}; the initial is "" when the planner had none."""
    out = {}
    for d in x["db"].collection("planners").stream():
        w = str(d.get("student") or "").split(); e = str(d.get("email") or "").strip().lower()
        if w and e: out[(e, w[0].lower(), w[1][0].lower() if len(w) > 1 else "")] = w[0]
    return {k: v for k, v in out.items() if k[2] or not any(o[:2] == k[:2] and o[2] for o in out)}


def les_whose(text, first, ini, others):
    """Is this lesson this student's? "Maya Lopez" or "Lopez, Maya" for Maya L.; without an initial, only when no other student has the first name."""
    f = re.escape(first)
    if ini:                                                   # two students with the same first name and initial can't be told apart: neither is shown the other's times
        full = lambda t: {m.lower() for m in re.findall(r"\b%s\s+(%s\w*)" % (f, re.escape(ini)), t, re.I) + re.findall(r"\b(%s\w*)\s*,\s*%s\b" % (re.escape(ini), f), t, re.I)}
        return bool(full(text)) and len({n for t in others for n in full(t) if len(n) > 1}) <= 1
    after = {m.lower() for t in others for m in re.findall(r"\b%s\s+([^\W\d_]+)" % f, t, re.I)}
    return len(after) <= 1 and bool(re.search(r"\b%s\b" % f, text, re.I))


@app.route("/lessons", methods=["POST", "OPTIONS"])
def lessons_route():
    """The signed-in student's own lessons; the teacher gets everybody's, with first names. on=False: no calendar is connected."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    tok = str(request.form.get("token") or "").strip()
    if not tok or len(tok) > 4000: return no("Sign in first.", 401)
    x = fbx()
    try: info = x["auth"].verify_id_token(tok)
    except Exception: return no("Sign in again, then try once more.", 401)
    email = str(info.get("email") or "").strip().lower()
    if not email or not info.get("email_verified"): return no("Confirm your email address first.", 403)
    if not LES_FEED: return cors(jsonify(ok=True, on=False, lessons=[]))
    try: rows, at = les_rows()
    except Exception: return no("The lesson calendar couldn't be read. Try again later.", 503)
    names, texts = les_names(x), [r["text"] for r in rows]; teacher = hashlib.sha256(email.encode()).hexdigest() in TEACHERS; out, lost = [], 0
    for r in rows:
        mine = sorted({v for (e, f, i), v in names.items() if (teacher or e == email) and les_whose(r["text"], f, i, texts)}); o = {k: r[k] for k in ("id", "date", "t", "len")}
        if mine: out.append(dict(o, who=" and ".join(mine)) if teacher else o)
        elif teacher:                                         # a student with no planner yet: the first words of the entry's title; an open slot has nobody's name
            m = re.search(r"\b([A-Z][^\W\d_]+)\s+[A-Z][^\W\d_]+\b", re.sub(r"(?i)\b(online|private|group|make-?up|trial|free|music|in-person|lessons?|with|alex(ander)?\s+attard|saxophone|piano|flute|clarinet|class|event|open|slot|available|cancell?ed)\b", " ", r["text"].split("\n")[0]))
            if m: out.append(dict(o, who=m.group(1)))
            else: lost += 1
    return cors(jsonify(ok=True, on=True, lessons=out, read=int(at), **({"unnamed": lost} if teacher else {})))


# ---- Enrollment (25 Dec 2026, Alex: "lets build the infrastructure to have students accept that policy before they start class"). The teacher makes an
# invitation on My students (first name, weekly time, price); it gives a private link, alexattardmusic.com/welcome/#<key>, that he sends himself. The family
# sees what was agreed and the studio policies, fills in who they are and accepts. The policy text comes from here (policies.json), so the record says exactly
# which text they saw. Records live in Firestore enroll/<fingerprint of the key>; the rules refuse that collection to every browser.
ENROLL_DAYS = 30                                              # an invitation nobody used stops working after this
ENROLL_MAIL = os.environ.get("AAM_ENROLL_MAIL", "") == "1"    # the family's own copy by email: off until Alex switches it on
try:
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "policies.json"), encoding="utf-8") as _f: POLICIES = json.load(_f)
    POLICY_SHA = hashlib.sha256(json.dumps(POLICIES["sections"], ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()
except Exception: POLICIES, POLICY_SHA = None, None


def tidy(v, n): return re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f<>]", " ", str(v or ""))).strip()[:n]


def when(v):
    """A stored moment as text (UTC), whatever Firestore hands back."""
    return v.isoformat() if hasattr(v, "isoformat") else (str(v) if v else None)


def enroll_ref(key):
    key = str(key or "").strip()
    return fbx()["db"].collection("enroll").document(hashlib.sha256(("aam-enroll:" + key).encode()).hexdigest()[:40]) if re.match(r"^[A-Za-z0-9_-]{32}$", key) else None


def enroll_old(d): return not d.get("accept") and time.time() - float(d.get("made") or 0) > ENROLL_DAYS * 86400


def enroll_plan():
    """The lesson time and price in the request -> a dict, or ValueError with words for the page."""
    f = request.form; first = tidy(f.get("first"), 40)
    if not first: raise ValueError("Type the student's first name.")
    try: day, ln, every, price = int(f.get("day")), int(f.get("len")), int(f.get("every") or 1), round(float(f.get("price")), 2)
    except (TypeError, ValueError): raise ValueError("Pick the day, the length and the price.")
    if not (0 <= day <= 6 and ln in (30, 45, 60) and every in (1, 2) and 0 <= price <= 500): raise ValueError("Pick the day, the length and the price.")
    if not re.match(r"^([01]\d|2[0-3]):[0-5]\d$", f.get("time") or ""): raise ValueError("Pick a start time.")
    try: start = datetime.date.fromisoformat(f.get("start") or "")
    except ValueError: raise ValueError("Pick the first lesson's date.")
    if (start.weekday() + 1) % 7 != day: raise ValueError("The first lesson's date is not on that day of the week.")
    return {"first": first, "day": day, "time": f.get("time"), "len": ln, "every": every, "price": price, "start": start.isoformat()}


@app.route("/enroll-new", methods=["POST", "OPTIONS"])
def enroll_new_route():
    """The teacher's: a new invitation, or with id=<one not accepted yet> a fresh link for it (the old link stops)."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    bad = studio()
    if bad: return bad
    if not POLICIES: return no("The studio policies are missing on the server.", 503)
    col, old = fbx()["db"].collection("enroll"), None
    if request.form.get("id"):
        old = col.document(tidy(request.form.get("id"), 40)); d = old.get()
        if not d.exists: return no("That invitation is gone.", 404)
        if d.get("accept"): return no("They have already accepted.")
        plan = {k: d.get(k) for k in ("first", "day", "time", "len", "every", "price", "start")}
    else:
        try: plan = enroll_plan()
        except ValueError as e: return no(str(e))
    key = secrets.token_urlsafe(24); ref = enroll_ref(key)
    ref.set(dict(plan, made=time.time(), opened=False, family=None, accept=None))
    if old: old.delete()
    return cors(jsonify(ok=True, id=ref.id, key=key, days=ENROLL_DAYS))


@app.route("/enroll-list", methods=["POST", "OPTIONS"])
def enroll_list_route():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    bad = studio()
    if bad: return bad
    out = []
    for d in fbx()["db"].collection("enroll").stream():
        a, f = d.get("accept") or None, d.get("family") or {}
        row = {k: d.get(k) for k in ("first", "day", "time", "len", "every", "price", "start", "made")}
        row.update(id=d.id, state="accepted" if a else "old" if enroll_old(d) else "opened" if d.get("opened") else "waiting", family=f if a else None)
        if a: row.update(at=when(a.get("at")), sign=a.get("sign"), version=a.get("version"), current=a.get("sha") == POLICY_SHA)
        out.append(row)
    out.sort(key=lambda r: (r["state"] == "accepted", -(r["made"] or 0)))
    return cors(jsonify(ok=True, list=out, version=(POLICIES or {}).get("version")))


@app.route("/enroll-delete", methods=["POST", "OPTIONS"])
def enroll_delete_route():
    """Takes back an invitation. An accepted agreement is a record and stays."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    bad = studio()
    if bad: return bad
    ref = fbx()["db"].collection("enroll").document(tidy(request.form.get("id"), 40) or "x"); d = ref.get()
    if not d.exists: return no("That invitation is gone.", 404)
    if d.get("accept"): return no("They have accepted the policies. That record stays.")
    ref.delete(); return cors(jsonify(ok=True))


def enroll_find():
    """The invitation behind the family's link -> (reference, record), or (None, the refusal)."""
    if over("enroll", 60): return None, no("Too many tries. Wait a while, then open the link again.", 429)
    ref = enroll_ref(request.form.get("key")); d = ref.get() if ref else None
    if not d or not d.exists or enroll_old(d): return None, no("This link doesn't work any more. Ask Alex for a new one.", 404)
    return ref, d


@app.route("/enroll-open", methods=["POST", "OPTIONS"])
def enroll_open_route():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    ref, d = enroll_find()
    if ref is None: return d
    if not POLICIES: return no("The studio policies couldn't be loaded. Try again later.", 503)
    if not d.get("opened"): ref.update({"opened": True})
    a = d.get("accept") or None                               # an accepted link shows that it is done, never the family's details
    return cors(jsonify(ok=True, plan={k: d.get(k) for k in ("first", "day", "time", "len", "every", "price", "start")}, policies=POLICIES, accepted=when(a.get("at")) if a else None))


def enroll_mail(plan, fam, sign):
    """The family's copy: what they agreed to, word for word."""
    esc = lambda t: str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")
    hello = "Hi %s," % (fam["first"] if fam["adult"] else fam["pfirst"]); line = "You accepted the Alex Attard Music studio policies. This is your copy (version %s, accepted by %s)." % (POLICIES["version"], sign)
    text = "\n\n".join([hello, line] + ["%s\n%s" % (s["h"], "\n".join(s["p"])) for s in POLICIES["sections"]] + ["Alex Attard\nhttps://alexattardmusic.com"])
    html = "<div style=\"font:16px/1.55 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#15181D;max-width:600px\"><p>%s</p><p>%s</p>%s<p>Alex Attard<br><a href=\"https://alexattardmusic.com\">alexattardmusic.com</a></p></div>" % (
        esc(hello), esc(line), "".join("<h3 style=\"margin:20px 0 4px;font-size:17px\">%s</h3>%s" % (esc(s["h"]), "".join("<p style=\"margin:0 0 6px\">%s</p>" % esc(p) for p in s["p"])) for s in POLICIES["sections"]))
    return mail(ACCT_FROM, fam["email"], "Your copy of the studio policies", text, html)


@app.route("/enroll-accept", methods=["POST", "OPTIONS"])
def enroll_accept_route():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    ref, d = enroll_find()
    if ref is None: return d
    if d.get("accept"): return cors(jsonify(ok=True, already=True))
    f = request.form; adult = f.get("adult") == "1"
    fam = {"adult": adult, "first": tidy(f.get("first"), 40), "last": tidy(f.get("last"), 60), "pfirst": "" if adult else tidy(f.get("pfirst"), 40), "plast": "" if adult else tidy(f.get("plast"), 60),
           "email": str(f.get("email") or "").strip().lower()[:254], "phone": re.sub(r"[^\d+() .-]", "", str(f.get("phone") or "")).strip()[:30]}
    if not fam["first"] or not fam["last"]: return no("Type the student's first and last name.")
    if not adult and not (fam["pfirst"] and fam["plast"]): return no("Type the parent or guardian's first and last name.")
    if not EMAIL_RE.match(fam["email"]): return no("That email address doesn't look right.")
    if len(re.sub(r"\D", "", fam["phone"])) < 7: return no("That phone number looks too short.")
    if f.get("agree") != "1": return no("Tick the box to say you have read and agree to the studio policies.")
    if not POLICIES or f.get("version") != POLICIES["version"]: return no("The policies were just updated. Reload this page, read them again, then accept.", 409)
    sign = tidy(f.get("sign"), 110); flat = lambda t: re.sub(r"[^\w]", "", t, flags=re.UNICODE).casefold(); name = (fam["first"] + fam["last"]) if adult else (fam["pfirst"] + fam["plast"])
    if flat(sign) != flat(name): return no("Sign with your full name, the same as you typed above.")
    ref.update({"family": fam, "accept": {"version": POLICIES["version"], "sha": POLICY_SHA, "sign": sign, "at": fbx()["fs"].SERVER_TIMESTAMP}})
    mailed = False
    if ENROLL_MAIL and MS_KEY:
        try: mailed = bool(enroll_mail(d, fam, sign))
        except Exception as e: print("enroll mail failed (%s)" % type(e).__name__, flush=True)
    return cors(jsonify(ok=True, mailed=mailed))



@app.route("/pass", methods=["POST", "OPTIONS"])
def ask_pass():
    """An email address in, a link mailed to it. The answer never says whether the address was new."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    if os.environ.get("AAM_EMAIL_PASS") != "1": return no("Scanning comes with the free account now. Make one at alexattardmusic.com/account.", 410)      # 23 Dec 2026: no page asks for this link any more, so nobody can have it mailed to a stranger
    if not MS_KEY: return no("Free scanning is not switched on yet.", 503)
    email = str(request.form.get("email") or "").strip().lower()
    if len(email) > 120 or not EMAIL_RE.match(email): return no("That does not look like an email address. Check it and try again.")
    hour, day = int(time.time() // 3600), time.strftime("%Y-%m-%d", time.gmtime())
    who = caller()
    ke, ki, kd = (hour, "e:" + hashlib.sha256(email.encode()).hexdigest()), (hour, "i:" + who), ("d", day)
    kw = ("d", day, ke[1])                                    # this address, today
    with _lock:
        for k in [k for k in _asked if k[0] not in (hour, "d") or (k[0] == "d" and k[1] != day)]: del _asked[k]
        if _asked.get(ke, 0) >= 3 or _asked.get(ki, 0) >= 8 or _asked.get(kw, 0) >= 5: return no("A link was just sent. Check your inbox and spam folder; you can ask again in an hour.", 429)
        if _asked.get(kd, 0) >= MAILS_PER_DAY: return no("Free scanning is full for today. Try again tomorrow.", 429)
        _asked[ke] = _asked.get(ke, 0) + 1; _asked[ki] = _asked.get(ki, 0) + 1; _asked[kd] = _asked.get(kd, 0) + 1; _asked[kw] = _asked.get(kw, 0) + 1
    link = PASS_LINK + "?pass=" + make_pass(email) + ("&player=test" if request.form.get("test") == "1" else "")
    if not send_pass(email, link):
        with _lock: _asked[kd] = max(0, _asked.get(kd, 1) - 1)
        return no("The email could not be sent just now. Try again in a few minutes.", 502)
    print("pass mailed (%d today)" % _asked.get(kd, 0), flush=True)      # a count only: never the address
    return cors(jsonify(ok=True))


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
LINE_SIZES = ((1.0, 2.0, 80, 0), (1.0, 2.0, 80, 2))      # space above and below the staff (in staff heights), the staff's height in pixels, and how much the cut is sharpened (0: not). A second size (1.6, 1.6, 108) was tried on Fly Me and never won
# The sharpened copy (14 Dec 2026): on a soft phone photo (3000 px, slightly blurred, saved at JPEG 60) the two strokes of the double bar after
# bar 16 ran together and no reading saw it; the same cut sharpened (unsharp mask, 2 px) showed it, and on the clean page it changed nothing.


TUP_NORMAL = {"3": 2, "5": 4, "6": 4, "7": 4, "9": 8}      # a group of n notes in the time of this many


def _tokens(bar):
    """'C4/h. 3:E4/e 5:F4/s r/q' -> [(start, length, is_rest, pitch)] in quarter notes."""
    L = {"w": 4, "h": 2, "q": 1, "e": .5, "s": .25, "t": .125}; out, at = [], 0.0
    for tk in bar.split():
        tu = re.match(r"^(\d):", tk); k = 1.0
        if tu:
            if tu.group(1) not in TUP_NORMAL: return None
            k = TUP_NORMAL[tu.group(1)] / int(tu.group(1)); tk = tk[2:]
        m = re.match(r"^([^/+]+)/([whqest])(\.{0,2})(?:\+\S*)?$", tk)      # "C4/q+E4/q": notes sounding together count as one
        if not m: return None
        d = L[m.group(2)] * (1.5 if m.group(3) == "." else 1.75 if m.group(3) == ".." else 1) * k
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


# ---- Sharps, flats and naturals one reading saw and the kept one did not (15 Dec 2026, Alex's Donna Lee page: "some accidental issues here
# and there"). homr misses many signs on a small handwritten page, and each reading misses different ones: the reading kept for a line (by
# rhythm and rests, see _line_score) lacked flats, sharps and naturals that another reading of the same line had, bar after bar.
# On that page, where one reading had a sign on a note and another had the key's own note, the sign was right in 7 of the 8 places the print
# could be checked; homr drops signs far more often than it invents them. The one wrong: a courtesy natural at the start of a bar (after
# the bar before ended on that note sharpened) that one reading of three took for a sharp, against two that read none. So after a line's reading is
# chosen, its notes are lined up with the other readings of the same line, bar by bar, by their letters (only runs of two or more notes in a
# row that agree count); where the kept note has the key's own note (no sign) and another reading has a sign on it, the sign is taken when
# at least as many readings saw it as read the key's note (the kept one counts), and it goes on to the same note later in the bar as a
# printed sign does, until a sign of its own or the reading that saw it reads that note otherwise. Readings with different signs on one note
# (E sharp and E flat) leave it as read. A bar where lined-up readings differ in any sign is marked aam-pitch="1": the AI's bar repair
# (ai_repair) is asked to write it out from the picture, and the player takes at most two pitches a whole step or less from that (fixFromPrint).
def _pitched(m):
    """A measure's notes that carry a pitch, the first of each chord only, no grace notes: [(element, step, octave, alter)]."""
    out = []
    for n in m.findall("note"):
        if n.find("chord") is not None or n.find("grace") is not None or n.find("rest") is not None: continue
        p = n.find("pitch")
        if p is None: continue
        st = (p.findtext("step") or "").strip(); oc = (p.findtext("octave") or "").strip()
        if st not in "CDEFGAB" or not st or not oc.lstrip("-").isdigit(): continue
        try: a = int(float(p.findtext("alter") or 0))
        except Exception: a = 0
        out.append((n, st, int(oc), a))
    return out


def _set_alter(n, a):
    import xml.etree.ElementTree as ET
    p = n.find("pitch"); al = p.find("alter")
    if a == 0:
        if al is not None: p.remove(al)
        return
    if al is None:
        al = ET.Element("alter"); kids = list(p); p.insert(1 if kids and kids[0].tag == "step" else 0, al)
    al.text = str(a)


def merge_signs(chosen, others, fifths):
    """chosen: the kept reading's measures of one line (changed in place); others: the other readings' measures of the same line (same bar
    count). Returns (signs taken, bars marked)."""
    import difflib
    taken, marked = 0, 0
    for j, m in enumerate(chosen):
        for k in m.findall("attributes/key"):      # a key change the kept reading has (the page's own) holds from its bar on
            try: fifths = int((k.findtext("fifths") or "").strip())
            except Exception: pass
        mine = _pitched(m)
        if not mine: continue
        pairs, bar_hit = [], False
        for o in others:
            if j >= len(o): continue
            theirs = _pitched(o[j])
            sm = difflib.SequenceMatcher(None, [(x[1], x[2]) for x in mine], [(y[1], y[2]) for y in theirs], autojunk=False)
            pair = {}
            for blk in sm.get_matching_blocks():
                if blk.size < 2: continue
                for t in range(blk.size): pair[blk.a + t] = theirs[blk.b + t][3]
            if any(pair[i] != mine[i][3] for i in pair): bar_hit = True
            pairs.append(pair)
        if bar_hit: m.set("aam-pitch", "1"); marked += 1
        done = set()
        for i, (n, st, oc, a) in enumerate(mine):
            kd = _keyalt(st, fifths)
            if i in done or a != kd: continue
            # the kept reading's own earlier note of this name and octave had a sign: its key's note here is a printed natural it saw, which a
            # reading that missed it carries on as the sign (critic 15 Dec 2026: C5 C#5 D5 C5 in C, the natural undone by two readings)
            if next((x[3] for x in reversed(mine[:i]) if (x[1], x[2]) == (st, oc)), kd) != kd: continue
            got = {p[i] for p in pairs if i in p and p[i] != kd}
            if len(got) != 1: continue      # no reading saw a sign here, or two saw different ones: left as read
            s_ = got.pop(); src = [p for p in pairs if p.get(i) == s_]
            if len(src) < 1 + sum(1 for p in pairs if p.get(i) == kd): continue      # more readings saw the key's note than the sign: a natural read as a sharp
            _set_alter(n, s_); n.attrib.pop("aam-key", None); taken += 1; done.add(i)
            for k in range(i + 1, len(mine)):      # the sign holds for the same note to the end of the bar ...
                n2, st2, oc2, a2 = mine[k]
                if (st2, oc2) != (st, oc): continue
                if a2 != kd or any(k in p and p[k] != s_ for p in src): break      # ... until a sign of its own, or the reading that saw it reads it otherwise
                if a2 != s_: _set_alter(n2, s_); n2.attrib.pop("aam-key", None); taken += 1
                done.add(k)
    return taken, marked


def drop_line_keys(measures, fifths, page=None):
    """A key change in the middle of a cut-out line that the page reading does not have: homr's reading of a sign (Donna Lee: a natural sign
    in a bar came back as a change to C major for the rest of the line, and the player drew a new key signature there). The notes keep
    the pitches homr wrote. Returns how many were dropped."""
    n = 0
    real = set()      # key changes the page reading has on this line itself: a real change of key, kept (critic 15 Dec 2026)
    for m in (page or [])[1:]:
        for k in m.findall("attributes/key"):
            try: real.add(int((k.findtext("fifths") or "").strip()))
            except Exception: pass
    for m in measures[1:]:
        for at in m.findall("attributes"):
            k = at.find("key")
            if k is None: continue
            try: f = int((k.findtext("fifths") or "").strip())
            except Exception: continue
            if f != fifths and f not in real: at.remove(k); n += 1
    return n


def read_boxes(path):
    """homr's --write-staff-positions file -> [(cx, cy, w, h)] (fractions of homr's own cut of the page, see page_frame), top to bottom."""
    try:
        bx = [tuple(float(v) for v in ln.split()[1:5]) for ln in open(path) if len(ln.split()) >= 5]
        return sorted(bx, key=lambda b: b[1])
    except Exception:
        return []


# ---- Phone photos (14 Dec 2026). Tested on six phone-like versions of the Fly Me page (turned 2 and 4 degrees, photographed at a slant on a
# table, a shadow over a third, 3000 px blurred, 1100 px). Two things made the line-by-line reading miss on them:
#  1. homr first cuts the photo down to the paper (homr.autocrop) and gives the staff positions as fractions of THAT cut, not of the photo.
#     With a table round the page every line was cut from the wrong place (line 2's cut held the bottom of line 1 and the top of line 2).
#  2. On a turned page homr's box round a staff is as tall as the staff plus its slope (4 degrees: 76 px for a 28 px staff), so the cut held
#     two staves at a third of the size, homr read 8 bars where the page had 4, and every line was thrown out.
# Now the cut follows homr's own cut of the page (with the table painted out the way homr paints it), each staff is turned level by its own
# slope before it is cut, and its height is the box's height less the slope. A level staff on a clean page is cut exactly as before.

def page_frame(page_path, src):
    """(photo as an RGB array, cut to the part homr read and with what is beside the paper painted paper-coloured). Never raises."""
    import numpy as np
    a = np.asarray(src.convert("RGB"))
    try:
        import cv2
        from homr.autocrop import autocrop_with_offset
        pg = cv2.imread(page_path)
        cut, (x, y) = autocrop_with_offset(pg)
        if (x, y) == (0, 0) and cut.shape == pg.shape: return a
        k = src.width / pg.shape[1]; ch, cw = cut.shape[:2]
        x0, y0 = round(x * k), round(y * k); x1, y1 = min(src.width, round((x + cw) * k)), min(src.height, round((y + ch) * k))
        out = a[y0:y1, x0:x1].copy()
        painted = np.any(cut != pg[y:y + ch, x:x + cw], axis=2).astype(np.uint8)      # what homr painted over beside the paper
        if painted.any():
            m = cv2.resize(painted, (out.shape[1], out.shape[0]), interpolation=cv2.INTER_NEAREST) > 0
            ys, xs = np.nonzero(painted); col = cut[ys[0], xs[0]][::-1]       # homr's paper colour (BGR -> RGB)
            out[m] = col
        return out
    except Exception as e:
        print("page frame: %s" % str(e)[:80], flush=True)
        return a


def staff_tilt(gray):
    """The slope of the staff lines in a grey picture of one staff, in degrees (cv2's sense: turning by it makes them level)."""
    import cv2, numpy as np
    k = min(1.0, 900 / max(gray.shape[1], 1))
    g = cv2.resize(gray, None, fx=k, fy=k, interpolation=cv2.INTER_AREA) if k < 1 else gray
    b = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 15, 10)
    b = cv2.morphologyEx(b, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1)))      # long level runs: the staff lines
    h, w = b.shape
    pad = int(w * .12) + 2; b = cv2.copyMakeBorder(b, pad, pad, 0, 0, cv2.BORDER_CONSTANT, value=0)
    c = (w / 2, b.shape[0] / 2)

    def score(t):
        r = cv2.warpAffine(b, cv2.getRotationMatrix2D(c, t, 1), (w, b.shape[0]), flags=cv2.INTER_NEAREST)
        p = r.sum(1, dtype=np.float64); return float((p * p).sum())
    best = max(np.arange(-7, 7.01, .5), key=score)
    return float(max(np.arange(best - .5, best + .51, .05), key=score))


def cut_line(page, box, up, dn, target, sharpen=0):
    """One staff line as a PIL picture: turned level by its own slope, `up`/`dn` staff heights above/below, the staff `target` px tall."""
    import cv2, numpy as np
    H, W = page.shape[:2]; cx, cy, bw, bh = box[0] * W, box[1] * H, box[2] * W, box[3] * H
    tilt = 0.0
    try:
        y0, y1 = int(max(0, cy - bh * .75)), int(min(H, cy + bh * .75)); x0, x1 = int(max(0, cx - bw / 2)), int(min(W, cx + bw / 2))
        if y1 - y0 > 4 and x1 - x0 > 20: tilt = staff_tilt(cv2.cvtColor(np.ascontiguousarray(page[y0:y1, x0:x1]), cv2.COLOR_RGB2GRAY))
    except Exception:
        tilt = 0.0
    if abs(tilt) < .2:      # level: the cut used since the start (full width, box height = staff height)
        sh = bh; top, bot = max(0, int(cy - sh / 2 - up * sh)), min(H, int(cy + sh / 2 + dn * sh))
        c = page[top:bot]
    else:
        sh = max(bh - bw * abs(np.tan(np.radians(tilt))), bh * .2)      # the box's height less what the slope added
        top, bot = int(cy - sh / 2 - up * sh), int(cy + sh / 2 + dn * sh)
        half = bw / 2 / np.cos(np.radians(tilt)) + 1.5 * sh
        M = cv2.getRotationMatrix2D((cx, cy), tilt, 1)      # turned about the staff's middle, so it stays at (cx, cy)
        M[0, 2] -= cx - half; M[1, 2] -= top
        c = cv2.warpAffine(page, M, (int(2 * half), bot - top), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255))
    f = target / max(sh, 1)
    im = Image.fromarray(np.ascontiguousarray(c)).resize((max(1, round(c.shape[1] * f)), max(1, round(c.shape[0] * f))), Image.BICUBIC)
    if sharpen:
        a = np.asarray(im).astype(np.float32); im = Image.fromarray(np.clip(a + (a - cv2.GaussianBlur(a, (0, 0), sharpen)), 0, 255).astype(np.uint8))
    return im, tilt


# ---- A line with no clef printed (31 Dec 2026, homr 1.0.0). Lead sheets often print the clef on line 1 only. homr then guesses one for the lines
# after it, sometimes names one clef and reads the notes in another, and carry_key cannot tell a line a fifth too low from a right one. So a
# line read in a clef the first line does not have is read once more with line 1's own clef, cut from the same photo, put in front of it.

def _staff_left(g, up_px, st):
    """The column where the staff starts in a grey picture of one line whose staff is `st` px tall from row `up_px`."""
    import cv2, numpy as np
    b = cv2.adaptiveThreshold(g[max(0, int(up_px - st * .15)):int(up_px + st * 1.15)], 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 25, 10)
    b = cv2.morphologyEx(b, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (max(7, int(st * .14)), 1)))      # short level runs: a clef or key breaks the lines up
    rows = np.zeros(b.shape[1], int)
    for x in range(b.shape[1]):      # how many separate lines this column crosses
        c = np.concatenate(([0], (b[:, x] > 0).astype(int))); rows[x] = int((np.diff(c) == 1).sum())
    n = max(4, int(st * .9)); ok = rows >= 3
    for x in range(len(ok) - n):
        if ok[x] and ok[x:x + n].mean() > .75: return x
    return None


def _rows(g, x, st):
    import numpy as np
    r = g[:, x:x + int(st * 6)].astype(np.float32).mean(1); return r - r.mean()


def stamp_clef(first, line, up_px, st):
    """The picture `line` with the clef of `first` in front of its staff, or None. Both are cut_line pictures of one size; first's staff starts at row up_px."""
    import cv2, numpy as np
    A, B = np.asarray(first.convert("RGB")), np.asarray(line.convert("RGB")); ga, gb = cv2.cvtColor(A, cv2.COLOR_RGB2GRAY), cv2.cvtColor(B, cv2.COLOR_RGB2GRAY)
    xa, xb = _staff_left(ga, up_px, st), _staff_left(gb, up_px, st)
    if xa is None or xb is None: return None
    w = int(st * .92); x0 = max(0, xa - 2); clef = A[:, x0:x0 + w]      # a treble clef and the space before it: under a staff's height wide
    ra, rb = _rows(ga, xa + int(st * 1.2), st), _rows(gb, xb, st); n = min(len(ra), len(rb)); lo, hi = max(0, int(up_px - st * .3)), min(n, int(up_px + st * 1.3)); best = (None, 0)
    for d in range(-int(st * .12), int(st * .12) + 1):      # the staves laid on each other to the pixel
        a0, a1 = max(lo, lo + d), min(hi, hi + d)
        if a0 - d < 0 or a1 > n or a1 - d > n: continue
        c = float((ra[a0 - d:a1 - d] * rb[a0:a1]).sum())
        if best[0] is None or c > best[0]: best = (c, d)
    d = best[1]; H = B.shape[0]; out = np.full((H, B.shape[1] - xb + w, 3), 255, np.uint8); out[:, w:] = B[:, xb:]
    y0, y1 = max(0, d), min(H, clef.shape[0] + d); out[y0:y1, :clef.shape[1]] = clef[y0 - d:y1 - d]
    return Image.fromarray(out)


def _steps(measures):
    return [[7 * int(n.findtext("pitch/octave")) + "CDEFGAB".index(n.findtext("pitch/step")) for n in m.findall("note") if n.find("pitch") is not None and n.find("chord") is None] for m in measures]


def same_height(a, b):
    """Whether two readings of one line put its notes at the same height: half or more of the notes of the bars with as many notes in both."""
    d = [x - y for p, q in zip(_steps(a), _steps(b)) if len(p) == len(q) for x, y in zip(p, q)]
    return bool(d) and sum(v == 0 for v in d) * 2 >= len(d)


# ---- A staff homr did not find (14 Dec 2026, Alex's Donna Lee page: homr found 7 of its 8 staves and missed line 5, the B section; the
# AI then labelled every line after it one line early, so from bar 17 on the chords sat over the wrong notes). Where the gap between two
# staves homr found is about twice the usual spacing (or there is room for a staff above the first or below the last), the photo is
# checked for five evenly spaced staff lines there; a staff that is there is cut out, read on its own, and its bars are put in its place.

def _staff_at(gray, y_lo, y_hi, x0, x1, bh):
    """The centre of a staff (five evenly spaced long dark lines) between rows y_lo and y_hi of a grey picture, or None."""
    import cv2, numpy as np
    y_lo, y_hi = max(0, int(y_lo)), min(gray.shape[0], int(y_hi)); x0, x1 = max(0, int(x0)), min(gray.shape[1], int(x1))
    if y_hi - y_lo < bh or x1 - x0 < 50: return None
    reg = gray[y_lo:y_hi, x0:x1]
    b = cv2.adaptiveThreshold(reg, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 15, 10)
    b = cv2.morphologyEx(b, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (max(9, (x1 - x0) // 40), 1)))
    prof = b.mean(axis=1) / 255.0; n = len(prof); best = None
    pk = lambda y: max(prof[max(0, y - 1):min(n, y + 2)]) if 0 <= y < n else 0.0      # a pixel either way
    for sp in np.arange(bh / 5.5, bh / 3.4, 0.25):      # homr's box is a little taller than the staff itself
        for c in range(int(2 * sp) + 1, n - int(2 * sp) - 1):
            sc = min(pk(int(round(c + (i - 2) * sp))) for i in range(5))      # all five lines must be there
            if sc > 0.3 and (best is None or sc > best[0]): best = (sc, c)
    return None if best is None else y_lo + best[1]


def _drop_lead_empty(cms):
    """(measures, right bar line or None): a cut-out line's reading without the empty first measure homr sometimes writes for the bar line,
    clef and key at the start of a line (15 Dec 2026, Alex's Donna Lee test2: the recovered line 5 came back as 5 measures, the first
    empty, and every flag after it on the page pointed a bar off). Only an EMPTY first measure (no note, no rest) of two or more goes; its
    print, attributes and a start repeat move to the next measure, and a double bar or end repeat it carries is handed back for the bar
    before the line (where it is printed). The caller decides whether the page reading's own lines start that way (then nothing is dropped)."""
    import xml.etree.ElementTree as ET, copy
    if len(cms) < 2 or not _empty_measure(cms[0]): return cms, None
    m0, m1 = cms[0], cms[1]
    have = {e.tag for a in m1.findall("attributes") for e in a}
    att = ET.Element("attributes")
    for a in m0.findall("attributes"):
        for e in a:
            if e.tag not in have and att.find(e.tag) is None: att.append(copy.deepcopy(e))
    pos = 0
    if m0.find("print") is not None and m1.find("print") is None: m1.insert(0, copy.deepcopy(m0.find("print"))); pos = 1
    elif m1.find("print") is not None: pos = 1
    if len(att): m1.insert(pos, att)
    right = None
    for bl in m0.findall("barline"):
        loc = bl.get("location") or "right"
        if loc == "left" and bl.find("repeat") is not None and m1.find("barline[@location='left']") is None:
            nb = copy.deepcopy(bl); i = len([e for e in m1 if e.tag in ("print", "attributes")]); m1.insert(i, nb)
        elif loc == "right" and (bl.find("repeat") is not None or (bl.findtext("bar-style") or "") in ("light-light", "light-heavy", "heavy-heavy")):
            if bl.find("repeat") is not None and bl.find("repeat").get("direction") == "forward":
                if m1.find("barline[@location='left']") is None: nb = copy.deepcopy(bl); nb.set("location", "left"); m1.insert(len([e for e in m1 if e.tag in ("print", "attributes")]), nb)
            else: right = copy.deepcopy(bl)
    return cms[1:], right


def recover_staves(xml, src, boxes, work, deadline):
    """(xml, boxes, note): staves homr missed, read on their own and put back in their place. Any failure returns what came in."""
    import xml.etree.ElementTree as ET, copy, cv2, numpy as np
    try:
        if len(boxes) < 2: return xml, boxes, ""
        page = page_frame(os.path.join(work, "page.png"), src); H, W = page.shape[:2]
        gray = cv2.cvtColor(np.ascontiguousarray(page), cv2.COLOR_RGB2GRAY)
        cys = [b[1] * H for b in boxes]; gaps = [b - a for a, b in zip(cys, cys[1:])]
        s = sorted(gaps)[len(gaps) // 2]; bh = sorted(b[3] for b in boxes)[len(boxes) // 2] * H
        cx = sorted(b[0] for b in boxes)[len(boxes) // 2]; bw = sorted(b[2] for b in boxes)[len(boxes) // 2]
        x0, x1 = (cx - bw / 2) * W, (cx + bw / 2) * W
        found = []      # (index in the full list, box)
        for i, g in enumerate(gaps):
            if g > 1.6 * s:
                for k in range(1, int(round(g / s))):
                    y = _staff_at(gray, cys[i] + k * s - s / 2, cys[i] + k * s + s / 2, x0, x1, bh)
                    if y is not None and min(abs(y - c) for c in cys) > 0.6 * s: found.append((i + 1, (cx, y / H, bw, bh / H)))
        for y_lo, y_hi, at in ((cys[0] - s - s / 2, cys[0] - s + s / 2, 0), (cys[-1] + s - s / 2, cys[-1] + s + s / 2, len(boxes))):
            y = _staff_at(gray, y_lo, y_hi, x0, x1, bh)
            if y is not None and min(abs(y - c) for c in cys) > 0.6 * s: found.append((at, (cx, y / H, bw, bh / H)))
        if not found: return xml, boxes, ""
        root = ET.fromstring(xml.encode("utf-8")); part = root.find("part"); ms = part.findall("measure")
        starts = [0] + [i for i, m in enumerate(ms) if i and m.find("print") is not None and m.find("print").get("new-system") == "yes"]
        if len(starts) != len(boxes): return xml, boxes, "staves: %d found, %d read, none added" % (len(boxes), len(starts))
        rw = os.path.join(work, "missing"); os.makedirs(rw, exist_ok=True)
        up, dn, target, sharp = LINE_SIZES[0]
        for n, (at, box) in enumerate(found):
            c, t = cut_line(page, box, up, dn, target, sharp)
            pad = Image.new("RGB", (c.width + 80, c.height + 400), "white"); pad.paste(c, (40, 200)); pad.save(os.path.join(rw, "M%02d.png" % n))
        p = subprocess.Popen(["homr", "--no-title", rw], cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
        while p.poll() is None:
            if time.time() > deadline: p.kill(); return xml, boxes, "staves: out of time"
            time.sleep(1)
        at_state = _attrs_at(ms); tm = root.find(".//time")
        keyp = None; ks = root.find(".//key/fifths")
        if ks is not None:
            try: keyp = int(ks.text)
            except Exception: keyp = None
        added = []; new_boxes = list(boxes); ins = {}; rights = {}
        lead_empty = any(_empty_measure(ms[i]) for i in starts)      # this page's own reading opens its lines with an empty measure: the added lines keep theirs
        for n, (at, box) in enumerate(found):
            fx = os.path.join(rw, "M%02d.musicxml" % n)
            if not os.path.exists(fx): continue
            cx_ = carry_key(open(fx, encoding="utf-8").read(), keyp)[0]
            cms = ET.fromstring(cx_.encode("utf-8")).find("part")
            cms = cms.findall("measure") if cms is not None else []
            if not cms or len(cms) > 12: continue
            cms = [copy.deepcopy(m) for m in cms]
            if not lead_empty: cms, rights[at] = _drop_lead_empty(cms)      # homr's empty measure for the line start's bar line, clef and key
            first = cms[0]
            a0 = ET.fromstring(cx_.encode("utf-8")).find(".//attributes"); own = first.findall("attributes"); att = ET.Element("attributes")
            for tag in ("divisions", "key", "time", "clef"):
                e = next((a.find(tag) for a in own if a.find(tag) is not None), None)      # the line's first bar's own (an empty measure dropped before it gave it its own)
                if e is None: e = a0.find(tag) if a0 is not None else None
                if tag == "time" and tm is not None: e = tm
                if e is not None: att.append(copy.deepcopy(e))
            e = next((x for a_ in own for x in a_.findall("measure-style")), None)      # a long rest that opens the line keeps its mark
            if e is not None: att.append(copy.deepcopy(e))
            for e in first.findall("print") + first.findall("attributes"): first.remove(e)
            first.insert(0, att)
            if at: pr = ET.Element("print"); pr.set("new-system", "yes"); first.insert(0, pr)
            ins[at] = cms; added.append((at, len(cms)))
        if not ins: return xml, boxes, "staves: %d missing, none read" % len(found)
        out = []
        for k in range(len(starts) + 1):
            if k in ins:
                if rights.get(k) is not None and out and out[-1].find("barline[@location='right']") is None: out[-1].append(rights[k])      # a double bar read at the line start ends the bar before
                out += ins[k]
                if k < len(starts):      # the next line restates the page's divisions, key, time and clef (the inserted line had its own)
                    m = ms[starts[k]]; st = at_state[starts[k]]
                    for e in m.findall("attributes"):
                        for tag in ("divisions", "key", "time", "clef"):
                            x_ = e.find(tag)
                            if x_ is not None: st[tag] = x_
                        m.remove(e)
                    att = ET.Element("attributes")
                    for tag in ("divisions", "key", "time", "clef"):
                        if st.get(tag) is not None: att.append(copy.deepcopy(st[tag]))
                    pos = 1 if m.find("print") is not None else 0
                    if k == 0 and m.find("print") is None: pr = ET.Element("print"); pr.set("new-system", "yes"); m.insert(0, pr); pos = 1
                    m.insert(pos, att)
            if k < len(starts): out += ms[starts[k]:(starts[k + 1] if k + 1 < len(starts) else len(ms))]
        for m in ms: part.remove(m)
        for i, m in enumerate(out, 1): m.set("number", str(i)); part.append(m)
        for at, box in sorted(found, key=lambda f: -f[0]):
            if at in ins: new_boxes.insert(at, box)
        new_boxes.sort(key=lambda b: b[1])
        note = "staves added: " + ", ".join("line %d (%d bars)" % (at + 1, nb) for at, nb in added)
        print(note, flush=True)
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(root, encoding="unicode"), new_boxes, note
    except Exception as e:
        print("recover staves failed: %s" % str(e)[:120], flush=True)
        return xml, boxes, ""


# homr 1.0.0 decides from the picture which staves belong together, and on lead sheets it takes two lines of the melody for the two hands of
# a piano ("Fly Me to the Moon", lines 7 and 8; every pair of "Donna Lee": 31 Dec 2026). The page is then a "piano page" and nothing after homr
# looks at its lines. So unless the page is piano, homr is run with that decision switched off: the same program, every staff on its own.
HOMR_THREADS = ("import os, onnxruntime as o; n = int(os.environ.get('AAM_READER_THREADS') or 0); _S = o.InferenceSession\n"
                "def _s(m, sess_options=None, **k):\n"
                "    sess_options = sess_options or o.SessionOptions()\n"
                "    if n: sess_options.intra_op_num_threads = n\n"
                "    return _S(m, sess_options=sess_options, **k)\n"
                "o.InferenceSession = _s\n")      # several readers at once share the processors instead of each taking them all (see read_lines)
HOMR_SINGLE = HOMR_THREADS + ("import numpy as np, homr.staff_relations as s; g = s.group_staffs; "
               "s.group_staffs = lambda st, pr, pb: g(st, pr, np.array([[1.0 if c == s.SEPARATE else 0.0 for c in range(len(s.CLASSES))] for _ in pr])); "
               "from homr.main import main; main()")


def homr_cmd(args, single):
    return [sys.executable, "-c", HOMR_SINGLE] + args if single else ["homr"] + args


def mixed_page(path):
    """Whether homr's staff file has both paired and single staves: a piano page is piano all the way down, so the pairs are a mistake."""
    try: k = [ln.split()[0] for ln in open(path) if ln.strip()]
    except Exception: return False
    return "1" in k and "0" in k


def lines_pass(xml, src, work, deadline, again=True):
    """Missing staves put back, then every line read again on its own: (xml, note)."""
    boxes = read_boxes(os.path.join(work, "page.txt"))
    # Not on a piano page (26 Dec 2026, Liszt's Liebestraum No. 3, p. 1, against a checked score): the page reading had 202 of 204 notes right in 27 s; with every
    # line read again it took 183 s and the last line came out wrong (161 right). On our own engraving: 203 of 204 both ways, 26 s and 162 s.
    if re.search(r"<staves>\s*[2-9]", xml):
        try: json.dump(boxes, open(os.path.join(work, "boxes.json"), "w"))
        except Exception: pass
        return xml, "lines: piano page"
    xml, boxes, rec = recover_staves(xml, src, boxes, work, deadline)
    try: json.dump(boxes, open(os.path.join(work, "boxes.json"), "w"))      # for the bar repair (ai_repair): which strip of the photo each line is
    except Exception: pass
    xml, note = line_merge(xml, src, boxes, work, deadline) if again else (xml, "lines: quick")      # again=False (try=1): only a line that was missed is read
    return xml, (rec + "; " + note) if rec else note


# ---- Several lines read at the same time (1 Jan 2027). Two thirds of a scan was homr reading the cut-out lines one after another, which keeps
# about one processor busy however many there are. The same pictures are now shared out over READERS runs of homr, each in a folder of its own, and what they
# write is put back in one folder: every line gets exactly the reading it had, sooner. A reader that dies (out of memory) is made up for by one more run.
READERS = max(1, int(os.environ.get("AAM_LINE_READERS", "3") or 1))


def read_lines(lw, work, deadline):
    """homr on every picture in the folder lw. Returns whether time ran out (the lines read so far are still there)."""
    def run(files, folders):
        """files shared out over that many readers -> (late, a reader died)"""
        ps = []
        for j in range(folders):
            d = os.path.join(lw, "r%d" % j); os.makedirs(d, exist_ok=True)
            for f in files[j::folders]: os.replace(os.path.join(lw, f), os.path.join(d, f))
            env = dict(os.environ, AAM_READER_THREADS=str(max(1, (os.cpu_count() or 1) // folders))) if folders > 1 else dict(os.environ)
            ps.append((d, subprocess.Popen(homr_cmd(["--no-title", d], True), cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT, env=env)))
        late = False
        while any(p.poll() is None for _, p in ps):
            if time.time() > deadline:
                for _, p in ps:
                    if p.poll() is None: p.kill()
                late = True; time.sleep(.5); break
            time.sleep(.5)
        for d, _ in ps:
            for f in os.listdir(d): os.replace(os.path.join(d, f), os.path.join(lw, f))
        return late, any(p.poll() for _, p in ps)
    files = sorted(f for f in os.listdir(lw) if f.endswith(".png"))
    late, died = run(files, min(READERS, len(files)))
    if died and not late and READERS > 1:
        left = [f for f in files if not os.path.exists(os.path.join(lw, f[:-4] + ".musicxml"))]
        print("line readers: one died, %d of %d pictures read again" % (len(left), len(files)), flush=True)
        if left: late, _ = run(left, 1)
    return late


def line_merge(xml, src, boxes, work, deadline):
    """(xml, note): the page reading with each line replaced by its best line-by-line reading. Any failure returns the page reading."""
    import xml.etree.ElementTree as ET, copy
    try:
        root = ET.fromstring(xml.encode("utf-8")); part = root.find("part")
        ms = part.findall("measure")
        starts = [0] + [i for i, m in enumerate(ms) if i and m.find("print") is not None and m.find("print").get("new-system") == "yes"]
        if len(boxes) != len(starts) or len(starts) < 2: return xml, "lines: %d found, %d read" % (len(boxes), len(starts))
        files = []; lw = os.path.join(work, "lines"); os.makedirs(lw, exist_ok=True)      # a folder: homr reads each file on its own (a list of files it joins into one piece)
        page = page_frame(os.path.join(work, "page.png"), src); tilts = []
        for v, (up, dn, target, sharp) in enumerate(LINE_SIZES):      # named size first, so homr (which reads them in name order) finishes every line at one size before the next
            for k, box in enumerate(boxes):
                c, t = cut_line(page, box, up, dn, target, sharp)
                if not v: tilts.append(t)
                pad = Image.new("RGB", (c.width + 80, c.height + 400), "white"); pad.paste(c, (40, 200))
                fn = os.path.join(lw, "V%d_L%02d.png" % (v, k)); pad.save(fn); files.append(fn)
        doubt = [k for k in range(1, len(starts)) if any(m.get("aam-clef") for m in ms[starts[k]:starts[k + 1] if k + 1 < len(starts) else len(ms)])]
        stamps = 0
        if CLEF_FIX and doubt:
            up, dn, target, sharp = LINE_SIZES[0]; one = cut_line(page, boxes[0], up, dn, target, sharp)[0]
            for k in doubt:
                try: c = stamp_clef(one, cut_line(page, boxes[k], up, dn, target, sharp)[0], up * target, target)
                except Exception as e: c = None; print("stamp clef: %s" % str(e)[:80], flush=True)
                if c is None: continue
                pad = Image.new("RGB", (c.width + 80, c.height + 400), "white"); pad.paste(c, (40, 200)); pad.save(os.path.join(lw, "U_L%02d.png" % k)); stamps += 1
        late = read_lines(lw, work, deadline)      # out of time: the lines read so far are still used
        page_lines = _bars_by_line(reading_text(xml, with_lines=True)[0])
        tm = root.find(".//time"); full = 4.0
        if tm is not None:
            try: full = int(tm.findtext("beats")) * 4 / int(tm.findtext("beat-type"))
            except Exception: pass
        page_at = _attrs_at(ms)
        new_ms, used, signs_taken, keys_dropped, clef_moved = [], [], 0, 0, 0
        for k in range(len(starts)):
            a, b = starts[k], (starts[k + 1] if k + 1 < len(starts) else len(ms))
            cand = [("page", ms[a:b], page_lines[k] if k < len(page_lines) else [], page_at[a:b])]
            # the key in force on THIS line (a key change at a line start counts; the page reading already carries the first line's key on,
            # see carry_key). A cut-out line has no key printed either, so the key in force is carried into it too (v15); one read in
            # another key after that would bring every note of the line in the wrong key (its notes are only scored on rhythm and rests).
            kl = ms[a].find("attributes/key/fifths")
            kl = (kl.text if kl is not None else page_at[a]["key"].findtext("fifths") if page_at[a].get("key") is not None else None)
            kl = (kl or "0").strip()
            try: kin = int(kl) if k else None
            except Exception: kin = None
            stamped = None; page_cand = cand[0]
            for v in list(range(len(LINE_SIZES))) + ["U"]:
                fx = os.path.join(lw, "U_L%02d.musicxml" % k if v == "U" else "V%d_L%02d.musicxml" % (v, k))
                if not os.path.exists(fx): continue
                try: cx_ = carry_key(open(fx, encoding="utf-8").read(), kin)[0]; cr = ET.fromstring(cx_.encode("utf-8")).find("part")
                except Exception: continue      # e.g. half written when time ran out
                cms = cr.findall("measure") if cr is not None else []
                ck = (ET.fromstring(cx_.encode("utf-8")).findtext(".//key/fifths") or "0").strip()
                if len(cms) == b - a + 1 and not _empty_measure(ms[a]):      # homr's empty measure for the line start (see _drop_lead_empty): the reading without it
                    cms2, _r = _drop_lead_empty([copy.deepcopy(m) for m in cms])
                    if len(cms2) == b - a:
                        r2 = ET.fromstring(cx_.encode("utf-8")); p2 = r2.find("part")
                        for m in p2.findall("measure"): p2.remove(m)
                        for m in cms2: p2.append(m)
                        cms = cms2; cx_ = ET.tostring(r2, encoding="unicode")
                if v == "U" and len(cms) == b - a + 1 and len(cms[0].findall("note")) == 1 and sum(len(x) == len(y) for x, y in zip(_steps(cms[1:]), _steps(ms[a:b]))) * 4 >= 3 * (b - a):
                    # a double bar or a section letter right after the clef that was put there is read as a note in a measure of its own in front of the line ("Fly Me", letter B)
                    for n in cms[0].findall("note"): cms[0].remove(n)
                    r2 = ET.fromstring(cx_.encode("utf-8")); p2 = r2.find("part"); cms, _r = _drop_lead_empty([copy.deepcopy(m) for m in cms])
                    for m in p2.findall("measure"): p2.remove(m)
                    for m in cms: p2.append(m)
                    cx_ = ET.tostring(r2, encoding="unicode")
                if len(cms) != b - a or ck != kl: continue
                cl = _bars_by_line(reading_text(cx_, with_lines=True)[0]); cl = [x for L in cl for x in L]
                if len(cl) != b - a: continue
                if v == "U":
                    if any(m.get("aam-clef") for m in cms): continue      # still not read in line 1's clef: no help
                    stamped = cms
                cand.append(("clef" if v == "U" else "size%d" % (v + 1), cms, cl, _attrs_at(cms)))
            if stamped is not None:
                keep = [c for c in cand if c[1] is stamped or same_height(c[1], stamped)]; clef_moved += not any(c is page_cand for c in keep); cand = keep
            scores = [_line_score(c[2], [o[2] for o in cand if o is not c], full) for c in cand]
            best = max(range(len(cand)), key=lambda i: (scores[i], -i))
            name, chosen, _, at = cand[best]; used.append(name)
            chosen = [copy.deepcopy(m) for m in chosen]
            try: kf = int(kl)
            except Exception: kf = 0
            if name != "page": keys_dropped += drop_line_keys(chosen, kf, page_cand[1])
            if SIGNS_ON:
                tk, mk = merge_signs(chosen, [c[1] for c in cand if c is not cand[best]], kf); signs_taken += tk
            for j, m in enumerate(chosen):      # a double bar any reading saw at the end of this bar
                if m.find("barline[@location='right']/bar-style") is not None: continue
                for c in cand:
                    bl = c[1][j].find("barline[@location='right']")
                    if bl is not None and bl.findtext("bar-style") in ("light-light", "light-heavy", "heavy-heavy"):
                        nb = ET.SubElement(m, "barline", location="right"); ET.SubElement(nb, "bar-style").text = bl.findtext("bar-style"); break      # the double bar only: a repeat one reading alone saw would play a section twice
            first = chosen[0]
            long_rest = next((x for at_ in first.findall("attributes") for x in at_.findall("measure-style")), None)      # a line that opens on a long rest keeps its mark (19 Dec 2026: it was dropped with the attributes, so the rest's number was never checked and the player could not tell it from single bars)
            for e in first.findall("print") + first.findall("attributes"): first.remove(e)
            att = ET.Element("attributes")
            st = page_at[a]      # what the page has in force here; a line's own reading of it wins, except for the time signature:
            # that is always the page's, because homr writes one into every cut-out line that has none printed, made up from the bar
            # lengths as quarter notes (6/8 came back as 3/4, 2/2 as 4/4), and the player trusts a time signature it is given
            for tag in ("divisions", "key", "time", "clef"):
                own = None if tag == "time" else cand[best][1][0].find("attributes/" + tag)
                if own is None: own = page_cand[1][0].find("attributes/" + tag)      # the page's own at this bar (a key change at the line start)
                e = own if own is not None else st.get(tag)
                if e is not None: att.append(copy.deepcopy(e))
            if long_rest is not None: att.append(copy.deepcopy(long_rest))
            first.insert(0, att)
            if k: pr = ET.Element("print"); pr.set("new-system", "yes"); first.insert(0, pr)
            new_ms += chosen
        for m in ms: part.remove(m)
        for i, m in enumerate(new_ms, 1):
            m.set("number", str(i)); m.attrib.pop("aam-clef", None); part.append(m)
            if ms[i - 1].get("aam-at"): m.set("aam-at", ms[i - 1].get("aam-at"))      # a line read again keeps its measures' places on the photo (bar_places)
        out = ET.tostring(root, encoding="unicode")
        tl = max((abs(t) for t in tilts), default=0)
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + out, "lines: " + " ".join(used) + (" tilt %.1f" % tl if tl >= .2 else "") + (" (out of time)" if late else "") + (
            " signs %d" % signs_taken if signs_taken else "") + (" clef put on %d, %d moved" % (stamps, clef_moved) if stamps else "") + (" keys dropped %d" % keys_dropped if keys_dropped else "")
    except Exception as e:
        return xml, "lines: failed %s" % str(e)[:80]


def knock_len(xml, n):
    """Double the length of the first note of the n-th bar, so the bar no longer adds up: the self-test of the bar repair (ai_repair)."""
    ms = list(re.finditer(r"<measure\b.*?</measure>", xml, re.S))
    if len(ms) < n: return xml
    m = ms[n - 1]; seg = m.group(0)
    k = re.search(r"<note\b(?:(?!</note>).)*?<pitch>.*?</note>", seg, re.S)
    if not k: return xml
    nt = re.sub(r"<duration>(\d+)</duration>", lambda d: "<duration>%d</duration>" % (2 * int(d.group(1))), k.group(0), count=1)
    nt = nt.replace("<type>quarter</type>", "<type>half</type>").replace("<type>eighth</type>", "<type>quarter</type>")
    seg = seg[:k.start()] + nt + seg[k.end():]
    return xml[:m.start()] + seg + xml[m.end():]


# ---- How hard to try (2 Jan 2027, Alex: "can we also prompt them on how hard the scanner should try?") ----
# The player sends try=1 or 2 (an older player sends nothing: 2).
#   1  a clean, easy page: the page read once, and only a line that was missed read again. About half the time.
#   2  every line read again, enlarged (as since 14 Dec).
# A third, harder level was built and measured the same day and left out: the page read twice, and every line read four times, from the photo as taken and cleaned up, with a vote.
# It took twice as long and was no better than 2 (nine blurry and shaken photos: .77 of the notes right both ways). Do not build it again without a page it helps on.
# Whatever the number, a photo that is dark, grey or unevenly lit is cleaned up first. Measured with homr 1.0.0 on our own pages photographed badly on purpose
# (share of the notes right, as photographed -> cleaned): very dark 0 -> 100 and 10 -> 100 %, dim 59 -> 100, shadow 86 -> 100 and 71 -> 100, moved 41 -> 54 and 57 -> 67,
# very blurry 36 -> 61 and 62 -> 76; a little blurry 87 -> 87 and 100 -> 95; good photos the same. So a little blur is no reason to clean (see needs_clean).
CLEAN_ON = os.environ.get("AAM_CLEAN", "1") != "0"


def paper_light(im):
    """(how bright the paper is, 0 to 255; its darkest part against its brightest, 0 to 1; how sharp the lines are) in the middle of the photo.
    Sharp, measured: good photos .30 to .41, a little blurry .19, the camera moved .14 to .17, very blurry .13 to .15."""
    import cv2, numpy as np
    g = np.asarray(im.convert("L")); k = 1600 / max(g.shape); g = cv2.resize(g, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
    h, w = g.shape; g = g[h // 10:h - h // 10, w // 8:w - w // 8]; bg = cv2.medianBlur(cv2.dilate(g, np.ones((9, 9), np.uint8)), 51).astype(np.float32)
    f = cv2.GaussianBlur(np.clip(g / np.maximum(bg, 1), 0, 1.1).astype(np.float32), (0, 0), .8); ink = max(.05, 1 - float(np.percentile(f, 1)))
    return float(np.median(bg)), float(np.percentile(bg, 8) / max(1.0, np.percentile(bg, 92))), float(np.percentile(np.abs(np.diff(f, axis=0)), 99)) / ink


def needs_clean(im):
    try: light, even, sharp = paper_light(im)
    except Exception: return False
    return light < 165 or .1 < even < .72 or sharp < .175      # an even share near 0 is a black block printed on the page or a black edge, not a shadow


def clean_photo(im):
    """The photo as if lit evenly: the paper's own brightness divided out, grain smoothed, the ink darkened. Same size, grey in RGB. Never raises."""
    import cv2, numpy as np
    try:
        g = np.asarray(im.convert("L")); h, w = g.shape; k = min(255, max(31, int(min(h, w) / 18) | 1))
        bg = cv2.medianBlur(cv2.dilate(g, np.ones((9, 9), np.uint8)), k); f = np.clip(g.astype(np.float32) / np.maximum(bg, 1) * 255, 0, 255).astype(np.uint8)
        f = cv2.fastNlMeansDenoising(f, None, 7, 5, 15).astype(np.float32); f = 2 * f - cv2.GaussianBlur(f, (0, 0), 2.2)
        lo = float(np.percentile(f, 1.5)); f = np.clip((f - lo) / max(20, 235 - lo) * 255, 0, 255)
        return Image.fromarray(f.astype(np.uint8)).convert("RGB")
    except Exception as e:
        print("clean photo: %s" % str(e)[:80], flush=True)
        return im


# ---- Choosing lines (18 Dec 2026, Alex: a band part is a whole page and the homework is two lines of it) ----
def _page_lines(im):
    """([(top, bottom, left, right) in pixels of the levelled 1400-wide page], tilt, the levelled page in black and white). See find_lines."""
    import numpy as np, cv2
    g = np.asarray(im.convert("L")); H0, W0 = g.shape
    k = 1400 / max(W0, 1); g = cv2.resize(g, (1400, max(1, round(H0 * k))), interpolation=cv2.INTER_AREA) if W0 != 1400 else g
    H, W = g.shape
    bw = cv2.adaptiveThreshold(g, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 31, 8)
    sm_ = cv2.resize(bw, (700, max(1, round(H * 0.5))), interpolation=cv2.INTER_AREA); hs, ws = sm_.shape
    def sharp(a_):
        r_ = cv2.warpAffine(sm_, cv2.getRotationMatrix2D((ws / 2, hs / 2), a_, 1), (ws, hs)) if a_ else sm_
        p_ = r_[:, ws // 6: ws - ws // 6].sum(axis=1).astype(np.float64); return float(((p_[1:] - p_[:-1]) ** 2).sum())
    best = max((sharp(a_ / 2.0), a_ / 2.0) for a_ in range(-12, 13))[1]
    best = max((sharp(best + d_), best + d_) for d_ in (-0.25, 0, 0.25))[1]
    tilt = best if abs(best) >= 0.25 and sharp(best) > 1.15 * sharp(0) else 0.0
    if tilt: bw = cv2.warpAffine(bw, cv2.getRotationMatrix2D((W / 2, H / 2), tilt, 1), (W, H))
    gl = cv2.warpAffine(g, cv2.getRotationMatrix2D((W / 2, H / 2), tilt, 1), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) if tilt else g
    raw = cv2.adaptiveThreshold(gl, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 31, 18)      # a harder cut for the bar lines: only the core of each stroke, so a soft photo's strokes do not run into each other
    bw = cv2.morphologyEx(bw, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 1)))
    long_ = cv2.morphologyEx(bw, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (70, 1)))
    row = long_.sum(axis=1) / 255.0 / W
    sm = np.convolve(row, np.ones(3) / 3, mode="same")
    top = np.sort(sm)[-max(5, H // 20):].mean()
    if top < 0.08: return [], 0.0, raw
    on = sm > top * 0.28
    runs, y = [], 0
    while y < H:
        if on[y]:
            y1 = y
            while y1 < H and on[y1]: y1 += 1
            runs.append([y, y1]); y = y1
        else: y += 1
    if len(runs) < 2: return [], 0.0, raw
    gaps = sorted(runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1))
    small = max(1.0, float(gaps[len(gaps) // 2]) if len(gaps) >= 8 else 0.0)
    lines_seen = len(gaps) >= 8 and sum(g_ < 2.2 * small for g_ in gaps) >= 0.6 * len(gaps) and gaps[-1] > 3 * small
    join = 2.2 * small if lines_seen else 0.25 * float(np.median([b - a for a, b in runs]))
    m2 = []
    for a, b in runs:
        if m2 and a - m2[-1][1] < join: m2[-1][1] = b; m2[-1][2] += 1
        else: m2.append([a, b, 1])
    if lines_seen: m2 = [m for m in m2 if m[2] >= 4]
    if len(m2) < 2: return [], 0.0, raw
    med = float(np.median([b - a for a, b, _n in m2]))
    st = [(a, b) for a, b, _n in m2 if 0.55 * med <= b - a <= 1.9 * med and b - a >= 8]
    if len(st) < 2 or len(st) > 20: return [], 0.0, raw
    out = []
    for a, b in st:
        cols = np.nonzero(long_[a:b].sum(axis=0))[0]
        if len(cols) < W * 0.2: continue
        out.append((a, b, int(cols[0]), int(cols[-1])))
    return (out, float(tilt), raw) if len(out) >= 2 else ([], 0.0, raw)

def _staff_bars(raw, a, b, x0, x1):
    """[(xa, xb)] in pixels: the measures of one staff, from its bar lines. A bar line is an upright stroke that runs from the staff's top
    line to its bottom line and stops there, with no note head beside it (a stem has one); repeat dots and the second line of a double bar
    may stand beside it. Double bars and repeat signs count once. The clef, key and time before a repeat sign or double bar are no measure.
    Scored on our own test pages (tools/check_find_lines.py): right on every line of the seven printed pages when level, and on most lines
    when turned and soft; a handwritten page and pen marks over a bar line lose lines. A wrong count costs nothing but the choice: the
    player keeps the whole line when the reader's measures do not match (19 Dec 2026)."""
    import numpy as np, cv2
    H, W = raw.shape
    rows = np.nonzero((raw[max(0, a - 8):min(H, b + 8), x0:x1] > 0).mean(axis=1) >= 0.5)[0]      # the staff's own five lines: its exact top and bottom
    rows = rows[(rows + max(0, a - 8) >= a - 3) | True]
    if len(rows) >= 5:
        r0 = rows + max(0, a - 8); r0 = r0[(r0 >= a - 4) & (r0 <= b + 4)]
        if len(r0) >= 5 and r0[-1] - r0[0] >= 0.7 * (b - a): a, b = int(r0[0]), int(r0[-1]) + 1
    h = b - a; sp = h / 4.0; m = int(round(1.3 * sp)); tol = max(2, int(round(0.45 * sp)))
    ya, yb = max(0, a - m), min(H, b + m)
    band = (raw[ya:yb] > 0).astype(np.uint8)
    band = cv2.dilate(band, np.ones((1, 3), np.uint8))      # a stroke that leans a pixel is still one stroke
    inside = band[a - ya + 1:b - ya - 1]
    cover = inside.mean(axis=0) if inside.size else np.zeros(W)
    above = band[:max(1, a - ya - tol)].mean(axis=0) if a - ya - tol > 0 else np.zeros(W)
    below = band[b - ya + tol:].mean(axis=0) if yb - b - tol > 0 else np.zeros(W)
    cand = cover >= 0.85
    cand[:max(0, x0 - 3)] = False; cand[min(W, x1 + 4):] = False
    ok = np.zeros(W, bool); mid = (a + b) // 2 - ya; tol = max(2.0, 0.3 * sp)
    for x in np.nonzero(cand)[0]:      # how far the stroke runs up and down from the middle of the staff (a one-pixel break is allowed)
        col = band[:, x]
        t = mid
        while t > 0 and (col[t - 1] or (t > 1 and col[t - 2])): t -= 1
        u = mid
        while u < len(col) - 1 and (col[u + 1] or (u < len(col) - 2 and col[u + 2])): u += 1
        if abs((t + ya) - a) <= tol and abs((u + ya) - (b - 1)) <= tol: ok[x] = True
    # a stem has a note head beside it: a blob about one space tall. A bar line has nothing there, or repeat dots (two small blobs), or a
    # second line (as tall as the staff)
    rin = raw[a:b] > 0; isline = rin[:, x0:x1].mean(axis=1) >= 0.5 if x1 > x0 else np.zeros(b - a, bool)
    w_in, w_out = max(2, int(round(0.2 * sp))), max(4, int(round(0.6 * sp)))
    nrow = b - a; rr = np.arange(nrow); midr = (nrow - 1) / 2.0
    near_mid = (np.abs(rr - midr) <= 0.3 * sp) & ~isline; inner = (np.abs(rr - midr) <= sp) & ~isline; outer = (np.abs(rr - midr) > sp) & ~isline
    def head(lo, hi):
        lo, hi = max(0, lo), min(W, hi)
        if hi <= lo: return False
        ink = rin[:, lo:hi].any(axis=1) & ~isline
        f = ink[~isline].mean() if (~isline).any() else 0.0
        if f <= 0.14 or f >= 0.6: return False      # nothing there, or a second line
        dots = not ink[outer].any() and not ink[near_mid].any() and ink[inner & (rr < midr)].any() and ink[inner & (rr > midr)].any()
        return not dots
    xs = np.nonzero(ok)[0]; i = 0
    while i < len(xs):      # one stroke at a time: its own columns are not "beside" it
        j = i
        while j + 1 < len(xs) and xs[j + 1] - xs[j] <= 1: j += 1
        if head(xs[i] - w_out, xs[i] - w_in) or head(xs[j] + w_in + 1, xs[j] + w_out + 1): ok[xs[i]:xs[j] + 1] = False
        i = j + 1
    cl, x = [], 0
    while x < W:
        if ok[x]:
            x2 = x
            while x2 < W and ok[x2]: x2 += 1
            cl.append([x, x2]); x = x2
        else: x += 1
    cl = [c for c in cl if c[1] - c[0] <= 3 + 0.9 * sp]
    g = []
    for c in cl:
        if g and c[0] - g[-1][1] < 1.6 * sp: g[-1][1] = c[1]; g[-1][2] += 1; g[-1][3] = max(g[-1][3], c[1] - c[0])
        else: g.append([c[0], c[1], 1, c[1] - c[0]])
    edges, first_special = [x0], False
    for c in g:
        mid = (c[0] + c[1]) / 2.0
        if mid - x0 < 1.5 * sp: continue      # the line that opens a system
        if len(edges) == 1: first_special = c[2] >= 2 or c[3] > 3 + 0.3 * sp      # a double bar or a repeat sign
        edges.append(mid)
    if x1 - edges[-1] > 2.5 * sp: edges.append(x1)
    out = [(edges[i], edges[i + 1]) for i in range(len(edges) - 1) if edges[i + 1] - edges[i] >= 2 * sp]
    if out and first_special and out[0][0] == x0 and out[0][1] - x0 < 10 * sp: out = out[1:]      # clef, key and time before a repeat sign or double bar: not a measure
    return out


def find_lines(im):
    """([(y0, y1, x0, x1)], tilt): the staves of a page of printed music, top to bottom, as fractions of the picture once it is turned level
    by `tilt` degrees about its middle; found from their long level strokes in well under a second, without the note reader. ([], 0.0) when
    the picture does not look like evenly ruled music: then nobody is asked to choose (18 Dec 2026, the line chooser)."""
    px, tilt, raw = _page_lines(im); H, W = raw.shape
    return [(float(a) / H, float(b) / H, float(x0) / W, float(x1) / W) for a, b, x0, x1 in px], float(tilt)


def find_bars(im):
    """(lines, tilt, bars): find_lines, and for each line its measures as [(x0, x1)] fractions of the levelled picture's width (19 Dec 2026,
    Alex: "first you pick the line then specific measures")."""
    px, tilt, raw = _page_lines(im); H, W = raw.shape
    lines = [(float(a) / H, float(b) / H, float(x0) / W, float(x1) / W) for a, b, x0, x1 in px]
    bars = []
    for L in px:
        try: bars.append([(float(xa) / W, float(xb) / W) for xa, xb in _staff_bars(raw, *L)])
        except Exception as e:
            print("find bars: %s" % str(e)[:80], flush=True); bars.append([])
    return lines, float(tilt), bars


def keep_lines(im, keep):
    """(picture, note): the photo with everything but the chosen staves painted paper-coloured, so the reader finds only those. keep is the
    player's list of line numbers (0 = top) from find_lines on this same picture. Anything unexpected leaves the photo as it was."""
    try:
        import numpy as np, cv2
        want = sorted({int(v) for v in re.findall(r"\d+", keep or "")})
        lines, tilt = find_lines(im)
        if not want or not lines or want[-1] >= len(lines) or len(want) >= len(lines): return im, ""
        a = np.asarray(im.convert("RGB")).copy(); H, W = a.shape[:2]
        mask = np.zeros((H, W), np.uint8)
        for i in want:
            y0, y1 = lines[i][0], lines[i][1]; h = y1 - y0
            top = (lines[i - 1][1] + y0) / 2 if i > 0 else y0 - 1.7 * h
            bot = (y1 + lines[i + 1][0]) / 2 if i + 1 < len(lines) else y1 + 1.7 * h
            mask[max(0, int(top * H)):min(H, int(bot * H) + 1), :] = 255
        if tilt: mask = cv2.warpAffine(mask, cv2.getRotationMatrix2D((W / 2, H / 2), -tilt, 1), (W, H), flags=cv2.INTER_NEAREST)      # levelled picture -> the photo as taken
        g = a.mean(axis=2); bright = a[g >= np.percentile(g, 60)]
        paper = np.median(bright, axis=0).astype(np.uint8) if len(bright) else np.array([255, 255, 255], np.uint8)
        a[mask == 0] = paper
        return Image.fromarray(a), "chosen lines: %s of %d" % (",".join(str(i + 1) for i in want), len(lines))
    except Exception as e:
        print("keep lines: %s" % str(e)[:80], flush=True)
        return im, ""


# ---- Your page beside the notes (29 Dec 2026, Upgrade room card scanner-page-beside-notes) ----
def _strip_rows(raw, x0, x1):
    """The rows of a levelled strip that are staff lines, as staves: [[top, bottom], ...]."""
    import numpy as np
    on = np.nonzero((raw[:, x0:x1] > 0).mean(axis=1) >= 0.5)[0]; ln = []
    for y in on:
        if ln and y - ln[-1][1] <= 1: ln[-1][1] = int(y)
        else: ln.append([int(y), int(y)])
    mid = [(a + b) / 2.0 for a, b in ln]; best = []
    i = 0
    while i + 4 < len(mid):      # five evenly spaced lines make a staff
        g = [mid[i + k + 1] - mid[i + k] for k in range(4)]
        if min(g) > 2 and max(g) <= 1.35 * min(g): best.append([ln[i][0], ln[i + 4][1] + 1]); i += 5
        else: i += 1
    return best


def bar_places(xml, page_path):
    """(xml, how many measures have a box): where each measure stands on the photo, for the strip over Fix notes in the player. homr writes a
    rough place beside every note (<!-- imgpos: x, y -->, pixels of page.png); a measure runs from the bar line before its first note to the one
    after its last, or half way to the neighbours' notes where no bar line is seen between them. Written into the reading itself, so it
    follows a measure through every later repair and cut: aam-at="line,x0,x1" on the measure (aam-at="line" when only its line is known), and
    <aam-page>{"v":1,"lines":[[ox,oy,tilt,x0,y0,x1,y1,s],..]}</aam-page>: each staff as a box on the photo turned by `tilt` degrees about (ox, oy);
    s is the height of one staff (a piano line has two in its box). All but tilt are fractions of the photo's width or height. Never raises."""
    try:
        import cv2, numpy as np
        from homr.autocrop import autocrop_with_offset
        pg = cv2.imread(page_path); g = cv2.cvtColor(pg, cv2.COLOR_BGR2GRAY); H, W = g.shape
        cut, (ox, oy) = autocrop_with_offset(pg); ch, cw = cut.shape[:2]
        boxes = [((ox + b[0] * cw), (oy + b[1] * ch), b[2] * cw, b[3] * ch) for b in read_boxes(os.path.splitext(page_path)[0] + ".txt")]
        ms = list(re.finditer(r"<measure\b[^>]*>.*?</measure>", xml, re.S))
        if not boxes or not ms: return xml, 0
        two = bool(re.search(r"<staves>\s*[2-9]", xml))
        pos = [[(float(a), float(b)) for a, b in re.findall(r"<!-- imgpos: (-?\d+), (-?\d+) -->", m.group(0))] for m in ms]
        runs = {f - 1: n for f, n, _l, _d in rest_runs(xml)}
        sysm = [[0]]
        for i in range(1, len(ms)):
            if re.search(r'<print[^>]*new-system="yes"', ms[i].group(0)): sysm.append([i])
            else: sysm[-1].append(i)
        lines, tag = [], {}
        for si, idx in enumerate(sysm):
            ys = sorted(p[1] for i in idx for p in pos[i])
            if len(boxes) == len(sysm): bx = boxes[si]
            elif ys: bx = min(boxes, key=lambda b: abs(b[1] - ys[len(ys) // 2]))
            else: continue
            cx, cy, bw, bh = bx
            if ys and abs(ys[len(ys) // 2] - cy) > 1.5 * bh: continue      # the notes of this line are not on this staff: say nothing about it
            pad = int(.4 * bh); t = staff_tilt(g[max(0, int(cy - bh / 2) - pad):int(cy + bh / 2) + pad, max(0, int(cx - bw / 2)):int(cx + bw / 2)])
            f = 1400.0 / max(bw * 1.06, 1); left, half = cx - bw * .53, bh / 2 + .5 * bh
            M = cv2.getRotationMatrix2D((cx, cy), t, 1); M = M * f; M[0, 2] -= left * f; M[1, 2] -= (cy - half) * f
            sg = cv2.warpAffine(g, M, (1400, max(8, int(2 * half * f))), flags=cv2.INTER_AREA if f < 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            raw = cv2.adaptiveThreshold(sg, 255, cv2.ADAPTIVE_THRESH_MEAN_C, cv2.THRESH_BINARY_INV, 31, 14)
            x0, x1 = int(.03 * 1400), int(.97 * 1400)
            staves = _strip_rows(cv2.dilate(raw, np.ones((3, 9), np.uint8)), x0, x1) or _strip_rows(raw, x0, x1)
            if staves: ya, yb = staves[0][0], staves[-1][1]; st = float(np.median([b - a for a, b in staves]))
            else: st = max(bh - bw * abs(np.tan(np.radians(t))), bh * .3) * f; ya, yb = half * f - st / 2, half * f + st / 2; st = st / 3.2 if two else st
            sp = st / 4.0
            edges = []
            if staves and len(staves) == 1:
                for a, b in _staff_bars(raw, int(ya), int(yb), x0, x1): edges += [a, b]
                edges = sorted(set(round(e, 1) for e in edges)); edges = [e for e in edges if x0 + sp < e < x1 - sp]
            co, sn = np.cos(np.radians(t)), np.sin(np.radians(t))
            units, k = [], 0      # one unit a printed measure: a long rest is one, however many measures it counts
            while k < len(idx):
                n = min(runs.get(idx[k], 1), len(idx) - k); u = idx[k:k + n]; k += n
                if "<note" not in "".join(ms[i].group(0) for i in u): continue      # homr's empty measure for the start of a line
                units.append((u, [((co * (px - cx) + sn * (py - cy) + cx) - left) * f for i in u for px, py in pos[i]]))
            L = len(lines); lines.append([cx / W, cy / H, t, (left + x0 / f) / W, (cy - half + ya / f) / H, (left + x1 / f) / W, (cy - half + yb / f) / H, st / f / H])
            for i in idx: tag[i] = "%d" % L
            if not units: continue
            cuts = [x0] + edges + [x1]; whole = len(cuts) - 1 == len(units)
            if whole:      # as many bar lines as measures: they are the edges, when the notes agree
                inn = [sum(cuts[j] - sp <= x <= cuts[j + 1] + sp for x in xs) for j, (_u, xs) in enumerate(units)]
                whole = all(not xs or 2 * inn[j] > len(xs) for j, (_u, xs) in enumerate(units))
            if whole: ends = [(cuts[j], cuts[j + 1]) for j in range(len(units))]
            else:      # from one measure with notes to the next: the bar lines seen between their notes (a long rest between them has no place of its own)
                ends = [[None, None] for _ in units]; known = [j for j, (_u, xs) in enumerate(units) if xs]
                if not known: continue
                for p, q in zip([-1] + known, known + [len(units)]):
                    lo = max(units[p][1]) if p >= 0 else x0; hi = min(units[q][1]) if q < len(units) else x1; m = q - p - 1      # m: measures without a place between them
                    if p < 0 and not m: ends[q][0] = x0; continue
                    if q == len(units) and not m: ends[p][1] = x1; continue
                    if lo >= hi and p >= 0 and q < len(units):      # one note's place is off: the notes on both sides of the bar line decide
                        A_, B_ = units[p][1], units[q][1]; lo, hi = A_[-1], B_[0]
                        if lo >= hi: lo, hi = sorted(A_)[len(A_) // 2], sorted(B_)[len(B_) // 2]
                    see = [e for e in edges if lo - .5 * sp < e < hi + .5 * sp]
                    if p < 0: see = [x0] + see
                    if q == len(units): see = see + [x1]
                    if not m: see = see[-1:] or [(lo + hi) / 2.0]
                    if not see: continue
                    if p >= 0: ends[p][1] = see[0]
                    if q < len(units): ends[q][0] = see[-1]
                    if len(see) == m + 1:
                        for j in range(m): ends[p + 1 + j] = [see[j], see[j + 1]]
            for j, (u, _xs) in enumerate(units):
                e0, e1 = ends[j]
                if e0 is None or e1 is None or e1 - e0 < 2 * sp: continue      # not known, or places that contradict each other: the line only
                for i in u: tag[i] = "%d,%.4f,%.4f" % (L, (left + e0 / f) / W, (left + e1 / f) / W)
        if not lines: return xml, 0
        out, p = [], 0
        for i, m in enumerate(ms):
            out.append(xml[p:m.start()]); s = m.group(0); p = m.end()
            out.append(s.replace("<measure", '<measure aam-at="%s"' % tag[i], 1) if i in tag else s)
        xml = "".join(out) + xml[p:]
        return xml.replace("</score-partwise>", "<aam-page>" + json.dumps({"v": 1, "lines": [[round(float(v), 4) for v in ln] for ln in lines]}, separators=(",", ":")) + "</aam-page></score-partwise>", 1), sum("," in v for v in tag.values())
    except Exception as e:
        print("bar places: %s" % str(e)[:120], flush=True)
        return xml, 0


@app.route("/lines", methods=["POST", "OPTIONS"])
def lines_route():
    """Where the staves are on a photo, for the player's line chooser. Asked with the same code or pass as a scan; nothing is counted or kept."""
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    code = str(request.form.get("code") or "")
    if over("code", WRONG_CODES, add=False) or over("lines", 120): return no("Too many tries. Wait an hour, then try again.", 429)
    if not ((code.startswith("pass:") and read_pass(code[5:])) or valid(code)): over("code", WRONG_CODES); return no("That code was not recognised.", 403)
    f = request.files.get("image")
    if not f: return no("No photo arrived.")
    raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES: return no("That photo is too large.", 413)
    try:
        im = open_photo(raw)
    except Exception:
        return no("That file is not a photo the reader can open.")
    try: found, tilt, bars = find_bars(im)
    except Exception as e:
        print("lines: %s" % str(e)[:80], flush=True); found, tilt, bars = [], 0.0, []
    return cors(jsonify(ok=True, lines=[[round(v, 4) for v in b] for b in found], bars=[[[round(v, 4) for v in m] for m in ln] for ln in bars], tilt=round(tilt, 2), w=im.width, h=im.height))


@app.route("/selftest", methods=["GET"])
def selftest():
    if over("code", WRONG_CODES, add=False): return no("Too many tries. Wait an hour, then try again.", 429)
    if not valid(request.args.get("code")): over("code", WRONG_CODES); return no("Add ?code= with the scan phrase.", 403)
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
            xml = knock_out(carry_key(open(out, encoding="utf-8").read())[0], 8)      # bar 8's C sharp blanked, as the scanner drops it on Real Book pages
            t_l = time.time(); lres = {}
            th0 = threading.Thread(target=lambda: lres.update(r=lines_pass(xml, src, work, time.time() + 200)), daemon=True); th0.start()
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
            # the bar repair, live: bar 10 stretched to 5 beats after the line reading, and the model asked to write it out from the photo
            rep_res = {}
            try:
                tr = time.time(); xr = knock_len(xml, 10); got = {}
                th = threading.Thread(target=lambda: got.update(r=ai_repair(src, work, xr, 90)), daemon=True); th.start()
                while th.is_alive() and time.time() - tr < 95: th.join(3); yield " "
                fx, rn = got.get("r") or ([], "repair: timeout")
                b10 = next((f[3] for f in fx if f[0] == 10), None)
                rep_res = {"note": rn, "seconds": round(time.time() - tr), "bar10_printed": "B4/q G4/q F4/q D4/q", "bar10_ai": b10, "right": b10 == "B4/q G4/q F4/q D4/q",
                           "asked": [b[0] for b in bars_off(xr)[0]]}
            except Exception as ex:
                rep_res = {"error": str(ex)[:120]}
            yield json.dumps({"ok": True, "lines": line_note, "repair": rep_res, "effort": eff or AI_EFFORT or "default", "model": AI_MODEL, "signs_want": want,
                              "seconds": {"scanner": round(t_homr), "lines": round(t_lines), "ai_all_runs": round(time.time() - t1), "total": round(time.time() - t0)},
                              "summary": {"runs": len(results), "signs_right": sum(1 for r in results if r.get("signs_right")), "chords_29": sum(1 for r in results if r.get("chords_right") == "29 of 29")},
                              "runs": results, "reading": text}, indent=1)
        except Exception as e:
            yield json.dumps({"ok": False, "error": str(e)[:200]})
        finally:
            shutil.rmtree(work, ignore_errors=True)
    return cors(app.response_class(run(), mimetype="application/json"))


# A free page that was read but could not become a piece in the player is given back (26 Dec 2026, Alex: a friend's one free page went on a tune in
# 6/4 the player refused, and then he was locked out for the day: "if that was a normal customer we for sure would have left a bad taste"). A free
# reading carries a receipt; the player sends it here when the piece could not be made. Twice a day for one address, so it is no way to free scanning.
_receipts = {}                                                # receipt -> (day, address hash), per running copy like the counts
_given = {}                                                   # (day, address hash) -> pages given back


@app.route("/scan-back", methods=["POST", "OPTIONS"])
def scan_back():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    if over("back", 20): return no("Too many tries. Wait a while.", 429)
    em = read_pass(str(request.form.get("pass") or "")); day = time.strftime("%Y-%m-%d", time.gmtime())
    h = "free:" + hashlib.sha256(em.encode()).hexdigest() if em else None
    why = re.sub(r"[^A-Za-z0-9 ./,'-]", "", str(request.form.get("why") or ""))[:90]
    with _lock:
        for k in [k for k, v in _receipts.items() if v[0] != day]: del _receipts[k]
        for k in [k for k in _given if k[0] != day]: del _given[k]
        rc = str(request.form.get("receipt") or "")
        ok = bool(h) and _receipts.get(rc) == (day, h) and _given.get((day, h), 0) < 2
        if ok:
            del _receipts[rc]; _given[(day, h)] = _given.get((day, h), 0) + 1
            for k in ((day, h), (day, "free:all")): _used[k] = max(0, _used.get(k, 1) - 1)
    print("a page read but not opened in the player (%s): %s" % ("given back" if ok else "not given back", why), flush=True)      # the player's own words: never the music, never the address
    return cors(jsonify(ok=ok))


@app.route("/scan", methods=["POST", "OPTIONS"])
def scan():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    code = str(request.form.get("code") or ""); free = code.startswith("pass:")
    if over("code", WRONG_CODES, add=False): return no("Too many tries with a wrong code. Wait an hour, then try again.", 429)
    if free:      # a free pass (17 Dec 2026): one page a day for the address it was mailed to
        em = read_pass(code[5:])
        if not em: return no("Free scanning has run out on this device. Sign in to your free account to turn it back on.", 403)
        h = "free:" + hashlib.sha256(em.encode()).hexdigest()
    else:
        h = valid(code)
        if not h: over("code", WRONG_CODES); return no("That play-along code was not recognised, so the page was not read.", 403)
    if over("scan", 60, 86400): return no("That is a lot of pages for one day. Try again tomorrow.", 429)
    day = time.strftime("%Y-%m-%d", time.gmtime())
    with _lock:
        for k in [k for k in _used if k[0] != day]: del _used[k]
        if free:
            if _used.get((day, h), 0) >= FREE_PER_DAY: return no("Your free page for today has been read. Come back tomorrow, or book a free trial lesson: students scan as many pages as they need.", 429)
            if _used.get((day, "free:all"), 0) >= FREE_ALL_PER_DAY: return no("Free scanning is full for today. Try again tomorrow.", 429)
            _used[(day, "free:all")] = _used.get((day, "free:all"), 0) + 1
        elif _used.get((day, h), 0) >= PER_DAY: return no("This code has read its %d pages for today. Try again tomorrow." % PER_DAY, 429)
        _used[(day, h)] = _used.get((day, h), 0) + 1
    done = []

    def give_back():      # a free page that was not read does not use up the day (a photo the reader could not open, a page with no music)
        if free and not done:
            done.append(0)
            with _lock:
                for k in ((day, h), (day, "free:all")): _used[k] = max(0, _used.get(k, 1) - 1)
    f = request.files.get("image")
    if not f: give_back(); return no("No photo arrived. Choose a photo of one page of music.")
    raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES: give_back(); return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)
    try:
        im = open_photo(raw)
    except Exception:
        give_back(); return no("That file is not a photo the reader can open. Use a JPEG or PNG picture of the page.")
    kind = request.form.get("kind", "")      # what the person said is on the page (27 Dec 2026): "line", "chords" or "piano"; an older player says nothing
    if kind not in ("line", "chords", "piano"): kind = ""
    turn = request.form.get("turn", "0")
    if turn in ("90", "180", "270"): im = im.rotate(-int(turn), expand=True)       # the page turned clockwise by that much
    if min(im.size) < 500: give_back(); return no("That picture is too small to read. Fill the photo with the page and take it again.")
    hard = request.form.get("try", "2"); hard = 1 if hard == "1" else 2      # how hard to try (see CLEAN_ON)
    im, picked = keep_lines(im, request.form.get("keep", ""))      # only the lines the player chose, when it chose any
    fix = CLEAN_ON and needs_clean(im)
    if fix: im = clean_photo(im)
    src = im.copy()      # the photo as sent (cleaned up when it needed that): the lines are cut from it, not from the enlarged copy

    def sized(im):
        if max(im.size) > MAX_SIDE: im = im.copy(); im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
        elif max(im.size) < MIN_SIDE:                                # a small photo is enlarged to the size the reader was tested at (292 of 292 notes right on a 1348 px photo enlarged to 2250)
            k = MIN_SIDE / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        return im
    im = sized(im)
    work = tempfile.mkdtemp(prefix="aam-scan-"); t0 = time.time()
    page = os.path.join(work, "page.png"); im.save(page)

    def reading():
        """The answer is sent as it is made: a space every few seconds while the page is read, then the JSON. A phone gives up on a
        request that is silent for 60 seconds (seen on the first real scan: read in 64 s, and the phone had already stopped waiting)."""
        try:
            got = {}
            side = threading.Thread(target=lambda: got.update(marks=ai_marks(im)), daemon=True); side.start()      # the chords and the road map, read while homr reads the notes. For kind "line" too: leaving it out was tried on 28 Dec 2026 and lost a 1st ending, a segno and an end repeat whenever the lined-up reading slipped (tools/scan_gate.py --kind line); it costs no time, only one question
            log = open(os.path.join(work, "homr.log"), "w")
            for single in ((True,) if kind in ("line", "chords") else (False, True)):      # not said: read as homr sees it, and again staff by staff when only some of its staves are pairs
                if single and kind not in ("line", "chords") and (kind == "piano" or not mixed_page(os.path.join(work, "page.txt"))): break
                how = single
                p = subprocess.Popen(homr_cmd(["--no-title", "--write-staff-positions", page], single), cwd=work, stdout=log, stderr=subprocess.STDOUT)
                while p.poll() is None:
                    if time.time() - t0 > TIMEOUT:
                        p.kill(); yield json.dumps(dict(ok=False, error="Reading that page took too long. Try a sharper photo with less around the edges.")); return
                    time.sleep(1)
                    if int(time.time() - t0) % 5 == 0: yield " "
            log.close(); out = os.path.join(work, "page.musicxml"); first, try_note = src, ""
            if not os.path.exists(out) and CLEAN_ON and not fix and time.time() - t0 < 80:      # nothing found: once more with the photo cleaned up, before the student is sent back
                first = clean_photo(src); sized(first).save(page); t_2 = time.time(); try_note = " cleaned after nothing"
                p = subprocess.Popen(homr_cmd(["--no-title", "--write-staff-positions", page], how), cwd=work, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
                while p.poll() is None:
                    if time.time() - t_2 > 80: p.kill(); break
                    time.sleep(1)
                    if int(time.time() - t_2) % 5 == 0: yield " "
            if not os.path.exists(out):
                tail = open(os.path.join(work, "homr.log"), errors="ignore").read()[-300:].replace("\n", " ")
                print("homr gave no reading (exit %s): %s" % (p.returncode, tail), flush=True)
                yield json.dumps(dict(ok=False, error="The reader could not find music on that page. Lay the page flat, light it evenly, fill the photo with it, and try again.")); return
            xml, placed = bar_places(open(out, encoding="utf-8").read(), page)      # first of all: homr's places are comments, and any parsing drops them. Only this first reading's places are places on the photo
            xml, key_note = carry_key(xml)      # a key or clef printed on the first line only (see carry_key)
            bars, notes = xml.count("<measure "), len(re.findall(r"<note>(?!<rest)", xml))
            if not notes: yield json.dumps(dict(ok=False, error="The reader found staves but no notes. Take the photo again, closer and sharper.")); return
            if LINES_ON and kind != "piano":      # every staff line read again on its own, enlarged (see line_merge); never on a page the person called piano (see lines_pass, 26 Dec)
                t_l = time.time()
                lm = threading.Thread(target=lambda: got.update(lines=lines_pass(xml, first, work, t0 + REQUEST_LIMIT - 70, hard > 1)), daemon=True); lm.start()
                while lm.is_alive():
                    lm.join(4)
                    if lm.is_alive(): yield " "
                xml, line_note = got.get("lines") or (xml, "lines: none")
                line_note += " (%.0f s)" % (time.time() - t_l)
                bars, notes = xml.count("<measure "), len(re.findall(r"<note>(?!<rest)", xml))
            else: line_note = "lines: off" if not LINES_ON else "lines: skipped (piano)"
            line_note = "try %d%s%s; " % (hard, " cleaned" if fix else "", try_note) + line_note
            if key_note: line_note += "; " + key_note
            line_note += "; places %d" % placed
            if picked: line_note += "; " + picked
            while side.is_alive() and time.time() - t0 < TIMEOUT + 30:      # the model is usually done long before homr
                side.join(5)
                if side.is_alive(): yield " "
            marks = got.get("marks")
            if REST_FIX and "<multiple-rest>" in xml and REQUEST_LIMIT - (time.time() - t0) > 90:      # the numbers over the long rests, before anything is lined up with the bars
                t_m = time.time(); rs = threading.Thread(target=lambda: got.update(rests=ai_rests(first, work, xml, 25)), daemon=True); rs.start()
                while rs.is_alive() and time.time() - t_m < 30:
                    rs.join(4)
                    if rs.is_alive(): yield " "
                if got.get("rests"):
                    xml, rnote0 = got["rests"]
                    if rnote0: line_note += "; " + rnote0
                    bars = xml.count("<measure ")
            t1 = time.time(); xml0 = xml
            budget = min(ANNOTATE_WAIT + 5, max(0, REQUEST_LIMIT - (time.time() - t0)))      # never past the request limit, or the whole reading is lost (a floor of 30 s here could run a slow page to 300 s)
            chk = threading.Thread(target=lambda: got.update(ann=ai_annotate(im, xml0, wait=budget - 5)), daemon=True); chk.start(); hp = threading.Thread(target=lambda: got.update(ink=None if kind == "piano" else ai_ink(im, xml0, min(60, budget - 5))), daemon=True); hp.start()      # one pass over homr's own bars: chords, road map and note check
            while chk.is_alive() and time.time() - t1 < budget:
                chk.join(5)
                if chk.is_alive(): yield " "
            a_marks, flags, a_err, _raw = got.get("ann") or (None, None, "timeout after %d s" % int(time.time() - t1), "")
            if a_marks:
                xml, tnote = fix_time(xml, a_marks.get("time"))      # the printed time signature, where homr only guessed it (2/2 for 4/4)
                if tnote: line_note += "; " + tnote
            if a_marks and marks and not a_marks.get("title"): a_marks["title"] = head_words(marks.get("title"))      # the other question may have seen the title
            if a_marks: marks = merge_road(a_marks, marks)      # the reading lined up with homr's bars wins; signs only the other one saw are kept
            left = REQUEST_LIMIT - (time.time() - t0) - 10
            if left > 20 and REPAIR_MAX:      # bars that do not add up, written out from a close picture of their line
                t_r = time.time(); rp = threading.Thread(target=lambda: got.update(rep=ai_repair(first, work, xml, left - 5)), daemon=True); rp.start()
                while rp.is_alive() and time.time() - t_r < left:
                    rp.join(4)
                    if rp.is_alive(): yield " "
                fixes, rnote = got.get("rep") or ([], "repair: out of time")
                if rnote: line_note += "; " + rnote + " (%.0f s)" % (time.time() - t_r)
                if fixes:
                    nb = xml.count("<measure ")
                    flags = flags or {"v": 1, "n": nb, "bars": nb, "flags": []}
                    if flags.get("bars") == nb:
                        mine = {f[0] for f in fixes}
                        flags["flags"] = [f for f in flags.get("flags", []) if f[0] not in mine] + fixes
                        flags["flags"].sort(key=lambda f: f[0])
            if "</score-partwise>" in xml: xml = xml.replace("</score-partwise>", "<aam-lines>" + re.sub(r"[^A-Za-z0-9 :()._-]", "", line_note)[:200] + "</aam-lines></score-partwise>", 1)
            if a_err and "</score-partwise>" in xml: xml = xml.replace("</score-partwise>", "<aam-ai-error>" + re.sub(r"[^A-Za-z0-9 :()._,;'?!-]", "", a_err)[:400] + "</aam-ai-error></score-partwise>", 1)
            if marks and "</score-partwise>" in xml:
                blob = json.dumps(marks, separators=(",", ":")).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                xml = xml.replace("</score-partwise>", "<aam-marks>" + blob + "</aam-marks></score-partwise>", 1)
            if hp.is_alive(): hp.join(max(0, min(8, REQUEST_LIMIT - (time.time() - t0) - 5)))
            if got.get("ink") and "</score-partwise>" in xml:
                xml = xml.replace("</score-partwise>", "<aam-ink>" + json.dumps(got["ink"], separators=(",", ":")).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;") + "</aam-ink></score-partwise>", 1)
            if flags: flags["v"] = 2      # v2 (15 Dec 2026): the bar repair counts a line's printed bars only (bars_off), so every flag is on its own measure; v1's repair flags on a line opening with an empty measure sit one measure early, and the player moves them
            if flags and "</score-partwise>" in xml:
                xml = xml.replace("</score-partwise>", "<aam-flags>" + json.dumps(flags, separators=(",", ":")) + "</aam-flags></score-partwise>", 1)
            kinds = {}
            for f in (flags or {}).get("flags", []): kinds[f[1]] = kinds.get(f[1], 0) + 1
            two = bool(re.search(r"<staves>\s*[2-9]", xml)); has_ch = any(str(b.get("chords") or b.get("ch") or "").strip() for ln in (marks or {}).get("lines", []) if isinstance(ln, dict) for b in ln.get("bars", []) if isinstance(b, dict))
            fits = "" if not kind else "fits" if (kind == "piano") == two and (kind != "chords" or has_ch or not marks) and (kind != "line" or not has_ch) else "differs (%s, %s)" % ("two staves" if two else "one staff", "chords" if has_ch else "no chords")
            print("read a page: kind %s%s, %d bars, %d notes, %.0f s, %s, marks %s%s, check %s" % (kind or "not said", " " + fits if fits else "", bars, notes, time.time() - t0, line_note, "yes" if marks else "no",
                  " (lined up)" if a_marks else (" (counted, annotate: %s)" % a_err),
                  ("%d flagged %s" % (len(flags["flags"]), json.dumps(kinds, sort_keys=True))) if flags else "no"), flush=True)      # counts only: never the music
            done.append(1)
            back = None
            if free:
                back = secrets.token_hex(12)
                with _lock: _receipts[back] = (day, h)
            yield json.dumps(dict(ok=True, back=back, musicxml=xml, bars=bars, notes=notes, marks=bool(marks), checked=bool(flags), seconds=round(time.time() - t0, 1)))
        except Exception as e:
            print("reading failed: %s" % str(e)[:200].replace("\n", " "), flush=True)
            yield json.dumps(dict(ok=False, error="The reader had a problem with that page. Try once more; if it happens again, tell your teacher."))
        finally:
            give_back()
            shutil.rmtree(work, ignore_errors=True)

    resp = app.response_class(reading(), mimetype="application/json"); resp.headers["X-Accel-Buffering"] = "no"
    return resp

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
