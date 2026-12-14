"""Compares the player's reading of scanned test pages with their truth tables.
   python3 compare.py player_output.json  (the JSON printed by player_read.js; file names are PAGE.MODE.musicxml)"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
P = json.load(open(sys.argv[1])); rows = []
for fn, r in sorted(P.items()):
    page, mode = fn.split(".")[0], fn.split(".")[1]
    T = json.load(open(os.path.join(HERE, page + ".truth.json"))); TB = T["bars"]
    if "error" in r: print(fn, "ERROR", r["error"]); continue
    B = r["bars"]; res = {"bars": "%d/%d" % (len(B), len(TB))}
    n = min(len(B), len(TB))
    note_bad = [i + 1 for i in range(n) if B[i]["it"] != TB[i]["midi"]]
    ch_bad = [i + 1 for i in range(n) if B[i]["ch"] != TB[i]["chords"]]
    def want(tb):
        s = tb["signs"].split(); o = {}
        for w in s:
            if w.startswith("section="): o["sec"] = w.split("=")[1]
            elif w in ("rs", "re"): o[w] = True
            elif w == "e1": o["v"] = 1
            elif w == "segno": o["sg"] = True
            elif w == "coda": o["cd"] = True
            elif w == "dbl": o["dbl"] = True
            elif w in ("tocoda", "ds-coda", "ds-fine", "dc-coda", "dc-fine", "fine"): o["end"] = w
        return o
    def have(b):
        o = {}
        for k in ("sec", "rs", "re", "sg", "cd", "dbl", "end"):
            if b.get(k): o[k] = b[k]
        if b.get("v") == 1: o["v"] = 1
        return o
    sg_bad = []
    for i in range(n):
        w, h = want(TB[i]), have(B[i])
        if i == n - 1: w.pop("dbl", None); h.pop("dbl", None)
        if w != h: sg_bad.append("%d:%s->%s" % (i + 1, ",".join("%s=%s" % kv for kv in sorted(w.items())) or "-", ",".join("%s=%s" % kv for kv in sorted(h.items())) or "-"))
    seq = r["seq"] if r["seq"] is not None else list(range(len(B)))
    res.update(notes_wrong=note_bad, chords_wrong=ch_bad, signs_wrong=sg_bad, seq_ok=seq == T["seq"],
               tricky={k: ("ok" if int(k) <= n and B[int(k) - 1]["it"] == TB[int(k) - 1]["midi"] else "WRONG %s" % (B[int(k) - 1]["it"] if int(k) <= n else "-")) for k in T["tricky"]})
    if not res["seq_ok"]: res["seq"] = ",".join(map(str, seq))
    res["filled"] = [i + 1 for i, b in enumerate(B) if b.get("fill")]
    print("== %s %s" % (page, mode)); [print("  %s: %s" % kv) for kv in res.items()]
