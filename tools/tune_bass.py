#!/usr/bin/env python3
"""How far each bass recording is from its note, written into the sound sets' manifest.json ("cents"); the player turns each one by that much (3 Jan 2027, Alex: "it sounds like the bass or maybe the piano is out of tune").
    python3 tools/tune_bass.py            (measures and writes)
    python3 tools/tune_bass.py --check    (measures again with the correction applied: every take within 4 cents of the piano)
A plucked string has no single pitch: its fundamental slides and its overtones are not exact multiples. What the ear goes by, above all on a phone, is the row of overtones, so that is what is fitted: the pitch whose
first ten overtones together are loudest, from 0.05 to 0.6 seconds into the note. The fundamental alone said C was 16 cents flat when its overtones were within 4.
The piano (Salamander) sits about 4 cents under the exact note where the bass plays, so that is the target. Needs ffmpeg and numpy."""
import json, os, re, subprocess, sys
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sounds"); TARGET, SR = -4.0, 22050
def load(f, rate=1.0): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
def cents(x, m, rate=1.0):
    f0 = 440 * 2 ** ((m - 69) / 12); on = int(np.argmax(np.abs(x) > .15 * np.abs(x).max())); s = x[on + int(.05 * SR):on + int(.6 * SR)]; n = 1 << 19
    X = np.abs(np.fft.rfft(s * np.hanning(len(s)), n)); X = X / X.max(); fr = SR / n * rate
    return float(max(np.arange(-90, 90.25, .25), key=lambda c: sum(X[int(round(f0 * 2 ** (c / 1200) * h / fr))] ** .6 / (1 if h < 7 else 2) for h in range(1, 11))))
def spectrum(x, rate=1.0, ring=None):
    on = int(np.argmax(np.abs(x) > .15 * np.abs(x).max()))
    if ring:                                                     # the player's filter: Web Audio's "notch", Q 18 (for a notch, Q is the plain ratio)
        w = 2 * np.pi * ring / SR; al = np.sin(w) / 36; a0 = 1 + al; b = np.array([1, -2 * np.cos(w), 1]) / a0; a = np.array([1, -2 * np.cos(w) / a0, (1 - al) / a0]); y = np.zeros(len(x)); x1 = x2 = y1 = y2 = 0.0
        for i, v in enumerate(np.asarray(x, float)): q = b[0] * v + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2; x2, x1, y2, y1 = x1, v, y1, q; y[i] = q
        x = y
    s = x[on + int(.05 * SR):on + int(.75 * SR)]; n = 1 << 19; return np.abs(np.fft.rfft(s * np.blackman(len(s)), n)), SR / n
def beside(x, m, ring=None):
    """A second tone within two half steps of the note and not the note: (Hz, how loud beside the note)."""
    X, fr = spectrum(x, ring=ring); f0 = 440 * 2 ** ((m - 69) / 12); at = lambda f: int(f / fr); tone = X[at(f0 * .98):at(f0 * 1.02)].max(); best = (0, 0.0)
    for lo, hi in ((.89, .97), (1.03, 1.12)):
        k = at(f0 * lo) + int(np.argmax(X[at(f0 * lo):at(f0 * hi)]))
        if X[k] > X[k - 1] and X[k] >= X[k + 1] and X[k] / tone > best[1]: best = (k * fr, float(X[k] / tone))
    return best
LOUD = .3                                                        # from here two tones are heard to beat
bad = 0
for folder, part, pre in (("v2", "bass", "b"), ("v3", "ebass", "e")):
    p = os.path.join(ROOT, folder, "manifest.json"); man = json.load(open(p)); out = {}; worst = (0, ""); rings = {}; most = (0, "")
    for f in sorted(os.listdir(os.path.join(ROOT, folder))):
        g = re.match(pre + r"-(\d+)-(\d-\d)\.mp3$", f)
        if not g: continue
        key = "%s-%s" % (g[1], g[2]); x = load(os.path.join(ROOT, folder, f))
        if "--check" in sys.argv:
            turn = man[part]["cents"][key]; c = cents(x, int(g[1]), 2 ** (turn / 1200)) - TARGET; worst = max(worst, (abs(c), key)); bad += abs(c) > 4; r = beside(x, int(g[1]) - (turn + 4) / 100, man[part].get("ring", {}).get(g[1])); most = max(most, (r[1], key)); bad += r[1] > LOUD
        else:
            out[key] = round(TARGET - cents(x, int(g[1]))); r = beside(x, int(g[1]) - (out[key] + 4) / 100)      # beside the pitch this take really has
            if r[1] > LOUD: rings.setdefault(g[1], []).append(r[0])
    if "--check" in sys.argv: print("%s %s: furthest take %.1f cents from the piano (%s); loudest tone beside a note %.2f of it (%s)" % (folder, part, *worst, *most))
    else:
        man[part]["cents"] = out; man[part].pop("ring", None)
        if rings: man[part]["ring"] = {k: round(float(np.median(v)), 1) for k, v in rings.items()}; print("  a second tone rings beside", man[part]["ring"])
        with open(p, "w") as h: h.write(json.dumps(man, indent=1) + "\n")
        print(folder, part, len(out), "takes, turned by", min(out.values()), "to", max(out.values()), "cents")
print("BASS: %s" % ("in tune" if not bad else "%d takes are out" % bad)) if "--check" in sys.argv else None; sys.exit(1 if bad else 0)
