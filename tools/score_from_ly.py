#!/usr/bin/env python3
"""Score reader, the exact road for LilyPond: a public-domain piano piece from the Mutopia Project straight to a written score.

LilyPond plays its own score to MIDI with every note's exact start and length; this reads that MIDI, one track per hand, sorts the
notes of each bar into voices (notes that sound together but have different lengths), and writes <out>/verified.json in the form
tools/score_verify.py checks and publishes, marked "exact".

  python3 tools/score_from_ly.py piece.ly --tracks                       list the tracks and stop
  python3 tools/score_from_ly.py piece.ly --out tools/out/scores/<name> --rh upper --lh lower --key Ab \\
      --slug <slug> --title "..." --composer "..." [--subtitle "..."] [--desc "..."] [--source "..."] [--tempo 116] [--pickup 1]

What MIDI does not carry: how a black key is spelled. Notes of the key are spelled by the key; the others as a natural where there is
one, otherwise a flat in a flat key and a sharp in a sharp key. Grace notes are left out. Repeats are not played twice.
"""
import argparse, json, os, sys
from fractions import Fraction as F
import mido
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import score_excerpt as SE
from score_from_xml import token, SHARPS, FLATS
from score_verify import KEYS, NAT

LET = "CDEFGAB"


class P:                                           # a spelled note, enough for score_from_xml.token
    def __init__(self, midi, ks, flat):
        pc = midi % 12; best = None
        for L in LET:                                  # a note of the key first
            if (NAT[L] + ks.get(L, 0)) % 12 == pc: best = (L, ks.get(L, 0))
        if best is None:
            for L in LET:
                if NAT[L] == pc: best = (L, 0)
        if best is None:
            for L in LET:
                if (NAT[L] + (-1 if flat else 1)) % 12 == pc: best = (L, -1 if flat else 1)
        self.step, self.alter = best; self.midi = midi; self.octave = (midi - NAT[self.step] - self.alter) // 12 - 1


def track_notes(mid, name):
    m = mido.MidiFile(mid); tpq = m.ticks_per_beat
    tr = m.tracks[int(name)] if str(name).isdigit() else next(t for t in m.tracks if name.lower() in (t.name or "").lower())
    t, on, out = 0, {}, []
    for msg in tr:
        t += msg.time
        if msg.type == "note_on" and msg.velocity > 0: on.setdefault(msg.note, t)
        elif msg.type in ("note_off", "note_on") and msg.note in on:
            s = on.pop(msg.note)
            if t - s >= tpq // 8: out.append((F(s, tpq), F(t - s, tpq), msg.note))          # grace notes out
    return sorted(out)


def bars_of(notes, bar_q, pickup):
    """-> {bar index: [(start in bar, length, midi, tied on)]}; a note that crosses a bar line is cut there and tied."""
    out, shift = {}, (bar_q - pickup) if pickup else F(0)
    for s, d, m in notes:
        s += shift
        while d > 0:
            b = int(s // bar_q); room = (b + 1) * bar_q - s; take = min(d, room)
            out.setdefault(b, []).append((s - b * bar_q, take, m, d > take)); s += take; d -= take
    return out


def write_bar(evs, bar_q, ks, flat):
    groups = {}
    for s, d, m, tie in evs: groups.setdefault((s, d), []).append((m, tie))
    voices = []                                        # each: [end, [(start, length, [midi], tie)]]
    for (s, d), ms in sorted(groups.items(), key=lambda x: (x[0][0], -x[0][1])):
        v = next((v for v in voices if v[0] <= s), None)
        if v is None: v = [F(0), []]; voices.append(v)
        v[1].append((s, d, sorted(m for m, _ in ms), all(t for _, t in ms))); v[0] = s + d
    txt = []
    for vi, (_, row) in enumerate(voices):
        state, out, t = {}, [], F(0); rest = "z" if vi == 0 else "x"
        def gap(g):
            f = F(g * 4); return rest + ("" if f == 1 else str(f.numerator) if f.denominator == 1 else "%d/%d" % (f.numerator, f.denominator))
        for s, d, ms, tie in row:
            if s > t: out.append(gap(s - t))
            out.append(token([P(m, ks, flat) for m in ms], d * 4, tie, state, ks)); t = s + d
        if t < bar_q: out.append(gap(bar_q - t))
        txt.append(" ".join(out))
    return " & ".join(txt) or "z" + str(bar_q * 4)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("file"); ap.add_argument("--tracks", action="store_true"); ap.add_argument("--out")
    ap.add_argument("--rh"); ap.add_argument("--lh"); ap.add_argument("--key"); ap.add_argument("--pickup", default="0"); ap.add_argument("--tempo", type=int, default=0)
    for k in ("slug", "title", "composer", "subtitle", "desc", "source"): ap.add_argument("--" + k, default="")
    A = ap.parse_args()
    mid = SE.midi_of(A.file); m = mido.MidiFile(mid)
    ts = next(((x.numerator, x.denominator) for t in m.tracks for x in t if x.type == "time_signature"), (4, 4))
    tempo = next((round(60000000 / x.tempo) for t in m.tracks for x in t if x.type == "set_tempo"), 72)
    if A.tracks or not A.rh:
        for i, t in enumerate(m.tracks):
            ns = track_notes(mid, i)
            if ns: print(i, repr(t.name), "| notes", len(ns), "| range", min(n[2] for n in ns), "-", max(n[2] for n in ns))
        print("time", ts, "tempo", tempo); sys.exit()
    n = KEYS[A.key]; ks = {l: 1 for l in SHARPS[:n]} if n > 0 else {l: -1 for l in FLATS[:-n]}; flat = n < 0
    bar_q = F(4 * ts[0], ts[1]); pickup = F(A.pickup)
    R, L = bars_of(track_notes(mid, A.rh), bar_q, pickup), bars_of(track_notes(mid, A.lh), bar_q, pickup)
    last = max(list(R) + list(L)); first = 0 if pickup else 1
    bars = {str(b + first): {"rh": write_bar(R.get(b, []), bar_q, ks, flat), "lh": write_bar(L.get(b, []), bar_q, ks, flat)} for b in range(last + 1)}
    score = dict(title=A.title, composer=A.composer, slug=A.slug, key=A.key, meter="%d/%d" % ts, tempo=A.tempo or tempo, exact=True, source=A.source, bars=bars)
    if A.subtitle: score["subtitle"] = A.subtitle
    if A.desc: score["desc"] = A.desc
    os.makedirs(A.out, exist_ok=True); json.dump(score, open(os.path.join(A.out, "verified.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("%s: %d bars in %s, %d/%d, quarter = %d" % (A.slug, len(bars), A.key, ts[0], ts[1], score["tempo"]))
