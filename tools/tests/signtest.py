#!/usr/bin/env python3
"""Sharps, flats and naturals across line readings (scan/app.py, 15 Dec 2026): merge_signs, drop_line_keys and the AI bar repair's "pitch"
bars, on made-up readings (our own notes, no page). Prints one JSON object: {"name": [ok, detail], ...}. Run by tools/check_features.js
(group leadfix); on its own: python3 tools/tests/signtest.py"""
import io, json, os, sys, tempfile
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ["ANTHROPIC_API_KEY"] = "signtest-mock"
sys.path.insert(0, os.path.join(ROOT, "scan"))
import app as A

STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def bar(notes, key=None):
    """'G4 A4 B4n C5' -> a <measure> of eighth notes. A note is written with its sounding alteration: '#' sharp, 'b' flat, nothing natural."""
    m = ET.Element("measure")
    if key is not None:
        at = ET.SubElement(m, "attributes"); k = ET.SubElement(at, "key"); ET.SubElement(k, "fifths").text = str(key)
    for t in notes.split():
        n = ET.SubElement(m, "note"); p = ET.SubElement(n, "pitch")
        ET.SubElement(p, "step").text = t[0]
        a = 1 if "#" in t else -1 if "b" in t[1:] else 0
        if a: ET.SubElement(p, "alter").text = str(a)
        ET.SubElement(p, "octave").text = t[-1]
        ET.SubElement(n, "duration").text = "1"; ET.SubElement(n, "type").text = "eighth"
    return m


def names(m):
    return " ".join(st + ("#" if a > 0 else "b" if a < 0 else "") + str(oc) for _, st, oc, a in A._pitched(m))


out = {}
def check(name, ok, detail): out[name] = [bool(ok), detail]

F = -1      # key of F: one flat
# 1. a natural only another reading saw is taken, and holds for the same note later in the bar that the other reading did not line up
kept = [bar("G4 A4 Bb4 C5 D5 Bb4 A4 G4")]
t, mk = A.merge_signs(kept, [[bar("G4 A4 B4 C5 E5 F5 G5 A5")]], F)
check("taken and carried", names(kept[0]) == "G4 A4 B4 C5 D5 B4 A4 G4" and t == 2 and kept[0].get("aam-pitch") == "1", names(kept[0]))
# 2. ... but not past the place where the reading that saw it reads the key's note again (a printed flat after the natural)
kept = [bar("Bb4 C5 Bb4 D5 Bb4")]
A.merge_signs(kept, [[bar("B4 C5 Bb4 D5 Bb4")]], F)
check("carry stops at a restored flat", names(kept[0]) == "B4 C5 Bb4 D5 Bb4", names(kept[0]))
# 3. a sign seen by one reading of three, against two that read the key's note, is left out (a courtesy natural read as a sharp)
kept = [bar("C5 D5 E5 F5")]
t, mk = A.merge_signs(kept, [[bar("C#5 D5 E5 F5")], [bar("C5 D5 E5 F5")]], F)
check("outvoted sign left", names(kept[0]) == "C5 D5 E5 F5" and t == 0 and kept[0].get("aam-pitch") == "1", names(kept[0]))
# 4. one reading against the kept one: the sign wins the tie
kept = [bar("D5 E5 F5 G5")]
A.merge_signs(kept, [[bar("D5 Eb5 F5 G5")]], F)
check("sign wins a tie", names(kept[0]) == "D5 Eb5 F5 G5", names(kept[0]))
# 5. two readings with different signs on one note: left as read, and the bar marked for the AI
kept = [bar("D5 E5 F5 G5")]
t, mk = A.merge_signs(kept, [[bar("D5 Eb5 F5 G5")], [bar("D5 E#5 F5 G5")]], F)
check("different signs left", names(kept[0]) == "D5 E5 F5 G5" and t == 0 and mk == 1, names(kept[0]))
# 6. a sign the kept reading saw itself is never taken away; a lone note matched out of context (a run of one) is not used
kept = [bar("A4 G#4 A4 B4")]
t, mk = A.merge_signs(kept, [[bar("A4 G4 A4 Bb4")], [bar("F4 G4 C5 D5")]], F)
check("own sign kept", names(kept[0]) == "A4 G#4 A4 B4" and t == 0, names(kept[0]))
kept = [bar("F4 A4 C5 E5")]
t, mk = A.merge_signs(kept, [[bar("G4 A4 D5 Eb5")]], F)
check("a run of one is not used", names(kept[0]) == "F4 A4 C5 E5" and t == 0 and mk == 0, names(kept[0]))
# 7. bars that agree are not marked
kept = [bar("F4 G4 A4 Bb4"), bar("C5 D5 E5 F5")]
t, mk = A.merge_signs(kept, [[bar("F4 G4 A4 Bb4"), bar("C5 D5 E5 F5")]], F)
check("agreeing bars unmarked", mk == 0 and t == 0, "%d marked" % mk)

# 8. a key change in the middle of a cut-out line (a natural read as a change to C major) is dropped; the notes keep their pitches
line = [bar("F4 A4 C5 F5", key=-1), bar("G4 B4 D5 F5", key=0), bar("Bb4 D5 F5 Bb5")]
d = A.drop_line_keys(line, -1)
check("mid-line key dropped", d == 1 and line[1].find("attributes/key") is None and line[0].find("attributes/key") is not None and names(line[1]) == "G4 B4 D5 F5",
      "%d dropped; %s" % (d, names(line[1])))

# 9. the AI bar repair: a bar marked aam-pitch that adds up is asked about after the bars that do not add up, and its answer comes back
#    as a "pitch" flag (sure 3); a bar that adds up and is not marked is not asked about
def score(ms):
    part = '<part id="P1">' + "".join(ET.tostring(m, encoding="unicode") for m in ms) + "</part>"
    return ('<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list>' + part + "</score-partwise>")
ms = [bar("F4 G4 A4 Bb4 C5 D5 E5 F5", key=-1), bar("G4 A4 B4 C5 D5 E5 F5 G5"), bar("A4 Bb4 C5 D5 E5 F5"), bar("C5 D5 E5 F5 G5 A5 Bb5 C6")]
for m in ms[:1]:
    at = m.find("attributes"); div = ET.Element("divisions"); div.text = "2"; at.insert(0, div)
    tm = ET.SubElement(at, "time"); ET.SubElement(tm, "beats").text = "4"; ET.SubElement(tm, "beat-type").text = "4"
ms[1].set("aam-pitch", "1")
xml = score(ms)
asked = {}
def urlopen(req, timeout=0, **kw):
    msg = json.loads(req.data.decode())["messages"][0]["content"][-1]["text"]; asked["text"] = msg
    ans = "2 | G4/e A4/e Bb4/e C5/e D5/e E5/e F5/e G5/e\n3 | A4/e Bb4/e C5/e D5/e E5/e F5/e G5/q"
    return io.BytesIO(json.dumps({"content": [{"type": "text", "text": ans}], "stop_reason": "end_turn"}).encode())
A.urllib.request.urlopen = urlopen
from PIL import Image
work = tempfile.mkdtemp(prefix="signtest-")
src = Image.new("RGB", (1200, 500), "white"); src.save(os.path.join(work, "page.png"))
json.dump([[0.5, 0.5, 0.9, 0.3]], open(os.path.join(work, "boxes.json"), "w"))
fixes, note = A.ai_repair(src, work, xml, 60)
txt = asked.get("text", "")
check("repair asks about the marked bar", "bar 2 (line 1, bar 2 of the line)" in txt and "differ in a sharp, flat or natural" in txt and "bar 3 (line 1, bar 3 of the line)" in txt
      and "bar 4 " not in txt and "bar 1 " not in txt, note)
check("repair answers a pitch flag", fixes == [[2, "pitch", 3, "G4/e A4/e Bb4/e C5/e D5/e E5/e F5/e G5/e"], [3, "rhythm", 3, "A4/e Bb4/e C5/e D5/e E5/e F5/e G5/q"]] and "(1 for a sign)" in note,
      json.dumps(fixes))
# ---- the critic's review of v18 (15 Dec 2026): four cases v18 got wrong for other music
import copy as _cp
kept = [bar("C5 C#5 D5 C5 E5 F5 G5 A5")]       # printed: a natural on the second C; the other readings missed it and carry the sharp
A.merge_signs(kept, [[bar("C5 C#5 D5 C#5 E5 F5 G5 A5")], [bar("C5 C#5 D5 C#5 E5 F5 G5 A5")]], 0)
check("natural the kept reading got right stays", names(kept[0]) == "C5 C#5 D5 C5 E5 F5 G5 A5", names(kept[0]))
line = [bar("C5 D5", 0), bar("C5 D5"), bar("G4 F#4", 1), bar("F#5 E5")]
ch = _cp.deepcopy(line); n = A.drop_line_keys(ch, 0, _cp.deepcopy(line))
check("a real key change the page reading also has is kept", n == 0 and [k.findtext("fifths") for k in ch[2].iter("key")] == ["1"], "dropped %s" % n)
fake = _cp.deepcopy(line); fake[2] = bar("G4 F4", 0); ch = _cp.deepcopy(line); n = A.drop_line_keys(ch, 0, fake)
check("a key change only the line reading made up is dropped", n == 1, "dropped %s" % n)
def _nt(step, o, d, ty, tm=None):
    s_ = "<note><pitch><step>%s</step><octave>%d</octave></pitch><duration>%d</duration><voice>1</voice><type>%s</type>" % (step, o, d, ty)
    if tm: s_ += "<time-modification><actual-notes>%d</actual-notes><normal-notes>4</normal-notes></time-modification>" % tm
    return s_ + "</note>"
ms_ = []
for i in range(1, 21):
    body = "".join(_nt("CDEFGA"[k], 5, 10, "16th", 6) for k in range(6)) + _nt("G", 5, 60, "quarter") * 3 if i <= 16 else (_nt("C", 5, 30, "eighth") * 3 + _nt("D", 5, 60, "quarter") * 3 if i == 18 else _nt("C", 5, 240, "whole"))
    pre = '<attributes><divisions>60</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' if i == 1 else ('<print new-system="yes"/>' if (i - 1) % 5 == 0 else "")
    ms_.append('<measure number="%d">%s%s</measure>' % (i, pre, body))
x_ = '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">' + "".join(ms_) + "</part></score-partwise>"
_bad, _full = A.bars_off(x_); sent = [b[0] for b in A.repair_order(_bad, _full)[:A.REPAIR_MAX]]
check("a bar of the wrong length is sent to the repair before bars that only hold real tuplets", sent[:1] == [18], str(sent[:5]))
CH_ = ["C", "F", "G7", "C", "Am", "Dm", "G7", "C"]
def _road(rs_at=None):
    return {"lines": [{"bars": [dict({"ch": CH_[li * 4 + j]}, **({"rs": True} if li * 4 + j + 1 == rs_at else {})) for j in range(4)]} for li in range(2)]}
r_ = A.merge_road(_road(), _road(rs_at=3)); b3 = r_["lines"][0]["bars"][2]
check("a start repeat in the middle of a line (its end repeat on a later page) is kept", bool(b3.get("rs")), json.dumps(b3))
# ---- the printed time signature (15 Dec 2026, Alex: "why is the scanner saying that Donna Lee is in cut time instead of 4/4"): homr reads only
# the bottom number and works out the top one from bar lengths, so a 4/4 read as "/2" came out 2/2. The AI's reading of the print wins when
# its bars are the same length; a signature with other bar lengths is left alone.
_x = '<score-partwise><part id="P1"><measure number="1"><attributes><divisions>2</divisions><time><beats>2</beats><beat-type>2</beat-type></time></attributes></measure><measure number="2"><attributes><time><beats>2</beats><beat-type>2</beat-type></time></attributes></measure></part></score-partwise>'
_y, _n = A.fix_time(_x, "4/4")
check("printed 4/4 replaces homr's 2/2 (same bar length), everywhere", _y.count("<beats>4</beats><beat-type>4</beat-type>") == 2 and "2/2" not in _y.replace("4/4", "") and "read as 2/2" in _n, _n)
check("a printed signature with other bar lengths is left alone", A.fix_time(_x, "3/4")[0] == _x, "")
check("6/8 printed where homr wrote 3/4 (same length) is used", "<beats>6</beats><beat-type>8</beat-type>" in A.fix_time(_x.replace("<beats>2</beats><beat-type>2</beat-type>", "<beats>3</beats><beat-type>4</beat-type>"), "6/8")[0], "")
_rt, _nb = A.reading_text(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "mymusic", "scan-tidy.musicxml")).read(), with_lines=True)
for _txt, _want in (("TIME: 4/4", "4/4"), ("TIME: C", "4/4"), ("TIME: cut", "2/2"), ("TIME: \u00a2", "2/2"), ("TIME: 6/8", "6/8")):
    _m = A.parse_annotation("TITLE: x\nTEMPO: none\n" + _txt + "\n" + "\n".join("%d | C | | |" % i for i in range(1, _nb + 1)), _rt, _nb)[0]
    check("the AI's TIME line '%s' reads as %s" % (_txt, _want), _m and _m.get("time") == _want, str(_m and _m.get("time")))
print(json.dumps(out))
