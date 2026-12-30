#!/usr/bin/env python3
"""Checks for the view-only lessons (scan/app.py: /lessons) with a made-up calendar feed and stand-ins for Firestore and Auth. Nothing real is read.

  python3 tools/check_lesson_feed.py
"""
import datetime, io, os, sys, zoneinfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, "scan")); os.environ.setdefault("AAM_INDEX", "file://" + os.path.join(ROOT, "index.json"))
import app as A   # noqa: E402
PT = zoneinfo.ZoneInfo("America/Los_Angeles"); D = datetime.date; bad = []; n = 0


def T(c, m):
    global n
    n += 1
    if not c: bad.append(m); print("  FAIL", m)


def ev(uid, start, mins, title, extra="", tz=True):
    a = datetime.datetime.strptime(start, "%Y-%m-%d %H:%M"); b = a + datetime.timedelta(minutes=mins)
    if tz is True: w = "DTSTART;TZID=America/Los_Angeles:%s\r\nDTEND;TZID=America/Los_Angeles:%s" % (a.strftime("%Y%m%dT%H%M%S"), b.strftime("%Y%m%dT%H%M%S"))
    else: u = lambda x: x.replace(tzinfo=PT).astimezone(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ"); w = "DTSTART:%s\r\nDTEND:%s" % (u(a), u(b))
    return "BEGIN:VEVENT\r\nUID:%s\r\n%s\r\nSUMMARY:%s\r\n%sEND:VEVENT\r\n" % (uid, w, title, extra)


ICS = ("BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:x\r\n" +
       ev("a", "2027-02-28 20:00", 60, "Maya Lopez - Online Private Lesson", "RRULE:FREQ=WEEKLY;COUNT=5\r\nEXDATE;TZID=America/Los_Angeles:20270307T200000\r\n") +
       ev("b", "2027-03-02 20:30", 30, "Online Private Lesson", "DESCRIPTION:Students: Lopez\\, Maya\r\n", tz=False) +
       ev("c", "2027-03-03 09:00", 30, "Leo Park (Online Private Lesson)") + ev("d", "2027-03-04 09:00", 30, "Online Private Lesson (0/1)") +
       ev("e", "2027-03-05 09:00", 30, "Maya Reed - Online Private Lesson") + ev("f", "2027-03-05 10:00", 30, "Maya Lopez - Online Private Lesson", "STATUS:CANCELLED\r\n") +
       ev("g", "2027-03-06 10:00", 45, "Zoe Hart - Trial Lesson") + "BEGIN:VEVENT\r\nUID:h\r\nDTSTART;VALUE=DATE:20270306\r\nSUMMARY:Maya Lopez birthday\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n").encode()
rows = A.les_parse(ICS, D(2027, 3, 1)); at = lambda t: [(r["date"], r["t"], r["len"]) for r in rows if t in r["text"]]
T(at("Maya Lopez") == [("2027-02-28", "20:00", 60), ("2027-03-14", "20:00", 60), ("2027-03-21", "20:00", 60), ("2027-03-28", "20:00", 60)], "a weekly lesson stays at 8 PM Pacific when the clocks change, the skipped week and the cancelled one are left out: %s" % at("Maya Lopez"))
T(at("Lopez, Maya") == [("2027-03-02", "20:30", 30)], "a time given in UTC comes out in Pacific: %s" % at("Lopez, Maya")); T(len({r["id"] for r in rows}) == len(rows), "every lesson has its own id")

import check_planner_stub as S   # noqa: E402  (the stand-ins)
db = S.DB(); A._fbx.update(db=db, bucket=None, auth=S.Auth(), fs=None); c = A.app.test_client(); A.TEACHERS = {A.hashlib.sha256(b"teacher@example.com").hexdigest()}
for i, (e, s) in enumerate([("maya@example.com", "Maya L."), ("reed@example.com", "Maya R."), ("leo@example.com", "Leo"), ("maya@example.com", "Maya")]): db.store["planners/p%d" % i] = {"email": e, "student": s}
ask = lambda tok: (lambda r: (r.status_code, r.get_json()))(c.post("/lessons", data={"token": tok}))
real = A.les_parse; A.les_parse = lambda raw: real(raw, D(2027, 3, 1)); calls = []; up = [True]


def opened(req, timeout=0):
    calls.append(req.full_url)
    if not up[0]: raise OSError("down")
    return io.BytesIO(ICS)


A.urllib.request.urlopen = opened; A.LES_FEED = ""; T(ask("maya") == (200, {"ok": True, "on": False, "lessons": []}), "no calendar connected: said so, nothing shown"); A.LES_FEED = "https://calendar.example/secret-address.ics"
s, r = ask("maya"); T(s == 200 and [(x["date"], x["t"]) for x in r["lessons"]] == [("2027-02-28", "20:00"), ("2027-03-02", "20:30"), ("2027-03-14", "20:00"), ("2027-03-21", "20:00"), ("2027-03-28", "20:00")], "Maya L. gets her own lessons: %s" % r)
T(all(set(x) == {"id", "date", "t", "len"} for x in r["lessons"]) and "unnamed" not in r and "secret" not in str(r), "a student gets times only: no names, no titles, no feed address")
T([x["date"] for x in ask("reed")[1]["lessons"]] == ["2027-03-05"], "Maya R. gets hers, not Maya L.'s"); T([x["date"] for x in ask("leo")[1]["lessons"]] == ["2027-03-03"], "a planner without an initial works while the first name is the only one")
T(ask("stranger")[1]["lessons"] == [], "someone who signs up as Maya with another address sees nothing"); T(ask("unconfirmed")[0] == 403 and ask("nonsense")[0] == 401 and ask("")[0] == 401, "not confirmed or not signed in: refused")
s, r = ask("teacher"); T([(x["date"], x["who"]) for x in r["lessons"]][:6] == [("2027-02-28", "Maya"), ("2027-03-02", "Maya"), ("2027-03-03", "Leo"), ("2027-03-05", "Maya"), ("2027-03-06", "Zoe"), ("2027-03-14", "Maya")] and r["unnamed"] == 1, "the teacher sees everybody, a student without a planner too, and the open slot is only counted: %s" % r)
T(len(calls) == 1, "ten minutes on one reading of the feed: %d" % len(calls)); up[0] = False; A._les["at"] -= 700; T(ask("maya")[0] == 200 and len(ask("maya")[1]["lessons"]) == 5, "the feed is down: the last reading still answers"); A._les["at"] -= 90000; T(ask("maya")[0] == 503, "a reading older than a day is not shown")
print("%d FAILED, %d passed" % (len(bad), n - len(bad)) if bad else "%d checks of the view-only lessons passed" % n); sys.exit(1 if bad else 0)
