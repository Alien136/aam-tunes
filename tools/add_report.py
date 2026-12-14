#!/usr/bin/env python3
"""Turn one of Alex's pasted scan reports into a permanent test case for tools/scan_gate.py.

    python3 tools/add_report.py <report.txt> --page flyme [--private DIR] [--label NAME]

A scan report (the player's "Copy report": "AAM scan report · fly test8 · 37 bars · ...") ends with "AI raw: {"marks": [...], "flags": [...],
"errors": [...]}": exactly what the AI's readings gave the player. That part is written to <private>/<page>.answers/<label>.json (default
label: the report's title, e.g. "fly-test8"), so every later gate run puts the same answer through the player again. The page's photo and
truth must already be in the private folder (<page>.jpg|png + <page>.truth.json). An answer that is already there (same marks and flags) is
not written twice. Nothing else from the report is kept: the notes in it belong to the page, which stays outside the repository.
"""
import argparse, glob, json, os, re, sys


def canon(marks, flags):
    if isinstance(marks, list): marks = next((m for m in marks if m), None)
    if isinstance(flags, list): flags = next((f for f in flags if f), None)
    return json.dumps([marks, flags], sort_keys=True, separators=(",", ":"))


def of_answer(d):
    return canon(d, None) if "lines" in d else canon(d.get("marks"), d.get("flags"))


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("report"); ap.add_argument("--page", required=True)
    ap.add_argument("--private", default="/home/claude/work/scanpages/"); ap.add_argument("--label")
    a = ap.parse_args()
    text = open(a.report, encoding="utf-8", errors="replace").read()
    head = text.strip().splitlines()[0] if text.strip() else ""
    m = re.match(r"AAM scan report · (.*?) · (\d+) bars · (.*?) · (\d{4}-\d\d-\d\d[ T]\d\d:\d\d)", head)
    at = text.find("AI raw: ")
    if at < 0: print("No 'AI raw:' in that report: the scan had no AI answer, so there is nothing to add."); return 1
    try: d, _ = json.JSONDecoder().raw_decode(text[at + len("AI raw: "):])
    except ValueError as e: print("The AI part of the report could not be read (%s). Was the report cut off when it was pasted?" % e); return 1
    if not isinstance(d, dict) or not any(d.get("marks") or []): print("The report's AI part holds no marks."); return 1
    stem = os.path.join(a.private, a.page)
    if not os.path.exists(stem + ".truth.json") or not any(os.path.exists(stem + e) for e in (".jpg", ".jpeg", ".png")):
        print("Put the page's photo and truth in %s first (%s.jpg|png and %s.truth.json)." % (a.private, a.page, a.page)); return 1
    folder = stem + ".answers"; os.makedirs(folder, exist_ok=True)
    mine = canon(d.get("marks"), d.get("flags"))
    for f in sorted(glob.glob(os.path.join(folder, "*.json"))):
        try:
            if of_answer(json.load(open(f))) == mine: print("Already a test case: %s (same marks and flags)." % f); return 0
        except Exception: pass
    label = a.label or re.sub(r"[^a-z0-9+]+", "-", (m.group(1) if m else os.path.basename(a.report)).lower()).strip("-") or "report"
    out, k = os.path.join(folder, label + ".json"), 2
    while os.path.exists(out): out = os.path.join(folder, "%s-%d.json" % (label, k)); k += 1
    keep = {"marks": d.get("marks"), "flags": d.get("flags"), "errors": d.get("errors"),
            "from": {"report": head[:160], "title": m.group(1) if m else None, "player_bars": int(m.group(2)) if m else None,
                     "player": m.group(3) if m else None, "at": m.group(4) if m else None}}
    json.dump(keep, open(out, "w"), indent=1)
    bars = [sum(len(L.get("bars", [])) for L in mk.get("lines", [])) for mk in d.get("marks") or [] if mk]
    nfl = sum(len(f.get("flags", [])) for f in d.get("flags") or [] if f)
    print("Added %s: AI marks for %s bar(s), %d flag(s)%s." % (out, "+".join(map(str, bars)) or "0", nfl,
          ("; errors: " + "; ".join(e for e in d["errors"] if e)) if any(d.get("errors") or []) else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
