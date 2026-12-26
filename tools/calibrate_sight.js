/* Sight-reading: work out each level's difficulty band from the lines the engine writes, and write it into the page.
     node tools/calibrate_sight.js [--file sight/sight.html] [--lines 200] [--dry]
   For every level: write N lines (no band yet), score each at the level's usual tempo, take the middle value, fit a curve that
   rises with the level (at least 1.5% a level), and keep a band of 15% either side. The click is then set per line so it lands in its band.
   The weights are first guesses (the guide, 20 Dec 2026); refit them once real takes are logged. */
const fs = require("fs"), path = require("path");
const PW = ["playwright", "/opt/npm-tools/node_modules/playwright"].map(p => { try { return require(p); } catch (e) { return null; } }).find(Boolean);
const ROOT = path.resolve(__dirname, ".."), arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const FILE = path.resolve(ROOT, arg("--file", "sight/sight.html")), LINES = +arg("--lines", "200"), DRY = process.argv.includes("--dry");

(async () => {
  const b = await PW.chromium.launch(), p = await b.newPage();
  await p.goto("file://" + FILE + "?beta"); await p.waitForFunction(() => document.getElementById("aam-sight") && document.getElementById("aam-sight").__sight);
  const mids = await p.evaluate(([N]) => {
    const S = document.getElementById("aam-sight").__sight, out = {};
    Object.keys(S.bands).forEach(k => delete S.bands[k]);    // score the engine's own lines, not ones already picked to fit a band
    Object.keys(S.levels).forEach(set => {
      const inst = set === "sax" ? "alto" : set;                 // an instrument that reads this set of levels (flute, clarinet)
      out[set] = S.levels[set].map((lv, li) => {
        const v = [];
        for (let k = 1; k <= N; k++) { const L = S.make(inst, li, 8, 7000 + k), rg = S.tempoRange(li, L.M, set), t = Math.round((rg[0] + 0.6 * (rg[1] - rg[0])) / 2) * 2; /* the level's usual tempo: 60% of the way up its range */ v.push(S.difficulty(L, t, t).value); }
        v.sort((a, c) => a - c); return v[Math.floor(v.length / 2)];
      });
    });
    return out;
  }, [LINES]);
  await b.close();
  const bands = {};
  Object.keys(mids).forEach(set => {
    // a rising fit (pool adjacent levels that go the wrong way), then at least 1.5% and at most 10% more each level (80 levels: a new rhythm ramps in over a few levels)
    const blocks = []; mids[set].forEach(m => { blocks.push({ v: m, n: 1 }); while (blocks.length > 1 && blocks[blocks.length - 2].v > blocks[blocks.length - 1].v) { const z = blocks.pop(), y = blocks.pop(); blocks.push({ v: (y.v * y.n + z.v * z.n) / (y.n + z.n), n: y.n + z.n }); } });
    const fit = []; blocks.forEach(bk => { for (let k = 0; k < bk.n; k++) fit.push(bk.v); });
    let prev = 0;
    bands[set] = fit.map(m => { const c = prev ? Math.min(Math.max(m, prev * 1.015), prev * 1.1) : m;   /* no cliffs: at most 10% harder than the level before */ prev = c; return [Math.round(c * 0.85 * 10) / 10, Math.round(c * 1.15 * 10) / 10]; });
  });
  Object.keys(bands).forEach(set => console.log(set + ": " + bands[set].map((x, i) => "L" + (i + 1) + " " + x[0] + "-" + x[1] + " (mid " + mids[set][i] + ")").join(", ")));
  if (DRY) return;
  const src = fs.readFileSync(FILE, "utf8"), A = "/* BANDS: written by tools/calibrate_sight.js */", Z = "/* END BANDS */";
  const i = src.indexOf(A), j = src.indexOf(Z); if (i < 0 || j < 0) throw new Error("band markers not found in " + FILE);
  fs.writeFileSync(FILE, src.slice(0, i + A.length) + "\n  var BANDS = " + JSON.stringify(bands) + ";\n  " + src.slice(j));
  console.log("bands written to " + path.relative(ROOT, FILE));
})();
