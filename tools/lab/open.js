/* Opens any of the apps in a clean browser, from this folder, so a researcher can photograph or record it. Nothing is fetched from the internet.
   Live = the released files (release/). Test = the test copies. Used by the checks and to photograph the apps.
     const { launch, open } = require("./open.js");
     const b = await launch();
     const p = await open(b, "theory", { live: true });            // "player" | "theory" | "ear" | "sight" | "account"
   Options: header (the menu script, which holds the account and homework core), live, w, h, query (added to the address), seed (function run before the page loads), patch ({ "theory/cards.html": text => text }) to try a change
   without touching any file, mic (allow the pretend microphone). */
const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, "../..");
const NM = [path.join(ROOT, "tools/node_modules"), process.env.AAM_NODE_MODULES || ""].find(d => d && fs.existsSync(path.join(d, "tone")));
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const APP = { player: ["/play/", "player/loader.html"], theory: ["/theory/", "theory/loader.html"], ear: ["/ear-training/", "ear/loader.html"], sight: ["/sight/", "sight/loader.html"], account: ["/account/", "account/loader.html"], start: ["/start/", "start/loader.html"] };
const TYPE = { ".json": "application/json", ".js": "application/javascript", ".mp3": "audio/mpeg" }, H = { "access-control-allow-origin": "*" };
const launch = film => pw.chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"].concat(film ? ["--use-file-for-fake-video-capture=" + film] : []) });      // film: an .mjpeg the camera "sees" (check_camera.js)
async function open(b, app, o = {}) {
  const w = o.w || 390, h = o.h || 780, touch = w < 900, ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: touch, hasTouch: touch, permissions: o.mic ? ["microphone"] : [] });
  if (o.record) await ctx.addInitScript(() => {                    // everything the app sends to the speakers also goes to a recorder
    const real = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...x) { if (to instanceof AudioDestinationNode && to.context instanceof AudioContext) { const c = to.context; c.__tap = c.__tap || c.createMediaStreamDestination(); window.__tap = c.__tap; real.call(this, c.__tap, ...x); } return real.call(this, to, ...x); };
  });
  await ctx.addInitScript(() => { try { localStorage.setItem("aam-tour", "1"); } catch (e) {} });
  if (o.seed) await ctx.addInitScript(o.seed, o.seedArg);
  const text = rel => { let t = fs.readFileSync(path.join(ROOT, rel), "utf8"); const f = (o.patch || {})[rel]; if (f) { const n = f(t); if (n === t) throw new Error("the patch changed nothing in " + rel); t = n; } return t; };
  await ctx.route("**/*", async r => {
    const u = new URL(r.request().url()), send = rel => { const f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "", headers: H }); const e = path.extname(f); return r.fulfill({ body: e === ".html" || e === ".js" ? text(rel) : fs.readFileSync(f), contentType: TYPE[e] || "text/plain; charset=utf-8", headers: H }); };
    if (u.hostname === "alexattardmusic.com") { const a = Object.values(APP).find(x => u.pathname.startsWith(x[0])); return r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + (a ? fs.readFileSync(path.join(ROOT, a[1]), "utf8") : "") + (o.header ? "<script>" + text(o.live ? "release/account-header.js" : "account/header.js") + "</script>" : "") }); }
    if (u.hostname === "raw.githubusercontent.com") return send(u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, ""));
    if (o.service && u.hostname.endsWith(".run.app")) { const a = await o.service(u.pathname, r.request()); return r.fulfill({ status: a.status || 200, contentType: "application/json", headers: H, body: JSON.stringify(a.body || {}) }); }      // a stand-in for our own service
    if (u.pathname === "/generate_204") return r.fulfill({ status: 204, headers: H });
    if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return send("tools/test_fb/" + path.basename(u.pathname));
    if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) { const f = path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1")); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: "application/javascript", headers: H }) : r.abort(); }
    return r.abort();
  });
  const p = await ctx.newPage(); p.errors = []; p.on("pageerror", e => p.errors.push(e.message));
  const q = [o.live ? "" : app === "player" ? "player=test&beta" : "beta", o.query || ""].filter(Boolean).join("&");
  await p.goto("https://alexattardmusic.com" + APP[app][0] + (q ? "?" + q : "")); await p.waitForTimeout(o.wait || 2500); return p;
}
module.exports = { launch, open, ROOT };
