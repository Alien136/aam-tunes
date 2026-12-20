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
    def __init__(self, store, pid): self.store, self.id = store, pid
    def set(self, d): self.store[self.id] = dict(d)
    def get(self): return Snap(self.id, self.store.get(self.id))
    def delete(self): self.store.pop(self.id, None)


class Snap:
    def __init__(self, pid, d): self.id, self.d = pid, d
    @property
    def exists(self): return self.d is not None
    def get(self, k): return (self.d or {}).get(k)


class Coll:
    def __init__(self, store): self.store, self.f = store, None
    def document(self, pid): return Doc(self.store, pid)
    def where(self, k, op, v): c = Coll(self.store); c.f = (k, v); return c
    def stream(self): return [Snap(k, d) for k, d in self.store.items() if not self.f or d.get(self.f[0]) == self.f[1]]


class DB:
    def __init__(self): self.store = {}
    def collection(self, name): assert name == "planners"; return Coll(self.store)


class Blob:
    def __init__(self, b, path): self.b, self.path = b, path
    def upload_from_string(self, data, content_type=None): self.b.files[self.path] = (data, content_type)
    def delete(self): self.b.files.pop(self.path, None)


class Bucket:
    def __init__(self): self.files = {}
    def blob(self, path): return Blob(self, path)


class Auth:
    def get_user_by_email(self, email):
        if email != "has@example.com": raise LookupError("no user")
        return object()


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
d = db.store.get(r.get("id"), {})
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
expect(dl.get("ok") and r["id"] not in db.store and d["path"] not in bucket.files, "delete removes the record and the PDF")
expect(c.post("/planner-delete", data=dict(code="WRONG", id=r2["id"])).status_code == 403, "delete needs the teacher code")
print(("%d PROBLEM(S), %d passed" % (len(problems), len(ok))) if problems else "%d planner API checks passed" % len(ok))
sys.exit(1 if problems else 0)
