/* Homework in the play-along (23 Dec 2026): a Practice button opens the tune, in the key and at the speed the teacher set, without the booklet's code; the minutes
   land on that line of the planner; a scan or a tune the student picks can be the line; Done ticks it. Firebase is replaced by tools/test_fb.
   Usage: AAM_CODE=<master code> NODE_PATH=<playwright> AAM_NODE_MODULES=<...> node tools/check_homework.js [--shots dir] */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const { ROOT, NM } = require("./wire.js"), SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const P = "https://alexattardmusic.com/play/", XML = fs.readFileSync(path.join(ROOT, "tools/tests/mymusic/scan-lead-ai.musicxml"), "utf8");
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + what); };
  async function open(url, opt = {}) {
    const ctx = await b.newContext({ viewport: { width: opt.w || 390, height: 780 }, isMobile: (opt.w || 390) < 700, hasTouch: (opt.w || 390) < 700, deviceScaleFactor: 2 }), H = { "access-control-allow-origin": "*" };
    await ctx.route("**/*", route => {
      const u = new URL(route.request().url()), file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : "text/plain; charset=utf-8", headers: H }) : route.abort();
      if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play")) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "player/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
      if (u.hostname === "raw.githubusercontent.com") { const rel = u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, ""); return file(rel === "release/player.html" ? path.join(ROOT, "player/aam-player.html") : path.join(ROOT, rel)); }
      if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
      if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1")));
      return route.abort();
    });
    await ctx.addInitScript(o => {
      if (o.noHw) window.__fbNoHw = true; if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      if (o.out) return; const x = new Date(), d = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
      const pl = (date, items) => ({ email: "maya@example.com", student: "Maya L.", date, title: "Lesson", teacher: "Alex Attard", items, path: "x.pdf", seen: false });
      localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
      localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [], docs: {
        "users/u1x/data/library": { pdfs: { "sax-beginner-alto": { title: "x", at: 1 } }, keys: {} }, ["users/u1x/days/" + d]: { player: 60, t: 1, hw: { plan1_0: 300 } },
        "planners/plan1": pl(d, [{ t: "F major scale, 3 times at 80", done: false, go: { to: "tune", slug: "sax-welcome-alto-major-chr", key: "F", bpm: 80 } }, { t: "Jazz band part, bars 9 to 24", done: false, go: { to: "scan" } }, { t: "Long tones, 5 minutes", done: false }, { t: "Bring your reeds", done: false, go: { to: "none" } }]),
        "planners/old": pl("2026-01-05", [{ t: "Old line", done: false, go: { to: "tune", slug: "sax-welcome-alto-major-chr", key: "G" } }]) } }));
    }, { noHw: opt.noHw, out: opt.out });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message + " " + String(e.stack).split("\n").slice(1, 4).join(" "))); await page.goto(url); await page.waitForTimeout(opt.wait || 5000); return { ctx, page };
  }
  const look = page => page.evaluate(() => { const q = s => document.querySelector('#aam-play [data-r="' + s + '"]'), h = q("hw-bar"), r = h.getBoundingClientRect(); return { bar: !h.hidden && r.height > 0 ? h.textContent : "", ask: h.classList.contains("ask"), h: Math.round(r.height), title: q("title").textContent, tempo: +q("tempo").value, key: q("ks-now").textContent, sw: document.documentElement.scrollWidth, gate: !q("gate").hidden, score: !!document.querySelector("#aam-play .score svg"), btns: [...h.querySelectorAll("button")].map(b => b.textContent) }; });
  const T = "?t=sax-welcome-alto-major-chr&hw=plan1_0&key=F&bpm=80&player=test&beta";
  // 1. the Practice button on a scale line; the student doesn't have this booklet
  for (const w of [390, 360, 1180]) {
    const { ctx, page } = await open(P + T, { w }); let v = await look(page);
    expect(/Major Scales/.test(v.title) && !v.gate && v.score, w + " px: the scale opens without the booklet's code (" + v.title + ")");
    expect(/^F\b/.test(v.key) && v.tempo === 80, w + " px: in F, at 80 (" + v.key + ", " + v.tempo + ")");
    expect(/^Homework5 min practicedF major scale, 3 times at 80/.test(v.bar) && v.btns.join() === "Done" && v.sw <= w, w + " px: the bar names the line, with the 5 minutes already practiced (" + v.bar + ", " + v.h + " px high)");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-" + w + ".png") });
    if (w === 390) {
      expect(await page.evaluate(() => { const t = document.querySelector('#aam-play [data-r="title"]'); return !t.querySelector("button") && !/button/.test(t.getAttribute("role") || ""); }), "the rest of that booklet stays closed");
      await page.evaluate(() => window.AAM_ACCT.busy("player", "band", true, "sax-welcome-alto-major-chr--f")); await page.waitForTimeout(11000); await page.evaluate(() => { window.AAM_ACCT.busy("player", "band", false); return window.AAM_ACCT.hw.sync(); });
      let fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs), dk = Object.keys(fb).find(k => /days/.test(k));
      expect(fb[dk].hw.plan1_0 >= 310 && fb[dk].player >= 70 && fb[dk].tunes["sax-welcome-alto-major-chr--f"] >= 10, "practicing adds to the line and to the day (" + JSON.stringify(fb[dk]) + ")");
      await page.tap('#aam-play [data-r="hw-bar"] [data-a="tick"]'); await page.waitForTimeout(400); fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs);
      expect(fb["planners/plan1"].items[0].done === true && !fb["planners/plan1"].items[1].done && /✓ Done/.test((await look(page)).bar), "Done ticks that line of the planner, and only that one");
    }
    await ctx.close();
  }
  // 2. the student's own scan: opened from its line it is that line; otherwise the player asks once, and Change asks again
  {
    const { ctx, page } = await open(P + "?first=1&hw=plan1_1&player=test&beta");
    expect(!(await look(page)).bar, "scanning for a line: no homework bar over the wrong tune");
    const slugs = await page.evaluate(async x => { const a = ["Scan of 23 December", "Something else"].map((t, i) => AAM_MINE.addText(x, t, { scan: true, inst: "alto", chrom: -9, title: t, scanId: "s" + i }).slug); await AAM_MINE.settle(); return a; }, XML);
    await page.goto(P + "?tune=" + encodeURIComponent(slugs[0]) + "&player=test&beta"); await page.waitForTimeout(4500); let v = await look(page);
    expect(/^HomeworkChangeJazz band part/.test(v.bar) && v.btns.join() === "Change,Done", "the page she scanned is the line she came from (" + v.bar + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-scan.png") });
    await page.tap('#aam-play [data-r="hw-bar"] [data-a="no"]'); await page.waitForTimeout(200); v = await look(page); expect(v.ask && v.btns.length === 3, "Change asks again (" + v.btns + ")");
    await page.tap('#aam-play [data-r="hw-bar"] [data-i="1"]'); await page.waitForTimeout(200);
    await page.goto(P + "?tune=" + encodeURIComponent(slugs[1]) + "&player=test&beta"); await page.waitForTimeout(4500); v = await look(page);
    expect(v.ask && v.btns.join("|") === "Jazz band part, bars 9 to 24|Long tones, 5 minutes|Not homework" && v.sw <= 390, "another scan: asked which line it is, reminders and set tunes left out (" + v.btns.join("|") + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-ask.png") });
    await page.tap('#aam-play [data-r="hw-bar"] [data-i="-1"]'); await page.waitForTimeout(200); expect(!(await look(page)).bar, "Not homework: the bar goes"); await page.reload(); await page.waitForTimeout(4500); expect(!(await look(page)).bar, "and it isn't asked again");
    const links = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-hw-map"))); expect(links[slugs[0]] === "plan1_1" && links[slugs[1]] === "plan1", "the choices are kept (" + JSON.stringify(links) + ")");
    await ctx.close();
  }
  // 3. "Find it in my play-alongs": the list opens; the tune picked is the line
  {
    const { ctx, page } = await open(P + "?hw=plan1_2&player=test&beta"); let v = await look(page);
    const lib = await page.evaluate(() => { const l = [...document.querySelectorAll("#aam-play [data-r]")].filter(e => /^lib/.test(e.getAttribute("data-r")) && e.offsetParent !== null).map(e => e.getAttribute("data-r")); return l; });
    expect(!v.bar && lib.length > 1, "the list of play-alongs opens (" + lib.slice(0, 6) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-find.png") });
    const slug = await page.evaluate(() => { const i = JSON.parse(localStorage.getItem("aam-library")); return i.last; });
    await page.goto(P + "?tune=" + slug + "&player=test&beta"); await page.waitForTimeout(4000); v = await look(page);
    expect(/^HomeworkChangeLong tones/.test(v.bar), "the tune she opens next is that line (" + v.bar + ")"); await ctx.close();
  }
  // 4. the rules on the server don't know homework yet: nothing else is lost
  {
    const { ctx, page } = await open(P + T, { noHw: true }); await page.evaluate(() => window.AAM_ACCT.busy("player", "band", true, "sax-welcome-alto-major-chr--f")); await page.waitForTimeout(6000); await page.evaluate(() => { window.AAM_ACCT.busy("player", "band", false); return window.AAM_ACCT.hw.sync(); });
    const s = await page.evaluate(() => [JSON.parse(localStorage.getItem("__fbmock")).docs, localStorage.getItem("aam-hw-q")]), dk = Object.keys(s[0]).find(k => /days/.test(k));
    expect(s[0][dk].player >= 65 && s[0][dk].hw.plan1_0 === 300 && /plan1_0/.test(s[1]), "old rules: the day's practice is saved, the homework minutes wait on the device"); await ctx.close();
  }
  // 5. a key written the other way (C# for D flat) is the same key, and its minutes count
  { const { ctx, page } = await open(P + T.replace("key=F", "key=C%23")); const v = await look(page); expect(/^D♭/.test(v.key), "C# opens the D flat scale (" + v.key + ")");
    const r = await page.evaluate(() => { const h = JSON.parse(localStorage.getItem("aam-hw")), o = k => { h.items[0].go.key = k[0]; localStorage.setItem("aam-hw", JSON.stringify(h)); const x = window.AAM_ACCT.hw.open("sax-welcome-alto-major-chr--" + k[1], ""); return !!(x && x.i === 0); }; return [["C#", "db"], ["Bb", "bb"], ["B", "bb"], ["F#", "fs"], ["Gb", "fs"], ["Am", "a"], ["Am", "ab"]].map(o); });
    expect(r.join() === "true,true,false,true,true,true,false", "the key in the planner and the key played are compared by sound (" + r + ")"); await ctx.close(); }
  // 6. signed out: the link shows the sign-in or code screen, and no homework bar; an old planner doesn't take minutes
  { const { ctx, page } = await open(P + T, { out: true }); const v = await look(page); expect(!v.bar && v.gate, "signed out: no homework bar, the usual first screen"); await ctx.close(); }
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " homework checks passed"); process.exit(bad ? 1 : 0);
})();
