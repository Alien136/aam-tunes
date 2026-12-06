#!/usr/bin/env python3
"""Score reader, the exact road for LilyPond: a public-domain piano piece from the Mutopia Project straight to a written score.

LilyPond plays its own score to MIDI with every note's exact start and length; this reads that MIDI, one track per hand, sorts the
notes of each bar into voices (notes that sound together but have different lengths), and writes <out>/verified.json in the form
tools/score_verify.py checks and publishes, marked "exact".

  python3 tools/score_from_ly.py piece.ly --tracks                       list the tracks and stop
  python3 tools/score_from_ly.py piece.ly --out tools/out/scores/<name> --rh upper --lh lower --key Ab \\
      --slug <slug> --title "..." --composer "..." [--subtitle "..."] [--desc "..."] [--source "..."] [--tempo 116] [--pickup 1]

MIDI does not carry how a note is spelled (B sharp or C), so the score is run once more with a listener that writes down every note's
name as the edition spells it; each sounding note takes the spelling written at its start. A note with no match falls back to the
rule: by the key, else a natural, else a flat in a flat key and a sharp in a sharp key. Grace notes are left out. Repeats are not
played twice.
"""
import argparse, json, os, re, subprocess, sys
from fractions import Fraction as F
import mido
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import score_excerpt as SE
from score_from_xml import token, SHARPS, FLATS
from score_verify import KEYS, NAT

LET = "CDEFGAB"


LISTEN = r"""
#(define (aam-spell-logger context)
  (make-engraver
    (listeners ((note-event engraver event)
      (let ((p (ly:event-property event 'pitch)) (m (ly:context-current-moment context)))
        (if (ly:pitch? p)
          (format (current-error-port) "AAMSPELL ~a ~a ~a ~a\n" (ly:moment-main m) (ly:pitch-semitones p) (ly:pitch-notename p) (ly:pitch-alteration p))))))))
\layout { \context { \Voice \consists #aam-spell-logger } }
"""


def spellings(mid, only=None):
    """{(start in quarter notes, midi): (letter, alter)} as the edition writes each note. `mid` is the MIDI midi_of() made: the
    converted score sits beside it."""
    d = os.path.dirname(mid); out = {}
    for f in sorted(os.listdir(d)):
        if not f.endswith(".ly") or f.startswith("aamspell_") or (only and f != only): continue
        t = open(os.path.join(d, f), errors="ignore").read()
        if "\\score" not in t: continue
        m = re.search(r"\\version[^\n]*\n", t); at = m.end() if m else 0
        g = os.path.join(d, "aamspell_" + f); open(g, "w").write(t[:at] + LISTEN + t[at:])
        r = subprocess.run(["lilypond", "-dno-print-pages", "-dbackend=null", "-o", os.path.join(d, "aamspell"), g], cwd=d, capture_output=True, text=True)
        for mom, semi, name, alt in re.findall(r"AAMSPELL (-?\d+(?:/\d+)?) (-?\d+) (\d) (-?\d+(?:/\d+)?)", r.stderr):
            out[(F(mom) * 4, int(semi) + 60)] = (LET[int(name)], int(F(alt) * 2))
        os.remove(g)
    return out


class P:                                           # a spelled note, enough for score_from_xml.token
    def __init__(self, midi, ks, flat, sp=None):
        if sp:
            self.step, self.alter = sp; self.midi = midi; self.octave = (midi - NAT[self.step] - self.alter) // 12 - 1; return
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


def bars_of(notes, bar_q, pickup, spell={}):
    """-> {bar index: [(start in bar, length, midi, tied on, spelling)]}; a note that crosses a bar line is cut there and tied."""
    out, shift = {}, (bar_q - pickup) if pickup else F(0)
    for s, d, m in notes:
        sp = spell.get((s, m)); s += shift
        while d > 0:
            b = int(s // bar_q); room = (b + 1) * bar_q - s; take = min(d, room)
            out.setdefault(b, []).append((s - b * bar_q, take, m, d > take, sp)); s += take; d -= take
    return out


def write_bar(evs, bar_q, ks, flat):
    groups = {}
    for s, d, m, tie, sp in evs: groups.setdefault((s, d), []).append((m, tie, sp))
    voices = []                                        # each: [end, [(start, length, [midi], tie)]]
    for (s, d), ms in sorted(groups.items(), key=lambda x: (x[0][0], -x[0][1])):
        v = next((v for v in voices if v[0] <= s), None)
        if v is None: v = [F(0), []]; voices.append(v)
        v[1].append((s, d, sorted((m, sp) for m, _, sp in ms), all(t for _, t, _ in ms))); v[0] = s + d
    txt = []
    for vi, (_, row) in enumerate(voices):
        state, out, t = {}, [], F(0); rest = "z" if vi == 0 else "x"
        def gap(g):
            f = F(g * 4); return rest + ("" if f == 1 else str(f.numerator) if f.denominator == 1 else "%d/%d" % (f.numerator, f.denominator))
        for s, d, ms, tie in row:
            if s > t: out.append(gap(s - t))
            out.append(token([P(m, ks, flat, sp) for m, sp in ms], d * 4, tie, state, ks)); t = s + d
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
    spell = spellings(mid, os.path.basename(A.file)); rn, ln = track_notes(mid, A.rh), track_notes(mid, A.lh)
    miss = sum(1 for s, d, m_ in rn + ln if (s, m_) not in spell)
    print("spelling: %d of %d notes as the edition writes them%s" % (len(rn) + len(ln) - miss, len(rn) + len(ln), "" if not miss else ", %d by rule" % miss))
    R, L = bars_of(rn, bar_q, pickup, spell), bars_of(ln, bar_q, pickup, spell)
    last = max(list(R) + list(L)); first = 0 if pickup else 1
    bars = {str(b + first): {"rh": write_bar(R.get(b, []), bar_q, ks, flat), "lh": write_bar(L.get(b, []), bar_q, ks, flat)} for b in range(last + 1)}
    score = dict(title=A.title, composer=A.composer, slug=A.slug, key=A.key, meter="%d/%d" % ts, tempo=A.tempo or tempo, exact=True, source=A.source, bars=bars)
    if A.subtitle: score["subtitle"] = A.subtitle
    if A.desc: score["desc"] = A.desc
    os.makedirs(A.out, exist_ok=True); json.dump(score, open(os.path.join(A.out, "verified.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("%s: %d bars in %s, %d/%d, quarter = %d" % (A.slug, len(bars), A.key, ts[0], ts[1], score["tempo"]))
