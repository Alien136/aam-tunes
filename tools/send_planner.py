#!/usr/bin/env python3
"""Send a lesson planner into a student's account on alexattardmusic.com (they open it under My account > Your planners).

The student is found by the email they signed up with; if they haven't signed up yet, the planner waits and appears when they do.
The teacher code comes from the AAM_CODE environment variable and is never written anywhere.

  AAM_CODE=... python3 tools/send_planner.py --email parent@example.com --student "Maya L." --date 2026-12-20 \
      --title "Lesson 12: Blue Bossa" --item "G major scale, 3 times at 80" --item "Blue Bossa bars 1-16" --pdf planner.pdf
  AAM_CODE=... python3 tools/send_planner.py --list parent@example.com      the planners that student has
  AAM_CODE=... python3 tools/send_planner.py --delete <id>                   take one back (a mistake)

Needs the Cloud Run address allowed for Claude's workspace (claude.ai > Settings > Capabilities).
"""
import argparse, json, os, sys, uuid, urllib.request, urllib.error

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


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--email"); ap.add_argument("--student", default=""); ap.add_argument("--date"); ap.add_argument("--title", default="")
    ap.add_argument("--item", action="append", default=[], help="one homework line (repeat)"); ap.add_argument("--pdf")
    ap.add_argument("--list", metavar="EMAIL"); ap.add_argument("--delete", metavar="ID")
    a = ap.parse_args()
    code = os.environ.get("AAM_CODE")
    if not code: sys.exit("Set AAM_CODE to the teacher code.")
    if a.list:
        r = post("/planner-list", {"code": code, "email": a.list})
        if not r.get("ok"): sys.exit("Not listed: " + r.get("error", "?"))
        for p in r["planners"]: print("%s  %-40s %s/%s done%s" % (p["date"], p["title"][:40], p["done"], p["items"], "" if p["seen"] else "  (not opened yet)"))
        if not r["planners"]: print("No planners for", a.list)
        return
    if a.delete:
        r = post("/planner-delete", {"code": code, "id": a.delete}); print("Deleted." if r.get("ok") else "Not deleted: " + r.get("error", "?")); return
    if not (a.email and a.date and a.pdf): sys.exit("--email, --date and --pdf are needed (see --help).")
    data = open(a.pdf, "rb").read()
    r = post("/planner", {"code": code, "email": a.email, "student": a.student, "date": a.date, "title": a.title, "items": json.dumps(a.item)}, {"pdf": (os.path.basename(a.pdf), data, "application/pdf")})
    if not r.get("ok"): sys.exit("Not sent: " + r.get("error", "?"))
    print("Sent to %s (id %s). %s" % (a.email, r["id"], "It's in their account now." if r.get("account") else "They have no account with that email yet: it will be there when they sign up with it."))


if __name__ == "__main__":
    main()
