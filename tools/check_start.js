/* One start button (24 Dec 2026): Play, Learn and Test only choose; the big button below starts the chosen one, says which, and is Stop while anything runs.
   Usage: AAM_CODE=<master code> NODE_PATH=<playwright> AAM_NODE_MODULES=<tone, abcjs> node tools/check_start.js [--shots dir] */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const { ROOT, NM } = require("./wire.js"), SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null, CODE = process.env.AAM_CODE || "";
if (!CODE) { console.error("Set AAM_CODE to the master code."); process.exit(2); }
const HCB = "sax-beginner-alto-hot-cross-buns", H = { "access-control-allow-origin": "*" };
(async () => {
  let bad = 0, n = 0; const expect = (c, w) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + w); };
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  try {
    for (const [w, h, slug, hw] of [[390, 780, HCB, 1], [390, 780, HCB, 0], [360, 640, HCB, 0], [320, 568, HCB, 0], [768, 1024, HCB, 0], [1366, 768, HCB, 1], [844, 390, HCB, 1], [390, 780, "sax-welcome-alto-major-chr", 0], [390, 780, "gr1-mozart-theme-k265", 0]]) {
      const at = w + "x" + h + (hw ? " homework" : "") + " " + slug.slice(0, 18) + ": ", touch = w < 900 && w !== 768, ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: touch, hasTouch: touch, permissions: ["microphone"] });
      await ctx.route("**/*", route => { const u = new URL(route.request().url()), file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : /\.mp3$/.test(f) ? "audio/mpeg" : "text/plain; charset=utf-8", headers: H }) : route.abort();
        if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play")) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "player/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
        if (u.hostname === "raw.githubusercontent.com") return file(path.join(ROOT, u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, "")));
        if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
        if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1"))); return route.abort(); });
      await ctx.addInitScript(() => { try { if (!localStorage.getItem("aam-auto")) localStorage.setItem("aam-auto", "0"); } catch (e) {} });      // the one-time "listen while I practice?" card has its own check (check_auto.js)
      if (hw) await ctx.addInitScript(slug => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); const d = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [], docs: { "planners/plan1": { email: "maya@example.com", student: "Maya L.", date: d, title: "Lesson", teacher: "Alex Attard", items: [{ t: "The line of the week", done: false, go: { to: "tune", slug } }], path: "x.pdf" } } })); }, slug);
      await ctx.addInitScript(() => { localStorage.setItem("aam-tour", "1"); });
      const page = await ctx.newPage(); page.on("pageerror", e => expect(false, at + "script error: " + e.message)); const tap = s => touch ? page.tap(s) : page.click(s);
      await page.goto("https://alexattardmusic.com/play/?player=test&beta&t=" + slug + "&c=" + encodeURIComponent(CODE)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500);
      const see = () => page.evaluate(() => { const q = r => document.querySelector('#aam-play [data-r="' + r + '"]'), v = e => !!e && !e.hidden && e.getClientRects().length > 0, p = q("p-play").getBoundingClientRect(), row = document.querySelector("#aam-play .music-row"), kids = [...document.querySelectorAll("#aam-play .pbar button, #aam-play .pbar .p-now")].filter(e => v(e)).map(e => e.getBoundingClientRect()).filter(r => r.width > 1);
        return { word: q("p-play-t").textContent, modes: [...q("mode").querySelectorAll("button")].filter(v).map(x => x.textContent + (x.getAttribute("aria-pressed") === "true" ? "*" : "")).join(), w: Math.round(p.width), h: Math.round(p.height), hit: kids.some(r => r.left < p.right - 1 && r.right > p.left + 1 && Math.abs(r.left - p.left) > 1), off: kids.some(r => r.right > innerWidth + 1 || r.left < -1), over: document.documentElement.scrollWidth - innerWidth, rowCut: row.scrollWidth - row.clientWidth, old: v(q("learn-btn")) || v(q("pt-btn")), learn: v(q("learn-bar")), take: document.querySelector("#aam-play").classList.contains("is-take") }; });
      let s = await see(); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "start-" + w + (hw ? "hw" : "") + slug.slice(0, 5) + ".png") });
      expect(s.word === "Play" && /^(Play\*|)/.test(s.modes) && !s.old, at + "it opens on Play (" + s.modes + ")"); expect(s.h >= 50 && s.w >= (w < 340 ? 50 : 90) && !s.hit && !s.off && s.over <= 0 && s.rowCut <= 1, at + "the big button fits beside the others (" + JSON.stringify(s) + ")");
      if (!/Learn/.test(s.modes)) { await ctx.close(); continue; }
      await tap('#aam-play [data-r="m-learn"]'); await page.waitForTimeout(300); s = await see(); expect(s.word === "Learn" && !s.learn, at + "choosing Learn starts nothing, the button says Learn");
      await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(1500);
      if (await page.evaluate(() => { const d = document.querySelector('#aam-play [data-r="hdlg"]'); return d && !d.hidden; })) { expect(true, at + "piano asks which hand"); await ctx.close(); continue; }
      s = await see(); if (SHOTS && w === 390) await page.screenshot({ path: path.join(SHOTS, "learn-" + (hw ? "hw" : "") + slug.slice(0, 5) + ".png") }); expect(s.word === "Stop" && s.learn && !s.hit, at + "the button starts it and is Stop now"); expect(/^Your turn\. /.test(await page.evaluate(() => document.querySelector('#aam-play [data-r="learn-msg"]').textContent)), at + "it says whose turn it is");
      await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(500); s = await see(); expect(s.word === "Learn" && !s.learn, at + "Stop stops it, Learn stays chosen");
      if (!/Test/.test(s.modes)) { await ctx.close(); continue; }
      await tap('#aam-play [data-r="m-check"]'); await page.waitForTimeout(200); s = await see(); expect(s.word === "Start" && !s.take, at + "choosing Test records nothing yet"); await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(500);
      expect(!(await page.$(".aam-hwc, dialog[open]")), at + "one tap starts the test, no pop-up"); void hw;
      await page.waitForTimeout(1800); s = await see(); if (SHOTS && w === 390) await page.screenshot({ path: path.join(SHOTS, "rec-" + (hw ? "hw" : "") + slug.slice(0, 5) + ".png") }); expect(s.word === "Stop" && s.take, at + "recording: the same button is Stop");
      await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(4000); s = await see(); expect(s.word === "Start" && !s.take, at + "Stop ends the take");
      await tap('#aam-play [data-r="m-play"]'); await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(2500); s = await see(); expect(s.word === "Stop", at + "Play starts the band"); await tap('#aam-play [data-r="p-play"]'); await page.waitForTimeout(400); s = await see(); expect(s.word === "Play", at + "and Stop stops it"); await ctx.close();
    }
  } finally { await b.close(); }
  console.log(bad ? bad + " PROBLEM(S) of " + n : n + " start button checks passed"); process.exit(bad ? 1 : 0);
})();
