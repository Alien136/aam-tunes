#!/usr/bin/env python3
"""The sight-reading levels: a curriculum of their own, not tied to any booklet (Alex, 21 Dec 2026).

One ladder for every instrument: keys, time signatures, rhythms, dynamics, line length, speed and help come in at the
same level for every instrument (as the exam boards do across the woodwinds). Only the notes differ: each instrument
has its own note ladder (NOTES), so a new instrument is one more table.

Sections of ten levels. In every section the first eight levels each add one thing, level 9 is a speed round and
level 10 is the section check (16 bars, everything in the section). Sections 1-8 (80 levels) use what the line engine
can write today. Sections 9 and 10 (ties and offbeats; accidentals and articulation) come once the engine writes them.

  python3 tools/sight_curriculum.py      print the levels
"""

SECTIONS = ["First notes", "Keys of G and F", "The whole staff", "Flat keys and the full range",
            "Compound time and high notes", "Sixteenths and far keys", "Every key", "Up to speed"]

# Written pitches (MIDI) and the names students read. Each instrument's ladder: level -> notes added at that level.
NAME = {52: "Low E", 53: "Low F", 54: "Low F♯", 55: "Low G", 56: "Low G♯", 57: "Low A", 58: "Low B♭", 59: "Low B", 60: "Low C", 61: "Low C♯", 62: "Low D", 63: "Low E♭", 64: "E", 65: "F", 66: "F♯", 67: "G",
        68: "G♯", 69: "A", 70: "B♭", 71: "B", 72: "C", 73: "C♯", 74: "D", 75: "E♭", 76: "Upper E", 77: "Upper F",
        78: "Upper F♯", 79: "Upper G", 80: "Upper G♯", 81: "Upper A", 82: "Upper B♭", 83: "Upper B", 84: "Upper C",
        85: "High C♯", 86: "High D", 87: "High E♭", 88: "High E", 89: "High F", 90: "High F♯", 91: "High G",
        92: "High G♯", 93: "High A"}
COMMON = {1: [71, 69, 67], 2: [72], 3: [74], 5: [65, 64], 6: [62], 11: [66], 13: [76], 14: [78, 79], 16: [70], 17: [77],
          18: [60], 22: [73], 23: [81], 24: [83, 84], 31: [63, 75, 82], 34: [68, 80], 36: [61]}
NOTES = {
    "sax": {**COMMON, 37: [59, 58], 46: [85, 86], 47: [87], 52: [88, 89]},        # written range low B♭ to high F
    "flute": {**COMMON, 37: [85, 86], 46: [87, 88], 47: [89, 90], 52: [91, 92, 93]},  # low C up to high A
    # Clarinet (25 Dec 2026; Alex checks the order): open G and down through the low register to low E, over the break at
    # level 14, the top of the staff by level 24, B♭ in the staff (the throat note) only with the key of B♭, then up to high F.
    # The sharps and flats arrive at the same levels as for the other instruments, so the keys do too.
    "clarinet": {1: [67, 65, 64], 2: [62], 3: [60], 5: [69, 59], 6: [57, 55], 11: [66, 54], 13: [53, 52], 14: [71, 72],
                 16: [58], 17: [74, 76], 18: [77], 22: [61, 73], 23: [78, 79], 24: [81], 31: [63, 75, 70], 34: [56, 68, 80],
                 36: [83], 37: [82, 84], 46: [85, 86], 47: [87], 52: [88, 89]},
}
# Level names that differ for an instrument (the rest come from LADDER; where LADDER names sax and flute, clarinet reads sax).
NAMES = {"clarinet": {1: "G, F and E", 2: "New note: Low D", 3: "New note: Low C", 5: "New notes: A and Low B",
                      6: "New notes: Low A and Low G", 13: "New notes: Low F and Low E", 14: "Over the break: B and C",
                      16: "Low B♭ and the key of F", 17: "New notes: D and Upper E", 18: "Upper F and octave leaps",
                      23: "New notes: Upper F♯ and Upper G", 24: "New note: Upper A", 36: "New note: Upper B",
                      37: "New notes: Upper B♭ and Upper C"}}

W, DH, H, DQ, Q, DE, E, T, S = 4.0, 3.0, 2.0, 1.5, 1.0, 0.75, 0.5, 0.3333, 0.25

# One row per level: what it adds. keys/meters/lens/rests/dyn add to what came before; "now" keys and meters are
# the ones the level leans on; "focus" lens are the rhythms it leans on (the engine prefers bars that use them).
LADDER = {
    # 1 First notes
    1: dict(name="B, A and G", keys=["c"], meters=["4/4"], lens=[W, H, Q]),
    2: dict(name="New note: C"),
    3: dict(name="New note: D"),
    4: dict(name="Rests", rests=[Q, H], focus=[]),
    5: dict(name="New notes: F and E"),
    6: dict(name="New note: Low D"),
    7: dict(name="Skips", leap=7),
    8: dict(name="Dotted half notes and 3/4 time", lens=[DH], rests=[DH], meters=["3/4"], nowm=["3/4"]),
    # 2 Keys of G and F
    11: dict(name="F♯ and the key of G", keys=["g"], now=["g"]),
    12: dict(name="Eighth notes", lens=[E]),
    13: dict(name="New note: Upper E"),
    14: dict(name="New notes: Upper F♯ and Upper G", now=["g"]),
    15: dict(name="Loud and soft: p and f", dyn=["p", "f"]),
    16: dict(name="B♭ and the key of F", keys=["f"], now=["f"]),
    17: dict(name="New note: Upper F", now=["f", "c"]),
    18: dict(name="Low C and octave leaps", leap=12),
    # 3 The whole staff
    21: dict(name="Dotted quarter notes", lens=[DQ]),
    22: dict(name="C♯ and the key of D", keys=["d"], now=["d"]),
    23: dict(name="New note: Upper A"),
    24: dict(name="New notes: Upper B and Upper C"),
    25: dict(name="mp and mf", dyn=["mp", "mf"]),
    26: dict(name="2/4 time", meters=["2/4"], nowm=["2/4"]),
    27: dict(name="Eighth rests", rests=[E]),
    28: dict(name="A minor and E minor", keys=["am", "em"], now=["am", "em"]),
    # 4 Flats and low notes
    31: dict(name="E♭ and the key of B♭", keys=["bb"], now=["bb"]),
    32: dict(name="Crescendo and diminuendo", dyn=["hairpin"]),
    33: dict(name="D minor and G minor", keys=["dm", "gm"], now=["dm", "gm"]),
    34: dict(name="G♯ and the key of A", keys=["a"], now=["a", "am"]),
    35: dict(name="Cut time", meters=["2/2"], nowm=["2/2"]),
    36: dict(name="New note: Low C♯", now=["d", "a"]),
    37: dict(name={"sax": "New notes: Low B and Low B♭", "flute": "New notes: High C♯ and High D"}),
    38: dict(name="pp and ff", dyn=["pp", "ff"]),
    # 5 Compound time and high notes
    41: dict(name="6/8 time", meters=["6/8"], nowm=["6/8"]),
    42: dict(name="The key of E♭", keys=["eb"], now=["eb"]),
    43: dict(name="C minor", keys=["cm"], now=["cm"]),
    44: dict(name="B minor", keys=["bm"], now=["bm"]),
    45: dict(name="Triplets", lens=[T]),
    46: dict(name={"sax": "New notes: High C♯ and High D", "flute": "New notes: High E♭ and High E"}),
    47: dict(name={"sax": "New note: High E♭", "flute": "New notes: High F and High F♯"}),
    48: dict(name="F♯ minor", keys=["f#m"], now=["f#m"]),
    # 6 Sixteenths and far keys
    51: dict(name="Sixteenth notes", lens=[S]),
    52: dict(name={"sax": "New notes: High E and High F", "flute": "New notes: High G, High G♯ and High A"}),
    53: dict(name="The key of E", keys=["e"], now=["e"]),
    54: dict(name="C♯ minor", keys=["c#m"], now=["c#m"]),
    55: dict(name="The key of A♭", keys=["ab"], now=["ab"]),
    56: dict(name="F minor", keys=["fm"], now=["fm"]),
    57: dict(name="Dotted eighth and sixteenth", lens=[DE], rests=[S]),
    58: dict(name="Leaps past the octave", leap=19),
    # 7 Every key
    61: dict(name="Sharp keys: G, D, A and E", now=["g", "d", "a", "e"]),
    62: dict(name="Flat keys: F, B♭, E♭ and A♭", now=["f", "bb", "eb", "ab"]),
    63: dict(name="Minor keys with sharps", now=["em", "bm", "f#m", "c#m"]),
    64: dict(name="Minor keys with flats", now=["dm", "gm", "cm", "fm"]),
    65: dict(name="Every major key", now=["c", "g", "d", "a", "e", "f", "bb", "eb", "ab"]),
    66: dict(name="Every minor key", now=["am", "em", "bm", "f#m", "c#m", "dm", "gm", "cm", "fm"]),
    67: dict(name="Every time signature", nowm=["4/4", "3/4", "2/4", "2/2", "6/8"]),
    68: dict(name="Every rhythm", focus=[DQ, T, S, DE]),
    # 8 Up to speed
    71: dict(name="Keep the beat yourself"),
    72: dict(name="Sharp keys, faster", now=["g", "d", "a", "e"]),
    73: dict(name="Flat keys, faster", now=["f", "bb", "eb", "ab"]),
    74: dict(name="Minor keys, faster", now=["am", "em", "bm", "f#m", "c#m", "dm", "gm", "cm", "fm"]),
    75: dict(name="6/8, faster", nowm=["6/8"]),
    76: dict(name="Cut time, faster", nowm=["2/2"]),
    77: dict(name="Triplets, faster", focus=[T]),
    78: dict(name="Sixteenths, faster", focus=[S, DE]),
}

KEY_NAME = {"c": "C", "g": "G", "d": "D", "a": "A", "e": "E", "f": "F", "bb": "B♭", "eb": "E♭", "ab": "A♭",
            "am": "A minor", "em": "E minor", "bm": "B minor", "f#m": "F♯ minor", "c#m": "C♯ minor",
            "dm": "D minor", "gm": "G minor", "cm": "C minor", "fm": "F minor"}
LEN_NAME = {4.0: "whole", 3.0: "dotted half", 2.0: "half", 1.5: "dotted quarter", 1.0: "quarter", 0.75: "dotted eighth",
            0.5: "eighth", 0.3333: "triplets", 0.25: "sixteenth"}
METER_NAME = {"2/2": "cut time"}
DYN_ORDER = ["pp", "p", "mp", "mf", "f", "ff"]


def and_list(xs):
    xs = list(xs)
    return xs[0] if len(xs) == 1 else ", ".join(xs[:-1]) + " and " + xs[-1]


def tempo_hi(n):
    """Fastest quarter note a level may set (60 is always the slowest). Rises by section; the speed round adds 8."""
    sec, k = (n - 1) // 10, (n - 1) % 10 + 1
    base = [84, 92, 100, 104, 108, 112, 116, 120][sec]
    if sec == 7:
        base += (k - 1) * 2                           # Up to speed: 120 to 138
    return base + (8 if k == 9 else 0)


def span(n):
    """How many scale notes one line may use (the window slides through the range)."""
    return 5 if n <= 3 else 6 if n <= 6 else 8 if n <= 20 else 10 if n <= 30 else 11 if n <= 40 else 12 if n <= 50 else 13 if n <= 60 else 14


def build(inst):
    names = {}
    acc = dict(pitches=[], lens=[], rests=[], dyn=[], meters=[], keys=[], leap=4)
    out = []
    for n in range(1, len(SECTIONS) * 10 + 1):
        sec, k = (n - 1) // 10, (n - 1) % 10 + 1
        row = dict(LADDER.get(n, {}))
        new = NOTES[inst].get(n, [])
        for p in new:
            names[p] = NAME[p]
        if n <= 3: acc["leap"] = 4
        elif n <= 6: acc["leap"] = 5
        elif n <= 17: acc["leap"] = max(acc["leap"], 8 if n >= 8 else 7)
        prev_lens = list(acc["lens"])
        acc = dict(pitches=sorted(set(acc["pitches"]) | set(new)), lens=sorted(set(acc["lens"]) | set(row.get("lens", []))),
                   rests=sorted(set(acc["rests"]) | set(row.get("rests", []))), dyn=sorted(set(acc["dyn"]) | set(row.get("dyn", []))),
                   meters=acc["meters"] + [m for m in row.get("meters", []) if m not in acc["meters"]],
                   keys=acc["keys"] + [x for x in row.get("keys", []) if x not in acc["keys"]],
                   leap=max(acc["leap"], row.get("leap", 0)))
        sname = SECTIONS[sec]
        if k == 9:
            name, now, nowm, focus = "Speed round", [], [], []
        elif k == 10:
            name, now, nowm, focus = "Section check", [], [], []
        else:
            name = row.get("name", "")
            name = (name.get(inst) or name["sax"]) if isinstance(name, dict) else name
            name = NAMES.get(inst, {}).get(n, name)
            now = row.get("now") or row.get("keys") or acc["keys"][-3:]
            nowm = row.get("nowm") or (["4/4"] if n < 61 else [])
            focus = row["focus"] if "focus" in row else [x for x in acc["lens"] if x not in prev_lens]
        if k == 10:                                     # the check leans on the section's own keys and meters
            sec_keys = [x for m in range(n - 9, n) for x in LADDER.get(m, {}).get("keys", [])]
            sec_met = [x for m in range(n - 9, n) for x in LADDER.get(m, {}).get("meters", [])]
            now, nowm = sec_keys or acc["keys"][-3:], sec_met or []
        bars = 16 if (k == 10 or n > 40) else 8
        help_ = dict(names=n <= 10, nameBtn=n <= 30, cloud=n <= 20, hearFollow=n <= 60, click=n <= 70)
        ds = [d for d in DYN_ORDER if d in acc["dyn"]]
        rh = [LEN_NAME[d] for d in sorted(acc["lens"], reverse=True)]
        rhythms = (and_list(rh) + " notes") if len(rh) <= 4 else rh[0] + " notes down to " + rh[-1] + ("" if rh[-1] == "triplets" else " notes")
        ks = [KEY_NAME[x] for x in acc["keys"]]
        minors = [x for x in ks if "minor" in x]
        keytxt = and_list(ks) if len(ks) <= 5 else "%d major keys and %d minor keys" % (len(ks) - len(minors), len(minors))
        summary = ["%d notes, %s to %s" % (len(acc["pitches"]), names[acc["pitches"][0]], names[acc["pitches"][-1]]),
                   "Keys: " + keytxt, "Time: " + and_list([METER_NAME.get(m, m) for m in acc["meters"]]), "Rhythms: " + rhythms]
        if ds:
            summary.append("Dynamics: " + (ds[0] + " to " + ds[-1] if len(ds) > 2 else and_list(ds)))
        assert name, "level %d has no name" % n
        out.append(dict(n=n, section=sec + 1, sectionName=sname, name=name, new=new, newNames=[NAME[p] for p in new],
                        newLens=focus, nowKeys=now, nowMeters=nowm, slur=n > 15, span=span(n), tempo=[60, tempo_hi(n)],
                        bars=bars, help=help_, summary=summary, **acc))
    return out


def check(ls, inst):
    """Every key a level uses must have its sharps or flats taught (the engine uses the scale notes a level has)."""
    import re
    tonic = {"c": 0, "d": 2, "e": 4, "f": 5, "g": 7, "a": 9, "b": 11}
    for l in ls:
        pcs = {p % 12 for p in l["pitches"]}
        for kk in l["keys"]:
            m = re.match(r"([a-g])(b|#)?(m?)$", kk)
            t = (tonic[m.group(1)] + {"b": -1, "#": 1, None: 0}[m.group(2)]) % 12
            sc = [0, 2, 3, 5, 7, 8, 10] if m.group(3) else [0, 2, 4, 5, 7, 9, 11]
            miss = [s for s in sc if (t + s) % 12 not in pcs and (t + s) % 12 not in (0, 2, 4, 5, 7, 9, 11)]
            if miss:
                raise SystemExit("%s level %d: key %s needs notes it has not taught" % (inst, l["n"], kk))


if __name__ == "__main__":
    for inst in NOTES:
        ls = build(inst); check(ls, inst)
        for l in ls:
            if l["n"] % 10 == 1:
                print("\n%s · Section %d: %s" % (inst, l["section"], l["sectionName"]))
            print("  %2d  %-40s %s · %s · %d bars · up to %d" % (l["n"], l["name"], l["summary"][0], l["summary"][1], l["bars"], l["tempo"][1]))
