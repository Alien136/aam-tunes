/* The player half of tools/scan_gate.py: one browser, one page, every scanned reading put through the test player as a student's scan.
   Usage (scan_gate.py runs it): AAM_CODE=<master code> node tools/scan_gate_player.js <jobs.json> <out.json>
   jobs.json: [{ "id": "...", "xml": "<MusicXML with the AI's <aam-marks>/<aam-flags> already inside>" }]
   out.json:  [{ "id", "err"?, "slug", "bars": [the reading bar by bar, as the player keeps it], "seq": [0-based bars in the order played], "report": "..." }]
   Nothing is fetched from the internet: wire.js answers every request from this repository. */
const fs = require("fs");
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), out = [];
  const b = await chromium.launch(); const ctx = await b.newContext(); await wire(ctx); const page = await ctx.newPage();
  const errs = []; page.on("pageerror", e => errs.push(e.message));
  await page.goto("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test");
  await page.waitForFunction(() => window.AAM_MINE && AAM_MINE.addText, null, { timeout: 30000 });
  for (const j of jobs) {
    errs.length = 0;
    const r = await page.evaluate(x => {
      try {
        const a = AAM_MINE.addText(x, "gate", { scan: true, inst: "concert", chrom: 0, title: "gate" }), M = AAM_MINE.srcOf(a.slug);
        const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug] || {};
        const keep = ["ch", "rs", "re", "v", "sg", "cd", "end", "dbl", "sec", "read", "fx", "fl", "aiFill", "twin", "bpb", "sig"];
        const bars = M.bars.map(b => { const o = { it: (b.it || []).map(q => ({ midi: q.midi, rest: !!q.rest, step: q.step, alt: q.alt || 0, oct: q.oct, ty: q.ty, dots: q.dots || 0, d: q.d, trip: !!q.trip, tie: q.tie || q.tied || null })) };
          keep.forEach(k => { if (b[k] !== undefined && b[k] !== null && b[k] !== false && b[k] !== "") o[k] = b[k]; }); return o; });
        let report = ""; try { report = AAM_MINE.report(M, "gate", "gate"); } catch (e) { report = "report failed: " + e.message; }
        const res = { slug: a.slug, bars, seq: t.seq || null, report, ai: M.ai || null, chk: M.chk || null };
        AAM_MINE.remove(a.slug);
        return res;
      } catch (e) { return { err: String(e && e.message || e) }; }
    }, j.xml);
    r.id = j.id; if (errs.length) r.pageErrors = errs.slice();
    out.push(r);
  }
  await b.close();
  fs.writeFileSync(process.argv[3], JSON.stringify(out));
})().catch(e => { console.error(e); process.exit(1); });
