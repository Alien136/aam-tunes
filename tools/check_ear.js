/* Ear training: every deck, level and instrument. Listens to the notes each card would play and works out the answer on its own,
   then compares it with the card's answer; also checks each wrong answer really sounds different, and the number of answers.
   Usage: AAM_CODE=<master code> node tools/check_ear.js   (the test copy, theory/cards.html with ?ear) */
let pw; try { pw = require("playwright"); } catch (e) { pw = require("/opt/npm-tools/node_modules/playwright"); }
const { chromium, devices } = pw, fs = require("fs"), path = require("path"), { wire, ROOT } = require("./wire.js");
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx);
  await ctx.route("**/theory/cards.html", r => { const t = fs.readFileSync(path.join(ROOT, "theory", "cards.html"), "utf8"), k = "  home();\n})();\n</script>"; if (!t.includes(k)) throw new Error("hook"); r.fulfill({ body: t.replace(k, "  home(); window.__T = { DECK: DECK, S: S, LEVELS: LEVELS, makeTheory: makeTheory, LADDER: LADDER, skills: skills, INSTS: INSTS, need: need, SOUNDS: SOUNDS };\n})();\n</script>"), contentType: "text/plain", headers: { "access-control-allow-origin": "*" } }); });
  const p = await ctx.newPage(); let errs = 0; p.on("pageerror", e => { errs++; console.log("SCRIPT ERROR", e.message); });
  await p.goto("https://alexattardmusic.com/theory/?beta&ear"); await p.waitForFunction(() => window.__T);
  const out = await p.evaluate(() => {
    const X = window.__T, bad = [], n = {}, pcs = a => [...new Set(a.map(m => ((m % 12) + 12) % 12))].sort((x, y) => x - y).join();
    const fail = (...a) => { if (bad.length < 400) bad.push(a.join(" | ")); }, line = ev => ev.filter(e => !e.c && e.m.length === 1).map(e => e.m[0]);
    const rel = a => a.map(m => m - a[0]), top = ev => ev.filter(e => !e.c).slice(-1)[0], SEMI = { "Minor 2nd": 1, "Major 2nd": 2, "Minor 3rd": 3, "Major 3rd": 4, "Perfect 4th": 5, Tritone: 6, "Perfect 5th": 7, "Minor 6th": 8, "Major 6th": 9, "Minor 7th": 10, "Major 7th": 11, Octave: 12 };
    const CH = { Major: "0,4,7", Minor: "0,3,7", Diminished: "0,3,6", Augmented: "0,4,8", "Major 7": "0,4,7,11", "Dominant 7": "0,4,7,10", "Minor 7": "0,3,7,10", "Half-diminished": "0,3,6,10", "Diminished 7": "0,3,6,9", "Minor, major 7": "0,3,7,11" };
    const SC = { Major: "0,2,4,5,7,9,11,12", Minor: "0,2,3,5,7,8,10,12", Blues: "0,3,5,6,7,10,12", "Major pentatonic": "0,2,4,7,9,12", "Harmonic minor": "0,2,3,5,7,8,11,12", Dorian: "0,2,3,5,7,9,10,12", Mixolydian: "0,2,4,5,7,9,10,12", Lydian: "0,2,4,6,7,9,11,12" };
    const bass = ev => ev.filter(e => !e.c).map(e => Math.min(...e.m)), step = b => b.map(m => (((m - b[0]) % 12) + 12) % 12).join();
    const minorOn = e => { const r = Math.min(...e.m); return e.m.some(m => (m - r) % 12 === 3); };
    const hear = { // the answer worked out from the sound alone
      hilo: ev => { const m = line(ev), d = m.slice(1).map((x, i) => x - m[i]); return d.length < 2 ? (d[0] > 0 ? "Higher" : d[0] < 0 ? "Lower" : "The same") : (d[0] > 0 ? "Up" : "Down") + ", " + (d[1] > 0 ? "up" : "down"); },
      degree: ev => { const home = Math.min(...ev[0].m), x = top(ev).m[0]; return String([0, 2, 4, 5, 7, 9, 11].indexOf((((x - home) % 12) + 12) % 12) + 1); },
      eiv: ev => { const a = ev.flatMap(e => e.m), d = Math.abs(a[1] - a[0]); return Object.keys(SEMI).find(k => SEMI[k] === d); },
      escale: ev => Object.keys(SC).find(k => SC[k] === rel(line(ev)).join()),
      etri: (ev, l) => { const c = top(ev).m; return Object.keys(CH).slice(0, 4).find(k => c.some(r => pcs(c.map(m => m - r)) === CH[k])); },
      esev: ev => { const c = top(ev).m, r = Math.min(...c); return Object.keys(CH).slice(4).find(k => pcs(c.map(m => m - r)) === CH[k]); },
      enext: ev => { const b = bass(ev), d = (((b[2] - b[0]) % 12) + 12) % 12; return { 7: "V", 5: "IV", 9: "vi", 2: "ii", 4: "iii" }[d]; },
      ecad: ev => { const e = ev.slice(-2), b = bass(ev), z = b.map(m => (((m - b[0]) % 12) + 12) % 12), a = z[z.length - 2], f = z[z.length - 1]; return f === 7 ? "Half" : a === 7 && f === 0 ? "Authentic" : a === 5 && f === 0 ? "Plagal" : a === 7 && (f === 9 || f === 8) ? "Deceptive" : "?"; },
      jprog: ev => { const s = step(bass(ev)); return s === "0,5,10" ? (minorOn(ev[2]) ? "Minor 2-5-1" : "2-5-1") : s === "0,9,2,7" ? "1-6-2-5" : s === "0,10,5" ? "Blues ending, 5-4-1" : s === "0,11,10" ? "2-5-1 with a tritone sub" : "?" + s; },
      swing: ev => { const m = ev.filter(e => !e.c), r = (m[1].t - m[0].t) / (m[2].t - m[0].t); return r > 0.55 ? "Swung" : "Straight"; },
      meter: ev => { const low = ev.filter(e => e.m.length === 1 && e.v > 1).map(e => e.t), dt = ev[1].t - ev[0].t, k = Math.round((low[1] - low[0]) / dt); return { 3: "3/4", 4: "4/4", 5: "5/4", 6: "6/8", 7: "7/8" }[k]; }
    };
    const sig = ev => JSON.stringify(ev.map(e => [Math.round(e.t * 100), e.m || 0]));
    for (const [inst] of X.INSTS) for (const d of Object.keys(X.DECK)) for (const l of [1, 2, 3, 4]) for (const many of [0, 4]) {
      X.S.inst = inst; X.S.mode = d; X.S.level = l; X.S.clef = inst === "piano" ? "both" : "treble"; const P = X.DECK[d].pool(l); if (new Set(P.map(c => c.id)).size !== P.length) fail("two cards with one id", d, l);
      if (!X.DECK[d].lv[l] || !X.DECK[d].tip(l)) fail("no text", d, l);
      for (const spec of P) for (let k = 0; k < 2; k++) {
        const c = X.makeTheory([spec], "", many || undefined), w = d === "swing" || ["hilo"].includes(d) && l < 3 ? 2 : Math.min(X.LEVELS[l].n, 2); n[d] = (n[d] || 0) + 1;
        if (c.at < 0 || c.opts.length < w || c.opts.length > 4 || new Set(c.opts.map(o => o.k)).size !== c.opts.length) fail("answers", inst, d, l, spec.id, c.opts.map(o => o.k));
        if (/undefined|NaN/.test(c.ask + c.said)) fail("text", d, l, c.said);
        const ev = c.play(); if (!ev.length || ev.some(e => !(e.t >= 0) || !e.c && (e.m.some(m => !(m >= 30 && m <= 96)) || !(e.d > 0)))) fail("sound out of range", inst, d, l, spec.id, JSON.stringify(ev).slice(0, 160)); if (ev.slice(-1)[0].t > 9) fail("too long", d, l, ev.slice(-1)[0].t);
        if (hear[d]) c.opts.forEach((o, i) => { const s = i === c.at ? ev : o.p(), h = hear[d](s, l); if (h !== o.k) fail("the sound is not the answer", inst, d, l, spec.id, "card " + o.k, "heard " + h); });
        const sounds = c.opts.map((o, i) => sig(i === c.at ? ev : o.p())); if (new Set(sounds).size !== sounds.length) fail("two answers sound the same", inst, d, l, spec.id);
        if (d === "tune") { const abc = []; const f = window.ABCJS.renderAbc; window.ABCJS.renderAbc = (e, t) => { abc.push(t); return []; }; c.opts.forEach(o => o.f()); window.ABCJS.renderAbc = f;   // the notes on the page are the notes played
          c.opts.forEach((o, i) => { const key = abc[i].match(/K:(\S+)/)[1], sh = { C: 0, G: 1, D: 2, F: -1, Bb: -2 }[key], NAT = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; const w2 = abc[i].trim().split("\n").pop().match(/[A-Ga-g][,']*/g).map(t => { const L = t[0].toUpperCase(), o2 = (t[0] === L ? 4 : 5) + (t.match(/'/g) || []).length - (t.match(/,/g) || []).length; return 12 * (o2 + 1) + NAT[L] + (sh > 0 && "FCGDAEB".indexOf(L) < sh ? 1 : sh < 0 && "BEADGCF".indexOf(L) < -sh ? -1 : 0); });
            const pl = line(i === c.at ? ev : o.p()); if (rel(w2).join() !== rel(pl).join()) fail("melody on the page is not the one played", inst, l, spec.id, w2, pl); const shift = (((pl[0] - w2[0] - X.SOUNDS[inst]) % 12) + 12) % 12; if (shift) fail("melody sounds in the wrong key", inst, shift); if (w2[0] !== undefined && i && abc[i].trim().split("\n").pop()[0] !== abc[0].trim().split("\n").pop()[0]) fail("melodies start on different notes", l); }); }
      }
    }
    for (const [inst] of X.INSTS) { X.S.inst = inst; const seen = {}; let c = 0; for (let l = 1; l <= X.LADDER.length; l++) for (const [m, d] of X.skills(l)) { c++; if (seen[m + d] || d > 1 && !seen[m + (d - 1)]) fail("ladder order", inst, m, d); seen[m + d] = 1; } if (c !== Object.keys(X.DECK).length * 4) fail("ladder misses a deck", inst, c); }
    return { bad, n, levels: X.LADDER.length };
  });
  console.log("ear training: " + JSON.stringify(out.n) + ", " + out.levels + " levels"); const seen = {}; out.bad.forEach(x => { const k = x.split(" | ").slice(0, 1) + x.split(" | ")[2]; seen[k] = (seen[k] || 0) + 1; if (seen[k] < 4) console.log("  FAIL:", x); });
  console.log(out.bad.length || errs ? out.bad.length + " problems" : "All clear."); await b.close(); process.exit(out.bad.length || errs ? 1 : 0);
})();
