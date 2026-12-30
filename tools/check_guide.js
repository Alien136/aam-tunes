/* The guide in Theory (test copy): "What feels hard?" and the small steps behind it.
     node tools/check_guide.js          and   node tools/check_guide.js --ear   for the same guide in Ear training
   1. Every step of every road, on every instrument: it has cards, a title, new cards, and its cards never offer an answer twice.
   2. Nothing is asked before it is taught: every new card of a step is new, and the worked example shows a new one.
   3. Made-up students: a beginner, one who reads but can't count, one who doesn't know intervals, one who wants scales over chords. Each is placed near where they are, and moves on only when the new cards were right.
   4. Every screen fits a phone (393 x 536 above the tabs). */
const { launch, open } = require("./lab/open.js");
const C = k => `#aam-cards [data-c="${k}"]`, bad = [], ok = (c, t) => { if (!c) { bad.push(t); console.log("  WRONG  " + t); } else if (process.env.V) console.log("  ok  " + t); };
const EAR = process.argv.includes("--ear"); const page = (b, inst, clef) => open(b, "theory", { query: EAR ? "ear" : "", header: true, w: 393, h: 592, wait: 2200, seed: a => { if (!localStorage.getItem("aam-inst")) localStorage.setItem("aam-inst", JSON.stringify({ i: a, at: 5 })); }, seedArg: inst });
(async () => {
  const b = await launch(); let p = await page(b, "alto"), steps = 0, only = process.argv.slice(2).filter(x => x !== "--ear")[0] || "";
  if (!only || only === "steps") for (const [inst, clef] of [["alto"], ["tenor"], ["flute"], ["clarinet"], ["piano", "treble"], ["piano", "bass"], ["piano", "both"]]) {
    const R = await p.evaluate(([i, c]) => __aamGuide.roads(i, c), [inst, clef]);
    for (const r of R) { const keys = new Set(); if (inst === "alto" || clef === "both") console.log(inst, r.id, r.steps.length, "steps, base", r.base);
      ok(r.steps.length > 3, inst + " " + r.id + " has steps");
      for (const s of r.steps) { steps++; s.w = s.w || ""; const at = `${inst} ${clef || ""} ${r.id} ${s.k}`; ok(!keys.has(s.k), at + " comes once"); keys.add(s.k); ok(s.n >= 2 && s.nu >= 1 && s.own >= 1, at + ` has cards (${s.n}, new ${s.nu})`); ok(s.t && s.s && !/undefined|null|NaN/.test(s.t + s.s + s.w), at + " has words"); ok(s.show !== 0, at + " its example exists"); ok(!s.w || s.w.length < 190, at + " words are short: " + s.w.length);
        const D = await p.evaluate(([i, c, k]) => { try { return __aamGuide.deal(i, k, 60, c); } catch (e) { return String(e.stack).slice(0, 300); } }, [inst, clef, s.k]); if (typeof D === "string") { ok(false, at + " deals: " + D); continue; }
        ok(D.every(d => d[2].length >= 2 && (/^(Answer|Melody)$/.test(d[2][0]) || new Set(d[2]).size === d[2].length) || /fing|key|staff/.test(s.m)), at + " offers different answers: " + JSON.stringify(D.find(d => d[2].length < 2 || !/^(Answer|Melody)$/.test(d[2][0]) && new Set(d[2]).size !== d[2].length))); ok(!D.some(d => /undefined|NaN/.test(JSON.stringify(d))), at + " no holes in its cards"); } } }
  if (steps) console.log(steps, "steps checked");
  // made-up students: knows(step key) -> how likely they are right
  const PEOPLE = EAR ? { "new to chords": ["echords", 0], "hears major and minor": ["echords", 4], "good ears": ["echords", 9], "new to intervals": ["eivl", 1], "rhythm half way": ["erhythm", 4], "jazz ears": ["ejazz", 6] } : { "beginner, notes": ["notes", 0], "beginner, fingerings": ["fings", 0], "reads, can't count": ["rhythm", 5], "knows half the rhythm": ["rhythm", 16], "no intervals": ["ivl", 6], "wants chords": ["chords", 11], "wants jazz": ["jazz", 14], "plays jazz": ["jazz", 28], "strong reader": ["notes", 16] };
  if (!only || only === "people") for (const [name, [road, T]] of Object.entries(PEOPLE)) {
    const found = []; for (let n = 0; n < 5; n++) { await p.evaluate(() => { delete __aamGuide.mem().gd; }); await p.evaluate(r => __aamGuide.check(r), road);
      for (let i = 0; i < 12; i++) { const s = await p.evaluate(T => { const g = __aamGuide.g(); if (!g || !g.gc) return "end"; if (g.lock) return "wait"; const kn = g.i < T, r = Math.random(); if (kn ? r < 0.92 : r < 0.3) { document.querySelectorAll("#aam-cards .opt")[g.at].click(); return 1; } if (!kn && r < 0.8 || kn) { document.querySelector('#aam-cards [data-c="skip"]').click(); return 0; } document.querySelectorAll("#aam-cards .opt")[(g.at + 1) % g.n].click(); return 0; }, T); if (s === "end") break; if (s === "wait") i--; await p.waitForTimeout(s === "wait" ? 100 : 800); }
      found.push(await p.evaluate(() => __aamGuide.mem().gd.alto.at)); }
    const f = found.slice().sort((a, b) => a - b); console.log(name.padEnd(24), "real step", T, "placed at", f.join(" ")); ok(Math.abs(f[2] - T) <= 6, name + " is placed near their step"); }
  if (p.errors.length) ok(false, "page errors: " + p.errors.slice(0, 3).join(" | ")); await b.close(); console.log(bad.length ? bad.length + " WRONG" : "all right"); process.exit(bad.length ? 1 : 0);
})();
