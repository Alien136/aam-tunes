/* Can the student read the bar being played? (23 Dec 2026; Alex, playing his F major scale: "the bottom half went white and I couldn't see what I needed to read")
   Goes through every bar of a tune as if the band were playing it, on many screens, and checks that the bar is inside the music box, that nothing lies over it, and how many lines can be seen.
   Usage: AAM_CODE=<master code> NODE_PATH=<playwright> AAM_NODE_MODULES=<...> node tools/check_reading.js [--file release/player.html] [--all | --slugs a,b] [--sizes 395x659,...] [--modes plain,hw,take] [--part 1/2] */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright"), { ROOT, NM } = require("./wire.js");
const arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null, FILE = path.join(ROOT, arg("--file") || "player/aam-player.html"), P = "https://alexattardmusic.com/play/";
const IX = JSON.parse(fs.readFileSync(path.join(ROOT, "index.json"), "utf8")), SIZES = (arg("--sizes") || "395x659,360x560,375x553,430x740,844x330,667x331,768x900,1366x650").split(",").map(s => s.split("x").map(Number)), MODES = (arg("--modes") || "plain,hw,take").split(",");
let slugs = arg("--slugs") ? arg("--slugs").split(",") : Object.keys(IX.tunes);
if (!arg("--slugs") && !process.argv.includes("--all")) { const seen = {}; slugs = slugs.filter(s => { const t = JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", (IX.tunes[s].file || s) + ".json"), "utf8")), nb = (t.bars || []).length, k = [t.instrument, t.style, t.keys || "", (t.sections || []).length > 1, nb < 5 ? 1 : nb < 13 ? 2 : nb < 33 ? 3 : 4].join("|"); return seen[k] ? false : (seen[k] = 1); }); }
if (arg("--part")) { const [a, b] = arg("--part").split("/").map(Number); slugs = slugs.filter((_, i) => i % b === a - 1); }
const HOOK = `  window.__R = { nb: function () { return NB; }, views: function () { return views.map(function (v) { return v.id; }).filter(function (v) { return v !== "chords"; }); }, view: function (v) { setView(v); }, mark: function (k) { state.playing = true; curBar = k; markNow(k); }, stop: function () { state.playing = false; markNow(-1); },
    take: function (on) { var f = window.AAM_CHECK && window.AAM_CHECK.look; if (f) f(on); else { $("pt-bar").hidden = !on; if (on) $("pt-msg").textContent = "Two bars of count-in, then play the whole line. Headphones help: the microphone also hears the band."; } },
    see: function (k) { var m = measures[k]; if (!m) return null; var r = m.rect.getBoundingClientRect(), s = score.getBoundingClientRect(), bad = [], hid = function (e, n) { if (!e || e.hidden) return; var q = e.getBoundingClientRect(); if (q.height > 1 && Math.min(q.bottom, r.bottom - 6) - Math.max(q.top, r.top + 6) > 3) bad.push(n + " covers " + Math.round(Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top)) + " of " + Math.round(r.height)); };
      if (r.top < s.top - 8 || r.bottom > s.bottom + 14) bad.push("outside the box (" + Math.round(r.top - s.top) + " to " + Math.round(r.bottom - s.top) + " of " + Math.round(s.height) + ")"); if (s.bottom > innerHeight + 2 && r.bottom > innerHeight) bad.push("below the screen");
      hid(mask, "white cover"); hid(pager.over, "next page"); var n = 0; for (var l = 0, b; (b = lineBox(l)); l++) if (b.top >= score.scrollTop - 8 && b.bot <= score.scrollTop + score.clientHeight + 3) n++; return { bad: bad, lines: n, of: lineCount(), box: Math.round(s.height) }; } };
`;
(async () => {
  const src = fs.readFileSync(FILE, "utf8"), at = "  function markNow(k, force) {"; if (src.split(at).length !== 2) throw new Error("hook"); const body = src.replace(at, () => HOOK + at);
  const b = await chromium.launch(), H = { "access-control-allow-origin": "*" }, fails = {}, few = {}; let bars = 0, screens = 0, nbad = 0, one = 0, t0 = Date.now(), errs = {};
  for (let i = 0; i < slugs.length; i++) {
    const slug = slugs[i], ctx = await b.newContext({ viewport: { width: SIZES[0][0], height: SIZES[0][1] }, hasTouch: true });
    await ctx.route("**/*", route => { const u = new URL(route.request().url()), file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : "text/plain; charset=utf-8", headers: H }) : route.abort();
      if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play")) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + body + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
      if (u.hostname === "raw.githubusercontent.com") return file(path.join(ROOT, u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, "")));
      if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return file(path.join(__dirname, "test_fb", path.basename(u.pathname)));
      if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1"))); return route.abort(); });
    await ctx.addInitScript(([slug, hw]) => { const d = new Date().toISOString().slice(0, 10); localStorage.setItem("aam-library", JSON.stringify({ pdfs: [], all: true, last: slug, keys: {} })); if (!hw) return; localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
      localStorage.setItem("__fbmock", JSON.stringify({ users: { "m@e.com": { pass: "x", uid: "u1", verified: true } }, current: "m@e.com", sent: [], docs: { "planners/plan1": { email: "m@e.com", date: d, title: "L", teacher: "A", items: [{ t: "The line of the week, slowly at first and then with the band", done: false, go: { to: "tune", slug } }], path: "x", seen: false } } })); }, [slug, MODES.some(m => m !== "plain")]);
    const page = await ctx.newPage(); if (process.argv.includes("--shots")) page.__s = arg("--shots"); page.on("pageerror", e => { errs[e.message] = (errs[e.message] || 0) + 1; });
    try {
      await page.goto(P + "?tune=" + encodeURIComponent(slug) + "&player=test&beta"); await page.waitForFunction(() => window.__R && document.querySelector("#aam-play [data-r=title]").textContent, null, { timeout: 20000 });
      if (MODES.some(m => m !== "plain")) await page.waitForSelector("#aam-play .aam-hwb", { timeout: 6000 }).catch(() => {});
      const views = await page.evaluate(() => window.__R.views()); if (!views.length) { await ctx.close(); continue; }
      for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h });
        for (const mode of MODES) for (const v of process.argv.includes("--all") ? views.slice(0, 1) : views.slice(0, 3)) {
          await page.evaluate(([v, mode]) => { window.__R.stop(); const hb = document.querySelector('#aam-play [data-r="hw-bar"]'); hb && (hb.style.display = mode === "plain" ? "none" : ""); window.__R.take(mode === "take"); window.__R.view(v); }, [v, mode]); await page.waitForTimeout(230);
          const r = await page.evaluate(async () => { const out = [], R = window.__R; let min = 99, of = 0, box = 0; const wait = ms => new Promise(g => setTimeout(g, ms)); R.mark(0); await wait(260);
            for (let k = 0; k < R.nb(); k++) { R.mark(k); await new Promise(g => requestAnimationFrame(() => setTimeout(g, 0))); const s = R.see(k); if (!s) continue; if (s.bad.length) out.push([k, s.bad.join("; ")]); if (k === 0) min = s.lines; of = s.of; box = s.box; } R.stop(); return { out, min, of, box, nb: R.nb() }; });
          if (page.__s) { await page.evaluate(() => window.__R.mark(0)); await page.waitForTimeout(250); await page.screenshot({ path: path.join(page.__s, 'read-' + slug + '-' + w + 'x' + h + '-' + mode + '.png') }); await page.evaluate(() => window.__R.stop()); }
          bars += r.nb; screens++; const id = w + "x" + h + " " + mode; if (r.out.length) { nbad++; (fails[id] = fails[id] || []).push(slug + (views.length > 1 ? "/" + v : "") + " bar " + (r.out[0][0] + 1) + ": " + r.out[0][1] + (r.out.length > 1 ? " (+" + (r.out.length - 1) + ")" : "")); }
          if (r.of > 1 && r.min < 2) { one++; (few[id] = few[id] || []).push(slug + " box " + r.box); } } }
    } catch (e) { (fails.load = fails.load || []).push(slug + ": " + String(e.message).split("\n")[0]); nbad++; }
    await ctx.close().catch(() => {}); if (i % 25 === 24) console.error((i + 1) + " of " + slugs.length + ", hidden " + nbad + ", one line " + one);
  }
  await b.close().catch(() => {});
  Object.keys(fails).forEach(k => console.log("FAIL " + k + ": " + fails[k].length + " tunes, e.g. " + fails[k].slice(0, 3).join(" | "))); Object.keys(few).forEach(k => console.log("one line only " + k + ": " + few[k].length + ", e.g. " + few[k].slice(0, 3).join(" | "))); Object.keys(errs).forEach(k => console.log("script error x" + errs[k] + ": " + k));
  console.log((nbad ? nbad + " SCREENS WITH A HIDDEN BAR" : "every bar can be read") + ": " + slugs.length + " tunes, " + screens + " screens, " + bars + " bars, " + one + " screens with one line only, " + Math.round((Date.now() - t0) / 1000) + "s"); process.exit(nbad ? 1 : 0);
})();
