/* A piano scan through the test player: each bar's two hands as text (the scan report's form). For looking at a reading, not a check.
   Usage: AAM_CODE=<master code> node tools/piano_dump.js page1.musicxml [page2.musicxml ...] */
const fs = require("fs");
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
(async () => {
  const xs = process.argv.slice(2).map(f => fs.readFileSync(f, "utf8"));
  const b = await chromium.launch(); const ctx = await b.newContext(); await wire(ctx); const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test");
  await page.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText, null, { timeout: 30000 });
  const r = await page.evaluate(xs => {
    try {
      const a = AAM_MINE.addText(xs.length > 1 ? xs : xs[0], "dump", { scan: true, inst: "piano", chrom: 0, title: "dump" }), M = AAM_MINE.srcOf(a.slug);
      const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug] || {};
      return { piano: !!M.piano, n: M.bars.length, bars: M.bars.map((b, i) => (i + 1) + " [" + b.no + "] " + (b.h ? AAM_MINE.pf.text(b) : ""))  , desc: t.sections && t.sections[0].desc, report: AAM_MINE.report(M, "dump", "dump"), slug: a.slug };
    } catch (e) { return { err: String(e && e.message || e) }; }
  }, xs);
  console.log(JSON.stringify(r, null, 1)); if (errs.length) console.log("page errors:", errs);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
