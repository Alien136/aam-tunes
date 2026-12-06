"""Take a melody straight from a public-domain score (Mutopia Project LilyPond source), never from memory.

  python3 score_excerpt.py tracks <file.ly>                      # build MIDI, list the tracks (name, notes, range)
  python3 score_excerpt.py show <file.ly> <track> <first bar> <last bar> [--top] [--pickup Q] [--shift N] [--key bb]

The score is copied to a work folder, converted to the installed LilyPond (convert-ly), rendered to MIDI only, and read with
mido. <track>: an index or part of a track name. --top keeps the highest note at each onset (a piano right hand). --pickup:
quarter beats in the opening pick-up bar. --shift: semitones (written pitch in the book = pitch in the score + shift).
Prints the excerpt as LilyPond absolute pitch, bars separated by |, ready for a Book 2 line. Grace notes are dropped.
"""
import os, re, subprocess, sys, shutil, glob
import mido

WORK = "/home/claude/scores/work"


def midi_of(ly):
    d = os.path.join(WORK, re.sub(r"\W", "_", os.path.splitext(os.path.basename(ly))[0]))
    if os.path.isdir(d): shutil.rmtree(d)
    shutil.copytree(os.path.dirname(os.path.abspath(ly)), d, symlinks=True)          # the score's include files sit beside it
    main = os.path.join(d, os.path.basename(ly))
    for f in glob.glob(os.path.join(d, "**", "*.*ly*"), recursive=True):
        if f.endswith((".ly", ".ily", ".lyp")): subprocess.run(["convert-ly", "-e", "-l", "ERROR", f], cwd=d, capture_output=True)
    for f in glob.glob(os.path.join(d, "**", "*.*ly*"), recursive=True):   # LilyPond plays staccato notes short: take the marks off so the MIDI keeps the written lengths
        if f.endswith((".ly", ".ily", ".lyp")):
            t0 = open(f, errors="ignore").read()
            t1 = re.sub(r"[-^_][.!]|\\staccatissimo\b|\\staccato\b|\\articulate\b", "", t0)
            t1 = re.sub(r'\\include\s+"articulate\.ly"', "", t1)
            if t1 != t0: open(f, "w").write(t1)
    allsrc = "".join(open(f, errors="ignore").read() for f in glob.glob(os.path.join(d, "**", "*.*ly*"), recursive=True))
    if "\\midi" not in allsrc:
        txt = open(main).read(); open(main, "w").write(re.sub(r"\\layout\s*\{", r"\\midi { } \\layout {", txt))
    r = subprocess.run(["lilypond", "-dno-print-pages", "--loglevel=ERROR", os.path.basename(main)], cwd=d, capture_output=True, text=True)
    mids = sorted(glob.glob(os.path.join(d, "*.mid*")), key=os.path.getmtime)
    assert mids, r.stderr[-2000:]
    return mids[0]


def notes_of(mid, track, top):
    m = mido.MidiFile(mid); tpq = m.ticks_per_beat
    tr = m.tracks[int(track)] if str(track).isdigit() else next(t for t in m.tracks if track.lower() in (t.name or "").lower())
    ts = None
    for tr2 in m.tracks:
        for msg in tr2:
            if msg.type == "time_signature": ts = (msg.numerator, msg.denominator); break
        if ts: break
    t, on, out = 0, {}, []
    for msg in tr:
        t += msg.time
        if msg.type == "note_on" and msg.velocity > 0: on.setdefault(msg.note, t)
        elif msg.type in ("note_off", "note_on") and msg.note in on:
            s = on.pop(msg.note); out.append([s / tpq, (t - s) / tpq, msg.note])
    out = [n for n in out if n[1] >= 0.124]                           # grace notes out
    if top:
        best = {}
        for n in out:
            k = round(n[0], 3); best[k] = n if k not in best or n[2] > best[k][2] else best[k]
        out = list(best.values())
    out.sort()
    mono = []                                                         # one note at a time: a note ends where the next begins
    for n in out:
        if mono and abs(mono[-1][0] - n[0]) < 1e-6: continue
        if mono and mono[-1][0] + mono[-1][1] > n[0] + 1e-6: mono[-1][1] = n[0] - mono[-1][0]
        mono.append(list(n))
    return mono, ts or (4, 4)


FLATKEYS = {"f", "bb", "eb", "ab", "db", "dm", "gm", "cm", "fm"}
NAMES_S = ["c", "cis", "d", "dis", "e", "f", "fis", "g", "gis", "a", "ais", "b"]
NAMES_F = ["c", "des", "d", "ees", "e", "f", "ges", "g", "aes", "a", "bes", "b"]


def name(p, key):
    nm = (NAMES_F if key in FLATKEYS else NAMES_S)[p % 12]
    o = p // 12 - 4                                                   # midi 60 = c'
    return nm + ("'" * o if o > 0 else "," * (-o))


DUR = [(4.0, "1"), (3.0, "2."), (2.0, "2"), (1.5, "4."), (1.0, "4"), (0.75, "8."), (0.5, "8"), (0.375, "16."), (0.25, "16")]


def split(d):
    out = []
    for v, s in DUR:
        while d >= v - 1e-6: out.append(s); d -= v
    assert d < 1e-3, ("a length that is not a plain note value (a triplet?)", d)
    return out


def excerpt(mono, ts, a, b, pickup, shift, key, grid=48):
    """Bars a..b (bar 1 = the first full bar; a = 0 takes the pick-up too) as LilyPond, bars joined by |."""
    bar = ts[0] * 4.0 / ts[1]
    edges = ([0.0] if a == 0 and pickup else []) + [pickup + (k - 1) * bar for k in range(max(a, 1), b + 2)]
    start, end = edges[0], edges[-1]
    q = lambda x: round(x * grid) / grid                              # grid 4: to the sixteenth (a grace note's stolen time goes back to its note)
    notes = [[q(n[0]), q(n[1]), n[2] + shift] for n in mono if start - 1e-6 <= n[0] < end - 1e-6]
    toks, t, bars, cur = [], start, [], []
    def emit(dur, mk):
        nonlocal t, cur
        while dur > 1e-6:
            edge = next(e for e in edges if e > t + 1e-6)
            d = min(dur, edge - t); parts = split(d)
            for i, s in enumerate(parts): cur.append(mk(s, i == len(parts) - 1 and d >= dur - 1e-6))
            t += d; dur -= d
            if abs(t - edge) < 1e-6: bars.append(" ".join(cur)); cur = []
    for s0, d0, p in notes:
        if s0 > t + 1e-6: emit(s0 - t, lambda s, last: "r" + s)
        emit(min(d0, end - s0), lambda s, last, p=p: name(p, key) + s + ("" if last else " ~"))
    if t < end - 1e-6: emit(end - t, lambda s, last: "r" + s)
    return " | ".join(bars)


if __name__ == "__main__":
    cmd, ly = sys.argv[1], sys.argv[2]
    mid = midi_of(ly)
    if cmd == "tracks":
        m = mido.MidiFile(mid)
        for i, tr in enumerate(m.tracks):
            ps = [x.note for x in tr if x.type == "note_on" and x.velocity > 0]
            if ps: print(i, repr(tr.name), len(ps), "notes", min(ps), max(ps))
        print("time signature:", notes_of(mid, 0, False)[1])
    else:
        args = sys.argv[3:]; opt = lambda k, d: args[args.index(k) + 1] if k in args else d
        mono, ts = notes_of(mid, args[0], "--top" in args)
        sc = float(opt("--scale", 1))                                 # e.g. 0.5: a hymn printed in 4/2 written out in 4/4
        if sc != 1: mono = [[n[0] * sc, n[1] * sc, n[2]] for n in mono]
        if "--time" in args: ts = tuple(int(x) for x in opt("--time", "4/4").split("/"))
        print(ts, excerpt(mono, ts, int(args[1]), int(args[2]), float(opt("--pickup", 0)), int(opt("--shift", 0)), opt("--key", "c"), int(opt("--grid", 48))))
