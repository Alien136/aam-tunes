#!/usr/bin/env python3
"""Cut film_lessons.js footage into the four silent clips of the Lessons page. Usage: film_lessons_cut.py RAW_DIR OUT_DIR"""
import json, os, subprocess, sys
from PIL import Image
RAW, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); FPS = 24
CUTS = {"open": ([(0, "go+0.15")], "list+2.0"), "practice": ([("start+0.2", "play+0.3"), ("PLAY", "PLAY+5")], "PLAY+2.2"), "done": ([("pop+0.05", "pop+5")], "pop+4"), "teacher": ([("open+0.25", "open+3.7")], "open+2.5")}
for name, (parts, poster) in CUTS.items():
    d = json.load(open(f"{RAW}/{name}/t.json")); T = d["T"]; t0 = T[0][1]; m = {k: v - t0 for k, v in d["marks"].items()}; m["PLAY"] = m.get("play", 0) + float(os.environ.get("PLAY_AT", "4.5"))
    at = lambda v: v if not isinstance(v, str) else m[v.split("+")[0]] + float((v.split("+") + ["0"])[1])
    pick = lambda t: f"{RAW}/{name}/{max([n for n, x in T if x - t0 <= t] or [0]):04d}.jpg"
    fr = [pick(at(a) + i / FPS) for a, b in parts for i in range(int((min(at(b), T[-1][1] - t0) - at(a)) * FPS))]
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "780x1200", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{OUT}/lessons-{name}.mp4"], stdin=subprocess.PIPE)
    for f in fr: p.stdin.write(Image.open(f).convert("RGB").tobytes())
    p.stdin.close(); assert p.wait() == 0
    Image.open(pick(at(poster))).convert("RGB").save(f"{OUT}/lessons-{name}.webp", quality=82)
    print(name, f"{len(fr)/FPS:.1f}s", os.path.getsize(f"{OUT}/lessons-{name}.mp4")//1024, "KB, poster", os.path.getsize(f"{OUT}/lessons-{name}.webp")//1024, "KB")
