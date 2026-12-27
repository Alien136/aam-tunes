"""What's on your page? in the scan service (27 Dec 2026): what the "kind" sent with a page changes in /scan, and what it leaves alone.
The real route reads one of our own pages (homr from the scan gate's cache when it has read it before; the AI is stood in for and answers nothing).
Usage: AAM_CODE=<master code> python3 tools/check_kind_service.py [--cache DIR]"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scan_gate as G
if not os.environ.get("AAM_CODE"): print("Set AAM_CODE to the master code (never written in the repository)."); sys.exit(2)
cache = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else "/home/claude/work/scancache/"
os.makedirs(cache, exist_ok=True); G.CachedHomr.dir = cache; G.CachedHomr.version = G.homr_version()
A = G.load_scanner(); client = A.app.test_client(); n = bad = 0
def expect(ok, what):
    global n, bad; n += 1; bad += not ok; print(("ok   " if ok else "FAIL ") + what, flush=True)
PAGE = os.path.join(G.ROOT, "tools", "tests", "scanpages", "page_a_f_repeat.png")
def scan(kind):
    before = G.CachedHomr.stats["hit"] + G.CachedHomr.stats["run"]
    data = {"code": G.SCAN_PHRASE, "image": (open(PAGE, "rb"), "page.png")}
    if kind is not None: data["kind"] = kind
    d = client.post("/scan", data=data, content_type="multipart/form-data").get_json(force=True, silent=True) or {}
    xml = re.sub(r"<aam-ai-error>.*?</aam-ai-error>", "", d.get("musicxml") or "", flags=re.S)
    note = (re.search(r"<aam-lines>(.*?)</aam-lines>", xml) or [None, ""])[1]
    music = re.sub(r"<aam-lines>.*?</aam-lines>", "", xml, flags=re.S)
    return {"ok": bool(d.get("ok")), "music": music, "note": re.sub(r"\(\d+ s\)", "", note), "homr": G.CachedHomr.stats["hit"] + G.CachedHomr.stats["run"] - before, "notes": d.get("notes")}
h = client.get("/").get_json(force=True, silent=True) or {}
expect(h.get("kinds") is True and h.get("version", 0) >= 35, "the service says it knows kinds (version %s)" % h.get("version"))
old = scan(None); expect(old["ok"] and old["notes"], "an older player, which says no kind: the page is read (%s notes)" % old["notes"])
expect(old["homr"] > 1 and "skipped" not in old["note"], "and every line is read again on its own, as before (%d readings; %s)" % (old["homr"], old["note"][:60]))
for k in ("line", "chords", "something else", ""):
    r = scan(k); expect(r["ok"] and r["music"] == old["music"] and r["note"] == old["note"], "kind \"%s\": the same reading, note for note, as with no kind" % k)
p = scan("piano"); expect(p["ok"] and p["notes"], "kind \"piano\": the page is read (%s notes)" % p["notes"])
expect(p["homr"] == 1 and "lines: skipped (piano)" in p["note"], "and it is read once: no second reading line by line (%d reading; %s)" % (p["homr"], p["note"][:60]))
calls = []; real = A.ai_ink; A.ai_ink = lambda *a, **k: calls.append(1) or real(*a, **k)
scan("piano"); pn = len(calls); scan("line"); expect(pn == 0 and len(calls) == 1, "hairpins and words are asked for on a one-line page and not on a page called piano (%d, %d)" % (pn, len(calls) - pn))
print("\nKIND SERVICE: " + ("%d of %d failed" % (bad, n) if bad else "clear (%d)" % n)); sys.exit(1 if bad else 0)
