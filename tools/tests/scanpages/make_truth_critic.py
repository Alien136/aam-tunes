"""Writes the truth tables for the critic's original test pages (D to G, 15 Dec 2026), same format as make_truth.py.
Notes in the scanner's text notation; "3:" before a triplet note, "5:" before a quintuplet note (5 in the time of 4; scan_gate.py reads both).
A 6/8 duplet eighth (2 in the time of 3) is written as its real length, a dotted eighth (e.)."""
import json, re
STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def midis(s):
    out = []
    for t in s.split():
        p = re.sub(r"^\d:", "", t).split("/")[0]
        if p == "r": out.append("r"); continue
        m = re.match(r"^([A-G])(#|b)?(\d)$", p); out.append(12 * (int(m.group(3)) + 1) + STEP[m.group(1)] + {"#": 1, "b": -1, None: 0}[m.group(2)])
    return out
TUPLETS = dict(key="C", time="4/4", lines=[4, 4, 4, 4], seq=list(range(16)), tricky={
  "1": "triplet on beat 1", "2": "Alex's Donna Lee bar 1 shape: half rest, triplet on beat 3, two eighths on beat 4 (separate beams)",
  "3": "two triplets in one bar", "4": "a real quintuplet: 5 eighths in 2 beats, marked 5, one beam", "5": "plain eighths",
  "6": "quarter-note triplet (bracket)", "7": "straight eighths from the off-beat (swing written straight)", "8": "5 notes in beats 3-4 that are NOT a tuplet (e e s s e)",
  "9": "two eighths on beat 3, triplet on beat 4 (Alex's shape reversed)", "10": "triplet + two eighths under ONE beam of five, marked 3",
  "11": "triplet starting with a rest", "12": "triplet on beat 2", "13": "syncopation e q e h", "14": "triplet on beat 4 after a dotted half",
  "15": "two eighths then a triplet then a half"}, bars=[
  ("Cmaj7", "section=A", "3:G4/e 3:A4/e 3:B4/e C5/q E5/h"), ("Am7", "", "r/h 3:E5/e 3:D5/e 3:C5/e B4/e A4/e"),
  ("Dm7 G7", "", "3:F4/e 3:A4/e 3:C5/e 3:E5/e 3:D5/e 3:C5/e B4/h"), ("Cmaj7", "", "5:E5/e 5:D5/e 5:C5/e 5:B4/e 5:A4/e G4/h"),
  ("Fmaj7", "", "A4/e C5/e E5/e G5/e F5/e E5/e D5/e C5/e"), ("Bm7b5 E7", "", "3:D5/q 3:C5/q 3:B4/q G#4/h"),
  ("Am7 D7", "", "r/e A4/e C5/e E5/e G5/q F#5/e E5/e"), ("G7", "dbl", "G4/q B4/q D5/e F5/e A5/s G5/s F5/e"),
  ("Em7", "section=B", "r/h B4/e C5/e 3:D5/e 3:E5/e 3:G5/e"), ("A7", "", "E5/q C#5/q 3:A4/e 3:B4/e 3:A4/e G4/e E4/e"),
  ("Dm7", "", "3:r/e 3:F5/e 3:E5/e D5/e C5/e A4/q F4/q"), ("G7", "", "D5/q 3:F5/e 3:E5/e 3:D5/e B4/h"),
  ("Cmaj7", "", "E5/e D5/q C5/e A4/h"), ("Fmaj7", "", "C5/h. 3:A4/e 3:B4/e 3:C5/e"),
  ("Dm7 G7", "", "D5/e E5/e 3:F5/e 3:E5/e 3:D5/e B4/h"), ("C6", "", "C5/w")])
HAND_TRICKY = dict(TUPLETS["tricky"]); HAND_TRICKY.update({"_": "hand-style photo of page D: NO 3 and no bracket on the triplets except bar 10; bar 4 keeps its 5"})
PAGES = {
 "page_d_tuplets": TUPLETS,
 "page_d_tuplets_hand": dict(TUPLETS, tricky=HAND_TRICKY, image=".jpg"),
 "page_e_barlines": dict(key="G", time="4/4", lines=[4, 4, 5, 3, 4, 4], tricky={
  "4": "lone end repeat: back to the top", "8": "double bar at the end of line 2, drawn AGAIN at the start of line 3 (B): not a repeat",
  "12": "mid-line double bar, C boxed mid-line", "16": "double bar at the end of a line, start repeat at the start of the next",
  "21": "1st ending 21-22 with end repeat at 22", "23": "2nd ending 23-24, final bar"},
  seq=list(range(0, 4)) + list(range(0, 4)) + list(range(4, 22)) + list(range(16, 20)) + list(range(22, 24)), bars=[
  ("Gmaj7", "section=A", "B4/q D5/q F#5/q D5/q"), ("Em7", "", "E5/h B4/h"), ("Am7", "", "C5/q E5/q A5/q G5/q"), ("D7", "re", "F#5/h. r/q"),
  ("Gmaj7", "", "G5/q F#5/q D5/q B4/q"), ("Cmaj7", "", "C5/h E5/h"), ("Am7 D7", "", "A4/q C5/q D5/q F#5/q"), ("G6", "dbl", "G5/w"),
  ("Bm7", "section=B", "D5/q F#5/q A5/q F#5/q"), ("E7", "", "G#5/h E5/h"), ("Am7", "", "C5/q B4/q A4/q G4/q"), ("D7", "dbl", "F#4/w"),
  ("Cmaj7", "section=C", "E5/q G5/q E5/q C5/q"), ("Cm6", "", "Eb5/h C5/h"), ("Bm7 E7", "", "D5/q B4/q G#4/q E4/q"), ("Am7 D7", "dbl", "A4/h. r/q"),
  ("Gmaj7", "section=D rs", "B4/q A4/q G4/q D4/q"), ("Em7", "", "E4/h G4/h"), ("Am7", "", "A4/q C5/q E5/q C5/q"), ("D7", "", "D5/w"),
  ("Bm7 E7", "e1", "F#5/h E5/h"), ("Am7 D7", "e1 re", "D5/h. r/q"), ("D7", "e2", "C5/q A4/q F#4/q D4/q"), ("G6", "e2", "G4/w")]),
 "page_f_chromatic": dict(key="F", time="4/4", lines=[4, 4, 4], seq=list(range(12)), tricky={
  "1": "B natural then B flat (flat printed) in one bar, G#", "2": "C# carried to the second C# of the bar (no sign)", "3": "C natural: back to the key after the bar line",
  "4": "B natural carried to the second B", "5": "courtesy flat in parentheses on B (in the key anyway), Ab, Eb", "6": "Db, Ab, a plain repeated flat on the second Ab",
  "7": "A and D back to the key after Ab/Db; F# carried", "8": "courtesy natural in parentheses on F", "9": "C# then C natural (sign printed); C4 an octave lower takes no sharp",
  "10": "Eb, Gb", "11": "B natural then B flat; second Ab carried"}, bars=[
  ("Fmaj7", "section=A", "C5/e B4/e Bb4/e A4/e G4/e G#4/e A4/e C5/e"), ("Em7b5 A7", "", "D5/e C#5/e D5/e E5/e F5/e E5/e C#5/e A4/e"),
  ("Dm7", "", "D5/q C5/e A4/e F4/q C5/q"), ("Gm7 C7", "", "G4/e A4/e B4/e C5/e D5/e B4/e C5/q"),
  ("F7", "", "Bb4/q A4/e Ab4/e G4/e F4/e Eb4/e D4/e"), ("Bbm6", "", "D5/e Db5/e C5/e Bb4/e Ab4/e G4/e Ab4/e F4/e"),
  ("Am7 D7", "", "A4/e C5/e D5/e F#5/e A5/e F#5/e Eb5/e D5/e"), ("Gm7", "dbl", "G5/e F5/e D5/e Bb4/e A4/q G4/q"),
  ("C7", "section=B", "C5/e C#5/e D5/e C5/e Bb4/e G4/e E4/e C4/e"), ("F7", "", "Eb5/e C5/e A4/e Gb4/e F4/q r/q"),
  ("Bb7", "", "D5/e B4/e C5/e Ab4/e Bb4/q Ab4/q"), ("Fmaj7", "", "F4/w")]),
 "page_g_68": dict(key="G", time="6/8", lines=[4, 4, 4], seq=list(range(12)), tricky={
  "1": "three plain eighths beamed (not a triplet)", "3": "dotted eighth, sixteenth", "4": "duplet (2 in the time of 3, marked 2) then dotted quarter",
  "6": "three eighths then a duplet", "9": "six plain eighths in two beams of three", "10": "G#, then a duplet", "11": "dotted eighth, sixteenth, eighth, quarter, eighth"}, bars=[
  ("G", "section=A", "D5/e B4/e G4/e D5/q B4/e"), ("C", "", "C5/q. E5/q."), ("D7", "", "D5/e. E5/s D5/e C5/e B4/e A4/e"), ("G", "", "B4/e. D5/e. G5/q."),
  ("Em", "", "G5/q F#5/e E5/q D5/e"), ("Am7", "", "C5/e B4/e A4/e G4/e. E4/e."), ("D7", "", "F#4/q. A4/q C5/e"), ("G", "dbl", "G4/h."),
  ("C", "section=B", "E5/e D5/e C5/e B4/e C5/e D5/e"), ("Bm7 E7", "", "B4/e A4/e G#4/e B4/e. E5/e."), ("Am7 D7", "", "C5/e. B4/s A4/e F#4/q A4/e"), ("G", "", "G4/q. r/q.")]),
}
LQ = {"w": 4, "h": 2, "q": 1, "e": .5, "s": .25}
BAR = {"4/4": 4, "6/8": 3}
for name, P in PAGES.items():
    bars = []
    for i, (ch, sg, notes) in enumerate(P["bars"], 1):
        tot = 0
        for t in notes.split():
            k = t[0] if re.match(r"^\d:", t) else ""; ln = t.split("/")[1]; d = LQ[ln[0]] * (1.5 if ln.endswith(".") else 1)
            tot += d * {"3": 2 / 3, "5": 4 / 5, "": 1}[k]
        assert abs(tot - BAR[P["time"]]) < 1e-6, (name, i, tot)            # every bar adds up
        bars.append({"bar": i, "chords": ch, "signs": sg, "notes": notes, "midi": midis(notes)})
    assert sum(P["lines"]) == len(bars), name
    out = {"page": name + P.get("image", ".png"), "source": name + ".ly", "original": True, "key": P["key"], "time": P["time"], "bar_count": len(bars),
           "bars_per_line": P["lines"], "pickup": False, "tricky": P["tricky"], "seq": P["seq"], "bars": bars}
    json.dump(out, open(name + ".truth.json", "w"), indent=1)
    print(name, len(bars), "bars, play order", len(P["seq"]))
