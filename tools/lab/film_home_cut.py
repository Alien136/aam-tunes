#!/usr/bin/env python3
"""Cut the footage of film_home.js into the silent loops for the home page strip.
Usage: python3 tools/lab/film_home_cut.py RAW_DIR OUT_DIR   (writes home-<app>.mp4 and home-<app>.webp)
Each loop is a list of (take, from, to) in seconds; "score+0.1" counts from a mark in the take's t.json."""
import json, os, subprocess, sys
from PIL import Image
RAW, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); FPS = 24
CUTS = {"scan": ([("scan-a", 0, 1.65), ("scan", 4.95, 8.9)], 3.6), "play": ([("play", 6.35, 10.9)], 2.2),
        "read": ([("read", 10.4, 13.4), ("read", "score+0.05", "score+2.2")], 3.9), "hear": ([("hear", 1.6, 5.2)], 2.6), "know": ([("know", 0, 3.85)], 1.9), "count": ([("count", 0, 5.4545)], 1.58)}
CUTS = {k: v for k, v in CUTS.items() if os.path.isdir(f"{RAW}/{k}")}      # only what was filmed
for app, (parts, poster) in CUTS.items():
    frames = []
    for take, a, b in parts:
        d = json.load(open(f"{RAW}/{take}/t.json")); T = d["T"]; t0 = T[0][1]
        at = lambda v: v if not isinstance(v, str) else d["marks"][v.split("+")[0]] - t0 + float(v.split("+")[1])
        a, b = at(a), min(at(b), T[-1][1] - t0)
        for i in range(int((b - a) * FPS)):
            t = a + i / FPS; k = max([n for n, x in T if x - t0 <= t] or [0]); frames.append(f"{RAW}/{take}/{k:04d}.jpg")
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "780x940", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-tune", "animation", "-pix_fmt", "yuv420p", "-movflags", "+faststart", f"{OUT}/home-{app}.mp4"], stdin=subprocess.PIPE)
    for f in frames: p.stdin.write(Image.open(f).convert("RGB").tobytes())
    p.stdin.close(); assert p.wait() == 0
    Image.open(frames[int(poster * FPS)]).convert("RGB").save(f"{OUT}/home-{app}.webp", quality=82)
    print(app, f"{len(frames) / FPS:.1f}s", os.path.getsize(f"{OUT}/home-{app}.mp4") // 1024, "KB, poster", os.path.getsize(f"{OUT}/home-{app}.webp") // 1024, "KB")
