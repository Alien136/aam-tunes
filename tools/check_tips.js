/* The waiting screen's pictures and tips (player/tips.js, 28 Dec 2026): every one fits a phone, a phone on its side and a computer, the "keep this page open" lines stay readable, and the plain screen stays when the file
   can't be fetched.   Usage: AAM_CODE=<any> node tools/check_tips.js [--shots dir] [--live] */
const fs = require("fs"), path = require("path"), { launch, open, ROOT } = require("./lab/open.js"), LIVE = process.argv.includes("--live"), SH = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : "";
let n = 0, bad = 0; const expect = (ok, t) => { n++; if (!ok) bad++; console.log((ok ? "ok   " : "FAIL ") + t); };
(async () => {
  const b = await launch(), photo = fs.readFileSync(path.join(ROOT, "tools/tests/scanpages/page_b_bb_segno.png"));
  for (const [w, h] of [[390, 780], [360, 640], [844, 390], [1440, 820]]) {
    const p = await open(b, "player", { live: LIVE, w, h, wait: 3500, query: "t=demo-blues-riff&c=" + encodeURIComponent(process.env.AAM_CODE || "x"), service: async u => u === "/lines" ? { body: { ok: true, lines: [] } } : new Promise(() => {}) }), at = w + "x" + h + ": ";
    await p.evaluate(c => { const e = document.querySelector('#aam-play [data-r="scan-code"]'); if (e) { e.value = c; e.dispatchEvent(new Event("input", { bubbles: true })); } }, process.env.AAM_CODE || "x");
    await p.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-read"]').click());
    await p.waitForFunction(() => { const e = document.querySelector("#aam-play .scan-wait"); return e && !e.hidden && e.classList.contains("tips"); }, null, { timeout: 12000 }).catch(() => {});
    const total = await p.evaluate(() => (window.AAM_TIPS || []).length); expect(total >= 12, at + "the tips are here (" + total + ")"); const seen = [];
    for (let i = 0; i < total; i++) {
      await p.waitForTimeout(650); const r = await p.evaluate(() => { const W = document.querySelector("#aam-play .scan-wait"), s = W.querySelector("svg").getBoundingClientRect(), box = q => W.querySelector(q).getBoundingClientRect(), L = [".sw-tip", ".sw-bar", "b", "em", "span"].map(box); return { t: W.querySelector(".sw-tip").textContent, art: Math.min(s.width, s.height), fits: L.every((r, i) => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && (!i || r.top >= L[i - 1].bottom - 1)), under: innerWidth > innerHeight && innerHeight < 460 || s.bottom <= L[0].top + 2, keep: W.querySelector("em").textContent, scroll: W.scrollHeight - W.clientHeight, b: W.querySelector("b").textContent }; });
      seen.push(r.t); if (!(r.fits && r.under && r.art >= 170 && /Keep this page open/.test(r.keep) && r.scroll <= 1 && /^Reading/.test(r.b))) expect(false, at + "tip " + (i + 1) + " " + JSON.stringify(r)); if (SH && (w !== 360)) await p.screenshot({ path: `${SH}/tip-${w}-${i + 1}.jpg`, type: "jpeg", quality: 88 });
      await p.evaluate(() => document.querySelector("#aam-play .sw-art").click());
    }
    expect(new Set(seen).size === total, at + "a tap shows the next one, all " + total + " fit with the lines about keeping the page open"); const k = await p.evaluate(() => parseFloat(document.querySelector("#aam-play .sw-bar u").style.width)); expect(k > 2 && k < 60, at + "the bar moves (" + k + "%)"); expect(!p.errors.length, at + "no script errors " + (p.errors[0] || "")); await p.context().close();
  }
  {   // 30 Dec 2026: pictures from the first moment, while the page is still being looked at; and a file that doesn't come at the first try is asked for again
    const go = async miss => { let asked = 0; const p = await open(b, "player", { live: LIVE, w: 390, h: 780, wait: 3500, query: "t=demo-blues-riff&c=" + encodeURIComponent(process.env.AAM_CODE || "x"), service: () => new Promise(() => {}) }); await p.route(/tips\.js/, r => ++asked <= miss ? r.abort() : r.fallback());
      await p.evaluate(c => { const e = document.querySelector('#aam-play [data-r="scan-code"]'); if (e) { e.value = c; e.dispatchEvent(new Event("input", { bubbles: true })); } }, process.env.AAM_CODE || "x"); await p.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await p.waitForTimeout(700); await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-read"]').click()); await p.waitForTimeout(miss ? 9000 : 1500);
      const s = await p.evaluate(() => { const W = document.querySelector("#aam-play .scan-wait"); return { b: W.querySelector("b").textContent, pic: W.classList.contains("tips") && !!W.querySelector("svg") }; }); await p.context().close(); return s; };
    let s = await go(0); expect(s.pic && /^Looking/.test(s.b), "a picture from the first moment, while the page is looked at (" + JSON.stringify(s) + ")"); s = await go(2); expect(s.pic, "the picture file missed twice: asked for again, and it comes (" + JSON.stringify(s) + ")");
  }
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " tip checks passed"); process.exit(bad ? 1 : 0);
})();
