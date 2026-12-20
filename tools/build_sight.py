#!/usr/bin/env python3
"""Sight-reading page: write its LEVELS from the booklets themselves.

Each unit of a booklet becomes one level. A level may only use what the book has taught up to that unit, so the
vocabulary is not typed in by hand: it is read from the numbered lines of the unit (tools/build_beginner.py):
the written notes, the note lengths, the rests, the time signatures, the keys, the dynamics and the biggest leap.

  python3 tools/build_sight.py            rewrite the block between the LEVELS markers in sight/sight.html
  python3 tools/build_sight.py --print    show the levels and change nothing

Run it again after any change to a booklet's units.
"""
import json, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PAGE = os.path.join(ROOT, "sight", "sight.html")

PROBE = r'''
import json, re, sys
import build_beginner as G
import gen_study as g
out = []
for u in G.UNITS:
    U = dict(title=u["title"], new=[], pitches=set(), lens=set(), rests=set(), meters={}, keys={}, dyn=set(), leap=0, slur=False)
    for ly, name, tip in u["notes"]:
        m = re.match(r"^([a-g])(is|es)?([',]*)$", ly)
        U["new"].append([g.Note(m.group(1).upper(), {"is": 1, "es": -1, None: 0}[m.group(2)], 3 + m.group(3).count("'") - m.group(3).count(",")).midi, name])
    for it in u["lines"]:
        if it["type"] != "line" or it.get("rhythm") or it.get("quiz") or it.get("badge"): continue
        for d in re.findall(r"\\(pp|p|mp|mf|f|ff)\b", it["music"]): U["dyn"].add(d)
        if "\\<" in it["music"] or "\\>" in it["music"]: U["dyn"].add("hairpin")
        music = G.flatten(it["music"])
        if music is None: continue
        drone = it["title"].lower().startswith("long tone")
        num, den = [int(x) for x in it["time"].split("/")]
        if not drone: U["meters"][it["time"]] = U["meters"].get(it["time"], 0) + 1; U["keys"][it["key"]] = U["keys"].get(it["key"], 0) + 1
        dur, trip, prev = "4", 0, None
        for tok in music.replace("|", " ").split():
            if tok == "~": continue
            if tok == "\\tuplet": trip = -1; continue
            if trip == -1 and tok in ("3/2", "{"): trip = 3 if tok == "{" else -1; continue
            if tok == "}": continue
            if "(" in tok: U["slur"] = True
            tok = G.STRIP.sub("", tok)
            if not tok: continue
            m = re.match(r"^r(\d+\.?)?$", tok)
            if m:
                dur = m.group(1) or dur
                if not drone: U["rests"].add(G.BEATS[dur])
                prev = None; continue
            m = G.LTOK.match(tok)
            if not m: continue
            if m.group(4): dur = m.group(4)
            midi = g.Note(m.group(1).upper(), {"is": 1, "es": -1, None: 0}[m.group(2)], 3 + m.group(3).count("'") - m.group(3).count(",")).midi
            U["pitches"].add(midi)
            if not drone:
                U["lens"].add(round(G.BEATS[dur] * (2.0 / 3 if trip else 1.0), 4))
                if prev is not None: U["leap"] = max(U["leap"], abs(midi - prev))
                prev = midi
            if trip > 0: trip -= 1
    for k in ("pitches", "lens", "rests", "dyn"): U[k] = sorted(U[k])
    out.append(U)
print("@@" + json.dumps(out))
'''

def probe(args):
    r = subprocess.run([sys.executable, "-c", PROBE] + args, cwd=HERE, capture_output=True, text=True)
    if r.returncode: sys.exit("build_sight: could not read the booklet %s\n%s" % (args, r.stderr[-2000:]))
    return json.loads(r.stdout.split("@@", 1)[1])

def levels(units, book, start=None):
    """Units -> levels: everything is cumulative except `new` (this unit's notes) and `now` (what this unit itself practises most)."""
    acc = dict(start or dict(pitches=[], lens=[], rests=[], dyn=[], meters=[], keys=[], leap=0, slur=False)); out = []
    for k, u in enumerate(units, 1):
        acc = dict(pitches=sorted(set(acc["pitches"]) | set(u["pitches"])), lens=sorted(set(acc["lens"]) | set(u["lens"])), rests=sorted(set(acc["rests"]) | set(u["rests"])),
                   dyn=sorted(set(acc["dyn"]) | set(u["dyn"])), meters=acc["meters"] + [m for m in u["meters"] if m not in acc["meters"]],
                   keys=acc["keys"] + [x for x in u["keys"] if x not in acc["keys"]], leap=max(acc["leap"], u["leap"]), slur=acc["slur"] or u["slur"])
        prev = out[-1] if out else (start or {})
        out.append(dict(book=book, unit=k, title=u["title"], new=[n for n, _ in u["new"]], newNames=[nm for _, nm in u["new"]],
                        newLens=[x for x in u["lens"] if x not in (prev.get("lens") or [])], nowKeys=sorted(u["keys"], key=lambda x: -u["keys"][x]), nowMeters=sorted(u["meters"], key=lambda x: -u["meters"][x]), **acc))
    return out

KEY_NAME = {"c": "C", "g": "G", "f": "F", "d": "D", "bb": "B♭", "a": "A", "e": "E", "eb": "E♭", "am": "A minor", "em": "E minor",
            "dm": "D minor", "gm": "G minor"}
LEN_NAME = {4.0: "whole notes", 3.0: "dotted half notes", 2.0: "half notes", 1.5: "dotted quarter notes", 1.0: "quarter notes",
            0.75: "dotted eighth notes", 0.5: "eighth notes", 0.3333: "triplets", 0.25: "sixteenth notes"}
METER_NAME = {"2/2": "cut time"}
DYN_ORDER = ["pp", "p", "mp", "mf", "f", "ff"]

def and_list(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]

def finish(ls):
    """Name each level by what it adds to the reading (Alex, 20 Dec 2026: the booklet unit titles, e.g. "Warm-up: loud and soft",
    said nothing about the level), write a one-line summary of everything it uses, and drop a level that adds nothing new to read
    (Book 2's chromatic scale and showpiece units) so no two levels are the same."""
    names = {}
    for l in ls:
        for m, nm in zip(l["new"], l["newNames"]): names.setdefault(m, nm)
    out, prev = [], None
    for l in ls:
        p = prev or dict(pitches=[], lens=[], keys=[], meters=[], dyn=[], slur=False)
        notes = [nm for m, nm in zip(l["new"], l["newNames"]) if m not in p["pitches"]]
        keys = [KEY_NAME.get(k, k) for k in l["keys"] if k not in p["keys"]]
        meters = [METER_NAME.get(m, m + " time") for m in l["meters"] if m not in p["meters"]]
        lens = [LEN_NAME[d] for d in l["lens"] if d not in p["lens"] and d in LEN_NAME]
        dyn = [d for d in DYN_ORDER if d in l["dyn"] and d not in p["dyn"]]
        if prev is not None and not (notes or keys or meters or lens or dyn):
            continue                                       # nothing new to read: same as the level before
        parts = []
        if notes: parts.append(("First notes: " if prev is None else "New notes: ") + and_list(notes))
        if prev is not None:
            if meters: parts.append(and_list(meters))
            if lens: parts.append(and_list(lens))
            if keys: parts.append(("Keys of " if len(keys) > 1 else "Key of ") + and_list(keys))
        if dyn and len(parts) < 2:
            ds = [d for d in DYN_ORDER if d in l["dyn"]]
            parts.append("Loud and soft: " + ds[0] + " to " + ds[-1] if len(ds) > 2 else "Loud and soft")
        name = " · ".join(parts[:3]); name = name[0].upper() + name[1:]
        ds = [d for d in DYN_ORDER if d in l["dyn"]]
        rh = [LEN_NAME[d] for d in sorted(l["lens"], reverse=True) if d in LEN_NAME]
        short = [x.replace(" notes", "") for x in rh]
        rhythms = (and_list(short) + " notes") if len(rh) <= 4 else rh[0] + " down to " + rh[-1]
        ks = [KEY_NAME.get(k, k) for k in l["keys"]]; minors = [k for k in ks if "minor" in k]
        keytxt = and_list(ks) if len(ks) <= 5 else ("%d major keys and %d minor key%s" % (len(ks) - len(minors), len(minors), "" if len(minors) == 1 else "s")) if minors else "%d major keys" % len(ks)
        summary = ["%d notes, %s to %s" % (len(l["pitches"]), names.get(l["pitches"][0], ""), names.get(l["pitches"][-1], "")),
                   "Keys: " + keytxt, "Time: " + and_list([METER_NAME.get(m, m) for m in l["meters"]]), "Rhythms: " + rhythms]
        if ds: summary.append("Dynamics: " + (ds[0] + " to " + ds[-1] if len(ds) > 2 else and_list(ds)))
        l = dict(l, name=name, summary=summary)
        out.append(l); prev = l
    return out

def build():
    sax1 = levels(probe(["alto"]), "Beginner Booklet")
    sax2 = levels(probe(["alto", "--book2"]), "Book 2", start=sax1[-1])
    flute = levels(probe(["flute"]), "Beginner Booklet")
    return dict(sax=finish(sax1 + sax2), flute=finish(flute))

if __name__ == "__main__":
    data = build()
    if "--print" in sys.argv:
        for inst, ls in data.items():
            for i, l in enumerate(ls, 1):
                print("%-5s %2d  %-60s | %s" % (inst, i, l["name"], " · ".join(l["summary"]))); continue
                print("%-5s %2d  %-14s U%-2d %-44s notes %2d (%d-%d) new %s  lens %s rests %s  meters %s  keys %s  leap %d dyn %s" % (inst, i, l["book"], l["unit"], l["title"][:44], len(l["pitches"]), l["pitches"][0], l["pitches"][-1], l["new"], l["lens"], l["rests"], l["nowMeters"], l["nowKeys"], l["leap"], l["dyn"]))
        sys.exit()
    src = open(PAGE, encoding="utf-8").read()
    a, b = "/* LEVELS: written by tools/build_sight.py */", "/* END LEVELS */"
    assert src.count(a) == 1 and src.count(b) == 1, "LEVELS markers not found in sight/sight.html"
    i, j = src.index(a) + len(a), src.index(b)
    src = src[:i] + "\n  var LEVELS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n  " + src[j:]
    open(PAGE, "w", encoding="utf-8").write(src)
    print("sight/sight.html: %s" % ", ".join("%s %d levels" % (k, len(v)) for k, v in data.items()))
