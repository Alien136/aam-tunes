/* Sight-reading page: checks in a real browser (headless Chrome, Playwright). Nothing is fetched from the internet.
     node tools/check_sight.js [--file release/sight.html] [--shots DIR]
   The microphone is a stand-in: reed-like tones are made in the page and handed to the sight-reading page as its microphone, timed
   from the page's own "take" event, so a clean take, wrong notes, a late note and silence can each be played exactly. */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, ".."), arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const FILE = path.resolve(ROOT, arg("--file", "sight/sight.html")), SHOTS = arg("--shots", ""), RELEASED = { on: false };
const NM = [path.join(__dirname, "node_modules"), process.env.AAM_NODE_MODULES || ""].find(d => d && fs.existsSync(path.join(d, "abcjs")));
if (!NM) { console.error("abcjs not found: run `npm install` in tools/ or set AAM_NODE_MODULES."); process.exit(2); }
const problems = [], ok = [];
const expect = (cond, what) => { (cond ? ok : problems).push(what); if (!cond) console.log("  FAIL: " + what); };
const PAGE = "https://alexattardmusic.com/sight-reading/";

async function wire(ctx) {
  await ctx.route("**/*", route => {
    const u = new URL(route.request().url()), H = { "access-control-allow-origin": "*" };
    if (u.hostname === "alexattardmusic.com") return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "sight/loader.html"), "utf8") });
    if (u.hostname === "raw.githubusercontent.com") {
      if (u.pathname.endsWith("/sight/sight.html")) return route.fulfill({ body: fs.readFileSync(FILE), contentType: "text/plain; charset=utf-8", headers: H });
      if (u.pathname.endsWith("/release/sight.html")) return RELEASED.on ? route.fulfill({ body: fs.readFileSync(FILE), contentType: "text/plain; charset=utf-8", headers: H }) : route.fulfill({ status: 404, body: "", headers: H });
    }
    if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) { const f = path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1")); return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: "application/javascript", headers: H }) : route.abort(); }
    return route.abort();
  });
}
// the stand-in microphone: window.__plan(notes, spq) -> [{ midi (sounding), at (seconds from the first beat), len }]
const FAKE = () => {
  window.__gum = 0; window.__stops = 0; window.__plan = null;
  navigator.mediaDevices.getUserMedia = async () => {
    window.__gum++;
    const c = window.__fc = window.__fc || new AudioContext(), d = c.createMediaStreamDestination();
    const n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() - 0.5) * 0.004;
    n.buffer = b; n.loop = true; n.connect(d); n.start();                              // a quiet room
    window.__dest = d; d.stream.getTracks().forEach(t => { const s = t.stop.bind(t); t.stop = () => { window.__stops++; s(); }; });
    return d.stream;
  };
  document.addEventListener("DOMContentLoaded", () => {
    const hook = () => { const root = document.getElementById("aam-sight"); if (!root) return setTimeout(hook, 50);
      root.addEventListener("aam-sight-take", e => {
        const d = e.detail, c = window.__fc, off = c.currentTime - d.ctx.currentTime, plan = window.__plan ? window.__plan(d.notes.map(x => ({ s: x.s, d: x.d, midi: x.midi - d.below })), d.spq) : [];
        const real = new Float32Array([0, 1, .9, .7, .5, .35, .25, .15]), wave = c.createPeriodicWave(real, new Float32Array(8));
        plan.forEach(p => { const o = c.createOscillator(), g = c.createGain(), t = d.t0 + off + p.at; o.setPeriodicWave(wave); o.frequency.value = 440 * Math.pow(2, (p.midi - 69) / 12);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.02); g.gain.setValueAtTime(0.25, t + Math.max(0.03, p.len - 0.04)); g.gain.linearRampToValueAtTime(0, t + p.len); o.connect(g); g.connect(window.__dest); o.start(t); o.stop(t + p.len + 0.02); });
      }); };
    hook();
  });
};
const R = r => '#aam-sight [data-r="' + r + '"]';
const txt = (page, r) => page.evaluate(r => document.querySelector('#aam-sight [data-r="' + r + '"]').textContent, r);
const S = (page, f, a) => page.evaluate(([f, a]) => new Function("S", "a", "return " + f)(document.getElementById("aam-sight").__sight, a), [f, a]);
async function open(b, opts, url, init) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }); await wire(ctx);
  const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.addInitScript(FAKE); if (init) await page.addInitScript(init);
  await page.goto(url || PAGE + "?beta"); if (url !== PAGE) await page.waitForSelector("#aam-sight", { timeout: 8000 }); await page.waitForTimeout(400); return page;
}
async function takeOnce(page, plan, btn) {                    // play one take with a plan; returns the result
  await page.evaluate(p => { window.__plan = new Function("notes", "spq", p); }, plan);
  await page.click(R(btn || "play"));
  await page.waitForFunction(() => { const m = document.querySelector('#aam-sight [data-r="msg"]').textContent; return /^Score|Nothing was heard|^Done/.test(m); }, null, { timeout: 60000 });
  return S(page, "S.result()");
}
const CLEAN = "return notes.map(n => ({ midi: n.midi, at: n.s * spq, len: Math.max(0.08, n.d * spq * 0.85) }))";

(async () => {
  const t0 = Date.now(), b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  try {
    // 1. not released yet: the public address says so; ?beta loads the test copy
    let page = await open(b, {}, PAGE);
    if (!RELEASED.on) { await page.waitForTimeout(600); expect(/coming soon/i.test(await page.evaluate(() => document.body.textContent)), "before a release the public page says coming soon"); }
    await page.context().close();

    // 2. setup screen, computer and phone: everything fits, the level stepper names the booklet unit
    for (const [name, vp] of [["computer", { width: 1280, height: 800 }], ["phone", { width: 390, height: 780 }], ["small phone", { width: 320, height: 640 }]]) {
      page = await open(b, { viewport: vp });
      expect(await page.isVisible(R("setup")), name + ": the setup screen shows");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ": no sideways scrolling on setup");
      expect(/Level 1 of 17/.test(await txt(page, "lv-name")) && /^First notes: B, A and G$/.test(await txt(page, "lv-book")) && /^3 notes, G to B/.test(await txt(page, "lv-what")), name + ": level 1 is named by what it teaches, not a booklet unit (" + await txt(page, "lv-book") + ")");
      for (let i = 0; i < 4; i++) await page.click(R("lv-up"));
      expect(/Level 5 of 17/.test(await txt(page, "lv-name")) && /eighth notes/.test(await txt(page, "lv-book")) && /eighth notes/.test(await txt(page, "lv-what")), name + ": level 5 names its new rhythm (" + await txt(page, "lv-book") + " / " + await txt(page, "lv-what") + ")");
      expect(await page.evaluate(() => { const L = document.getElementById("aam-sight").__sight.levels; return Object.keys(L).every(k => L[k].every((l, i) => !/Unit|Warm-up|Book/.test(l.name) && (i === 0 || l.name !== L[k][i - 1].name))); }), name + ": no level name is a booklet unit title, and no two levels in a row are the same");
      expect(await page.evaluate(() => [].map.call(document.querySelectorAll('#aam-sight [data-r="bars"] button'), b => b.textContent).join("|")) === "8 bars|16 bars", name + ": the lengths are 8 and 16 bars");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "setup-" + name.replace(" ", "-") + ".png") });
      await page.click(R("start")); await page.waitForSelector("#aam-sight .score svg");
      const n = await S(page, "S.line().notes.filter(x => !x.rest).length"), drawn = await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note").length);
      expect(drawn === n, name + ": every note of the line is drawn (" + drawn + " of " + n + ")");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ": no sideways scrolling on the line");
      const box = await page.evaluate(() => { const s = document.querySelector("#aam-sight .score svg").getBoundingClientRect(), p = document.querySelector('#aam-sight [data-r="play"]').getBoundingClientRect(); return { sw: s.width, sh: s.height, pb: p.bottom, vh: window.innerHeight }; });
      expect(box.sw > 250 && box.sh > 60, name + ": the staff has a readable size (" + Math.round(box.sw) + " x " + Math.round(box.sh) + ")");
      expect(box.pb <= box.vh + 1, name + ": the Play it button is on the first screen (" + Math.round(box.pb) + " of " + box.vh + ")");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "line-" + name.replace(" ", "-") + ".png") });
      // 8 bars at a high level
      await page.click(R("back")); for (let i = 0; i < 12; i++) await page.click(R("lv-up")); await page.click(R("bars") + ' [data-v="8"]'); await page.click(R("start")); await page.waitForSelector("#aam-sight .score svg");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ": an 8-bar line at level 17 fits");
      // 16 bars (20 Dec 2026): the whole line is drawn, nothing runs off the side, and the level reads by its content, not a book unit
      await page.click(R("back")); await page.click(R("bars") + ' [data-v="16"]'); await page.click(R("start")); await page.waitForSelector("#aam-sight .score svg");
      const l16 = await page.evaluate(() => ({ n: window.__sightLine ? 0 : document.querySelector("#aam-sight").__sight.line().nbars, bars: document.querySelector("#aam-sight").__sight.line().bars.length, wide: document.documentElement.scrollWidth <= window.innerWidth + 1, sub: document.querySelector('#aam-sight [data-r="rd-sub"]').textContent }));
      expect(l16.bars === 16 && l16.wide && !/Unit|Book/.test(l16.sub), name + ": a 16-bar line is drawn whole and fits; the level is named by what it adds (" + JSON.stringify(l16) + ")");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "line16-" + name.replace(" ", "-") + ".png"), fullPage: true });
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "line8-" + name.replace(" ", "-") + ".png"), fullPage: true });
      await page.context().close();
    }

    // 3. a clean take: no red, 85% or more; the marks are on the notes; the microphone is on and says so
    page = await open(b, {}, PAGE + "?beta&i=alto&l=5&b=4&n=12345");
    const line1 = await S(page, "JSON.stringify(S.line().bars)");
    let r = await takeOnce(page, CLEAN);
    expect(r && r.bad === 0 && r.miss === 0 && r.score >= 85, "a clean take scores 85% or more with no red (" + (r ? r.score + "%, " + r.good + " green, " + r.time + " amber, " + r.bad + " red, " + r.miss + " missed" : "no result") + ")");
    expect(await page.evaluate(() => document.querySelectorAll("#aam-sight .score .sr-good").length) === (r ? r.good : -1), "the green marks are on the notes");
    expect(/^Score \d+%/.test(await txt(page, "msg")) && await page.isVisible(R("key")), "the score line and the colour key show");
    expect(await page.isVisible(R("mic")) && await S(page, "S.micLive()"), "the page says the microphone is on while it is");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "marked-computer.png") });
    // 4. try again with two wrong notes: exactly two red, and a tap says what was played
    r = await takeOnce(page, "return notes.map((n, i) => ({ midi: n.midi + (i === 1 || i === 3 ? 2 : 0), at: n.s * spq, len: Math.max(0.08, n.d * spq * 0.85) }))", "again");
    expect(r && r.bad === 2 && r.items[1].res === "bad" && r.items[3].res === "bad", "two wrong notes give exactly two red (" + (r ? r.bad + ": " + r.items.map(x => x.res + "/" + x.want + (x.got != null ? ">" + x.got : "")).join(" ") : "none") + ")");
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("mousedown", { bubbles: true })) );
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("mouseup", { bubbles: true })) );
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("click", { bubbles: true })) );
    expect(/you played/.test(await txt(page, "msg")), "tapping a red note says what was played (" + await txt(page, "msg") + ")");
    // 5. one note 0.3 s late: amber, the rest green
    r = await takeOnce(page, "return notes.map((n, i) => ({ midi: n.midi, at: n.s * spq + (i === 0 ? 0.3 : 0), len: Math.max(0.08, n.d * spq * (i === 0 ? 0.5 : 0.85)) }))", "again");
    expect(r && r.items[0].res === "time" && r.items[0].late && r.time === 1, "a note 0.3 s late is amber and marked late (" + (r ? r.items[0].res + ", " + r.time + " amber" : "none") + ")");
    // 6. everything 0.2 s late (Bluetooth): not the player's fault
    r = await takeOnce(page, "return notes.map(n => ({ midi: n.midi, at: n.s * spq + 0.2, len: Math.max(0.08, n.d * spq * 0.85) }))", "again");
    expect(r && r.time === 0 && r.score >= 85, "a steady 0.2 s delay does not count against the player (" + (r ? r.score + "%, " + r.time + " amber" : "none") + ")");
    // 7. silence
    r = await takeOnce(page, "return []", "again");
    expect(r === null && /Nothing was heard/.test(await txt(page, "msg")), "a silent take is not scored");
    // 8. the same link gives the same line; a different number gives another
    const p2 = await open(b, {}, PAGE + "?beta&i=alto&l=5&b=4&n=12345"); expect(await S(p2, "JSON.stringify(S.line().bars)") === line1, "a link opens the same line again");
    await p2.click(R("skip")); expect(await S(p2, "JSON.stringify(S.line().bars)") !== line1, "New line gives a different line"); await p2.context().close();
    // 9. leaving the tab gives the microphone back
    expect(await S(page, "S.micLive()"), "the microphone is still on between lines");
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); document.dispatchEvent(new Event("visibilitychange")); });
    expect(!(await S(page, "S.micLive()")) && await page.evaluate(() => window.__stops) >= 1 && !(await page.isVisible(R("mic"))), "switching away from the tab releases the microphone");
    await page.context().close();

    // 10. three clean first tries: the page offers the next level, and the counts are kept
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta&i=flute&l=2&b=4&n=501");
    for (let i = 0; i < 3; i++) { r = await takeOnce(page, CLEAN); expect(r && r.score >= 85, "flute line " + (i + 1) + " clean (" + (r ? r.score : "none") + "%)"); if (i < 2) await page.click(R("play")); }
    expect(await page.isVisible(R("up")) && /Level 3/.test(await txt(page, "up-msg")), "three lines at 85% or more offer the next level");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "marked-phone.png"), fullPage: true });
    await page.click(R("up-go")); expect(/Level 3/.test(await txt(page, "rd-level")), "the offer moves to level 3");
    await page.click(R("back")); expect(await txt(page, "st-all") === "3" && await txt(page, "st-today") === "3", "the setup screen counts the lines read");
    // 11. without the microphone: the click runs, nothing is marked, the microphone is never opened
    const gum = await page.evaluate(() => window.__gum);
    await page.click(R("start")); await page.click(R("nomic")); await page.click(R("play"));
    await page.waitForFunction(() => /^Done/.test(document.querySelector('#aam-sight [data-r="msg"]').textContent), null, { timeout: 60000 });
    expect(await page.evaluate(() => window.__gum) === gum && !(await S(page, "S.micLive()")), "practice without the microphone never opens it");
    // 12. Hear it plays and stops by itself
    await page.click(R("hear")); expect(await txt(page, "hear") === "Stop", "Hear it starts");
    await page.waitForFunction(() => document.querySelector('#aam-sight [data-r="hear"]').textContent === "Hear it", null, { timeout: 60000 }); ok.push("Hear it ends by itself");
    await page.context().close();
  } finally { await b.close(); }
  console.log(problems.length ? problems.length + " PROBLEM(S), " + ok.length + " passed" : ok.length + " sight-reading checks passed in " + Math.round((Date.now() - t0) / 1000) + "s");
  process.exit(problems.length ? 1 : 0);
})();
