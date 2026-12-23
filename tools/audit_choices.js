// How good are the wrong answers on the theory and ear cards? (24 Dec 2026, Alex: "most of the multiple choice options are very close to each other")
// Deals many cards of every deck, instrument and level and measures, for each:
//   guess   how often a student who never looks at the question is right by always picking one place in the row (chance = 1 / answers)
//   mid     the same for notes in pitch order: always the 2nd or 3rd of four. The wrong answers used to be the nearest notes on both sides, so the answer sat in the middle
//   twin    cards that offer two names for one sound (C sharp and D flat)
//   sets    how many different rows of answers one question can come with
//   asked   how many of the deck's questions ever come up (the ear intervals asked the same one every time from 22 to 24 December: a letter in the weight)
//   lone    how often the answer is the only one of its kind in the row (the only sharp, the only minor chord): a giveaway
// Usage: node tools/audit_choices.js [--file <cards.html>] [--ear] [--json out.json] [--gate]      --gate fails when a limit below is passed
const { chromium, devices } = require("playwright"), fs = require("fs"), path = require("path"), { wire } = require("./wire.js"), ROOT = path.resolve(__dirname, "..");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, FILE = arg("--file") || path.join(ROOT, "theory", "cards.html"), EAR = process.argv.includes("--ear"), GATE = process.argv.includes("--gate");
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx);
  await ctx.route("**/theory/cards.html", r => { const t = fs.readFileSync(FILE, "utf8"), k = "  home();\n})();\n</script>"; if (!t.includes(k)) throw new Error("hook"); r.fulfill({ body: t.replace(k, "  home(); window.__T = { DECK, S, LEVELS, MODES_FOR, makeCard, makeTheory, pool, nameOf, letter };\n})();\n</script>"), contentType: "text/plain", headers: { "access-control-allow-origin": "*" } }); });
  const p = await ctx.newPage(); p.on("pageerror", e => console.log("ERR", e.message)); await p.goto("https://alexattardmusic.com/theory/?beta" + (EAR ? "&ear" : "")); await p.waitForFunction(() => window.__T);
  const out = await p.evaluate((EAR) => {
    const X = window.__T, rows = [], PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = t => { const m = /^([A-G])([♯♭]?)/.exec(t || ""); return m ? (PC[m[1]] + (m[2] === "♯" ? 1 : m[2] === "♭" ? 11 : 0)) % 12 : null; };
    const kind = t => { t = String(t || "").replace(/^[A-G][♯♭]?/, "~"); return t[0] === "~" ? t : null; }, acc = t => { const m = /^[A-G]([♯♭]?)$/.exec(t || ""); return m ? m[1] || "n" : null; };
    const run = (name, inst, l, deal, notes, size) => {
      const N = 1200, at = {}, sets = {}, r = { deck: name, inst, l, cards: 0, twin: 0, lone: 0, loneOf: 0, near: 0 }; let n = 0, mid = 0, dist = 0, dn = 0;
      for (let i = 0; i < N; i++) {
        const c = deal(); if (!c) continue; n = c.opts.length; r.cards++; at[c.at] = (at[c.at] || 0) + 1;
        const tx = c.opts.map(o => notes ? (o.aria || "").replace(" sharp", "♯").replace(" flat", "♭") || X.nameOf({ m: +o.k.split(":")[1], a: +o.k.split(":")[2] }) : o.t), k = c.opts.map(o => o.k);
        (sets[c.id] = sets[c.id] || {})[k.slice().sort().join("|")] = 1;
        if (tx.every(t => /^[A-G][♯♭]?$/.test(t || ""))) { const q = tx.map(pc); if (new Set(q).size < q.length) r.twin++; }
        const ks = tx.map(kind); if (ks.every(x => x != null) && new Set(ks).size > 1) { r.loneOf++; if (ks.filter(x => x === ks[c.at]).length === 1 && n > 2 && new Set(ks.filter((x, j) => j !== c.at)).size === 1) r.lone++; }
        if (notes) { const m = c.opts.map(o => +o.k.split(":")[1]), a = m[c.at], s = m.slice().sort((x, y) => x - y), i1 = s.indexOf(a); if (n > 2 && i1 > 0 && s.lastIndexOf(a) < n - 1) mid++; m.forEach((x, j) => { if (j !== c.at) { dist += Math.abs(x - a); dn++; } }); if (m.every(x => Math.abs(x - a) <= 2)) r.near++; }
      }
      const best = Math.max(...Object.values(at)); r.n = n; r.guess = Math.round(100 * best / r.cards); r.place = +Object.keys(at).find(k => at[k] === best) + 1; r.chance = Math.round(100 / n);
      const sc = Object.values(sets).map(o => Object.keys(o).length); r.sets = +(sc.reduce((a, b) => a + b, 0) / sc.length).toFixed(1); r.asked = sc.length; r.pool = size;
      if (notes) { r.mid = Math.round(100 * mid / r.cards); r.dist = +(dist / dn).toFixed(1); r.near = Math.round(100 * r.near / r.cards); } r.twin = Math.round(100 * r.twin / r.cards); r.lone = Math.round(100 * r.lone / r.cards); rows.push(r);
    };
    for (const inst of ["piano", "alto", "flute"]) {
      X.S.inst = inst; X.S.clef = "treble";
      if (!EAR) for (const m of X.MODES_FOR[inst].filter(m => !X.DECK[m])) for (const l of [1, 2, 3, 4]) { X.S.mode = m; X.S.level = l; const P = X.pool(); run(m, inst, l, () => X.makeCard(P, ""), true, P.length); }
      for (const d of Object.keys(X.DECK)) { const D = X.DECK[d]; if (D.insts && !D.insts.includes(inst)) continue; for (const l of [1, 2, 3, 4]) { X.S.mode = d; X.S.level = l; const P = D.pool(l); run(d, inst, l, () => X.makeTheory(P, ""), false, P.length); } }
    }
    return rows;
  }, EAR);
  if (arg("--json")) fs.writeFileSync(arg("--json"), JSON.stringify(out, null, 1));
  const bad = [], pad = (s, n) => String(s).padEnd(n);
  console.log(pad("deck", 9) + pad("inst", 7) + "lv n  guess (place, chance)  mid  half-steps  all-within-2  twin  lone  sets");
  for (const r of out) { if (!GATE || r.guess > r.chance + 14) console.log(pad(r.deck, 9) + pad(r.inst, 7) + r.l + "  " + r.n + "  " + pad(r.guess + "% (" + r.place + ", " + r.chance + "%)", 21) + pad(r.mid == null ? "-" : r.mid + "%", 5) + pad(r.dist == null ? "-" : r.dist, 12) + pad(r.dist == null ? "-" : r.near + "%", 14) + pad(r.twin + "%", 6) + pad(r.lone + "%", 6) + r.sets); }
  if (GATE) { for (const r of out) { const w = r.deck + " " + r.inst + " " + r.l; if (r.asked < Math.min(r.pool, 60) * 0.75) bad.push(w + ": only " + r.asked + " of " + r.pool + " questions ever come up"); if (r.mid != null && r.n === 4 && r.mid > 62) bad.push(w + ": the answer is in the middle on " + r.mid + "% of cards"); if (r.dist != null && r.n > 2 && r.near > 12) bad.push(w + ": " + r.near + "% of cards have every answer within a whole step"); if (r.twin > 15 && r.deck === "name") bad.push(w + ": two names for one sound on " + r.twin + "%"); if ((r.n > 2 && r.guess > r.chance + 25 || r.guess > 85)) bad.push(w + ": place " + r.place + " is right " + r.guess + "% of the time"); if (r.sets < 3 && r.n > 2 && r.dist != null) bad.push(w + ": only " + r.sets + " different rows of answers for a question"); }
    console.log(bad.length ? "NOT OK\n" + bad.join("\n") : "Choices OK: " + out.length + " decks and levels"); }
  await b.close(); process.exit(GATE && bad.length ? 1 : 0);
})();
