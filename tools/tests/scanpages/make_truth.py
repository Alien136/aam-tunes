"""Writes the truth table (.json) for each original test page. Bars are numbered from 1 as printed (a pickup counts as a bar).
Notes in the scanner's text notation (C5/q, # and b as sounding); signs in the AI line format's words."""
import json, re
STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def midis(s):
    out = []
    for t in s.split():
        p = t.split("/")[0]
        if p == "r": out.append("r"); continue
        m = re.match(r"^([A-G])(#|b)?(\d)$", p); out.append(12 * (int(m.group(3)) + 1) + STEP[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)])
    return out
PAGES = {
 "page_a_f_repeat": dict(key="F", time="4/4", lines=[4, 4, 4, 4, 4, 4], tricky={"3": "Eb5 accidental", "5": "Db5 accidental", "13": "B natural then B flat (printed flat) in one beat", "16": "G#3 below the staff (ledger lines)", "17": "A3 below the staff"},
  seq=list(range(0, 8)) + list(range(0, 6)) + list(range(8, 24)), bars=[
  ("Fmaj7", "section=A rs", "A4/q C5/q E5/q C5/q"), ("Gm7 C7", "", "D5/q Bb4/e G4/e E4/h"), ("F7", "", "F4/q A4/q Eb5/q C5/q"), ("Bbmaj7", "", "D5/h. r/q"),
  ("Bbm6", "", "Db5/q Bb4/q G4/q F4/q"), ("Am7 D7", "", "C5/q A4/q F#4/q D4/q"), ("Gm7", "e1", "Bb4/q G4/q D4/q E4/q"), ("C7", "e1 re", "G4/h. r/q"),
  ("Gm7 C7", "e2", "Bb4/q G4/q E4/q C4/q"), ("F6", "e2 dbl", "F4/w"), ("Am7b5", "section=B", "Eb5/q C5/q A4/q G4/q"), ("D7", "", "F#4/h A4/q C5/q"),
  ("Gm7", "", "D5/q B4/e Bb4/e A4/q G4/q"), ("C7", "", "E4/h G4/h"), ("Fmaj7", "", "A4/q C5/q F5/q E5/q"), ("E7", "", "B4/h E4/q G#3/q"),
  ("Am7", "", "A3/q C4/q E4/q G4/q"), ("D7", "", "F#4/h. A4/q"), ("Gm7", "", "Bb4/h G4/q F4/q"), ("C7", "", "E4/q G4/q Bb4/q C5/q"),
  ("F", "", "A4/h F4/h"), ("D7", "", "F#4/q A4/q C5/q D5/q"), ("Gm7 C7", "", "Bb4/q A4/q G4/q E4/q"), ("F6", "", "F4/w")]),
 "page_b_bb_segno": dict(key="Bb", time="4/4", lines=[4, 4, 4, 4, 4, 4, 4, 4], tricky={"7": "F#4 bottom space", "24": "C#4 below the staff (ledger line), E natural", "25": "D4 below the staff", "3": "B natural"},
  seq=list(range(0, 28)) + list(range(8, 20)) + list(range(28, 32)), bars=[
  ("Bbmaj7", "section=A", "D5/q F5/q D5/q Bb4/q"), ("Cm7 F7", "", "C5/h A4/q F4/q"), ("Dm7 G7", "", "F5/q D5/q B4/q G4/q"), ("Cm7 F7", "", "Eb5/h C5/h"),
  ("Bbmaj7", "", "Bb4/q D5/e F5/e D5/q Bb4/q"), ("Ebmaj7", "", "G4/h Bb4/h"), ("Am7b5 D7", "", "C5/q A4/q F#4/q D4/q"), ("Gm7", "dbl", "G4/w"),
  ("Cm7", "section=B segno", "Eb5/q C5/q G4/q Eb4/q"), ("F7", "", "F4/q A4/q C5/q Eb5/q"), ("Bbmaj7", "", "D5/h Bb4/h"), ("G7", "", "B4/q D5/q G5/q F5/q"),
  ("Cm7", "", "Eb5/h. C5/q"), ("F7", "", "A4/h F4/h"), ("Dm7 G7", "", "D5/q F5/q B4/q G4/q"), ("Cm7 F7", "", "C5/h Bb4/q A4/q"),
  ("Fm7", "section=C", "Ab4/q C5/q Eb5/q F5/q"), ("Bb7", "", "D5/h Bb4/h"), ("Ebmaj7", "", "G4/q Bb4/q Eb5/q G5/q"), ("Ab7", "tocoda", "Gb5/h Eb5/h"),
  ("Dm7", "", "F5/q D5/q A4/q F4/q"), ("G7", "", "B4/h G4/h"), ("Cm7", "", "C5/q Eb5/q G5/q Eb5/q"), ("A7", "dbl", "C#4/h E4/q A4/q"),
  ("Dm7", "section=D", "D4/h F4/q A4/q"), ("G7", "", "B4/q A4/q G4/q F4/q"), ("Cm7 F7", "", "Eb4/q G4/q C5/q A4/q"), ("Bb6", "ds-coda dbl", "Bb4/w"),
  ("Cm7 F7", "coda", "C5/q Eb5/q A4/q F4/q"), ("Dm7 G7", "", "D5/q F5/q B4/q G4/q"), ("Cm7 F7", "", "Eb5/h A4/h"), ("Bb6", "", "Bb4/w")]),
 "page_c_eb_waltz": dict(key="Eb", time="3/4", lines=[5, 4, 4, 4], pickup=True, tricky={"1": "pickup Bb4 (one beat)", "3": "tied over from bar 2", "4": "A natural", "10": "Cb5 (sounds B)", "11": "B natural", "16": "Eb4 dotted half tied from 15: last note held two bars"},
  seq=list(range(0, 17)), bars=[
  ("", "", "Bb4/q"), ("Eb", "section=A", "G5/h F5/q"), ("Cm7", "", "Eb5/h."), ("Cm7", "", "Eb5/q D5/q C5/q"), ("F7", "", "A4/h C5/q"),
  ("Fm7", "", "Ab4/h."), ("Bb7", "", "D5/q C5/q Bb4/q"), ("Eb", "", "G4/h."), ("Eb", "", "G4/h Bb4/q"),
  ("Abmaj7", "section=B", "C5/h Eb5/q"), ("Abm6", "", "Cb5/h Ab4/q"), ("G7", "", "B4/h D5/q"), ("Cm", "", "C5/h."),
  ("F7", "", "C5/q A4/q F4/q"), ("Bb7", "", "Ab4/q F4/q D4/q"), ("Eb", "", "Eb4/h."), ("Eb", "", "Eb4/h.")]),
}
FIX = {"Cb5": "B4"}
for name, P in PAGES.items():
    bars = []
    for i, (ch, sg, notes) in enumerate(P["bars"], 1):
        bars.append({"bar": i, "chords": ch, "signs": sg, "notes": notes, "midi": midis(" ".join(FIX.get(t.split("/")[0], t.split("/")[0]) + "/" + t.split("/")[1] for t in notes.split()))})
    assert sum(P["lines"]) == len(bars), name
    out = {"page": name + ".png", "source": name + ".ly", "original": True, "key": P["key"], "time": P["time"], "bar_count": len(bars), "bars_per_line": P["lines"],
           "pickup": bool(P.get("pickup")), "tricky": P["tricky"], "seq": P["seq"], "bars": bars}
    json.dump(out, open(name + ".truth.json", "w"), indent=1)
    print(name, len(bars), "bars, play order", len(P["seq"]))
