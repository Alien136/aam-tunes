/* Loads scanned MusicXML files (paths as arguments) into the test player as a scan, and prints per file the bars and play order as JSON.
   Usage: AAM_CODE=<code> node tools/tests/scanpages/player_read.js a.musicxml b.musicxml ... [--file player/aam-player.html] */
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright"); const { wire, CODE } = require("../../wire.js");
const files = process.argv.slice(2).filter((a, i, A) => a.endsWith(".musicxml") && A[i - 1] !== "--file");
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); await wire(ctx); const page = await ctx.newPage();
  await page.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test"); await page.waitForTimeout(2500);
  const out = {};
  for (const f of files) {
    const x = fs.readFileSync(f, "utf8");
    out[path.basename(f)] = await page.evaluate(x => {
      try {
        const a = AAM_MINE.addText(x, "scanpage", { scan: true, inst: "concert", chrom: 0, title: "scanpage" }); const M = AAM_MINE.srcOf(a.slug);
        const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug];
        return { seq: t.seq || null, desc: (t.sections && t.sections[0].desc) || "", bars: M.bars.map(b => ({ it: (b.it || []).map(q => q.rest ? "r" : q.midi), d: (b.it || []).map(q => q.d), ch: b.ch || "", dbl: !!b.dbl, cd: !!b.cd, sg: !!b.sg, end: b.end || "", rs: !!b.rs, re: !!b.re, v: b.v || 0, sec: b.sec || "", fill: b.aiFill || 0 })) };
      } catch (e) { return { error: String(e && e.message || e) }; }
    }, x);
  }
  console.log(JSON.stringify(out)); await b.close();
})();
