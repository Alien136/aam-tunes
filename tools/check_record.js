/* Record myself and the homework marks (23 Dec 2026): a computer-played saxophone goes into the microphone; the take is read after playing, at any speed;
   Passed and Practiced finish a homework line, a tick alone doesn't. Usage: AAM_CODE=<master code> NODE_PATH=<playwright> AAM_NODE_MODULES=<...> node tools/check_record.js [--shots dir] [--wav file --slug tune]
   --wav: play a sound file (48 kHz mono) into Record myself on that tune and print the result, nothing else. */
const fs = require("fs"), os = require("os"), path = require("path"), { chromium } = require("playwright");
const { ROOT, NM } = require("./wire.js"), arg = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null, SHOTS = arg("--shots"), P = "https://alexattardmusic.com/play/", SR = 48000;
const rhOf = s => JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", s + ".json"), "utf8")).sections[0].rh.slice().sort((a, b) => a[0] - b[0]);
// o: bpm, lead (s of silence first), wrong: { index: midi }, pause: [index, s], back: index (goes back three notes there), soft: no gap between repeated notes
function wav(name, rh, o) {
  const b = 60 / o.bpm, ev = []; let add = 0; rh.forEach((e, i) => { if (o.pause && i === o.pause[0]) add += o.pause[1]; if (o.back === i) { for (let k = i - 3; k < i; k++) ev.push([rh[k][0] * b + add + (rh[i][0] - rh[i - 3][0]) * b + 0.3, rh[k][1], rh[k][2] * b]); add += (rh[i][0] - rh[i - 3][0]) * b + 0.3; } ev.push([e[0] * b + add, (o.wrong && o.wrong[i]) || e[1], e[2] * b]); });
  const n = Math.round(SR * (o.lead + ev[ev.length - 1][0] + ev[ev.length - 1][2] + 30)), x = new Float32Array(n);
  ev.forEach(([t, m, d]) => { const f = 440 * Math.pow(2, (m - 69) / 12), s0 = Math.round((o.lead + t) * SR), len = Math.round((d - (o.soft ? 0 : Math.min(0.05, d * 0.15))) * SR); for (let i = 0; i < len; i++) { const s = i / SR, env = Math.min(1, s / 0.012, (len - i) / SR / 0.012), ph = 2 * Math.PI * f * s; x[s0 + i] += 0.22 * env * (Math.sin(ph) + .8 * Math.sin(2 * ph) + .6 * Math.sin(3 * ph) + .3 * Math.sin(4 * ph) + .15 * Math.sin(5 * ph)) / 1.8; } });
  const buf = Buffer.alloc(44 + 2 * n); buf.write("RIFF", 0); buf.writeUInt32LE(36 + 2 * n, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(2 * SR, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(2 * n, 40);
  let seed = 7; for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i] + 0.004 * (seed / 2147483647 - 0.5))) * 32000), 44 + 2 * i); }
  const f = path.join(os.tmpdir(), "rec-" + name + ".wav"); fs.writeFileSync(f, buf); return { f, secs: o.lead + ev[ev.length - 1][0] + ev[ev.length - 1][2] };
}
(async () => {
  let bad = 0, n = 0; const expect = (c, w) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + w); };
  async function open(file, items, opt, fn) {
    const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"].concat(file ? ["--use-file-for-fake-audio-capture=" + file + "%noloop"] : []) }), H = { "access-control-allow-origin": "*" }, w = opt.w || 390;
    try {
      const ctx = await b.newContext({ viewport: { width: w, height: 780 }, isMobile: w < 700, hasTouch: w < 700, deviceScaleFactor: 2, permissions: ["microphone"] });
      await ctx.route("**/*", route => { const u = new URL(route.request().url()), file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : /\.mp3$/.test(f) ? "audio/mpeg" : "text/plain; charset=utf-8", headers: H }) : route.abort();
        if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play")) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "player/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
        if (u.hostname === "raw.githubusercontent.com") { const rel = u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, ""); return file(path.join(ROOT, rel)); }
        if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
        if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1"))); return route.abort(); });
      await ctx.addInitScript(it => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); const x = new Date(), d = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); localStorage.setItem("aam-ear", JSON.stringify({ floor: 0.01, off: 0, at: 1 }));
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [], docs: { "users/u1x/data/library": { pdfs: { "sax-beginner-alto": { title: "x", at: 1 } }, keys: {} }, "planners/plan1": { email: "maya@example.com", student: "Maya L.", date: d, title: "Lesson", teacher: "Alex Attard", items: it, path: "x.pdf", seen: false } } })); }, items);
      const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message + " " + String(e.stack).split("\n").slice(1, 3).join(" ")));
      await page.goto(P + opt.q + "&player=test&beta"); await page.waitForSelector("#aam-play .aam-hwb", { timeout: 20000 }); await page.waitForTimeout(1500);
      await fn(page, { tap: s => w < 700 ? page.tap(s) : page.click(s), msg: () => page.evaluate(() => document.querySelector('#aam-play [data-r="pt-msg"]').textContent), bar: () => page.evaluate(() => document.querySelector('#aam-play [data-r="hw-bar"]').textContent), item: i => page.evaluate(i => JSON.parse(localStorage.getItem("__fbmock")).docs["planners/plan1"].items[i], i) });
    } finally { await b.close(); }
  }
  const take = async (page, t, secs) => { await t.tap("#aam-play .aam-hwb .d"); await page.waitForTimeout(300); await t.tap('#aam-play [data-c="rec"]'); await page.waitForTimeout(1000 * secs + 1200); await t.tap('#aam-play [data-r="pt-stop"]'); for (let i = 0; i < 60; i++) { await page.waitForTimeout(250); if (/%|couldn't/.test(await t.msg())) break; } await page.waitForTimeout(400); return t.msg(); };
  const tune = (slug, go) => [{ t: "The line of the week", done: false, go: Object.assign({ to: "tune", slug }, go || {}) }, { t: "Ear training", done: false, go: { to: "app", app: "ear" } }];
  if (arg("--wav")) { const slug = arg("--slug"), secs = (fs.statSync(arg("--wav")).size - 44) / 2 / SR; await open(arg("--wav"), tune(slug), { q: "?t=" + slug + "&hw=plan1_0", w: 1180 }, async (page, t) => console.log(path.basename(arg("--wav")), "|", await take(page, t, secs - 0.5))); return; }
  const HCB = "sax-beginner-alto-hot-cross-buns", rh = rhOf(HCB), q = "?t=" + HCB + "&hw=plan1_0", num = m => +(/(\d+)%/.exec(m) || [0, -1])[1];
  for (const [name, o, lo, hi, done] of [["slow", { bpm: 70, lead: 2 }, 95, 100, true], ["fast", { bpm: 230, lead: 2 }, 90, 100, true], ["pause", { bpm: 110, lead: 2, pause: [6, 1.6] }, 95, 100, true], ["goes back", { bpm: 110, lead: 2, back: 7 }, 95, 100, true], ["soft repeats", { bpm: 100, lead: 2, soft: true }, 85, 100, true], ["wrong notes", { bpm: 100, lead: 2, wrong: Object.fromEntries(rh.map((e, i) => [i, e[1] + [1, 6, 3, 8][i % 4]])) }, 0, 60, false]]) {
    const w = wav(name.replace(/ /g, ""), rh, o);
    await open(w.f, tune(HCB), { q }, async (page, t) => {
      if (name === "slow") { const b = await t.bar(); expect(/^Homework 1 of 2· 0\/5 minThe line of the weekCheck me$/.test(b), "the bar offers Check me and shows the minutes heard (" + b + ")"); await t.tap("#aam-play .aam-hwb .d"); await page.waitForTimeout(300); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "rec-ask.png") });
        await t.tap('#aam-play [data-c="mic"]'); await page.waitForTimeout(200); expect(/Practice it with Play for 5 minutes/.test(await t.bar()) && !(await t.item(0)).done, "a microphone that doesn't work: practice first, then it can be marked by hand"); await t.tap('#aam-play [data-c="x"]'); await page.waitForTimeout(200); }
      const m = await take(page, t, w.secs), it = await t.item(0), s = num(m), bpm = +(/your speed (\d+)/.exec(m) || [0, 0])[1];
      expect(s >= lo && s <= hi, "recorded " + name + ": " + m);
      expect(!!it.done === done && (!done || (it.how === "passed" && it.best === s)), name + ": the homework is " + (done ? "passed" : "not done") + " (" + JSON.stringify(it) + ")");
      if (done && !/pause|back/.test(name)) expect(Math.abs(bpm - o.bpm) <= 0.06 * o.bpm + 2, name + ": the speed is read right (" + bpm + " for " + o.bpm + ")");
      const marks = await page.evaluate(() => [document.querySelectorAll("#aam-play .score .pt-good").length, document.querySelectorAll("#aam-play .score .pt-bad, #aam-play .score .pt-miss").length]); expect(marks[0] + marks[1] >= rh.length, name + ": every note on the page is marked (" + marks + ")");
      if (done) expect(/Passed ★ \d+%The line.*Next ›/.test(await t.bar()), name + ": the bar says so (" + await t.bar() + ")");
      const cut = await page.evaluate(() => { const e = document.querySelector("#aam-play .aam-hwb .s"); return e.scrollWidth - e.clientWidth; }); expect(cut <= 0, name + ": the bar's top line is not cut off (" + cut + ")");
      if (SHOTS && /slow|wrong/.test(name)) await page.screenshot({ path: path.join(SHOTS, "rec-" + name.replace(/ /g, "") + ".png") });
    });
  }
  // with the band, but slower than the band: marked at their own speed instead
  { const T = JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", HCB + ".json"), "utf8")).chart_tempo, w = wav("behind", rh, { bpm: T * 0.8, lead: 8 * 60 / T + 1.2 });
    await open(w.f, tune(HCB), { q, w: 1180 }, async (page, t) => { await page.click('#aam-play [data-r="p-play"]'); await page.waitForTimeout(2500); await page.click('#aam-play [data-r="p-play"]'); await page.waitForTimeout(500);
      await t.tap("#aam-play .aam-hwb .d"); await page.waitForTimeout(200); await t.tap('#aam-play [data-c="band"]'); for (let i = 0; i < 160; i++) { await page.waitForTimeout(250); if (/followed your own|passes|Passed/.test(await t.msg())) break; } await page.waitForTimeout(600); const m = await t.msg(), it = await t.item(0);
      expect(/followed your own speed/.test(m), "behind the band: marked at the student's own speed (" + m + ")"); expect(it.best >= 80 && it.how === "passed", "and the take counts (" + JSON.stringify(it) + ")"); }); }
  // practice minutes, ticks in the list, apps, part of the line
  { const w = wav("minutes", rh, { bpm: 100, lead: 1 });
    await open(w.f, tune(HCB, { min: 1 }), { q }, async (page, t) => {
      await t.tap("#aam-play .aam-hwb .t"); await page.waitForTimeout(300); await t.tap(".aam-hwd li:nth-child(1) label"); await page.waitForTimeout(300); expect(!(await t.item(0)).done && /pass a take, or practice it for 1 minute\./.test(await page.textContent(".aam-hwd .err")), "ticking the list without playing does nothing, and it says what to do"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "rec-list.png") }); await t.tap(".aam-hwd .x");
      await t.tap('#aam-play [data-r="learn-btn"]'); await page.waitForTimeout(9000); const s = await page.evaluate(() => window.AAM_ACCT.hw.heard(0)); expect(s >= 4 && s <= 12, "Learn counts the seconds it hears (" + s + ")"); await page.evaluate(() => document.querySelector('#aam-play [data-r="learn-btn"]').click());
      await page.evaluate(() => window.AAM_ACCT.hw.hear(0, 60)); await page.waitForTimeout(500); let it = await t.item(0); expect(it.done && it.how === "practiced" && /Practiced ✓ 1 min/.test(await t.bar()), "enough minutes heard: Practiced (" + await t.bar() + ")");
      await page.evaluate(() => window.AAM_ACCT.hw.round("ear", 40)); await page.waitForTimeout(300); expect(!(await t.item(1)).done, "a round of guesses (40%) doesn't finish the ear training line"); await page.evaluate(() => window.AAM_ACCT.hw.round("ear", 85)); await page.waitForTimeout(300); it = await t.item(1); expect(it.done && it.how === "passed" && it.best === 85, "a finished round does");
      const r = await page.evaluate(() => { const A = window.AAM_ACCT.hw; return [A.may({ go: { to: "tune" } }, 299), A.may({ go: { to: "tune" } }, 300), A.may({}, 0), A.may({ go: { to: "none" } }, 0), A.say({ done: true, how: "self", go: { to: "tune" } }, 0, false)]; }); expect(r.join() === "false,true,true,true,Marked by student", "who can tick what (" + r + ")"); }); }
  console.log(bad ? bad + " PROBLEM(S) of " + n : n + " record checks passed"); process.exit(bad ? 1 : 0);
})();
