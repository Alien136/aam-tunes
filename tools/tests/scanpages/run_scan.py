"""Runs an original test page through the scanner's /scan route with the AI mocked (nothing leaves this machine).
   python3 run_scan.py PAGE MODE OUT.musicxml      PAGE: page_a_f_repeat | page_b_bb_segno | page_c_eb_waltz;  MODE: none | correct | flawed
homr's readings are cached in $AAM_HOMR_CACHE (default /tmp/aam-homr-cache) so each page is read by homr only once.
The mocked AI answers are written from the page's truth table against the scanner's own bars (the reading the AI is shown)."""
import io, json, os, re, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.environ.get("AAM_SCAN_DIR") or os.path.join(ROOT, "scan")); os.environ.setdefault("ANTHROPIC_API_KEY", "mock")
import app as A
import ai_mock as M

PAGE, MODE, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
CACHE = os.path.join(os.environ.get("AAM_HOMR_CACHE", "/tmp/aam-homr-cache"), PAGE); os.makedirs(CACHE, exist_ok=True)
TRUTH = json.load(open(os.path.join(HERE, PAGE + ".truth.json")))
_Popen = subprocess.Popen

class Done:
    returncode = 0
    def poll(self): return 0
    def kill(self): pass
    def wait(self, *a, **k): return 0

def popen(cmd, cwd=None, **kw):
    if not cmd or cmd[0] != "homr": return _Popen(cmd, cwd=cwd, **kw)
    target = cmd[-1]; kind = "page" if target.endswith(".png") else "lines"; c = os.path.join(CACHE, kind)
    if not os.path.isdir(c):
        print("homr (%s) running for real ..." % kind, file=sys.stderr, flush=True)
        _Popen(cmd, cwd=cwd, stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT).wait()
        os.makedirs(c)
        src = cwd if kind == "page" else target
        for f in os.listdir(src):
            if f.endswith((".musicxml", ".txt")): shutil.copy(os.path.join(src, f), c)
    dst = cwd if kind == "page" else target
    for f in os.listdir(c): shutil.copy(os.path.join(c, f), dst)
    return Done()

A.subprocess.Popen = popen
SEEN = {}
def urlopen(req, timeout=0):
    body = json.loads(req.data.decode())
    msg = body["messages"][0]["content"][-1]["text"]
    if "ROAD MAP" in msg: ans = M.road_json(TRUTH, MODE); SEEN["road"] = ans
    elif "bar number | chords | signs | flag | print" in msg:
        text = msg.split("THE READING:\n", 1)[1]; SEEN["reading"] = text
        ans = M.annotate(TRUTH, text, MODE); SEEN["annotate"] = ans
    else: ans = "no"
    return io.BytesIO(json.dumps({"content": [{"type": "text", "text": ans}], "stop_reason": "end_turn"}).encode())
A.urllib.request.urlopen = urlopen

c = A.app.test_client()
with open(os.path.join(HERE, PAGE + ".png"), "rb") as f:
    r = c.post("/scan", data={"code": "study with alex music", "image": (f, "p.png")}, content_type="multipart/form-data")
d = json.loads(r.get_data(as_text=True).strip())
if not d.get("ok"): print("scan failed:", d, file=sys.stderr); sys.exit(1)
open(OUT, "w").write(d["musicxml"])
json.dump(SEEN, open(OUT.replace(".musicxml", ".ai.json"), "w"), indent=1)
print("%s %s: %d bars, %d notes; %s" % (PAGE, MODE, d["bars"], d["notes"], (re.search(r"<aam-lines>(.*?)</aam-lines>", d["musicxml"]) or [None, ""])[1]))
