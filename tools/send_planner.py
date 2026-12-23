#!/usr/bin/env python3
"""Send a lesson planner into a student's account on alexattardmusic.com (they open it under My account > Your planners).

The student is found by the email they signed up with; if they haven't signed up yet, the planner waits and appears when they do.
The teacher code comes from the AAM_CODE environment variable and is never written anywhere.

  AAM_CODE=... python3 tools/send_planner.py --email parent@example.com --student "Maya L." --date 2026-12-20 \
      --title "Lesson 12: Blue Bossa" --item "G major scale, 3 times at 80" --item "Blue Bossa bars 1-16" --pdf planner.pdf
  AAM_CODE=... python3 tools/send_planner.py --list parent@example.com      the planners that student has
  AAM_CODE=... python3 tools/send_planner.py --delete <id>                   take one back (a mistake)
  AAM_CODE=... python3 tools/send_planner.py --find "jolly old" [--book flute]   a tune's name in the player, for a Practice button
  AAM_CODE=... python3 tools/send_planner.py --link <id> --item "1 >> scan"        Practice buttons for a planner already sent
Practice buttons: end a homework line with ">> tune <name> [key=F] [bpm=80] [bars=1-8] [min=5] [pass=80]", ">> scan", ">> theory", ">> ear", ">> sight" or ">> none"
(nothing to open). Without ">>" the student chooses: scan the page, or find it in the play-alongs. --notify emails the student.
  AAM_CODE=... python3 tools/send_planner.py --usage parent@example.com [--days 14]
                                                                             practice minutes per day and tool, from the student's account

Needs the Cloud Run address allowed for Claude's workspace (claude.ai > Settings > Capabilities).
"""
import argparse, json, os, re, sys, uuid, urllib.request, urllib.error

SERVICE = os.environ.get("AAM_SCAN_URL", "https://aam-tunes-793937527349.us-west1.run.app")


def post(path, fields, files=None):
    b = "----aam" + uuid.uuid4().hex
    body = b""
    for k, v in fields.items():
        body += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"\r\n\r\n%s\r\n" % (b, k, v)).encode()
    for k, (name, data, ctype) in (files or {}).items():
        body += ("--%s\r\nContent-Disposition: form-data; name=\"%s\"; filename=\"%s\"\r\nContent-Type: %s\r\n\r\n" % (b, k, name, ctype)).encode() + data + b"\r\n"
    body += ("--%s--\r\n" % b).encode()
    req = urllib.request.Request(SERVICE + path, data=body, headers={"Content-Type": "multipart/form-data; boundary=" + b})
    try:
        with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
    except urllib.error.HTTPError as e:
        try: return json.load(e)
        except Exception: return {"ok": False, "error": "HTTP %d" % e.code}


EXN = {"major": "Major scale", "minor": "Minor scale", "thirds-major": "Major scale in thirds", "thirds-minor": "Minor scale in thirds",
       "arpeggios": "Arpeggios", "fours": "Four-note patterns", "lick-1-keys": "Lick 1"}


def tune_name(slug):
    """A booklet exercise is filed with its key ("sax-welcome-alto-major-chr--bb"): "Major scale: B flat"; other tunes keep their name."""
    k = re.search(r"--([a-g])([bs]?)(m?)$", slug)
    if not k: return slug
    ex = re.search(r"(?:^|-)(thirds-major|thirds-minor|major|minor|arpeggios|fours|lick-1-keys)(?:-chr|-4ths)?$", slug[:k.start()])
    return "%s: %s%s" % (EXN[ex.group(1)] if ex else slug[:k.start()], k.group(1).upper(), {"b": " flat", "s": " sharp", "": ""}[k.group(2)])


INDEX = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "index.json")


def tunes(): return json.load(open(INDEX, encoding="utf-8"))


def find(words, book=""):
    """The tunes whose name, booklet or slug holds every word: what to write after ">> tune"."""
    ix = tunes(); want = re.sub(r"[^a-z0-9 ]", " ", words.lower()).split(); out = []
    for p in ix["pdfs"]:
        if book and book.lower() not in (p["id"] + " " + p["title"]).lower(): continue
        for g in p.get("contents") or [{"title": "", "items": p["tunes"]}]:
            for sl in g["items"]:
                t = ix["tunes"].get(sl) or {}; hay = re.sub(r"[^a-z0-9 ]", " ", " ".join((sl, t.get("title", ""), t.get("subtitle", ""), g.get("title", ""), p["title"])).lower())
                if all(w in hay for w in want): out.append((sl, t.get("title", ""), p["title"]))
    return out


def parse_item(line):
    """'words >> tune <slug> key=F bpm=80', '>> scan', '>> theory|ear|sight', '>> none', or just the words (the student chooses how)."""
    if ">>" not in line: return line.strip()
    t, g = (x.strip() for x in line.rsplit(">>", 1)); w = g.split()
    if not w: return t
    if w[0] in ("scan", "none", "theory", "ear", "sight"):
        go = {"to": w[0]} if w[0] in ("scan", "none") else {"to": "app", "app": w[0]}
        for x in w[1:]:
            k, _, v = x.partition("=")
            if k not in {"scan": ("min", "pass", "times"), "none": ()}.get(w[0], ("times",)) or not v.isdigit(): sys.exit("Not understood after %s: %s" % (w[0], x))
            go[k] = int(v)
        return {"t": t, "go": go}
    if w[0] != "tune" or len(w) < 2: sys.exit("Not a Practice link: >> %s" % g)
    ix = tunes(); sl = w[1]
    if sl not in ix["tunes"]: sys.exit("No tune called %s. Try --find \"part of its name\"." % sl)
    go = {"to": "tune", "slug": sl}
    for x in w[2:]:
        k, _, v = x.partition("=")
        if k == "key" and re.match(r"^[A-G][b#]?m?$", v):
            full = json.load(open(os.path.join(os.path.dirname(INDEX), "tunes", (ix["tunes"][sl].get("file") or sl) + ".json"), encoding="utf-8"))
            if full.get("keys") not in ("chromatic", "fourths"): sys.exit("%s doesn't go through the keys, so it can't open in %s." % (sl, v))
            go["key"] = v
        elif k == "bpm" and v.isdigit() and 40 <= int(v) <= 240: go["bpm"] = int(v)
        elif k == "bars" and re.match(r"^\d+-\d+$", v): go["bars"] = v
        elif k in ("min", "pass", "times") and v.isdigit(): go[k] = int(v)
        else: sys.exit("Not understood after the tune: %s (key=F, key=Bb, bpm=80, bars=1-8, min=5, pass=80, times=3)" % x)
    return {"t": t, "go": go}


def how(i):
    """How a homework line stands: Passed 92% at 75 bpm / Practiced 6 min heard, best take 58% / Marked by student / not done."""
    best = "%s%%%s" % (i["best"], " at %s bpm" % i["bpm"] if i.get("bpm") else "") if i.get("best") else ""
    if i.get("goal"):                                          # speed steps (24 Dec 2026): how far up to the goal tempo
        g, c, f = i["goal"], i.get("clean"), i.get("from"); step = "goal %s reached" % g if c and c >= g * 0.97 else "clean at %s of %s%s" % (c, g, ", started at %s" % f if f and f < c else "") if c else "goal %s, nothing clean yet" % g
        best = (best + "; " if best else "") + step
    if not i["done"]: return "not done" + (", %s good time%s so far" % (i["times"], "" if i["times"] == 1 else "s") if i.get("times") else "") + (", " + ("best take " if i.get("best") else "") + best if best else "")
    if i.get("how") == "passed": return ("Passed " + best).strip()
    if i.get("how") == "practiced": return "Practiced, %d min heard" % (i.get("heard", 0) // 60) + (", " + ("best " if i.get("best") else "") + best if best else "")
    return "Marked by student" + (", " + ("best " if i.get("best") else "") + best if best else "")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--email"); ap.add_argument("--student", default=""); ap.add_argument("--date"); ap.add_argument("--title", default="")
    ap.add_argument("--item", action="append", default=[], help="one homework line (repeat)"); ap.add_argument("--pdf")
    ap.add_argument("--list", metavar="EMAIL"); ap.add_argument("--delete", metavar="ID")
    ap.add_argument("--find", metavar="WORDS", help="look up a tune's name for >> tune"); ap.add_argument("--book", default="", help="with --find: only this booklet")
    ap.add_argument("--link", metavar="ID", help="add Practice buttons to a planner already sent: --link ID --item '1 >> tune ...' (line numbers from 1)")
    ap.add_argument("--notify", action="store_true", help="email the student that the homework is ready")
    ap.add_argument("--usage", metavar="EMAIL"); ap.add_argument("--days", type=int, default=14); ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    if a.find:
        hits = find(a.find, a.book)
        for sl, t, b in hits[:40]: print("%-58s %s  (%s)" % (sl, t, b))
        print("%d found." % len(hits) if hits else "Nothing found."); return
    code = os.environ.get("AAM_CODE")
    if not code: sys.exit("Set AAM_CODE to the teacher code.")
    if a.list:
        r = post("/planner-list", {"code": code, "email": a.list})
        if not r.get("ok"): sys.exit("Not listed: " + r.get("error", "?"))
        for p in r["planners"]: print("%s  %-40s %s/%s done%s" % (p["date"], p["title"][:40], p["done"], p["items"], "" if p["seen"] else "  (not opened yet)"))
        if not r["planners"]: print("No planners for", a.list)
        return
    if a.usage:
        r = post("/usage", {"code": code, "email": a.usage, "days": str(a.days)})
        if not r.get("ok"): sys.exit("Not read: " + r.get("error", "?"))
        if a.json: print(json.dumps(r, indent=1)); return
        if not r.get("account"): print("No account with", a.usage, "yet."); return
        if r.get("confirmed") is False: print("They have not confirmed their email yet: until they click the link in it, nothing is saved and planners don't show.")
        m = lambda s: "%d min" % round((s or 0) / 60)
        TOOLS = (("player", "play-along"), ("theory", "theory"), ("ear", "ear training"), ("sight", "sight-reading"))
        tot = {k: 0 for k, _ in TOOLS}; tot["scans"] = 0; tunes = {}; practiced = 0; no_ear = bool(r["days"]) and "ear" not in r["days"][0]
        for d in sorted(r["days"], key=lambda d: d["day"]):
            day = sum(d.get(k, 0) for k, _ in TOOLS)
            if day < 60 and not d["scans"]: continue
            practiced += day >= 60
            print("%s  %-7s %s  scans %d" % (d["day"], m(day), "  ".join("%s %-7s" % (n, m(d.get(k, 0))) for k, n in TOOLS), d["scans"]))
            for k in tot: tot[k] += d.get(k, 0)
            for s_, v in d["tunes"].items(): tunes[s_] = tunes.get(s_, 0) + v
        print("Last %d days: %s practiced (%s), %d pages scanned, %d day%s with practice." % (a.days, m(sum(tot[k] for k, _ in TOOLS)),
            ", ".join("%s %s" % (n, m(tot[k])) for k, n in TOOLS), tot["scans"], practiced, "" if practiced == 1 else "s"))
        if no_ear: print("(The service in use doesn't report ear training yet: it needs a new build.)")
        lv = r.get("levels") or {}
        if lv: print("Levels:", "; ".join("%s %s" % ({"theory": "theory", "ear": "ear training", "sight": "sight-reading"}[k], ", ".join("%d (%s)" % (v, i) for i, v in lv[k].items())) for k in ("theory", "ear", "sight") if lv.get(k)))
        if tunes:
            named = {}
            for k, v in tunes.items(): named[tune_name(k)] = named.get(tune_name(k), 0) + v
            print("What they played (every piece and exercise, with its key):")
            for k, v in sorted(named.items(), key=lambda kv: -kv[1]): print("  %-7s %s" % (m(v), k))
            rest = tot["player"] - sum(tunes.values())
            if rest >= 60: print("  %-7s scanned or added music (not named)" % m(rest))
        h = r.get("homework")
        if h:
            print("Homework from %s (%s):" % (h["date"], h["title"]))
            for i in h["items"]: print("  %-7s %-34s %s" % (m(i["secs"]), how(i), i["t"]))
        if r.get("books"): print("Books in their account:", "; ".join(r["books"]))
        return
    if a.link:
        gos = {}
        for x in a.item:
            y = parse_item(x)
            if not isinstance(y, dict) or not y["t"].isdigit(): sys.exit("Write it as: --item '2 >> scan' (the line's number, then what it opens)")
            gos[str(int(y["t"]) - 1)] = y["go"]
        r = post("/planner-go", {"code": code, "id": a.link, "gos": json.dumps(gos)}); print("Practice buttons saved." if r.get("ok") else "Not saved: " + r.get("error", "?")); return
    if a.delete:
        r = post("/planner-delete", {"code": code, "id": a.delete}); print("Deleted." if r.get("ok") else "Not deleted: " + r.get("error", "?")); return
    if not (a.email and a.date and a.pdf): sys.exit("--email, --date and --pdf are needed (see --help).")
    data = open(a.pdf, "rb").read()
    r = post("/planner", {"code": code, "email": a.email, "student": a.student, "date": a.date, "title": a.title, "items": json.dumps([parse_item(x) for x in a.item]), "notify": "1" if a.notify else ""}, {"pdf": (os.path.basename(a.pdf), data, "application/pdf")})
    if not r.get("ok"): sys.exit("Not sent: " + r.get("error", "?"))
    print("Sent to %s (id %s). %s" % (a.email, r["id"], "It's in their account now." if r.get("account") else "They have no account with that email yet: it will be there when they sign up with it.") + (" They were told by email." if r.get("mailed") else ""))


if __name__ == "__main__":
    main()
