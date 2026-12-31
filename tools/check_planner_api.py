#!/usr/bin/env python3
"""Checks for the scan service's planner routes (scan/app.py: /planner, /planner-list, /planner-delete) with stand-ins for Firestore,
the bucket and Auth, so nothing touches the real project. The teacher code comes from AAM_CODE (never written here).

  AAM_CODE=... python3 tools/check_planner_api.py
"""
import io, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scan"))
os.environ.setdefault("AAM_INDEX", "file://" + os.path.join(ROOT, "index.json"))
import app as A   # noqa: E402

CODE = os.environ.get("AAM_CODE")
if not CODE: sys.exit("set AAM_CODE to the teacher code")


class Doc:
    def __init__(self, store, path): self.store, self.path, self.id = store, path, path.rsplit("/", 1)[-1]
    def set(self, d): self.store[self.path] = dict(d)
    def get(self): return Snap(self.id, self.store.get(self.path))
    def delete(self): self.store.pop(self.path, None)
    def update(self, d): self.store[self.path].update(d)
    def collection(self, name): return Coll(self.store, self.path + "/" + name)


class Snap:
    def __init__(self, pid, d): self.id, self.d = pid, d
    @property
    def exists(self): return self.d is not None
    def get(self, k): return (self.d or {}).get(k)
    def to_dict(self): return dict(self.d or {})


class Coll:
    def __init__(self, store, prefix): self.store, self.prefix, self.f = store, prefix, None
    def document(self, pid): return Doc(self.store, self.prefix + "/" + pid)
    def where(self, k, op, v): c = Coll(self.store, self.prefix); c.f = (k, v); return c
    def stream(self):
        pre = self.prefix + "/"
        return [Snap(k[len(pre):], d) for k, d in self.store.items() if k.startswith(pre) and "/" not in k[len(pre):] and (not self.f or d.get(self.f[0]) == self.f[1])]


class DB:
    def __init__(self): self.store = {}
    def collection(self, name): return Coll(self.store, name)
    def get_all(self, refs): return [r.get() for r in reversed(list(refs))]      # Firestore promises no order


class Blob:
    def __init__(self, b, path): self.b, self.path = b, path
    def upload_from_string(self, data, content_type=None): self.b.files[self.path] = (data, content_type)
    def delete(self): self.b.files.pop(self.path, None)
    def exists(self): return self.path in self.b.files


class Bucket:
    def __init__(self): self.files = {}
    def blob(self, path): return Blob(self, path)


class User:
    uid, email, email_verified, display_name = "u-has", "has@example.com", True, "Maya"


class Meta:
    def __init__(self, ms): self.creation_timestamp = ms


class Acct:
    def __init__(self, uid, email, name, day, verified=True, disabled=False): self.uid, self.email, self.display_name, self.email_verified, self.disabled, self.user_metadata = uid, email, name, verified, disabled, Meta(1766448000000 + day * 86400000)


ACCTS = [Acct("u-t", "teacher@example.com", "Alex", 0), Acct("u-has", "Has@example.com", "Maya", 1), Acct("u-b", "bri@example.com", "Bri", 3), Acct("u-n", "nobody.known@example.com", "there", 2, False), Acct("u-off", "off@example.com", "Off", 4, True, True), Acct("u-x", None, None, 5)]


class Auth:
    def list_users(self): return type("Page", (), {"iterate_all": lambda self: iter(ACCTS)})()
    def get_user_by_email(self, email):
        if email != "has@example.com": raise LookupError("no user")
        return User()
    def verify_id_token(self, tok):
        if tok == "alex": return {"email": "Teacher@Example.com", "email_verified": True, "uid": "u-t"}
        if tok == "alex-unconfirmed": return {"email": "teacher@example.com", "email_verified": False, "uid": "u-t"}
        if tok == "good": return {"email": "Has@Example.com", "email_verified": True, "uid": "u-has"}
        if tok == "unconfirmed": return {"email": "new@example.com", "email_verified": False}
        if tok == "maya": return {"email": "maya@example.com", "email_verified": False, "name": "Maya"}
        if tok == "spam": return {"email": "spam@example.com", "email_verified": False, "name": "Win at www.bad.example"}
        raise ValueError("bad token")
    def generate_email_verification_link(self, email): return "https://x.firebaseapp.com/__/auth/action?mode=verifyEmail&oobCode=CODE_v-1&apiKey=K&lang=en"
    def generate_password_reset_link(self, email):
        if email != "has@example.com": raise type("UserNotFoundError", (Exception,), {})("none")
        return "https://x.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=CODE_r-1&apiKey=K&lang=en"


class FS: SERVER_TIMESTAMP = "SERVER_TIME"


db, bucket = DB(), Bucket()
A._fbx.update(db=db, bucket=bucket, auth=Auth(), fs=FS)
c = A.app.test_client()
problems, ok = [], []
def expect(cond, msg): (ok if cond else problems).append(msg); print(("  ok   " if cond else "  FAIL ") + msg)

PDF = b"%PDF-1.4\n% test\n"
form = lambda **k: dict(dict(code=CODE, email="Has@Example.com", student="Maya L.", date="2026-12-20", title="Lesson 12", items=json.dumps(["G major scale x3 at 80", "Blue Bossa bars 1-16"]), pdf=(io.BytesIO(PDF), "p.pdf")), **k)
r = c.post("/planner", data=form(), content_type="multipart/form-data").get_json()
expect(r.get("ok") and r.get("account") is True, "a planner for a student with an account is stored (%s)" % r)
d = db.store.get("planners/" + r.get("id", ""), {})
expect(d.get("email") == "has@example.com" and d.get("path") == "planners/has@example.com/%s.pdf" % r.get("id") and [i["t"] for i in d.get("items", [])] == ["G major scale x3 at 80", "Blue Bossa bars 1-16"] and not any(i["done"] for i in d["items"]), "the record holds the lower-case email, the PDF path and the homework, none ticked")
expect(bucket.files.get(d.get("path"), (None,))[0] == PDF and bucket.files[d["path"]][1] == "application/pdf", "the PDF is in the bucket under planners/<email>/")
r2 = c.post("/planner", data=form(email="new@example.com"), content_type="multipart/form-data").get_json()
expect(r2.get("ok") and r2.get("account") is False, "a student with no account yet: stored and waiting (account false)")
rn = c.post("/planner", data=form(note="  Great  work\nthis week <b>. " + "x" * 400), content_type="multipart/form-data").get_json(); dn = db.store["planners/" + rn["id"]]
expect(dn["note"].startswith("Great work this week b") and len(dn["note"]) <= 260 and "note" not in db.store["planners/" + r["id"]], "what the teacher said comes with the planner, tidied and short; without it there is no note"); db.store.pop("planners/" + rn["id"])
expect(c.post("/planner", data=form(code="WRONG-1234"), content_type="multipart/form-data").status_code == 403, "a wrong code is refused")
expect(c.post("/planner", data=form(pdf=(io.BytesIO(b"not a pdf"), "x.pdf")), content_type="multipart/form-data").status_code == 400, "a file that is not a PDF is refused")
expect(c.post("/planner", data=form(email="not-an-email"), content_type="multipart/form-data").status_code == 400, "a bad email is refused")
expect(c.post("/planner", data=form(date="20-12-2026"), content_type="multipart/form-data").status_code == 400, "a bad date is refused")
expect(c.post("/planner", data=form(items="not json"), content_type="multipart/form-data").status_code == 400, "items that are not a list are refused")
l = c.post("/planner-list", data=dict(code=CODE, email="has@example.com")).get_json()
expect(l.get("ok") and len(l["planners"]) == 1 and l["planners"][0]["items"] == 2, "the list shows that student's planners")
dl = c.post("/planner-delete", data=dict(code=CODE, id=r["id"])).get_json()
expect(dl.get("ok") and "planners/" + r["id"] not in db.store and d["path"] not in bucket.files, "delete removes the record and the PDF")
expect(c.post("/planner-delete", data=dict(code="WRONG", id=r2["id"])).status_code == 403, "delete needs the teacher code")
# accounts (21 Dec 2026): the free scanner pass for a signed-in student, and the teacher's practice report
A.MS_KEY = A.MS_KEY or "test-mail-key"; A._pass_key = A.hashlib.sha256(("aam-pass:" + A.MS_KEY).encode()).digest()
ap = c.post("/account-pass", data=dict(token="good")).get_json() or {}
expect(ap.get("ok") and A.read_pass(ap.get("pass")) == "has@example.com", "a signed-in, confirmed student gets a scanner pass for their own address")
expect(c.post("/account-pass", data=dict(token="unconfirmed")).status_code == 403, "an unconfirmed email gets no pass")
expect(c.post("/account-pass", data=dict(token="forged")).status_code == 401 and c.post("/account-pass", data=dict()).status_code == 401, "a bad or missing sign-in gets no pass")
# deleting an account takes its planners along (22 Dec 2026)
k1 = c.post("/planner", data=form(), content_type="multipart/form-data").get_json()["id"]; k2 = c.post("/planner", data=form(email="other@example.com"), content_type="multipart/form-data").get_json()["id"]
pdf1, pdf2 = db.store["planners/" + k1]["path"], db.store["planners/" + k2]["path"]
expect(c.post("/account-planners-delete", data=dict(token="forged")).status_code == 401 and c.post("/account-planners-delete", data=dict(token="unconfirmed")).status_code == 403 and "planners/" + k1 in db.store, "a forged or unconfirmed sign-in deletes nothing")
dj = c.post("/account-planners-delete", data=dict(token="good")).get_json() or {}
expect(dj.get("ok") and dj.get("deleted") >= 1 and "planners/" + k1 not in db.store and pdf1 not in bucket.files, "deleting an account removes its planners, records and PDFs (%s)" % dj)
expect("planners/" + k2 in db.store and pdf2 in bucket.files, "another student's planners stay")
today = A.datetime.date.today().isoformat()
db.store["users/u-has/days/" + today] = {"player": 600, "theory": 120, "ear": 300, "sight": 0, "scans": 2, "tunes": {"blue-bossa-alto": 540}, "t": "SERVER_TIME"}
db.store["users/u-has/days/2020-01-01"] = {"player": 999}
db.store["users/u-has/data/theory"] = {"v": {"th": {"alto": 6}, "now": {"alto": 7}}}; db.store["users/u-has/data/ear"] = {"v": {"th": {"alto": 3}}}
db.store["users/u-has"] = {"sight": {"placed": True, "level": {"sax": 11}}}
db.store["users/u-has/data/library"] = {"pdfs": {"sax-beginner-alto": {"title": "Saxophone Beginner Booklet · Alto"}}, "keys": {}}
u = c.post("/usage", data=dict(code=CODE, email="Has@Example.com", days="7")).get_json() or {}
expect(u.get("ok") and u.get("account") and [x["day"] for x in u["days"]] == [today] and u["days"][0]["player"] == 600 and u["days"][0]["tunes"] == {"blue-bossa-alto": 540} and u.get("books") == ["Saxophone Beginner Booklet · Alto"],
       "the teacher reads the last days' practice and the books in the account (older days left out)")
expect(u["days"][0].get("ear") == 300 and u.get("levels") == {"theory": {"alto": 7}, "ear": {"alto": 3}, "sight": {"sax": 12}}, "ear training minutes and the levels of theory, ear training and sight-reading are in the report (%s)" % u.get("levels"))
expect((c.post("/usage", data=dict(code=CODE, email="nobody@example.com")).get_json() or {}).get("account") is False, "no account: says so")
expect(c.post("/usage", data=dict(code="WRONG-1234", email="has@example.com")).status_code == 403, "practice minutes need the teacher code")
# account emails (22 Dec 2026): our own confirmation and new-password emails
box = []; A.mail = lambda sender, email, subject, text, html: (box.append((sender, email, subject, text, html)), True)[1]
am = lambda **k: c.post("/account-mail", data=k)
r = am(kind="verify", token="maya")
expect(r.status_code == 200 and box and box[-1][1] == "maya@example.com" and "Hi Maya," in box[-1][3] and "https://alexattardmusic.com/account/?mode=verifyEmail&oobCode=CODE_v-1\n" in box[-1][3] and "&amp;oobCode=CODE_v-1" in box[-1][4], "signing up mails our own confirmation link, to the signed-in address, by name")
am(kind="verify", token="spam"); expect(box[-1][3].startswith("Hi,\n"), "a name that looks like a link is left out of the email")
n = len(box); expect(am(kind="verify", token="good").get_json().get("already") and len(box) == n, "an address already confirmed gets no email")
expect(am(kind="verify", token="forged").status_code == 401 and am(kind="verify").status_code == 401 and am(kind="other", email="has@example.com").status_code == 400, "a bad sign-in or an unknown kind sends nothing")
a, b2 = am(kind="reset", email="Has@example.com", test="1"), am(kind="reset", email="nobody@example.com")
expect(a.get_json() == b2.get_json() == {"ok": True} and box[-1][1] == "has@example.com" and "mode=resetPassword&oobCode=CODE_r-1&beta\n" in box[-1][3] and len(box) == n + 1, "a new-password link goes only to a real account, and the answer never says which")
for _ in range(4): last = am(kind="verify", token="maya")
expect(last.status_code == 429, "the same address can't be mailed again and again")
A.MAILS_PER_DAY = 0; expect(am(kind="reset", email="other@example.com").status_code == 503, "over the day's mails: an error, so the page uses Google's own email")
# homework (23 Dec 2026): Practice buttons, minutes per line, the "ready" email
A.MAILS_PER_DAY = 90; n = len(box)
hwl = [{"t": "F major scale, 3 times at 80", "go": {"to": "tune", "slug": "sax-welcome-alto-major-chr", "key": "F", "bpm": 80, "junk": 1}}, {"t": "Jazz band part", "go": {"to": "scan"}}, "Long tones", {"t": "Ear training", "go": {"to": "app", "app": "ear"}}]
h = c.post("/planner", data=form(items=json.dumps(hwl), notify="1"), content_type="multipart/form-data").get_json()
hd = db.store["planners/" + h["id"]]["items"]
expect(hd[0]["go"] == {"to": "tune", "slug": "sax-welcome-alto-major-chr", "key": "F", "bpm": 80} and hd[1]["go"] == {"to": "scan"} and "go" not in hd[2] and hd[3]["go"]["app"] == "ear", "each homework line keeps what its Practice button opens, and nothing else")
expect(h.get("mailed") and len(box) == n + 1 and box[-1][1] == "has@example.com" and box[-1][2] == "Your homework is ready" and "Hi Maya," in box[-1][3] and "4 things" in box[-1][3] and "https://alexattardmusic.com/account/" in box[-1][3], "the student is told by email, once (%s)" % (box[-1][2],))
c.post("/planner", data=form(), content_type="multipart/form-data"); c.post("/planner", data=form(email="new@example.com", notify="1"), content_type="multipart/form-data")
expect(len(box) == n + 1, "no email unless it is asked for, and none to an address without an account")
for bad in ({"to": "tune", "slug": "../x"}, {"to": "tune", "slug": "ok", "key": "H"}, {"to": "app", "app": "bank"}, {"to": "https://bad.example"}, "x"):
    r9 = c.post("/planner", data=form(items=json.dumps([{"t": "a", "go": bad}])), content_type="multipart/form-data"); expect(r9.status_code == 400, "a Practice link the page doesn't know is refused (%s)" % (bad,))
g = c.post("/planner-go", data=dict(code=CODE, id=h["id"], gos=json.dumps({"2": {"to": "none"}, "1": None}))).get_json(); hd = db.store["planners/" + h["id"]]["items"]
expect(g.get("ok") and hd[2]["go"] == {"to": "none"} and "go" not in hd[1] and hd[0]["t"].startswith("F major"), "a planner already sent can get its Practice buttons later")
expect(c.post("/planner-go", data=dict(code="WRONG", id=h["id"], gos="{}")).status_code == 403 and c.post("/planner-go", data=dict(code=CODE, id=h["id"], gos=json.dumps({"9": None}))).status_code == 400, "only the teacher, and only lines that exist")
for k in [k for k in db.store if k.startswith("planners/") and k != "planners/" + h["id"]]: del db.store[k]
db.store["users/u-has/days/" + today]["hw"] = {h["id"] + "_0": 420, "old_0": 60}
u = c.post("/usage", data=dict(code=CODE, email="has@example.com", days="7")).get_json()
expect(u["homework"]["id"] == h["id"] and [i["secs"] for i in u["homework"]["items"]] == [420, 0, 0, 0], "the teacher sees the minutes on each homework line (%s)" % [i["secs"] for i in u["homework"]["items"]])
# from week to week (23 Dec 2026): unfinished lines are carried on purpose, with what was earned on them
sys.path.insert(0, os.path.join(ROOT, "tools")); import send_planner as SP
import datetime
day = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
for k in [k for k in db.store if k.startswith("planners/") or "/days/" in k]: del db.store[k]
T = lambda slug, bpm: {"to": "tune", "slug": slug, "bpm": bpm}
send = lambda d, items, **kw: c.post("/planner", data=form(date=d, items=json.dumps(items), **kw), content_type="multipart/form-data")
p1 = send(day(9), [{"t": "F major", "go": T("f-major", 100)}, {"t": "Minuet", "go": T("minuet", 90)}, {"t": "Band part", "go": {"to": "scan"}}, "Long tones", {"t": "Saints", "go": T("saints", 80)}]).get_json()["id"]
o = db.store["planners/" + p1]["items"]; o[0].update(done=True, how="passed", best=95, bpm=80, clean=80, **{"from": 60}); o[1].update(best=62, bpm=60, n=1); o[4].update(done=True, how="passed", best=91, bpm=80, clean=80)
db.store["users/u-has/days/" + day(8)] = {"player": 900, "hw": {p1 + "_0": 600, p1 + "_1": 240, p1 + "_0h": 300}}; db.store["users/u-has/days/" + day(6)] = {"theory": 30}
use = lambda: c.post("/usage", data=dict(code=CODE, email="has@example.com", days="60")).get_json()
w1 = use(); adv = [SP.advice(i) for i in w1["weeks"][0]["items"]]
expect(adv == ["carry if the goal still stands: starts at 80", "carry: started", "carry once: not touched", "ask in the lesson: no Practice button, so the app can't see it", "off the list: goal reached"], "what to do with each line of last week (%s)" % adv)
r2 = send(day(2), [{"t": "New lick"}, {"carry": {"id": p1, "line": 0, "go": T("f-major", 110)}}, {"carry": {"id": p1, "line": 1, "t": "Minuet, bars 1 to 8"}}, {"carry": {"id": p1, "line": 2, "idle": 1}}]); p2 = r2.get_json()["id"]; n2 = db.store["planners/" + p2]["items"]; o = db.store["planners/" + p1]["items"]
expect(n2[1] == {"t": "F major", "done": False, "carried": 1, "go": T("f-major", 110), "best": 95, "bpm": 80, "clean": 80, "from": 60} and n2[2]["t"] == "Minuet, bars 1 to 8" and n2[2]["best"] == 62 and n2[2]["n"] == 1 and n2[0] == {"t": "New lick", "done": False}, "carried lines keep their speed and score, take a new goal or new words, and start the week not done (%s)" % n2)
expect([bool(i.get("moved")) for i in o] == [True, True, True, False, False] and o[0]["done"], "the old planner says which lines moved, and keeps its ticks")
r3 = send(day(1), [{"carry": {"id": p1, "line": 4, "go": T("saints", 80)}}]); expect("clean" not in db.store["planners/" + r3.get_json()["id"]]["items"][0], "a goal they already play has to be played again for the star"); del db.store["planners/" + r3.get_json()["id"]]; o[4].pop("moved", None)
for bad in ({"id": p1, "line": 9}, {"id": "nope", "line": 0}, {"id": p1}, "x"): expect(send(day(1), [{"carry": bad}]).status_code == 400, "a line that isn't there can't be carried (%s)" % (bad,))
expect(send(day(1), [{"carry": {"id": p1, "line": 0}}], email="new@example.com").status_code == 400, "nor another student's")
db.store["users/u-has/days/" + day(1)] = {"player": 120, "ear": 30, "hw": {p2 + "_1": 90}}; db.store["users/u-has/data/theory"] = {"v": {"th": {"alto": 4}, "qd": {day(1): 1, day(0): 0, "x": 1}}}
w2 = use(); it = w2["weeks"][0]["items"]; txt = "\n".join(SP.checkin(w2, "Maya")); print(txt)
expect([SP.touched(i) for i in it] == [False, True, False, False], "last week's score doesn't count as this week's practice"); expect("ASK ALEX: not touched 2 weeks running" in SP.advice(it[3]) and SP.advice(it[2]) == "carry once: not touched" and "carried 1 time" in txt, "not touched two weeks running: Alex decides; practiced last week but not this one: it comes back")
expect(SP.week_of(w2, 0) == (1, 150) and SP.week_of(w2, 1) == (1, 930) and "2 of 5 done" in txt and "Question of the day, theory: 2 answered since the planner, 1 right" in txt, "each week has its own days and minutes (%s, %s)" % (SP.week_of(w2, 0), SP.week_of(w2, 1)))
expect(SP.carry_item("3", w2["weeks"][0])[0] == {"carry": {"id": p2, "line": 2, "idle": 1}} and SP.carry_item("4", w2["weeks"][0])[0]["carry"]["idle"] == 2 and SP.carry_item("2", w2["weeks"][0])[0]["carry"]["idle"] == 0 and SP.carry_item("1", w2["weeks"][0])[0]["carry"]["idle"] == 0 and SP.carry_item("2 bpm=90", w2["weeks"][0])[1] == {"bpm": "90"} and SP.carry_item("1 = Two licks", w2["weeks"][0])[0]["carry"]["t"] == "Two licks", "--carry 3, '2 bpm=90', '1 = new words'")
# the Students page (23 Dec 2026): only the signed-in teacher; one line a student; Keep, New goal, Drop
expect(len(A.TEACHERS) == 1 and all(len(h) == 64 for h in A.TEACHERS), "one teacher, kept as a fingerprint"); A.TEACHERS = {A.hashlib.sha256(b"teacher@example.com").hexdigest()}
S = lambda tok, url="/studio", **k: c.post(url, data=dict(token=tok, **k))
expect([S(t).status_code for t in ("", "nope", "good", "unconfirmed", "alex-unconfirmed")] == [401, 401, 403, 403, 403] and [S(t, "/studio-choice", id=p2, line="1", do="drop").status_code for t in ("", "good", "alex-unconfirmed")] == [401, 403, 403] and S("good", student="has@example.com").status_code == 403, "nobody but the teacher, signed in and confirmed, gets in")
db.store["planners/2026-12-01-zz"] = {"email": "new@example.com", "student": "Leo K.", "date": "2026-12-01", "title": "Old", "items": [{"t": "a", "done": False}], "seen": False}
db.store["planners/2026-11-01-sib"] = {"email": "new@example.com", "student": "Ana K.", "date": "2026-11-01", "title": "Old", "items": [{"t": "b", "done": True}], "seen": False}; db.store["users/u-b/days/" + day(0)] = {"player": 1260, "sight": 420}
al = S("alex").get_json(); fresh = [x for x in al["students"] if x.get("new")]; expect([x["name"] for x in al["students"]] == ["Maya L.", "Leo K.", "Ana K.", "Bri", "nobody.known"] and al["accounts"] == 2, "every student shows: brother and sister on one address are two rows, and an account with no planner yet is there too, newest first; not the teacher, not a closed account (%s)" % [x["name"] for x in al["students"]])
expect(fresh[0]["secs"] == 1680 and fresh[0]["days"] == 1 and fresh[0]["last"] == day(0) and fresh[0]["joined"] == "2025-12-26" and fresh[0]["date"] is None and fresh[1]["confirmed"] is False, "with the day they signed up and what they practiced (%s)" % fresh)
expect([w["id"] for w in S("alex", student="new@example.com", name="Ana K.").get_json().get("weeks") or []] == [] , "an address with no account has no week to show"); db.store["planners/2026-11-02-sib"] = {"email": "has@example.com", "student": "Ana L.", "date": "2026-11-02", "title": "Old", "items": [], "seen": False}
expect([w["id"] for w in S("alex", student="has@example.com", name="Maya").get_json()["weeks"]] == [p2, p1] and [w["id"] for w in S("alex", student="has@example.com", name="Ana L.").get_json()["weeks"]] == ["2026-11-02-sib"], "one student's page shows that student's planners, not a sister's on the same address")
for k in ("planners/2026-11-01-sib", "planners/2026-11-02-sib"): del db.store[k]
st = [x for x in S("alex").get_json()["students"] if not x.get("new")]; me = st[0]
expect([x["name"] for x in st] == ["Maya L.", "Leo K."] and me["done"] == 0 and me["items"] == 4 and me["days"] == 1 and me["secs"] == 150 and me["last"] == day(1) and me["untouched"] == 2 and me["ask"] == 1 and st[1]["account"] is False, "the list: this week's lines, days, minutes, the last day, and what wasn't touched (%s)" % st)
det = S("alex", student="has@example.com").get_json(); expect([w["id"] for w in det["weeks"]] == [p2, p1] and [i["hint"] for i in det["weeks"][0]["items"]] == ["keep", "keep", "keep", "ask"] and det["weeks"][1]["days"] == 1 and det["weeks"][1]["secs"] == 930 and [i["hint"] for i in det["weeks"][1]["items"]] == ["", "", "", "keep", ""], "one student: every week, with what to do with each line")
expect(S("alex", "/studio-choice", id=p2, line="1", do="goal", bpm="90").get_json()["lines"] == {"1": {"do": "goal", "bpm": 90}} and S("alex", "/studio-choice", id=p2, line="3", do="drop").get_json()["ok"] and S("alex", "/studio-choice", id=p2, line="2", do="keep").get_json()["ok"], "Keep, New goal and Drop are kept")
expect([S("alex", "/studio-choice", **k).status_code for k in (dict(id=p2, line="0", do="goal", bpm="90"), dict(id=p2, line="1", do="goal", bpm="900"), dict(id=p2, line="9", do="keep"), dict(id=p2, line="-1", do="keep"), dict(id="../x/y/zzz", line="0", do="keep"), dict(id=p2, line="0", do="burn"))] == [400] * 6, "what makes no sense is refused")
w3 = use()["weeks"][0]; expect([SP.advice(i) for i in w3["items"]][1:] == ["ALEX: keep it, new goal 90", "ALEX: keep it", "ALEX: drop it"] and SP.chosen(w3) == ["2 bpm=90", "3"], "the planner tool reads them (%s)" % SP.chosen(w3))
S("alex", "/studio-choice", id=p2, line="3", do=""); expect("3" not in db.store["choices/" + p2]["lines"], "a choice can be taken back"); c.post("/planner-delete", data=dict(code=CODE, id=p2)); expect("choices/" + p2 not in db.store, "and goes with its planner"); del db.store["planners/2026-12-01-zz"]
# every Test of a line, for the teacher (31 Dec 2026): the student's browser wrote them, so only what fits is passed on
junk = [{"d": "2026-12-30", "s": 84.4, "b": 90, "k": " F ", "w": 1}, {"d": "x", "s": 50}, {"d": "2026-12-30", "s": 900}, {"d": "2026-12-30", "s": True}, "no", {"d": "2026-12-31", "s": 40, "b": "fast", "k": 5}]
expect(A.tests_of({"log": junk}) == [{"day": "2026-12-30", "score": 84, "whole": True, "bpm": 90, "part": "F"}, {"day": "2026-12-31", "score": 40, "whole": False}] and A.tests_of({"log": "x"}) == [] and A.tests_of({}) == [] and len(A.tests_of({"log": junk[:1] * 50})) == 20, "a line's Tests: day, score, speed and key, and nothing that doesn't fit")
# enrollment and the studio policies (25 Dec 2026)
A._tries.clear(); A.POLICIES or sys.exit("no policies.json")
PLAN = dict(first="Maya", day="2", time="16:00", len="30", every="1", price="40", start="2027-01-12"); post = lambda url, **d: c.post(url, data=d); T_ = dict(token="alex")
expect(post("/enroll-new", **PLAN).status_code in (400, 401, 403) and post("/enroll-new", token="good", **PLAN).status_code in (401, 403) and post("/enroll-list", token="good").status_code in (401, 403) and post("/enroll-delete", token="good", id="x").status_code in (401, 403), "only the teacher's sign-in can make, list or delete invitations")
expect(post("/enroll-new", **T_, **dict(PLAN, start="2027-01-13")).status_code == 400 and post("/enroll-new", **T_, **dict(PLAN, time="25:00")).status_code == 400 and post("/enroll-new", **T_, **dict(PLAN, first=" ")).status_code == 400 and post("/enroll-new", **T_, **dict(PLAN, price="nan")).status_code == 400, "a wrong day, time, name or price is refused")
r = post("/enroll-new", **T_, **PLAN).get_json(); K, I = r["key"], r["id"]
expect(len(K) == 32 and K not in json.dumps(db.store, default=str) and "enroll/" + I in db.store, "the invitation is stored without its key")
expect(post("/enroll-open", key="x" * 32).status_code == 404 and post("/enroll-open", key="../" + K).status_code == 404, "a made-up link opens nothing")
r = post("/enroll-open", key=K).get_json(); expect(r["plan"]["first"] == "Maya" and r["policies"]["version"] == A.POLICIES["version"] and len(r["policies"]["sections"]) == 15 and not r["accepted"], "the family's link shows the plan and the policies")
FAM = dict(key=K, adult="0", first="Maya", last="Lopez", pfirst="Ana", plast="Lopez-Ruiz", email="Ana@Example.com", phone="(925) 555-0100", sign="ana lopez ruiz", agree="1", version=A.POLICIES["version"])
bad = [post("/enroll-accept", **dict(FAM, **x)).status_code for x in (dict(agree=""), dict(sign="Maya Lopez"), dict(email="no"), dict(phone="12"), dict(plast=""), dict(version="old"))]
expect(bad == [400, 400, 400, 400, 400, 409] and not db.store["enroll/" + I]["accept"], "nothing is recorded without the tick, the right signature, an email, a phone, a parent or today's policies (%s)" % bad)
n = len(box); r = post("/enroll-accept", **FAM).get_json(); d = db.store["enroll/" + I]
expect(r["ok"] and d["accept"] == {"version": A.POLICIES["version"], "sha": A.POLICY_SHA, "sign": "ana lopez ruiz", "at": "SERVER_TIME"} and d["family"]["email"] == "ana@example.com" and d["family"]["pfirst"] == "Ana" and len(box) == n, "accepting records the name, the version, the text's fingerprint and the server's time, and mails nobody")
r = post("/enroll-open", key=K).get_json(); expect(r["accepted"] and "family" not in r and "Lopez" not in json.dumps(r), "an accepted link never shows the family's details")
expect(post("/enroll-accept", **dict(FAM, sign="Ana Lopez Ruiz", phone="999 999 9999")).get_json().get("already") and db.store["enroll/" + I]["family"]["phone"] == "(925) 555-0100", "an accepted record can't be changed from the link")
expect(post("/enroll-delete", **T_, id=I).status_code == 400 and "enroll/" + I in db.store and post("/enroll-new", **T_, id=I).status_code == 400, "an accepted record can't be deleted or replaced")
r2 = post("/enroll-new", **T_, **dict(PLAN, first="Leo")).get_json(); r3 = post("/enroll-new", **T_, id=r2["id"]).get_json()
expect(post("/enroll-open", key=r2["key"]).status_code == 404 and post("/enroll-open", key=r3["key"]).get_json()["plan"]["first"] == "Leo", "a new link for the same invitation stops the old one")
L = {x["first"]: x for x in post("/enroll-list", **T_).get_json()["list"]}; expect(L["Maya"]["state"] == "accepted" and L["Maya"]["current"] and L["Leo"]["state"] == "opened" and L["Leo"]["family"] is None, "the teacher sees who accepted and who hasn't")
sha, A.POLICY_SHA = A.POLICY_SHA, "newer"; expect(not [x for x in post("/enroll-list", **T_).get_json()["list"] if x["first"] == "Maya"][0]["current"], "a changed policy shows who accepted an older one"); A.POLICY_SHA = sha
db.store["enroll/" + r3["id"]]["made"] -= 31 * 86400; expect(post("/enroll-open", key=r3["key"]).status_code == 404 and post("/enroll-delete", **T_, id=r3["id"]).status_code == 200, "an unused link stops after 30 days and can be deleted")
A._tries.clear(); A.ENROLL_MAIL = True; r4 = post("/enroll-new", **T_, **PLAN).get_json(); n = len(box); r = post("/enroll-accept", **dict(FAM, key=r4["key"], pfirst="Ana & Bo", sign="Ana & Bo Lopez-Ruiz")); m = json.dumps(box[-1], default=str); expect(r.get_json().get("mailed") and len(box) == n + 1 and "Ana &amp; Bo" in m and "30 days' written notice" in m, "with the mail switched on the family gets the full policies by email"); A.ENROLL_MAIL = False

# limits (23 Dec 2026)
n = len(box); expect(c.post("/pass", data=dict(email="stranger@example.com")).status_code == 410 and len(box) == n, "the old emailed scanner link is closed: nothing is mailed to anyone")
def ask(url, who, first="", **data): return c.post(url, data=data, headers={"X-Forwarded-For": (first + ", " if first else "") + who}).status_code
A._tries.clear(); expect([ask("/enroll-open", "203.0.113.77", key="y" * 32) for i in range(61)][-1] == 429, "guessing links is stopped")
A.MAILS_PER_DAY = 90; A._asked.clear(); A._tries.clear()
got = [ask("/account-mail", "203.0.113.7", "10.0.0.%d" % i, kind="reset", email="p%d@example.com" % i) for i in range(16)]
expect(got[:12] == [200] * 12 and got[12:] == [429] * 4, "one computer can't ask for emails to many people, even with a made-up address in front (%s)" % got)
expect(ask("/account-mail", "203.0.113.8", kind="reset", email="p99@example.com") == 200, "somebody else can still ask")
A._asked.clear(); got = []
for h in range(4):                                            # four hours: the hourly counts start again, the day's do not
    [A._asked.pop(k) for k in list(A._asked) if k[0] != "d"]
    got += [ask("/account-mail", "198.51.100.%d" % (h * 4 + j), kind="reset", email="target@example.com") for j in range(4)]
expect(got.count(200) == 8 and got[8:] == [429] * 8, "one address gets at most 8 emails a day, whoever asks and at whatever hour (%s)" % got)
A._tries.clear(); wrong = [ask("/usage", "203.0.113.9", code="GUESS-%d" % i, email="has@example.com") for i in range(12)]
expect(wrong == [403] * 12 and ask("/usage", "203.0.113.9", code=CODE, email="has@example.com") == 403 and ask("/usage", "203.0.113.10", code=CODE, email="has@example.com") == 200, "after 12 wrong teacher codes that computer is refused for an hour; the teacher's own is not")
A._tries.clear(); [ask("/lines", "2001:db8:1:2::%d" % i, code="NO-%d" % i) for i in range(12)]
expect(ask("/scan", "2001:db8:1:2:ffff::1", code="NO-99") == 429 and ask("/lines", "2001:db8:1:3::1", code="NO-99") == 403, "wrong play-along codes: 12 tries an hour for one home, scanner included")
A._tries.clear(); A.TEACHER_HASH = A.hashlib.sha256(b"aam-teacher:a-long-key").hexdigest()
expect(ask("/usage", "203.0.113.11", code=CODE, email="has@example.com") == 403 and ask("/usage", "203.0.113.11", code="a-long-key", email="has@example.com") == 200, "with a teacher key set, student records open with that key and not with the play-along code")
A.TEACHER_HASH = ""
im = io.BytesIO(); A.Image.new("1", (13000, 13000)).save(im, "PNG"); im.seek(0)
A._tries.clear(); rr = c.post("/lines", data={"code": CODE, "image": (im, "x.png")}, content_type="multipart/form-data")
expect(rr.status_code == 400 and rr.headers.get("X-Content-Type-Options") == "nosniff", "a small file that unpacks into a giant picture is refused (%s)" % rr.status_code)
print(("%d PROBLEM(S), %d passed" % (len(problems), len(ok))) if problems else "%d planner API checks passed" % len(ok))
sys.exit(1 if problems else 0)
