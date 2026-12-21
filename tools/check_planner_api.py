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


class Blob:
    def __init__(self, b, path): self.b, self.path = b, path
    def upload_from_string(self, data, content_type=None): self.b.files[self.path] = (data, content_type)
    def delete(self): self.b.files.pop(self.path, None)


class Bucket:
    def __init__(self): self.files = {}
    def blob(self, path): return Blob(self, path)


class User:
    uid = "u-has"


class Auth:
    def get_user_by_email(self, email):
        if email != "has@example.com": raise LookupError("no user")
        return User()
    def verify_id_token(self, tok):
        if tok == "good": return {"email": "Has@Example.com", "email_verified": True, "uid": "u-has"}
        if tok == "unconfirmed": return {"email": "new@example.com", "email_verified": False}
        raise ValueError("bad token")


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
today = A.datetime.date.today().isoformat()
db.store["users/u-has/days/" + today] = {"player": 600, "theory": 120, "sight": 0, "scans": 2, "tunes": {"blue-bossa-alto": 540}, "t": "SERVER_TIME"}
db.store["users/u-has/days/2020-01-01"] = {"player": 999}
db.store["users/u-has/data/library"] = {"pdfs": {"sax-beginner-alto": {"title": "Saxophone Beginner Booklet · Alto"}}, "keys": {}}
u = c.post("/usage", data=dict(code=CODE, email="Has@Example.com", days="7")).get_json() or {}
expect(u.get("ok") and u.get("account") and [x["day"] for x in u["days"]] == [today] and u["days"][0]["player"] == 600 and u["days"][0]["tunes"] == {"blue-bossa-alto": 540} and u.get("books") == ["Saxophone Beginner Booklet · Alto"],
       "the teacher reads the last days' practice and the books in the account (older days left out)")
expect((c.post("/usage", data=dict(code=CODE, email="nobody@example.com")).get_json() or {}).get("account") is False, "no account: says so")
expect(c.post("/usage", data=dict(code="WRONG-1234", email="has@example.com")).status_code == 403, "practice minutes need the teacher code")
print(("%d PROBLEM(S), %d passed" % (len(problems), len(ok))) if problems else "%d planner API checks passed" % len(ok))
sys.exit(1 if problems else 0)
