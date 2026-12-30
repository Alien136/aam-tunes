// Today's mix (theory/cards.html, live since v1.18) against a stand-in account core: ten cards planned from the saved scores, a missed card's family back two or
// three cards later in another form, three right in a row a step up, two misses in a row a step down, one sentence at the end, kept by day, and nothing of it
// in a released copy or in ear training.   NODE_PATH=<playwright> node tools/check_mix.js [--shots dir] [--file <copy of cards.html>]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const fi = process.argv.indexOf("--file"), html = fs.readFileSync(fi > 0 ? process.argv[fi + 1] : path.join(__dirname, "..", "theory", "cards.html"), "utf8").replace("var GUIDE = true, GN", "var GUIDE = false, GN"), si = process.argv.indexOf("--shots"), SHOTS = si > 0 ? process.argv[si + 1] : "";
let bad = 0, n = 0; const expect = (c, m) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + m); };
(async () => {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const day = d => { const x = new Date(); x.setDate(x.getDate() - (d || 0)); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const run = async (mem, o = {}) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: o.h || 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.route("**/*", r => { const u = r.request().url(); return u.startsWith("https://alexattardmusic.com/") ? r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" }) : r.abort(); });
    await page.goto("https://alexattardmusic.com/theory/?beta" + (o.ear ? "&ear" : "") + (o.today ? "&today" : ""));
    await page.addScriptTag({ path: path.join(__dirname, "node_modules/abcjs/dist/abcjs-basic-min.js") });
    await page.evaluate(([html, o, mem]) => {
      localStorage.setItem("aam-acct", "1"); localStorage.setItem(o.ear ? "aam-ear" : "aam-cards", JSON.stringify(Object.assign({ set: { inst: "alto", mode: o.ear ? "hilo" : "name", clef: "treble", level: 1, round: "sprint" }, best: {}, miss: {}, lv: {}, clr: {} }, mem))); window.__puts = []; window.__hw = [];
      window.AAM_ACCT = { v: 1, busy() {}, count() {}, hw: { round: (a, p) => window.__hw.push([a, p]) }, dataGet: () => Promise.resolve(null), dataPut: (n, o) => { window.__puts.push([n, JSON.parse(JSON.stringify(o))]); return Promise.resolve(); } };
      const d = document.createElement("div"); d.innerHTML = o.live ? html.replace('var CARDS_VERSION = "test copy"', 'var CARDS_VERSION = "9.9"') : html; document.body.appendChild(d); d.querySelectorAll("script").forEach(s => { if (s.src) return; const n = document.createElement("script"); n.textContent = s.textContent; s.replaceWith(n); });
    }, [html, o, mem]); await page.waitForTimeout(600); return page;
  };
  const C = k => '#aam-cards [data-c="' + k + '"]', vis = (p, k) => p.evaluate(k => { const e = document.querySelector('#aam-cards [data-c="' + k + '"]'); return !!e && !!e.offsetParent; }, k), text = p => p.evaluate(() => document.getElementById("aam-cards").innerText.replace(/\s+/g, " "));
  const look = p => p.evaluate(() => { const b = document.querySelector('#aam-cards [data-c="look-go"]'); if (b && b.offsetParent) { b.click(); window.__looks = (window.__looks || 0) + 1; } });      // a new deck's "Look first" page comes before its first card (28 Dec 2026)
  const st = async p => { await look(p); return p.evaluate(() => window.__aamMix && window.__aamMix()); }, store = p => p.evaluate(() => JSON.parse(localStorage.getItem("aam-cards")));
  const said = p => p.evaluate(() => document.querySelector('#aam-cards [data-c="said"]').textContent);
  // answer the card on the table, right or wrong, and wait for the next one (a theory correction waits for a tap). Returns what the card was, and the tip the next one opened with
  const ans = async (p, right) => {
    const s = await st(p), i = right ? s.at : (s.at + 1) % s.n; s.tip = await said(p); await p.tap("#aam-cards .opt:nth-child(" + (i + 1) + ")");
    for (let t = 0; t < 80; t++) { await p.waitForTimeout(60); const x = await st(p); if (!x || x.asked > s.asked && !x.lock) break; if (x.held) await p.evaluate(() => { const b = document.querySelector('[data-c="why-ok"]'); if (b) b.click(); }); }
    return s;
  };
  const play = async (p, pattern) => { const cards = []; for (let i = 0; i < 10; i++) { if (!(await st(p))) break; cards.push(Object.assign(await ans(p, pattern(i, cards)), { right: pattern(i, cards) })); } return cards; };
  const NOSOUND = s => !/^hear/.test(s);

  // ---- 1. where it shows
  let p = await run({ th: { alto: 6 }, now: { alto: 6 } });
  let home = await p.evaluate(() => { const r = document.getElementById("aam-cards"), m = r.querySelector('[data-c="mix-card"]'), d = r.querySelector('[data-c="decks"]'); return { first: !!m && (d.firstElementChild === m || d.children[1] === m && /question/i.test(d.firstElementChild.textContent)), go: !!m && m.querySelector('[data-c="mix"]').className, days: m ? m.querySelectorAll(".h-wk i").length : 0, on: m ? m.querySelectorAll(".h-wk i.on").length : -1, play: (r.querySelector('[data-c="play"]') || {}).className, primary: [...r.querySelectorAll("[data-c=decks] .h-go")].filter(e => !e.classList.contains("q")).length, sw: document.documentElement.scrollWidth <= innerWidth, t: m ? m.innerText : "" }; });
  expect(home.first && home.go === "h-go" && /Start/.test(home.t) && home.days === 7 && home.on === 0, "a student with a level: Today's mix is the first card on the home screen, with one gold button and the seven days of the week (" + JSON.stringify(home) + ")");
  expect(home.primary === 1 && / q$/.test(home.play) && home.sw, "one first tap: until the mix is done the level's Play button steps back"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-home.png") });
  let q = await run({ th: {} }); expect(!(await q.$(C("mix-card"))) && /Find your theory level/.test(await text(q)), "no level yet: the level test comes first, no mix"); await q.context().close();
  q = await run({ th: { alto: 6 } }, { live: true }); expect(!!(await q.$(C("mix-card"))), "a released copy has the mix (Alex, 25 Dec 2026)"); await q.context().close();
  q = await run({ th: { alto: 6 } }, { ear: true }); expect(!(await q.$(C("mix-card"))), "ear training has no mix"); await q.context().close();

  // ---- 2. no scores yet: the student's level only; today's question is the first card; never three right or two wrong in a row, so the step stays
  await p.tap(C("mix")); await p.waitForTimeout(300); let s = await st(p);
  expect(await vis(p, "game") && /Today's mix/.test(await text(p)) && /Card 1 of 10/.test(await text(p)) && (await p.textContent(C("clock"))) === "", "the round opens: Card 1 of 10, no clock");
  expect(s.kind === "day" && s.n >= 3 && /Today's question comes first/.test(await said(p)), "today's question is still open, so it is the first card (" + s.kind + ")"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-card1.png") });
  expect(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.getElementById("aam-cards").getBoundingClientRect().bottom <= innerHeight), "a card fits one phone screen");
  let cards = await play(p, i => i % 3 !== 2);
  let m = await store(p);
  expect(cards.length === 10 && cards.every((c, i) => c.asked === i), "ten cards");
  expect(cards.filter(c => c.kind !== "back" && c.kind !== "day").every(c => c.kind === "new" && c.step === 6 && c.mine.indexOf(c.mode + c.level) >= 0 && NOSOUND(c.mode)), "no scores yet: every card comes from the student's own level, none with sound (" + cards.map(c => c.kind + ":" + c.mode + c.level).join(" ") + ")");
  expect(m.qd[day()] === 1, "its answer is kept as today's question, so My account shows it done");
  const backs = cards.map((c, i) => c.kind === "back" ? i : -1).filter(i => i >= 0), misses = [2, 5];
  expect(misses.every(i => backs.some(j => j - i === 2 || j - i === 3)) , "a missed card's family comes back two or three cards later (missed 3 and 6, back at " + backs.map(i => i + 1).join(" and ") + ")");
  expect(backs.every(j => { const c = cards[j], from = cards.filter((x, i) => !x.right && (j - i === 2 || j - i === 3)); return /One like the card you missed/.test(c.tip) && from.some(x => x.mode === c.mode ? x.id !== c.id : x.id === c.id); }), "it comes back in another form: another card of that deck, or the same note in another notes deck, and says so");
  // ---- 3. the end
  let end = await p.evaluate(() => { const r = document.getElementById("aam-cards"), b = r.querySelector('[data-c="placed"]'); return { vis: !!b.offsetParent, score: (b.querySelector('[data-c="mix-score"]') || {}).textContent, dots: b.querySelectorAll(".mixdots i").length, on: b.querySelectorAll(".mixdots i.on").length, line: (b.querySelector('[data-c="mix-line"]') || {}).textContent, bottom: r.getBoundingClientRect().bottom <= innerHeight, sw: document.documentElement.scrollWidth <= innerWidth, more: !!b.querySelector('[data-c="mix-more"]'), home: !!b.querySelector('[data-c="mix-home"]') }; });
  expect(end.vis && end.score === "7" && end.dots === 10 && end.on === 7 && end.more && end.home, "the end: 7 right of 10, a dot for each card, then Play or Home (" + JSON.stringify(end) + ")"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-end.png") });
  expect(/Back tomorrow: \S/.test(end.line) && end.line.split(". ").length <= 2 + 1 && end.line.length < 170, "one sentence or two short ones: what got better, what comes back tomorrow (" + end.line + ")");
  expect(end.bottom && end.sw, "the end fits one phone screen, no scrolling");
  const puts = await p.evaluate(() => [window.__puts.slice(-1)[0], window.__hw]);
  expect(m.mx && m.mx[day()] === 7 && m.th.alto === 6 && m.set.mode === "name" && m.set.level === 1 && !Object.keys(m.clr).length, "kept: 7 for today; the level, the cleared decks and the student's own settings stay as they were");
  expect(puts[0] && puts[0][0] === "theory" && puts[0][1].mx[day()] === 7 && puts[1].length === 1 && puts[1][0][0] === "theory" && puts[1][0][1] === 70, "it goes to the account, and a finished mix marks the theory homework line");
  expect(Object.keys(m.miss).length >= 1, "the cards missed are remembered for tomorrow's mix");
  await p.tap(C("mix-home")); await p.waitForTimeout(250);
  home = await p.evaluate(() => { const r = document.getElementById("aam-cards"), mc = r.querySelector('[data-c="mix-card"]'); return { t: mc.innerText, on: mc.querySelectorAll(".h-wk i.on").length, now: mc.querySelectorAll(".h-wk i.on.now").length, play: r.querySelector('[data-c="play"]').className, mix: mc.querySelector('[data-c="mix"]').className }; });
  expect(/7 of 10 right/.test(home.t) && /Again/.test(home.t) && home.on === 1 && home.now === 1 && home.mix === "h-go q" && home.play === "h-go", "home afterwards: today is marked, the level's Play button leads again (" + JSON.stringify(home) + ")"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-home-done.png") });
  // a second mix the same day: no question of the day, and the day keeps the better score
  await p.tap(C("mix")); await p.waitForTimeout(300); s = await st(p); expect(s.kind !== "day", "a second mix does not ask today's question again"); cards = await play(p, () => false); m = await store(p);
  expect(m.mx[day()] === 7, "the day keeps the better of two mixes"); await p.context().close();

  // ---- 4. with scores: about half weak, a third known, the rest new; it opens with something known
  const weak = ["treble:64:0", "treble:65:0", "treble:67:0", "treble:69:0", "treble:71:0", "treble:72:0", "treble:74:0"], miss = {}; weak.forEach((id, i) => miss["name|" + id] = i < 2 ? 5 : 2); miss["nosuch|x"] = 5; miss["hear|x"] = 5;
  p = await run({ th: { alto: 6 }, now: { alto: 6 }, qd: { [day()]: 1 }, clr: { "alto|name": 1 }, lv: { "alto|name": 1 }, miss }); await p.tap(C("mix")); await p.waitForTimeout(300); s = await st(p);
  const count = k => s.plan.filter(x => x === k).length;
  expect(count("weak") === 5 && count("known") === 3 && count("new") === 2 && s.plan[0] === "known" && s.kind === "known", "with scores: five weak cards, three known, two new, and it opens with one they know (" + s.plan.join(" ") + ")");
  cards = await play(p, () => true);
  const w = cards.filter(c => c.kind === "weak");
  expect(w.length >= 4 && w.every(c => c.mode === "name" && weak.indexOf(c.id) >= 0) && new Set(w.map(c => c.id)).size === w.length && ["treble:64:0", "treble:65:0"].every(id => w.some(c => c.id === id)), "the weak cards are the very cards that went wrong before, the worst first, each once (" + w.map(c => c.id).join(" ") + ")");
  // three right in a row: a step up, the next known card becomes a new one, and the tip says so
  expect(cards[3].step === 7 && cards[6].step === 8 && cards[9].step === 9 && cards.some(c => /Three in a row/.test(c.tip)), "three right in a row: the new cards go a step harder (steps " + cards.map(c => c.step).join(" ") + ")");
  const harder = cards.filter(c => c.kind === "new" && c.step > 6);
  expect(harder.length >= 1 && harder.every(c => c.decks.indexOf(c.mode + c.level) >= 0 && NOSOUND(c.mode)) && cards.filter(c => c.kind === "known").length < 3, "after a step up, a known card gives way to a new one from the harder step (" + cards.map(c => c.kind).join(" ") + ")");
  end = await p.evaluate(() => document.querySelector('#aam-cards [data-c="mix-line"]').textContent); m = await store(p);
  expect(/Better today: Name the note\./.test(end) && /Nothing to bring back tomorrow\./.test(end) && m.mx[day()] === 10 && m.th.alto === 6, "all right: it says what got better and that nothing comes back; the theory level itself does not move (" + end + ")"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-end-10.png") });
  await p.context().close();
  // two misses in a row: a step down, never below 1
  p = await run({ th: { alto: 6 }, now: { alto: 6 }, qd: { [day()]: 1 }, best: { "alto|name|treble|1|calm": 12 } }); await p.tap(C("mix")); await p.waitForTimeout(300); cards = await play(p, () => false);
  expect(cards[2].step === 5 && cards[4].step === 4 && cards.some(c => /step easier/.test(c.tip)) && cards.filter(c => c.kind === "new" && c.step < 6).every(c => c.decks.indexOf(c.mode + c.level) >= 0), "two misses in a row: the new cards go a step easier (steps " + cards.map(c => c.step).join(" ") + ")");
  expect(cards.filter(c => c.kind === "back").length >= 3 && cards.every((c, i) => c.kind !== "back" || i >= 2), "every miss with room left comes back in the same round"); await p.context().close();
  p = await run({ th: { alto: 1 }, now: { alto: 1 }, qd: { [day()]: 1 } }); await p.tap(C("mix")); await p.waitForTimeout(300); cards = await play(p, () => false);
  expect(cards.every(c => c.step === 1), "Level 1 has no easier step"); const nb = cards.filter((c, i) => c.kind === "back" && !DECKED(c));
  function DECKED(c) { return !/^(name|fing|staff|key)$/.test(c.mode); }
  expect(nb.length >= 1 && nb.every(c => cards.some(x => x.id === c.id && x.mode !== c.mode && x.asked < c.asked)), "a missed note comes back as the same note in another notes deck (" + nb.map(c => c.mode + " " + c.id).join(", ") + ")"); await p.context().close();

  // ---- 5. stopping early keeps nothing; the question of the day leads into the mix
  p = await run({ th: { alto: 6 }, qd: { [day()]: 1 } }); await p.tap(C("mix")); await p.waitForTimeout(300); await ans(p, true); await ans(p, true); await p.tap(C("quit")); await p.waitForTimeout(250); m = await store(p);
  expect(await vis(p, "mix-card") && (!m.mx || !(day() in m.mx)) && m.set.mode === "name" && m.set.level === 1 && /Today's mix/.test(await text(p)), "Stop before the tenth card: nothing is kept for the day, and the student's settings are as they were"); await p.context().close();
  p = await run({ th: { alto: 6 }, qd: { [day()]: 1 } }, { today: true }); await p.waitForTimeout(300);
  expect(/You've answered today's question/.test(await text(p)) && await vis(p, "day-mix") && !(await p.$(C("day-more"))), "after the question of the day, the next thing offered is Today's mix"); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, "mix-after-question.png") });
  await p.tap(C("day-mix")); await p.waitForTimeout(300); expect(await vis(p, "game") && (await st(p)).kind !== "day", "it starts the mix"); await play(p, () => true);
  expect(await vis(p, "mix-back") && /\/account\/\?beta$/.test(await p.getAttribute(C("mix-back"), "href")), "and its end leads back to My account"); await p.context().close();
  p = await run({ th: { alto: 6 }, qd: { [day()]: 1 }, mx: { [day()]: 8 } }, { today: true }); await p.waitForTimeout(300); expect(await vis(p, "day-more") && !(await p.$(C("day-mix"))), "with the mix done too, the question's page offers practice as before"); await p.context().close();
  p = await run({ th: { alto: 6 }, mx: Object.fromEntries([...Array(90)].map((_, i) => [day(i + 1), 5])), qd: { [day()]: 1 } }); await p.tap(C("mix")); await p.waitForTimeout(300); await play(p, () => true); m = await store(p); expect(Object.keys(m.mx).length === 70, "seventy days are kept"); await p.context().close();
  // every instrument can play a whole mix (clarinet has one notes deck; piano has the keyboard)
  for (const inst of ["piano", "tenor", "flute", "clarinet"]) { p = await run({ set: { inst, mode: "name", clef: "treble", level: 1, round: "sprint" }, th: { [inst]: 3 }, miss: { "name|treble:64:0": 3 } }); await p.tap(C("mix")); await p.waitForTimeout(300); cards = await play(p, i => i % 2 === 0); expect(cards.length === 10 && await vis(p, "mix-line") && cards.every(c => NOSOUND(c.mode)), inst + ": a whole mix, start to end (" + cards.map(c => c.mode + c.level).join(" ") + ")"); await p.context().close(); }
  await b.close(); console.log(bad ? bad + " PROBLEM(S) of " + n : n + " Today's mix checks passed"); process.exit(bad ? 1 : 0);
})();
