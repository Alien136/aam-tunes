"""Where each measure stands on the photo (scan service v37, bar_places; 29 Dec 2026, Upgrade room card scanner-page-beside-notes). Three of our own pages and one phone-like photo go
through the real /scan route (homr from the scan gate's cache when it has read them before; the AI is stood in for). The right edges are in tools/tests/scanpages/places.json: they
were looked at one by one on the page, 29 Dec 2026. Usage: AAM_CODE=<master code> python3 tools/check_places.py [--cache DIR] [--write (after looking at every box again)]"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scan_gate as G
cache = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else "/home/claude/work/scancache/"
os.makedirs(cache, exist_ok=True); G.CachedHomr.dir = cache; G.CachedHomr.version = G.homr_version()
A = G.load_scanner(); client = A.app.test_client(); n = bad = 0
TRUTH = os.path.join(G.ROOT, "tools", "tests", "scanpages", "places.json"); want = json.load(open(TRUTH)) if os.path.exists(TRUTH) else {}
def expect(ok, what):
    global n, bad; n += 1; bad += not ok; print(("ok   " if ok else "FAIL ") + what, flush=True)
def scan(f, **kw):
    d = client.post("/scan", data=dict({"code": G.SCAN_PHRASE, "image": (open(os.path.join(G.ROOT, f), "rb"), os.path.basename(f))}, **kw), content_type="multipart/form-data").get_json(force=True, silent=True) or {}
    x = d.get("musicxml") or ""; m = re.search(r"<aam-page>(.*?)</aam-page>", x)
    return x, [a.split(",") for a in re.findall(r'<measure\b[^>]*? aam-at="([^"]*)"', x)], json.loads(m.group(1))["lines"] if m else []
for f in ("tools/tests/scanpages/page_a_f_repeat.png", "tools/tests/scanpages/page_b_bb_segno.png", "tools/tests/scanpages/page_e_barlines.png", "player/samples/fix-notes.jpg"):
    b = os.path.basename(f); x, at, L = scan(f, kind="piano")      # read once: the first reading is where the places come from
    now = [[int(a[0])] + [float(v) for v in a[1:]] for a in at]
    if "--write" in sys.argv: want[b] = now; continue
    w = want.get(b) or []; lh = lambda a: L[a[0]][7]
    right = sum(len(p) == 3 and len(q) == 3 and p[0] == q[0] and max(abs(p[1] - q[1]), abs(p[2] - q[2])) < .5 * lh(p) for p, q in zip(now, w)); boxed = sum(len(q) == 3 for q in w)
    expect(len(at) == x.count("<measure ") == len(w) and len(L) > 3, "%s: every measure knows its line (%d measures, %d lines)" % (b, len(at), len(L)))
    expect(right >= .98 * boxed, "%s: %d of %d boxes are right" % (b, right, boxed))
    expect(all(p[2] <= q[1] + .3 * lh(p) or p[1:] == q[1:] for p, q in zip(now, now[1:]) if len(p) == len(q) == 3 and p[0] == q[0]), "%s: boxes in order, none over another" % b)
if "--write" in sys.argv: json.dump(want, open(TRUTH, "w"), separators=(",", ":")); print("written"); sys.exit(0)
later = iter(range(10 ** 6)); real = A._line_score; A._line_score = lambda *a: next(later)      # the last reading of each line wins, so every line is replaced
x, at, L = scan("tools/tests/scanpages/page_a_f_repeat.png", kind="line"); A._line_score = real; note = (re.search(r"<aam-lines>(.*?)</aam-lines>", x) or [0, ""])[1]
expect([[int(a[0])] + [float(v) for v in a[1:]] for a in at] == want["page_a_f_repeat.png"] and "size" in note, "lines read again keep their measures' places (%s)" % note[:60])
xs = '<score-partwise><part id="P1"><measure number="1"><note><rest/></note></measure></part></score-partwise>'
expect(A.bar_places(xs, "/no/such/page.png") == (xs, 0), "a page that cannot be opened: the reading goes on as it was")
h = client.get("/").get_json(force=True, silent=True) or {}; expect(h.get("places") is True and h.get("version", 0) >= 37, "the service says so (version %s)" % h.get("version"))
print("\nPLACES: " + ("%d of %d failed" % (bad, n) if bad else "clear (%d)" % n)); sys.exit(1 if bad else 0)
