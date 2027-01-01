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
    const ctx = await b.newContext({ viewport: { width: opt.w || 720, height: 780 }, isMobile: (opt.w || 720) < 900, hasTouch: (opt.w || 720) < 900, deviceScaleFactor: 2 }), H = { "access-control-allow-origin": "*" };
    await ctx.route("**/*", route => {
      const u = new URL(route.request().url()), file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : "text/plain; charset=utf-8", headers: H }) : route.abort();
      if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play")) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "player/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
      if (u.hostname === "alexattardmusic.com" && /^\/(theory|ear-training|sight)\//.test(u.pathname)) return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0;background:#fff'>" + fs.readFileSync(path.join(__dirname, "test_fb/site-header.html"), "utf8") + fs.readFileSync(path.join(ROOT, u.pathname.startsWith("/sight") ? "sight/loader.html" : "theory/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
      if (u.hostname === "raw.githubusercontent.com") { const rel = u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, ""); return file(rel === "release/player.html" ? path.join(ROOT, "player/aam-player.html") : path.join(ROOT, rel)); }
      if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
      if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1")));
      return route.abort();
    });
    await ctx.addInitScript(() => { try { if (!localStorage.getItem("aam-auto")) localStorage.setItem("aam-auto", "0"); } catch (e) {} });      // the one-time "listen while I practice?" card has its own check (check_auto.js)
    await ctx.addInitScript(o => {
      if (o.noHw) window.__fbNoHw = true; if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      if (o.out) return; const x = new Date(), d = x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
      const pl = (date, items) => ({ email: "maya@example.com", student: "Maya L.", date, title: "Lesson", teacher: "Alex Attard", items, path: "x.pdf", seen: false });
      localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
      localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [], docs: {
        "users/u1x/data/library": { pdfs: { "sax-beginner-alto": { title: "x", at: 1 } }, keys: {} }, ["users/u1x/days/" + d]: { player: 60, t: 1, hw: { plan1_0: 300 } },
        "planners/plan1": pl(d, [{ t: "F major scale, 3 times at 80", done: false, go: { to: "tune", slug: "sax-welcome-alto-major-chr", key: "F", bpm: 80 } }, { t: "Jazz band part, bars 9 to 24", done: false, go: { to: "scan" } }, { t: "Long tones, 5 minutes", done: false }, { t: "Bring your reeds", done: false, go: { to: "none" } }, { t: "Ear training, one round", done: false, go: { to: "app", app: "ear" } }, { t: "Sight-reading, two lines", done: false, go: { to: "app", app: "sight" } }]),
        "planners/old": pl("2026-01-05", [{ t: "Old line", done: false, go: { to: "tune", slug: "sax-welcome-alto-major-chr", key: "G" } }]) } }));
    }, { noHw: opt.noHw, out: opt.out });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message + " " + String(e.stack).split("\n").slice(1, 4).join(" "))); await page.goto(url); await page.waitForTimeout(opt.wait || 5000); return { ctx, page };
  }
  const look = page => page.evaluate(() => { const q = s => document.querySelector('#aam-play [data-r="' + s + '"]'), h = q("hw-bar"), r = h.getBoundingClientRect(); return { bar: !h.hidden && r.height > 0 ? (h => { if (!h.classList.contains("dots")) return h.textContent; const T = s => (h.querySelector(s) || { textContent: "" }).textContent, n = T(".s>span:last-of-type"); return [T(".aam-hwl"), h.classList.contains("slim") ? T(".s") : T(".s>span:first-of-type") + (n ? "· " + n : ""), T(".p")].concat([...h.querySelectorAll(".no,.d:not(.oth)")].map(b => b.textContent)).filter(Boolean).join(""); })(h) : "", ask: h.classList.contains("askb"), h: Math.round(r.height), title: q("title").textContent, tempo: +q("tempo").value, key: q("ks-now").textContent, sw: document.documentElement.scrollWidth, gate: !q("gate").hidden, score: !!document.querySelector("#aam-play .score svg"), btns: [...h.querySelectorAll("button")].map(b => b.textContent) }; });
  const T = "?t=sax-welcome-alto-major-chr&hw=plan1_0&key=F&bpm=80&player=test&beta";
  // 1. the Practice button on a scale line; the student doesn't have this booklet
  for (const w of [720, 820, 1180]) {
    const { ctx, page } = await open(P + T, { w }); let v = await look(page);
    expect(/Major Scales/.test(v.title) && !v.gate && v.score, w + " px: the scale opens without the booklet's code (" + v.title + ")");
    expect(/^F\b/.test(v.key) && v.tempo === 50, w + " px: in F, at the first step to the goal of 80 (speed steps: tools/check_steps.js) (" + v.key + ", " + v.tempo + ")");
    expect(/^(506070★80)?Homework 1 of 6· 0 of 3 times  ·  (Paused  ·  )?played 5:0\dF major scale, 3 times at 80|0 of 3 times.*played 5:0/.test(v.bar) && /Test/.test(v.btns.join()) && v.sw <= w, w + " px: the bar names the line and offers Test (" + v.bar + ", " + v.h + " px high)");
    const g = await page.evaluate(() => { const r = s => document.querySelector("#aam-play .aam-hwb" + s).getBoundingClientRect(), D = document.querySelector("#aam-play .aam-hwb.dots .dop.on"), d = D ? D.querySelector(".d:not([hidden])").getBoundingClientRect() : r(" .d"), t = r(" .t"), b = D ? D.getBoundingClientRect() : r(""); return [d.height, d.width, t.height, b.right - d.right, !t.width || t.right <= d.left + 1]; });
    expect(g[0] >= 44 && g[1] >= 60 && (g[2] >= 44 || w > 700) && g[3] <= 10 && g[4], w + " px: Test is a full-size button at the right end of the bar (" + g.map(x => typeof x === "number" ? Math.round(x) : x) + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-" + w + ".png") });
    if (w === 720) {
      expect(await page.evaluate(() => { const t = document.querySelector('#aam-play [data-r="title"]'); return !t.querySelector("button") && !/button/.test(t.getAttribute("role") || ""); }), "the rest of that booklet stays closed");
      await page.evaluate(() => window.AAM_ACCT.busy("player", "band", true, "sax-welcome-alto-major-chr--f")); await page.waitForTimeout(11000); await page.evaluate(() => { window.AAM_ACCT.busy("player", "band", false); return window.AAM_ACCT.hw.sync(); });
      let fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs), dk = Object.keys(fb).find(k => /days/.test(k));
      expect(fb[dk].hw.plan1_0 >= 310 && fb[dk].player >= 70 && fb[dk].tunes["sax-welcome-alto-major-chr--f"] >= 10, "practicing adds to the line and to the day (" + JSON.stringify(fb[dk]) + ")");
      await page.evaluate(() => { window.AAM_ACCT.hw.hear(0, 310); window.AAM_ACCT.hw.take(0, { score: 90, bpm: 80, pass: true, count: 3 }); document.querySelectorAll(".aam-hwc").forEach(x => x.close()); }); await page.waitForTimeout(400); fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs);
      expect(fb["planners/plan1"].items[0].done === true && !fb["planners/plan1"].items[1].done && /[Gg]oal reached ★F major.*Next ›/.test((await look(page)).bar), "a passed take marks that line of the planner, and only that one; the button becomes Next (" + (await look(page)).bar + ")");
    }
    await ctx.close();
  }
  // 2. the student's own scan: opened from its line it is that line; otherwise the player asks once, and Change asks again
  {
    const { ctx, page } = await open(P + "?first=1&hw=plan1_1&player=test&beta");
    expect(!(await look(page)).bar, "scanning for a line: no homework bar over the wrong tune");
    const slugs = await page.evaluate(async x => { const a = ["Scan of 23 December", "Something else"].map((t, i) => AAM_MINE.addText(x, t, { scan: true, inst: "alto", chrom: -9, title: t, scanId: "s" + i }).slug); await AAM_MINE.settle(); return a; }, XML);
    await page.goto(P + "?tune=" + encodeURIComponent(slugs[0]) + "&player=test&beta"); await page.waitForTimeout(4500); let v = await look(page);
    expect(/^Homework 2 of 6· Press Play to startJazz band part/.test(v.bar) && v.btns.filter(x => /Change|Test/.test(x)).join() === "Change,Test", "the page she scanned is the line she came from (" + v.bar + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-scan.png") });
    await page.tap('#aam-play [data-r="hw-bar"] .no'); await page.waitForTimeout(200); v = await look(page); expect(v.ask && v.btns.join() === "Another line,Yes", "Change asks again (" + v.btns + ")");
    await page.tap('#aam-play [data-r="hw-bar"] .d'); await page.waitForTimeout(200);
    await page.goto(P + "?tune=" + encodeURIComponent(slugs[1]) + "&player=test&beta"); await page.waitForTimeout(4500); v = await look(page);
    const sc1 = v; await page.tap('#aam-play [data-r="hw-bar"] .no'); await page.waitForTimeout(300); const rows = await page.$$eval("dialog.askd .row", l => l.map(b => b.textContent)); expect(sc1.ask && /Jazz band part/.test(sc1.bar) && /^Jazz band part, bars 9 to 24\|/.test(rows.join("|")) && rows.length === 4 && /isn.t homework$/.test(rows[3]) && !/reeds|Ear|Sight/.test(rows.join("|")) && v.sw <= 720, "another scan: asked which line it is, open lines first, reminders and apps left out (" + rows.join("|") + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-ask.png") });
    await page.tap("dialog.askd .row.none"); await page.waitForTimeout(200); expect(!(await look(page)).bar, "Not homework: the bar goes"); await page.reload(); await page.waitForTimeout(4500); expect(!(await look(page)).bar, "and it isn't asked again");
    const links = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-hw-map"))); expect(links[slugs[0]] === "plan1_1" && links[slugs[1]] === "plan1", "the choices are kept (" + JSON.stringify(links) + ")");
    await ctx.close();
  }
  // 3. "Find it in my play-alongs": the list opens; the tune picked is the line
  {
    const { ctx, page } = await open(P + "?hw=plan1_2&player=test&beta"); let v = await look(page);
    const lib = await page.evaluate(() => { const l = [...document.querySelectorAll("#aam-play [data-r]")].filter(e => /^lib/.test(e.getAttribute("data-r")) && e.offsetParent !== null).map(e => e.getAttribute("data-r")); return l; });
    expect(!v.bar && lib.length > 1, "the list of play-alongs opens (" + lib.slice(0, 6) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-player-find.png") });
    const slug = "demo-when-the-saints";      // any tune they pick
    await page.goto(P + "?tune=" + slug + "&player=test&beta"); await page.waitForTimeout(4000); v = await look(page);
    expect(/^Homework 3 of 6Long tones/.test(v.bar), "the tune she opens next is that line (" + v.bar + ")"); await ctx.close();
  }
  // 3b. from one line to the next without leaving the app (Alex, 23 Dec 2026: "easy to toggle back to the planner ... to finish more homework")
  for (const w of [720, 820, 1180]) {
    const { ctx, page } = await open(P + T, { w }), tap = s => w < 700 ? page.tap(s) : page.click(s);
    const list = () => page.evaluate(() => { const d = document.querySelector(".aam-hwd"); if (!d || !d.open) return null; const r = d.getBoundingClientRect(); return { n: d.querySelector(".hd span").textContent, rows: [...d.querySelectorAll("li")].map(l => l.querySelector("label").textContent + "|" + [...l.querySelectorAll(":scope > .go, :scope > .here")].map(x => x.textContent).join()), top: Math.round(r.top), bottom: Math.round(r.bottom), l: r.left, r: r.right, taps: [...d.querySelectorAll("a, button, label")].filter(e => e.offsetParent).every(e => e.getBoundingClientRect().height >= 44), sw: document.documentElement.scrollWidth }; });
    await tap('.aam-hwc.start [data-c="slow"]'); await page.waitForTimeout(400);
    if (await page.evaluate(() => !!document.querySelector("#aam-play .aam-hwb.slim"))) await tap('#aam-play .aam-hwb .t'); else await page.evaluate(() => document.querySelector("#aam-play .aam-hwb .t").click()); await page.waitForTimeout(300); let L = await list();
    expect(L && L.n === "0 of 6 done today" && /You're here$/.test(L.rows[0]) && /Practice$/.test(L.rows[1]) && /reeds\|$/.test(L.rows[3]) && L.top >= 0 && L.bottom <= 780 && L.l >= 0 && L.r <= w && L.taps && L.sw <= w, w + " px: a tap on the bar opens the whole list, over the player (" + JSON.stringify(L) + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-list-" + w + ".png") });
    await tap(".aam-hwd li:nth-child(4) label"); await page.waitForTimeout(300); L = await list(); const d1 = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs["planners/plan1"].items.map(i => +i.done).join(""));
    expect(L.n === "1 of 6 done today" && d1 === "000100", "ticking in the list saves (" + d1 + ")"); await tap(".aam-hwd .x"); await page.waitForTimeout(200); expect(!(await list()), "Close goes back to the music");
    await tap('#aam-play [data-r="acct-btn"]'); await page.waitForTimeout(200); const first = await page.evaluate(() => document.querySelector('#aam-play [data-r="acct-menu"] a').textContent); expect(first === "My account (5 to do)", "the round button's menu starts with My account and how much is left (" + first + ")"); await tap('#aam-play [data-r="acct-btn"]'); await page.waitForTimeout(150);
    await page.evaluate(() => { window.AAM_ACCT.hw.hear(1, 310); window.AAM_ACCT.hw.take(1, { score: 90, bpm: 80, pass: true }); document.querySelectorAll(".aam-hwc").forEach(x => x.close()); }); await page.evaluate(() => { window.AAM_ACCT.hw.hear(0, 310); window.AAM_ACCT.hw.take(0, { score: 90, bpm: 80, pass: true, count: 3 }); document.querySelectorAll(".aam-hwc").forEach(x => x.close()); }); await page.waitForTimeout(300); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-next-" + w + ".png") });
    await tap('#aam-play .aam-hwb .d:not(.oth)'); await page.waitForTimeout(400); L = await list(); expect(L && await page.evaluate(() => { const h = document.querySelector(".aam-hwd li:nth-child(3) .how"); return !h.hidden && h.querySelectorAll("a").length === 2; }), "Next on a line with two ways opens the list on it, with both ways shown");
    await tap(".aam-hwd li:nth-child(3) label"); await page.waitForTimeout(200); await tap(".aam-hwd .x"); await Promise.all([page.waitForURL(/\/theory\/\?beta&ear/, { timeout: 8000 }), tap('#aam-play .aam-hwb .d:not(.oth)')]); await page.waitForTimeout(3500);
    const ap = () => page.evaluate(() => { const b = document.getElementById("aam-hw-app"), r = b && b.getBoundingClientRect(); return b && !b.hidden ? { t: b.textContent, h: Math.round(r.height), l: r.left, r: r.right, sw: document.documentElement.scrollWidth } : null; });
    const mins = i => page.evaluate(i => { const d = new Date(), k = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2), q = JSON.parse(localStorage.getItem("aam-hw-q") || "{}"); q[k] = q[k] || {}; q[k]["plan1_" + i] = 300; localStorage.setItem("aam-hw-q", JSON.stringify(q)); }, i);      // five minutes on the line: a round alone doesn't finish it (27 Dec 2026)
    const cell = () => page.evaluate(() => { const c = document.querySelector('.fx-home [data-c="hw"]'), r = c && c.getBoundingClientRect(); return c ? { t: c.innerText.replace(/\s+/g, " "), in: r.right <= innerWidth && r.bottom <= innerHeight, sw: document.documentElement.scrollWidth } : null; }); const FI = '#aam-cards [data-c="first-inst"] [data-id="alto"]'; if (await page.isVisible(FI)) { await tap(FI); await page.waitForTimeout(600); } let a = await cell(); expect(a && /^Homework \d of 6 (done( today)?|today)$/.test(a.t) && a.in && a.sw <= w, "Next goes to ear training, whose home screen says how the homework stands (" + JSON.stringify(a) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-ear-" + w + ".png") });
    await mins(4); await page.evaluate(() => { window.AAM_ACCT.hw.round("ear", 85); document.querySelectorAll(".aam-hwc").forEach(x => x.close()); }); await page.waitForTimeout(300); await Promise.all([page.waitForURL(/\/sight\/\?beta/, { timeout: 8000 }), (async () => { await tap('.fx-home [data-c="hw"]'); await page.waitForTimeout(400); await tap(".aam-hwd li:nth-child(6) a.go"); })()]); await page.waitForTimeout(3500); a = await cell(); expect(a && /^Homework 5 of 6 (done( today)?|today)$/.test(a.t) && a.in && a.sw <= w, "and on to sight-reading, the same there (" + JSON.stringify(a) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "hw-sight-" + w + ".png") });
    await mins(5); await page.evaluate(() => { window.AAM_ACCT.hw.round("sight", 85); window.AAM_ACCT.hw.round("sight", 85); document.querySelectorAll(".aam-hwc").forEach(x => x.close()); }); await page.waitForTimeout(900); a = await cell(); await tap('.fx-home [data-c="hw"]'); await page.waitForTimeout(300); L = await list(); expect(a && /All done( today)?$/.test(a.t) && L && L.n === "All done today", "the last one done: the home screen says so, and opens the list (" + JSON.stringify([a, (L || {}).n]) + ")"); await ctx.close();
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
