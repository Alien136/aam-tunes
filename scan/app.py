"""Alex Attard Music: the page reader. A photo of one page of printed music goes in, MusicXML comes out.

POST /scan   multipart form: image (a photo or scan of ONE page, JPEG or PNG), code (a play-along code), turn (0, 90, 180 or 270, optional)
             -> {"ok": true, "musicxml": "...", "bars": n, "notes": n, "seconds": s}   or   {"ok": false, "error": "a plain sentence"}
GET  /       -> {"ok": true, "service": "aam-scan"}   (a health check)

The reading is done by homr (https://github.com/liebharc/homr, AGPL-3.0), run unchanged as its own program.
Nothing is kept: the photo and the reading live in a temporary folder that is removed before the answer is sent, and nothing about the
music is written to the log. Only someone with a valid play-along code can use it (the same hashes the player checks, read from the
public index, or a scan-only phrase listed below by its hash), and each code has a daily allowance, so a stranger cannot run up the bill.
"""
import hashlib, io, json, os, re, shutil, subprocess, tempfile, threading, time, urllib.request
from flask import Flask, jsonify, request
from PIL import Image, ImageOps

INDEX_URL = os.environ.get("AAM_INDEX", "https://raw.githubusercontent.com/Alien136/aam-tunes/main/index.json")
ORIGINS = set(os.environ.get("AAM_ORIGINS", "https://alexattardmusic.com,https://www.alexattardmusic.com").split(","))
PER_DAY = int(os.environ.get("AAM_PER_DAY", "40"))            # pages a code may read in a day
# Scan-only phrases: easy to remember, and they open nothing in the player, so the worst a guessed one costs is this service's capped use
# (Alex, 7 Dec 2026). Only fingerprints are written here, as for every code; the phrases themselves are in the project notes.
SCAN_ONLY = set(filter(None, os.environ.get("AAM_SCAN_HASHES", "63cca7ca9c9adc43c9b2d107a1350f5977a203643ba131267461004fe70ad48f").split(",")))
MAX_BYTES = 12 * 1024 * 1024
MAX_SIDE, MIN_SIDE = 2600, 2250                               # a larger photo is made smaller first; a smaller one is enlarged
TIMEOUT = int(os.environ.get("AAM_TIMEOUT", "240"))

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_BYTES + 65536
_lock = threading.Lock()
_codes = {"at": 0.0, "hashes": set()}
_used = {}                                                    # (day, code hash) -> pages read; per running copy, so the allowance is approximate


def valid(code):
    """The hash of a code that opens something in the player, or of a scan-only phrase, or None."""
    h = hashlib.sha256(("aam:" + re.sub(r"[^A-Z0-9]", "", str(code or "").upper())).encode()).hexdigest()
    if h in SCAN_ONLY: return h
    with _lock:
        if time.time() - _codes["at"] > 600:
            try:
                idx = json.load(urllib.request.urlopen(INDEX_URL, timeout=15))
                _codes["hashes"] = {p["hash"] for p in idx.get("pdfs", []) if p.get("hash")} | ({idx["master"]} if idx.get("master") else set())
                _codes["at"] = time.time()
            except Exception:
                if not _codes["hashes"]: return None
        return h if h in _codes["hashes"] else None


def cors(resp):
    o = request.headers.get("Origin", "")
    if o in ORIGINS or re.match(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$", o):
        resp.headers["Access-Control-Allow-Origin"] = o; resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"; resp.headers["Access-Control-Allow-Headers"] = "Content-Type"; resp.headers["Access-Control-Max-Age"] = "3600"
    resp.headers["Cache-Control"] = "no-store"
    return resp


def no(msg, status=400): return cors(jsonify(ok=False, error=msg)), status


@app.after_request
def always_cors(resp): return cors(resp)                      # every answer, errors included: without this a browser shows a failure as "could not be reached"


@app.errorhandler(Exception)
def crashed(e):
    code = getattr(e, "code", 500) if isinstance(getattr(e, "code", None), int) else 500
    print("request failed (%s): %s" % (code, str(e)[:200].replace("\n", " ")), flush=True)
    return no("The reader had a problem with that page (%s). Try once more; if it happens again, tell your teacher." % code, code)


@app.route("/", methods=["GET"])
def health(): return cors(jsonify(ok=True, service="aam-scan", version=5))


@app.errorhandler(413)
def too_big(_e): return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)


@app.route("/scan", methods=["POST", "OPTIONS"])
def scan():
    if request.method == "OPTIONS": return cors(app.response_class(status=204))
    h = valid(request.form.get("code"))
    if not h: return no("That play-along code was not recognised, so the page was not read.", 403)
    day = time.strftime("%Y-%m-%d", time.gmtime())
    with _lock:
        for k in [k for k in _used if k[0] != day]: del _used[k]
        if _used.get((day, h), 0) >= PER_DAY: return no("This code has read its %d pages for today. Try again tomorrow." % PER_DAY, 429)
        _used[(day, h)] = _used.get((day, h), 0) + 1
    f = request.files.get("image")
    if not f: return no("No photo arrived. Choose a photo of one page of music.")
    raw = f.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES: return no("That photo is too large. Take it again at normal quality, one page at a time.", 413)
    try:
        im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))); im.load(); im = im.convert("RGB")
    except Exception:
        return no("That file is not a photo the reader can open. Use a JPEG or PNG picture of the page.")
    turn = request.form.get("turn", "0")
    if turn in ("90", "180", "270"): im = im.rotate(-int(turn), expand=True)       # the page turned clockwise by that much
    if min(im.size) < 500: return no("That picture is too small to read. Fill the photo with the page and take it again.")
    if max(im.size) > MAX_SIDE: im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    elif max(im.size) < MIN_SIDE:                                # a small photo is enlarged to the size the reader was tested at (292 of 292 notes right on a 1348 px photo enlarged to 2250)
        k = MIN_SIDE / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    work = tempfile.mkdtemp(prefix="aam-scan-"); t0 = time.time()
    page = os.path.join(work, "page.png"); im.save(page)

    def reading():
        """The answer is sent as it is made: a space every few seconds while the page is read, then the JSON. A phone gives up on a
        request that is silent for 60 seconds (seen on the first real scan: read in 64 s, and the phone had already stopped waiting)."""
        try:
            log = open(os.path.join(work, "homr.log"), "w")
            p = subprocess.Popen(["homr", "--no-title", page], cwd=work, stdout=log, stderr=subprocess.STDOUT)
            while p.poll() is None:
                if time.time() - t0 > TIMEOUT:
                    p.kill(); yield json.dumps(dict(ok=False, error="Reading that page took too long. Try a sharper photo with less around the edges.")); return
                time.sleep(1)
                if int(time.time() - t0) % 5 == 0: yield " "
            log.close(); out = os.path.join(work, "page.musicxml")
            if not os.path.exists(out):
                tail = open(os.path.join(work, "homr.log"), errors="ignore").read()[-300:].replace("\n", " ")
                print("homr gave no reading (exit %s): %s" % (p.returncode, tail), flush=True)
                yield json.dumps(dict(ok=False, error="The reader could not find music on that page. Lay the page flat, light it evenly, fill the photo with it, and try again.")); return
            xml = open(out, encoding="utf-8").read()
            bars, notes = xml.count("<measure "), len(re.findall(r"<note>(?!<rest)", xml))
            if not notes: yield json.dumps(dict(ok=False, error="The reader found staves but no notes. Take the photo again, closer and sharper.")); return
            print("read a page: %d bars, %d notes, %.0f s" % (bars, notes, time.time() - t0), flush=True)      # counts only: never the music
            yield json.dumps(dict(ok=True, musicxml=xml, bars=bars, notes=notes, seconds=round(time.time() - t0, 1)))
        except Exception as e:
            print("reading failed: %s" % str(e)[:200].replace("\n", " "), flush=True)
            yield json.dumps(dict(ok=False, error="The reader had a problem with that page. Try once more; if it happens again, tell your teacher."))
        finally:
            shutil.rmtree(work, ignore_errors=True)

    resp = app.response_class(reading(), mimetype="application/json"); resp.headers["X-Accel-Buffering"] = "no"
    return resp

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))
