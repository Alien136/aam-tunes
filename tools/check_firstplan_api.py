#!/usr/bin/env python3
"""The first plan on the service (scan/app.py, /plan-first), against a stand-in Google account, and the same plan from the page (start/start.html): every door, level, weak spot and style must give the same lines.
  python3 tools/check_firstplan_api.py"""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, "scan"))
src = open(os.path.join(ROOT, "tools/check_planner_api.py")).read(); exec(compile(src[:src.index("PDF = b")], "stand-ins", "exec"))      # the same stand-in database, bucket and sign-in
A.START_URL = "file://" + os.path.join(ROOT, "start/rules.json"); A.MS_KEY = "test"; box = []; A.mail = lambda sender, email, subject, text, html: (box.append((email, subject, text, html)), True)[1]
R = json.load(open(os.path.join(ROOT, "start/rules.json"))); old = A.fbx()["auth"].verify_id_token
who = {"n1": {"email": "New1@example.com", "email_verified": False, "uid": "uNew1"}, "n2": {"email": "new2@example.com", "email_verified": True, "uid": "uNew2"}, "h": {"email": "has@example.com", "email_verified": True, "uid": "u-has"}}
A.fbx()["auth"].verify_id_token = lambda t: who[t] if t in who else old(t)
base = {"door": "some", "who": "me", "goal": "songs", "song": "Blue Bossa", "inst": "alto", "level": 3, "read": 2, "weak": "notes", "style": "", "nps": 2.24}
go = lambda tok, r=base, ip="198.51.100.1", **k: c.post("/plan-first", data=dict(dict(token=tok, result=json.dumps(r), date=A.datetime.date.today().isoformat()), **k), headers={"X-Forwarded-For": ip})
j = go("n1").get_json(); d = db.store.get("planners/first-uNew1", {})
expect(j.get("ok") and j.get("id") == "first-uNew1" and j.get("mailed"), "a new account gets its plan and one email (%s)" % j)
expect(d.get("email") == "new1@example.com" and d.get("auto") is True and len(d["items"]) == 5 and d["items"][3]["t"] == "Your song: Blue Bossa" and d["items"][4]["go"] == {"to": "app", "app": "sight"}, "the plan: five lines, their song, sight-reading for the weak spot")
m = box[0]; expect(m[0] == "new1@example.com" and m[1] == "Your first week is ready" and "mode=verifyEmail&oobCode=CODE_v-1" in m[2] and "Bossa" not in m[2] + m[3], "the email opens the plan and confirms the address; nothing they typed is in it")
j = go("n1").get_json(); expect(j["id"] == "first-uNew1" and len([k for k in db.store if k.startswith("planners/first-uNew1")]) == 1, "asked twice: still one plan")
box.clear(); j = go("n2").get_json(); expect(j["ok"] and not j["mailed"] and not box, "a confirmed address gets the plan without an email")
db.store["planners/x1"] = {"email": "has@example.com", "date": "2026-12-20", "items": [{"t": "G major"}]}
j = go("h").get_json(); expect(j["ok"] and j["id"] is None and "planners/first-u-has" not in db.store, "a student with homework from Alex keeps it")
expect(go("forged").status_code == 401 and c.post("/plan-first", data={}).status_code == 401, "no sign-in, no plan")
bad = [dict(base, door="x"), dict(base, inst="tuba"), dict(base, who="<b>"), dict(base, goal=None), dict(base, level="many"), [1], "x"]
who.update({"b%d" % i: {"email": "b%d@example.com" % i, "email_verified": True, "uid": "uB%d" % i} for i in range(9)})
expect([go("b%d" % i, r).status_code for i, r in enumerate(bad)] == [400] * len(bad) and not any("uB" in k for k in db.store), "a made-up result is refused")
go("b7", dict(base, song="cheap pills www.bad.example")); expect(not any("bad.example" in i["t"] for i in db.store["planners/first-uB7"]["items"]), "a link is not a song")
go("b8", dict(base, level=99, nps=500)); expect(max(i["go"].get("bpm", 0) for i in db.store["planners/first-uB8"]["items"]) <= 160, "numbers out of range are brought back in")
got = []
for i in range(14): who["f%d" % i] = {"email": "f%d@example.com" % i, "email_verified": False, "uid": "uF%d" % i}; got.append(go("f%d" % i, ip="203.0.113.9").status_code)
expect(got[:12] == [200] * 12 and got[12:] == [429] * 2, "one caller can't send emails without end (%s)" % got)
# the page and the service, side by side
js = open(os.path.join(ROOT, "start/start.html")).read(); mk = js[js.index("  function make(x) {"):js.index("  function keep(o)")]; cases = []
for door in ("never", "some", "back", "strong"):
    for lv in range(9):
        for rd in (0, 8):
            for weak in ("", "notes", "speed"):
                for st in ("classical", "jazz"):
                    for goal, song in (("songs", "Blue Bossa"), ("band", "Étude 1"), ("basics", "")):
                        for nps in (0, 1.33, 2.24, 4.61): cases.append(dict(base, door=door, level=lv, read=rd, weak=weak, style=st, goal=goal, song=song, nps=nps, inst="tenor" if lv % 2 else "alto"))
with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as f: f.write("var R=%s,day=function(){return 'd'};%s\nconsole.log(JSON.stringify(%s.map(function(x){return make(x).items})));" % (json.dumps(R), mk, json.dumps(cases)))
page = json.loads(subprocess.run(["node", f.name], capture_output=True, text=True, check=True).stdout); os.unlink(f.name)
same = lambda a, b: [(i["t"], i["go"], i.get("from")) for i in a] == [(i["t"], i["go"], i.get("from")) for i in b]
diff = [x for x, p in zip(cases, page) if not same(p, A.first_items(x))]; expect(not diff, "page and service make the same week in all %d cases%s" % (len(cases), " - first difference: %s" % diff[0] if diff else ""))
print("%d of %d passed" % (len(ok), len(ok) + len(problems))); sys.exit(1 if problems else 0)
