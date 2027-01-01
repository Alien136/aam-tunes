/* The little lesson after a wrong answer (27 Dec 2026): every card of every deck, level and instrument, with every wrong answer it can have.
   No empty or broken sentence, the right answer never called wrong, and the pop-up on a phone: it fits, it stops the sprint's clock, Got it goes on.
   Usage: AAM_CODE=<master code> node tools/check_why.js [--show] [--shots <dir>]   (the test copy) */
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const { chromium, devices } = pw, path = require("path"), { wire } = require("./wire.js"), A = process.argv, SHOW = A.includes("--show"), SH = A.includes("--shots") ? A[A.indexOf("--shots") + 1] : "";
let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); }, C = k => `#aam-cards [data-c="${k}"]`;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx); const p = await ctx.newPage(); p.on("pageerror", e => expect(false, "script error: " + e.message));
  for (const ear of [false, true]) {
    await p.goto("https://alexattardmusic.com/theory/?beta" + (ear ? "&ear" : "")); await p.waitForFunction(() => window.__aamWhy, null, { timeout: 30000 }); await p.waitForTimeout(300);
    const decks = ear ? "hilo degree tune hear meter eiv escale etri enext ecad esev jprog swing" : "signs name key fing staff beats bars fill hear ksig kacc ktrans krel ivl triad roman cad sym tones two5 scale blues";
    for (const d of decks.split(" ")) {
      const R = await p.evaluate(([d, ear]) => { const o = [], I = ear ? ["alto"] : { key: ["piano"], fing: ["alto", "flute"], ktrans: ["alto", "tenor", "clarinet"], kacc: ["alto", "flute", "piano"], name: ["alto", "piano"], signs: ["alto", "piano"], staff: ["alto", "flute", "piano"] }[d] || ["alto", "piano"]; I.forEach(i => [1, 2, 3, 4].forEach(l => window.__aamWhy(i, d, l).forEach(x => o.push([i, l].concat(x))))); return o; }, [d, ear]);
      const wrong = R.filter(x => !x[4] || !x[5] || !x[6] || /undefined|NaN|null|\[object|\s\s|\s[.,]|\.\.|: \.|  /.test(x[4] + "|" + x[5] + "|" + x[6]) || x[7] === "no"), long = R.filter(x => (x[5] || "").length > 260 || (x[6] || "").length > 170 || (x[4] || "").length > 46);
      expect(R.length > 0 && !wrong.length && !long.length, d + (ear ? " (ear)" : "") + ": " + R.length + " lessons, all whole" + (wrong.length ? ", broken: " + JSON.stringify(wrong[0]) : "") + (long.length ? ", too long: " + long.length + " " + JSON.stringify(long[0]) : ""));
      if (SHOW) { const seen = {}; R.filter(x => { const k = x[0] + x[1]; return seen[k] = (seen[k] || 0) + 1, seen[k] === 3 || seen[k] === 20; }).slice(0, 12).forEach(x => console.log("     ", x[0], "L" + x[1], "[" + x[3] + "]", x[4], "|", x[5], "|", x[6])); }
    }
  }
  // the pop-up itself
  for (const [w, h] of [[390, 760], [320, 568], [1180, 820]]) for (const [deck, lv, topic, ear] of [["name", 3, "notes"], ["ivl", 3, "classical"], ["scale", 3, "jazz"], ["eiv", 2, "e-scales", 1]]) {
    await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => localStorage.clear()); await p.goto("https://alexattardmusic.com/theory/?beta" + (ear ? "&ear" : "")); await p.waitForFunction(() => window.__aamWhy, null, { timeout: 30000 });
    await p.click('#aam-cards [data-c="first-inst"] [data-id="alto"]'); await p.click(`#aam-cards [data-topic="${topic}"]`); await p.click(`#aam-cards [data-deck="${deck}"] .lv`); await p.click(`#aam-cards [data-deck="${deck}"] [data-level="${lv}"]`); await p.click(`#aam-cards [data-deck="${deck}"] .deck-go`); await p.waitForTimeout(300);
    let got = null; for (let t = 0; t < 14 && !got; t++) { await p.evaluate(() => { const o = document.querySelectorAll("#aam-cards .opt"); o[o.length - 1].click(); }); await p.waitForTimeout(700); got = await p.evaluate(() => { const d = document.querySelector("dialog.why"); if (!d) return null; const r = d.getBoundingClientRect(), k = document.querySelector('[data-c="why-ok"]').getBoundingClientRect(); return { how: ((d.querySelector(".w-how") || {}).textContent || "").length, rec: !!d.querySelector(".fd"), t: d.innerText.replace(/\s+/g, " "), top: r.top, bottom: r.bottom, l: r.left, r: r.right, over: d.scrollHeight - d.clientHeight, ok: k.bottom, sw: d.scrollWidth - d.clientWidth, clock: document.querySelector('[data-c="clock"]').textContent, hear: d.querySelectorAll(".hearit").length }; }); }
    expect(got && got.top >= 0 && got.bottom <= h && got.l >= 0 && got.r <= w && got.sw <= 0 && got.ok <= h && got.over <= 1 && got.how > 20 && got.rec && (!ear || got.hear === 2), w + "x" + h + " " + deck + ": the lesson opens and fits (" + JSON.stringify(got) + ")"); if (!got) continue;
    if (SH) await p.screenshot({ path: path.join(SH, "why-" + deck + "-" + w + ".png") });
    if (deck === "name") { await p.waitForTimeout(2300); const c2 = await p.textContent(C("clock")); expect(c2 === got.clock, "the sprint's clock waits (" + got.clock + ", " + c2 + ")"); }
    if (ear) { await p.click('[data-c="why-yours"]'); await p.click('[data-c="why-right"]'); }
    const was = await p.evaluate(() => document.querySelectorAll("#aam-cards .opt.right").length); await p.click('[data-c="why-ok"]'); await p.waitForTimeout(400); expect(was === 1 && await p.evaluate(() => !document.querySelector("dialog.why") && !document.querySelector("#aam-cards .opt.right") && document.querySelectorAll("#aam-cards .opt").length > 1), "Got it goes to the next card");
  }
  // never in the level test
  await p.setViewportSize({ width: 390, height: 760 }); await p.evaluate(() => localStorage.clear()); await p.goto("https://alexattardmusic.com/theory/?beta"); await p.waitForFunction(() => window.__aamWhy); await p.click('#aam-cards [data-c="first-inst"] [data-id="alto"]'); await p.click(C("test")); let seen = false; for (let t = 0; t < 6; t++) { await p.evaluate(() => { const o = document.querySelectorAll("#aam-cards .opt"); if (o[0]) o[0].click(); }); await p.waitForTimeout(950); seen = seen || await p.evaluate(() => !!document.querySelector("dialog.why")); } expect(!seen, "no lesson during the level test");
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " lesson checks passed"); process.exit(bad ? 1 : 0);
})();
