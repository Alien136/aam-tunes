// The question of the day (theory/cards.html ?today, both apps) against a stand-in account core: one question at the student's level, kept by day,
// never asked twice, the level and scores untouched.   NODE_PATH=<playwright> node tools/check_today.js [--shots dir]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const html = fs.readFileSync(path.join(__dirname, "..", "theory", "cards.html"), "utf8"), si = process.argv.indexOf("--shots"), SHOTS = si > 0 ? process.argv[si + 1] : "";
let bad = 0, n = 0; const expect = (c, m) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + m); };
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const day = d => { const x = new Date(); x.setDate(x.getDate() - (d || 0)); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const run = async (app, mem, acct, w) => {
    const ctx = await b.newContext({ viewport: { width: w || 390, height: 700 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.route("**/*", r => { const u = r.request().url(); return u.startsWith("https://alexattardmusic.com/") ? r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body>" }) : /abcjs/.test(u) ? r.fulfill({ contentType: "application/javascript", body: fs.readFileSync(path.join(__dirname, "node_modules/abcjs/dist/abcjs-basic-min.js"), "utf8") }) : r.abort(); });
    await page.goto("https://alexattardmusic.com/theory/?beta" + (app ? "&ear" : "") + "&today");
    await page.addScriptTag({ path: path.join(__dirname, "node_modules/abcjs/dist/abcjs-basic-min.js") });
    await page.evaluate(([html, app, mem, acct]) => {
      localStorage.setItem("aam-acct", "1"); if (mem) localStorage.setItem(app ? "aam-ear" : "aam-cards", JSON.stringify(Object.assign({ set: { inst: "alto", mode: app ? "hilo" : "name", clef: "treble", level: 1, round: "sprint" }, best: {}, miss: {}, lv: {}, clr: {} }, mem))); if (app) window.AAM_APP = "ear"; window.__puts = [];
      window.AAM_ACCT = { v: 1, busy() {}, count() {}, dataGet: () => Promise.resolve(acct), dataPut: (n, o) => { window.__puts.push([n, JSON.parse(JSON.stringify(o))]); return Promise.resolve(); } };
      const d = document.createElement("div"); d.innerHTML = html; document.body.appendChild(d); d.querySelectorAll("script").forEach(s => { if (s.src) return; const n = document.createElement("script"); n.textContent = s.textContent; s.replaceWith(n); });
    }, [html, app, mem, acct === undefined ? null : acct]); await page.waitForTimeout(700); return page;
  };
  const C = k => '#aam-cards [data-c="' + k + '"]', vis = (p, k) => p.evaluate(k => { const e = document.querySelector('#aam-cards [data-c="' + k + '"]'); return !!e && !!e.offsetParent; }, k), text = p => p.evaluate(() => document.getElementById("aam-cards").innerText.replace(/\s+/g, " "));
  for (const [app, key, book] of [["", "aam-cards", "theory"], ["ear", "aam-ear", "ear"]]) for (const right of [true, false]) {
    const p = await run(app, { th: { alto: 6 }, now: { alto: 6 }, best: { x: 3 } });
    if (app) { expect(/Today's ear training question/.test(await text(p)) && !(await vis(p, "game")), "ear training waits for a tap, so an iPhone can play sound"); await p.tap(C("day-go")); await p.waitForTimeout(500); }
    expect(await vis(p, "game") && /Question of the day/.test(await text(p)) && (await p.$$(C("opts") + " .opt")).length >= 3, book + ": one question with its answers"); if (SHOTS && right) await p.screenshot({ path: path.join(SHOTS, "today-" + book + ".png") });
    const at = await p.evaluate(() => { const c = [...document.querySelectorAll("#aam-cards .opt")]; return c.length; });
    // find the right answer: the page marks it after any tap, so a wrong tap is a tap on another one; try until the wanted case comes up
    let done = null; for (let t = 0; t < 14 && done !== right; t++) { const q = t ? await run(app, { th: { alto: 6 }, now: { alto: 6 } }) : p; if (t && app) { await q.tap(C("day-go")); await q.waitForTimeout(400); } await q.tap("#aam-cards .opt:nth-child(" + (1 + t % 2) + ")"); await q.waitForTimeout(250); done = await q.evaluate(() => !document.querySelector("#aam-cards .opt.wrong")); if (done === right) { p.q = q; } else if (q !== p) await q.context().close(); }
    const q = p.q; if (!q) { expect(false, book + ": never got a " + (right ? "right" : "wrong") + " answer"); continue; }
    const m = await q.evaluate(k => [JSON.parse(localStorage.getItem(k)), window.__puts.slice(-1)[0]], key);
    expect(m[0].qd[day()] === (right ? 1 : 0) && m[1][0] === book && m[1][1].qd[day()] === (right ? 1 : 0), book + ": " + (right ? "right" : "not right") + " is kept for today, on the device and in the account"); expect(m[0].th.alto === 6 && m[0].now.alto === 6 && m[0].set.mode === (app ? "hilo" : "name") && m[0].set.level === 1, book + ": the level and the student's own settings stay as they were");
    await q.tap(C("skip")); await q.waitForTimeout(300); const t2 = await text(q); if (SHOTS) await q.screenshot({ path: path.join(SHOTS, "today-" + book + (right ? "-right" : "-wrong") + ".png") });
    expect((right ? /Right! That's today's question/ : /You'll meet this one again/).test(t2) && /Back to my account/.test(t2) && (app ? /Today's theory question/ : /Today's ear training question/).test(t2) && (app ? /Practice: / : /Today's mix: 10 cards/).test(t2), book + ": then the other question, " + (app ? "practice" : "Today's mix (test copy)") + ", or back (" + t2.slice(0, 150) + ")"); expect(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), book + ": fits the phone");
    await q.tap(C(app ? "day-more" : "day-mix")); await q.waitForTimeout(300); expect(await vis(q, "game") && !/Question of the day/.test(await text(q)) && /Today's mix/.test(await text(q)) === !app, book + (app ? ": Practice starts a normal round" : ": Today's mix starts (tools/check_mix.js has the rest)")); await q.context().close();
  }
  let p = await run("", { th: { alto: 6 }, qd: { [day()]: 1 } }); expect(/You've answered today's question/.test(await text(p)) && !(await vis(p, "game")), "it isn't asked twice in a day");
  p = await run("", { th: { alto: 6 } }, { set: { inst: "alto" }, best: {}, miss: {}, lv: {}, clr: {}, th: { alto: 6 }, qd: { [day()]: 0 } }); await p.waitForTimeout(400); expect(await p.evaluate(d => JSON.parse(localStorage.getItem("aam-cards")).qd[d], day()) === 0, "an answer given on another device comes along");
  p = await run("", { set: { inst: "alto", mode: "name", clef: "treble", level: 1, round: "sprint" }, th: {} }); await p.waitForTimeout(500); expect(/Find your theory level/.test(await text(p)), "no level yet: the level test comes first");
  p = await run("", { th: { alto: 6 }, qd: Object.fromEntries([...Array(90)].map((_, i) => [day(i + 1), 1])) }); await p.tap("#aam-cards .opt:nth-child(1)"); await p.waitForTimeout(250); expect(await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("aam-cards")).qd).length) === 70, "seventy days are kept");
  p = await run("", { th: { alto: 6 } }); await p.tap(C("quit")); await p.waitForTimeout(250); expect(await p.evaluate(() => !JSON.parse(localStorage.getItem("aam-cards")).qd || !Object.keys(JSON.parse(localStorage.getItem("aam-cards")).qd).length) && await p.isVisible(".fx-home .fh-go"), "Stop without answering keeps today's question for later");
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " question-of-the-day checks passed"); process.exit(bad ? 1 : 0);
})();
