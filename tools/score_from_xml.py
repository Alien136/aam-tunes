#!/usr/bin/env python3
"""Score reader, the exact road: from a DIGITAL score (MusicXML, .mxl or .musicxml) straight to a written score for the player.

When a piece already exists as an engraved file (OpenScore Lieder, CC0; a MuseScore or LilyPond export), nothing has to be read
from a picture: the notes and lengths are taken as they stand. This writes <out>/verified.json in the same form
tools/score_verify.py checks and publishes, marked "exact" so no engine reading is asked for.

  python3 tools/score_from_xml.py song.mxl --out tools/out/scores/<name> --rh 0 --lh 2 [--rh-fill 1] \\
      --slug <slug> --title "..." --composer "..." [--subtitle "..."] [--desc "..."] [--source "..."] [--tempo 75]
  python3 tools/score_from_xml.py song.mxl --parts          list the parts and stop

--rh / --lh: the part (by number) each hand plays. --rh-fill: a second part the right hand plays wherever the first has nothing to
say for a whole stretch at the start or the end (a song's piano introduction and ending, where the voice is silent).
A short first bar (a pick-up) is filled with rests in front, a short last bar with rests behind. Grace notes are left out.
Then:  python3 tools/score_verify.py check <out>   and   python3 tools/score_verify.py publish <out> --repo .
"""
import argparse, json, os, sys
from fractions import Fraction as F
from music21 import converter

SHARPS, FLATS, LET = "FCGDAEB", "BEADGCF", "CDEFGAB"
KEYNAME = {0: "C", 1: "G", 2: "D", 3: "A", 4: "E", 5: "B", -1: "F", -2: "Bb", -3: "Eb", -4: "Ab", -5: "Db"}


def events(measure):
    """One bar of one part -> voices: [(start, length, pitches or None, tie)] in quarter notes, grace notes dropped."""
    out = []
    for v in (list(measure.voices) or [measure]):
        row = []
        for n in v.notesAndRests:
            d = F(n.duration.quarterLength).limit_denominator(48)
            if d == 0: continue
            ps = None if n.isRest else sorted(n.pitches, key=lambda p: p.midi)
            tie = bool(ps) and ((n.tie is not None and n.tie.type in ("start", "continue")) if not n.isChord else all(x.tie is not None and x.tie.type in ("start", "continue") for x in n.notes))
            row.append((F(n.offset).limit_denominator(48), d, ps, tie))
        if row: out.append(row)
    return out


def token(ps, d16, tie, state, ks):
    def one(p):
        L, octv, acc = p.step, p.octave, int(p.alter); cur = state.get((L, octv), ks.get(L, 0)); a = ""
        if acc != cur: a = {2: "^^", 1: "^", -1: "_", -2: "__", 0: "="}[acc]; state[(L, octv)] = acc
        return a + (L if octv <= 4 else L.lower()) + "," * max(0, 4 - octv) + "'" * max(0, octv - 5)
    f = F(d16); ln = "" if f == 1 else str(f.numerator) if f.denominator == 1 else ("/%d" % f.denominator if f.numerator == 1 else "%d/%d" % (f.numerator, f.denominator))
    if ps is None: return "z" + ln
    body = "".join(one(p) for p in ps)
    return ("[" + body + "]" if len(ps) > 1 else body) + ln + ("-" if tie else "")


def write_voice(row, bar_q, lead, ks):
    """A voice -> ABC with the sixteenth as the unit; gaps become rests; `lead` quarter notes of rest go in front (a pick-up bar)."""
    state, out, t = {}, [], F(0)
    if lead: out.append("z" + str(F(lead * 4)))
    for s, d, ps, tie in row:
        if s > t: out.append(token(None, (s - t) * 4, False, state, ks))
        out.append(token(ps, d * 4, tie, state, ks)); t = s + d
    used = lead + t
    if used < bar_q: out.append(token(None, (bar_q - used) * 4, False, state, ks))
    return " ".join(out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("file"); ap.add_argument("--parts", action="store_true"); ap.add_argument("--out")
    ap.add_argument("--rh", type=int); ap.add_argument("--lh", type=int); ap.add_argument("--rh-fill", type=int, default=None)
    for k in ("slug", "title", "composer", "subtitle", "desc", "source"): ap.add_argument("--" + k, default="")
    ap.add_argument("--tempo", type=int, default=0)
    A = ap.parse_args()
    sc = converter.parse(A.file); P = list(sc.parts)
    if A.parts or A.rh is None:
        for i, p in enumerate(P):
            ns = [n for n in p.recurse().notes]; lo = min((x.midi for n in ns for x in n.pitches), default=0); hi = max((x.midi for n in ns for x in n.pitches), default=0)
            print(i, p.partName, "| bars", len(p.getElementsByClass("Measure")), "| notes", len(ns), "| range", lo, "-", hi)
        sys.exit()
    sharps = [k.sharps for k in P[A.rh].recurse().getElementsByClass("KeySignature")][0]; key = KEYNAME[sharps]
    ks = {l: 1 for l in SHARPS[:sharps]} if sharps > 0 else {l: -1 for l in FLATS[:-sharps]}
    ts = P[A.rh].recurse().getElementsByClass("TimeSignature")[0]; bar_q = F(ts.barDuration.quarterLength).limit_denominator(48)
    tempo = A.tempo or int(([m.number for m in sc.recurse().getElementsByClass("MetronomeMark") if m.number] or [72])[0])
    M = [list(p.getElementsByClass("Measure")) for p in P]; n = len(M[A.rh])
    sing = [i for i in range(n) if any(e[2] for v in events(M[A.rh][i]) for e in v)]                      # bars where the right-hand part has notes
    bars = {}
    for i in range(n):
        short = F(M[A.rh][i].duration.quarterLength).limit_denominator(48); lead = bar_q - short if (i == 0 and short < bar_q) else F(0)
        rv = events(M[A.rh][i])
        if A.rh_fill is not None and sing:
            fv = events(M[A.rh_fill][i])
            mine = [e for v in rv for e in v if e[2]]
            if i < sing[0] or i > sing[-1]: rv = fv                                                          # introduction or ending: the fill part plays
            elif i == sing[0] and mine:                                                                      # the bar the tune comes in: the fill part until then
                first = min(e[0] for e in mine); rv = [[e for e in v if e[2] and e[0] + e[1] <= first] + [e for e in rv[0] if e[2]] for v in fv[:1]]
        rh = " & ".join(write_voice(v, bar_q, lead, ks) for v in rv) or "z" + str(bar_q * 4)
        lh = " & ".join(write_voice(v, bar_q, lead, ks) for v in events(M[A.lh][i])) or "z" + str(bar_q * 4)
        bars[str(i if lead or M[A.rh][0].duration.quarterLength < bar_q else i + 1)] = {"rh": rh, "lh": lh}
    score = dict(title=A.title, composer=A.composer, slug=A.slug, key=key, meter=ts.ratioString, tempo=tempo, exact=True, source=A.source, bars=bars)
    if A.subtitle: score["subtitle"] = A.subtitle
    if A.desc: score["desc"] = A.desc
    os.makedirs(A.out, exist_ok=True)
    json.dump(score, open(os.path.join(A.out, "verified.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("%s: %d bars in %s, %s, quarter = %d -> %s" % (A.slug, len(bars), key, ts.ratioString, tempo, os.path.join(A.out, "verified.json")))
