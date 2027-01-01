/* Sight-reading page: checks in a real browser (headless Chrome, Playwright). Nothing is fetched from the internet.
     node tools/check_sight.js [--file release/sight.html] [--shots DIR]
   The microphone is a stand-in: reed-like tones are made in the page and handed to the sight-reading page as its microphone, timed
   from the page's own "take" event, so a clean take, wrong notes, a late note and silence can each be played exactly. */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.resolve(__dirname, ".."), arg = (k, d) => { const i = process.argv.indexOf(k); return i < 0 ? d : process.argv[i + 1]; };
const FILE = path.resolve(ROOT, arg("--file", "sight/sight.html")), SHOTS = arg("--shots", ""), RELEASED = { on: false };
const NM = [path.join(__dirname, "node_modules"), process.env.AAM_NODE_MODULES || ""].find(d => d && fs.existsSync(path.join(d, "abcjs")));
if (!NM) { console.error("abcjs not found: run `npm install` in tools/ or set AAM_NODE_MODULES."); process.exit(2); }
const problems = [], ok = [], STAMP = { on: false };   // STAMP.on: serve the page as a release would stamp it
const expect = (cond, what) => { (cond ? ok : problems).push(what); if (!cond) console.log("  FAIL: " + what); };
const PAGE = "https://alexattardmusic.com/sight-reading/";

async function wire(ctx) {
  await ctx.route("**/*", route => {
    const u = new URL(route.request().url()), H = { "access-control-allow-origin": "*" };
    if (u.hostname === "alexattardmusic.com") return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "sight/loader.html"), "utf8") });
    if (u.hostname === "raw.githubusercontent.com") {
      if (u.pathname.endsWith("/sight/sight.html")) return route.fulfill({ body: STAMP.on ? fs.readFileSync(FILE, "utf8").replace('var SIGHT_VERSION = "test copy";', 'var SIGHT_VERSION = "v9.9 check";') : fs.readFileSync(FILE, "utf8").replace('var ROADON = true', "var ROADON = false"),  contentType: "text/plain; charset=utf-8", headers: H });
      if (u.pathname.endsWith("/release/sight.html")) return RELEASED.on ? route.fulfill({ body: fs.readFileSync(FILE), contentType: "text/plain; charset=utf-8", headers: H }) : route.fulfill({ status: 404, body: "", headers: H });
    }
    if (u.hostname === "www.gstatic.com" && /^\/firebasejs\/[\d.]+\/firebase-(app|auth|firestore)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });   // Firebase stand-ins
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
const myLevel = async page => { if (await page.isVisible("#aam-sight .fx-home") && !(await page.isVisible(R("acct")))) await page.evaluate(() => { const b = [...document.querySelectorAll("#aam-sight .fx-home button")].find(x => /^(My level|I know my level)$/.test(x.textContent.trim())); b.click(); }); await page.waitForTimeout(200); };      // the steps and the levels stand behind "My level"
const press = (page, r) => page.evaluate(q => document.querySelector(q).click(), R(r));      // Sign out is in the site's menu and Delete on My account: the page's own buttons work the same but no longer show to a signed-in student
const inSheet = async (page, r) => { await page.evaluate(() => { if (!document.querySelector(".sr-more").open) document.querySelector(".sr-bpm .v").click(); }); await page.click(R(r)); await page.click(".sr-more .h-done"); };      // what belongs to a line stands in its sheet since the frame (1 Jan 2027)
const S = (page, f, a) => page.evaluate(([f, a]) => new Function("S", "a", "return " + f)(document.getElementById("aam-sight").__sight, a), [f, a]);
async function open(b, opts, url, init, arg) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, ...opts }); await wire(ctx);
  const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.addInitScript(FAKE); if (init) await page.addInitScript(init, arg);
  await page.goto(url || PAGE + "?beta"); if (url !== PAGE) await page.waitForSelector("#aam-sight", { timeout: 8000 }); await page.waitForTimeout(400); if (await page.isVisible(R("ask")).catch(() => false)) await page.click(R("ask-inst") + ' [data-id="alto"]'); return page;      // a first visit is asked its instrument, once for every app (30 Dec 2026)
}
async function takeOnce(page, plan, btn) {                    // play one take with a plan; returns the result
  await page.evaluate(p => { window.__plan = new Function("notes", "spq", p); }, plan);
  await page.click(R(btn || "play"));
  await page.waitForFunction(() => { const m = document.querySelector('#aam-sight [data-r="msg"]').textContent; return /^Score|Nothing was heard|^Done/.test(m); }, null, { timeout: 180000 });   // a slowed 16-bar line takes a while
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

    // 2. setup screen, computer and phone: everything fits, the level stepper names what the level adds, sections jump ten levels
    for (const [name, vp] of [["computer", { width: 1280, height: 800 }], ["phone", { width: 390, height: 780 }], ["small phone", { width: 320, height: 640 }]]) {
      page = await open(b, { viewport: vp });
      expect(await page.isVisible(R("setup")), name + ": the setup screen shows");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ": no sideways scrolling on setup");
      // a first visit offers the warm-up; "I know my level" opens the level picker (20 Dec 2026)
      expect(await page.isVisible(R("warm")) && !(await page.isVisible(R("pick"))), name + ": a first visit offers Find my level");
      await page.click(R("know"));
      expect(await page.isVisible(R("pick")), name + ": I know my level opens the level picker");
      const secs = await page.$$eval("#aam-sight [data-sec]", e => e.map(x => x.textContent + (x.classList.contains("now") ? "*" : "")).join()); expect(/^Reading Level 1$/.test(await txt(page, "lv-name")) && /^B, A and G$/.test(await txt(page, "lv-book")) && /^1First notes\*,2Keys of G and F,/.test(secs) && secs.split(",").length === 8, name + ": level 1 is named by what it teaches, in the first of eight sections (" + await txt(page, "lv-book") + " / " + secs + ")");
      await page.click('#aam-sight [data-sec="2"]'); const lvs = await page.$$eval("#aam-sight [data-lv]", e => e.map(x => x.getAttribute("data-lv")).join()); expect(lvs === "11,12,13,14,15,16,17,18,19,20" && await txt(page, "h1") === "Keys of G and F" && !(await page.isVisible(R("pick"))) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ": a section opens its ten levels (" + lvs + ")");
      await page.click(R("all")); expect(await page.isVisible(R("pick")) && /Level 1$/.test(await txt(page, "lv-name")), name + ": and back, still at Level 1"); await page.click(R("more"));
      for (let i = 0; i < 4; i++) await page.click(R("lv-up"));
      expect(/Level 5$/.test(await txt(page, "lv-name")) && /Level 5 of 80/.test(await txt(page, "step-n")) && /^New: F and E$/.test(await txt(page, "lv-book")), name + ": level 5 names its new notes (" + await txt(page, "lv-book") + ")");
      expect(await page.evaluate(() => { const L = document.getElementById("aam-sight").__sight.levels; return Object.keys(L).every(k => L[k].every((l, i) => !/Unit|Warm-up|Book/.test(l.name + l.sectionName + l.summary.join(" ")) && !("book" in l) && (i === 0 || l.name !== L[k][i - 1].name))); }), name + ": no level mentions a booklet, and no two levels in a row share a name");
      await page.waitForSelector('#aam-sight [data-r="sample"] svg');
      expect(/What Level 5 looks like/.test(await txt(page, "sample-cap")) && await page.evaluate(() => document.querySelectorAll('#aam-sight [data-r="sample"] .abcjs-note, #aam-sight [data-r="sample"] path').length > 10), name + ": the level shows a 4-bar sample");
      expect(!(await page.$('#aam-sight [data-r="bars"]')) && !(await page.$('#aam-sight [data-r="speed"]')), name + ": no Length or Speed controls: the level sets them");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "setup-" + name.replace(" ", "-") + ".png") });
      await page.click(R("start")); await page.waitForSelector("#aam-sight .score svg");
      const n = await S(page, "S.line().notes.filter(x => !x.rest).length"), drawn = await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note").length);
      expect(drawn === n, name + ": every note of the line is drawn (" + drawn + " of " + n + ")");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), name + ": no sideways scrolling on the line");
      const box = await page.evaluate(() => { const s = document.querySelector("#aam-sight .score svg").getBoundingClientRect(), p = document.querySelector('#aam-sight [data-r="play"]').getBoundingClientRect(); return { sw: s.width, sh: s.height, pb: p.bottom, vh: window.innerHeight }; });
      expect(box.sw > 250 && box.sh > 60, name + ": the staff has a readable size (" + Math.round(box.sw) + " x " + Math.round(box.sh) + ")");
      expect(box.pb <= box.vh + 1, name + ": the Play it button is on the first screen (" + Math.round(box.pb) + " of " + box.vh + ")");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "line-" + name.replace(" ", "-") + ".png") });
      // note names under the notes on the early levels, with a button to hide them (21 Dec 2026)
      const ann = () => page.evaluate(() => [].map.call(document.querySelectorAll("#aam-sight .score .abcjs-annotation"), e => e.textContent.trim()));
      const a1 = await ann(), nn = await S(page, "S.line().notes.filter(x => !x.rest).length");
      expect(a1.length === nn && a1.every(x => /^[A-G][♯♭]?$/.test(x)) && /Hide note names/.test(await txt(page, "names")), name + ": level 5 shows a letter name under every note (" + a1.length + " of " + nn + ")");
      await inSheet(page, "names"); expect((await ann()).length === 0 && /Show note names/.test(await txt(page, "names")), name + ": Hide note names takes them away");
      await inSheet(page, "names"); expect((await ann()).length === nn, name + ": and Show brings them back");
      expect(await S(page, "JSON.stringify([S.helps(0), S.helps(25), S.helps(75)].map(h => [h.names, h.cloud, h.hearFollow, h.click]))") === "[[true,true,true,true],[false,false,true,true],[false,false,false,false]]", name + ": help by level: names and cloud early, no lit-up Hear it and no click after the count-in at the top");
      // the level sets the length: 8 bars early on, 16 bars at every section check and from level 41
      expect(await S(page, "S.line().nbars") === 8, name + ": a level 5 line is 8 bars");
      await page.click("#aam-sight .fx-back"); await page.click('#aam-sight [data-sec="8"]'); await page.click('#aam-sight [data-lv="71"]'); await page.waitForSelector("#aam-sight .score svg");
      const l16 = await page.evaluate(() => ({ bars: document.querySelector("#aam-sight").__sight.line().bars.length, wide: document.documentElement.scrollWidth <= window.innerWidth + 1, sub: document.querySelector('#aam-sight [data-r="rd-sub"]').textContent }));
      expect(l16.bars === 16 && l16.wide && !/Unit|Book/.test(l16.sub), name + ": a level 71 line is 16 bars, drawn whole, and fits (" + JSON.stringify(l16) + ")");
      expect(await page.evaluate(() => document.querySelector('#aam-sight [data-r="names"]').hidden && !document.querySelector("#aam-sight .score .abcjs-annotation")) && /keep the beat yourself/.test(await txt(page, "msg")), name + ": level 71 has no note names and says the click stops after the count-in");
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
    expect(await page.evaluate(() => { const m = document.querySelector('#aam-sight [data-r="mic"]'); return !m.hidden && !!m.closest(".sr-more") && /Nothing is recorded/.test(m.textContent) && /Turn it off/.test(m.textContent); }) && await S(page, "S.micLive()"), "while the microphone is on, the settings say so and turn it off");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "marked-computer.png") });
    // 4. try again with two wrong notes: exactly two red, and a tap says what was played
    r = await takeOnce(page, "return notes.map((n, i) => ({ midi: n.midi + (i === 1 || i === 3 ? 2 : 0), at: n.s * spq, len: Math.max(0.08, n.d * spq * 0.85) }))", "again");
    expect(r && r.bad === 2 && r.items[1].res === "bad" && r.items[3].res === "bad", "two wrong notes give exactly two red (" + (r ? r.bad + ": " + r.items.map(x => x.res + "/" + x.want + (x.got != null ? ">" + x.got : "")).join(" ") : "none") + ")");
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("mousedown", { bubbles: true })) );
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("mouseup", { bubbles: true })) );
    await page.evaluate(() => document.querySelectorAll("#aam-sight .score .abcjs-note")[1].dispatchEvent(new MouseEvent("click", { bubbles: true })) );
    expect(/you played/.test(await txt(page, "msg")), "tapping a red note says what was played (" + await txt(page, "msg") + ")");
    // 5. one note 0.3 s late: amber, the rest green. The late note is one that lasts a beat or more, so it doesn't sound over the next one
    const li5 = await S(page, "S.line().notes.filter(x => !x.rest).findIndex(x => x.d >= 1)");
    r = await takeOnce(page, "const L = " + li5 + "; return notes.map((n, i) => ({ midi: n.midi, at: n.s * spq + (i === L ? 0.3 : 0), len: Math.max(0.08, n.d * spq * (i === L ? 0.5 : 0.85)) }))", "again");
    expect(li5 >= 0 && r && r.items[li5].res === "time" && r.items[li5].late && r.time === 1, "a note 0.3 s late is amber and marked late (" + (r ? "note " + li5 + ": " + r.items.map(x => x.res + "/" + x.want + (x.secs ? "+" + x.secs.toFixed(2) : "")).join(" ") : "none") + ")");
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

    // 10. two lines almost perfect: the page offers a level further on (2 Jan 2027; before, three at 85% and always one level), and the counts are kept
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta&i=flute&l=2&b=4&n=501");
    let fl = []; for (let i = 0; i < 3 && !(await page.isVisible(R("cele"))); i++) { if (i) await page.click(R("play")); r = await takeOnce(page, CLEAN); fl.push(r ? r.score : 0); expect(r && r.score >= 85, "flute line " + (i + 1) + " clean (" + (r ? r.score : "none") + "%)"); } const upTo = fl.slice(-2).every(x => x >= 96) ? 6 : 3; expect(fl.length === (fl.slice(0, 2).every(x => x >= 92) ? 2 : 3), "the level opens after " + fl.length + " lines (" + fl + ")");
    expect(await page.isVisible(R("cele")) && new RegExp("Level " + upTo + " unlocked").test(await txt(page, "cele")), "good lines unlock Level " + upTo);
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "marked-phone.png"), fullPage: true });
    await page.click('#aam-sight :is([data-r="cele"], .fx-foot) [data-c="2"]'); expect((await txt(page, "rd-level")).includes("Level " + upTo), "Go to Level " + upTo + " moves up");
    await page.click("#aam-sight .fx-back"); expect(/lines? read today/.test(await txt(page, "today-s")) && await page.$$eval("#aam-sight [data-r=week] .on.now", e => e.length) === 1 && await page.evaluate(() => document.querySelector('#aam-sight [data-r="start"]').className) === "h-go", "the start page: today is marked, and Play has the gold button (" + await txt(page, "today-s") + ")");
    // 11. without the microphone: the click runs, nothing is marked, the microphone is never opened
    const gum = await page.evaluate(() => window.__gum);
    await page.click(R("start")); await inSheet(page, "nomic"); await page.click(R("play"));
    await page.waitForFunction(() => /^Done/.test(document.querySelector('#aam-sight [data-r="msg"]').textContent), null, { timeout: 60000 });
    expect(await page.evaluate(() => window.__gum) === gum && !(await S(page, "S.micLive()")), "practice without the microphone never opens it");
    // 12. Hear it plays and stops by itself
    if (await page.isVisible(R("cele"))) { expect(/Today.s goal done/.test(await txt(page, "cele")), "the third line fills today's goal"); await page.evaluate(() => [...document.querySelectorAll("#aam-sight button")].filter(b => b.offsetParent && b.textContent === "Keep reading")[0].click()); await page.waitForTimeout(500); }
    await page.click(R("hear")); expect(await txt(page, "hear") === "Stop", "Hear it starts");
    await page.waitForFunction(() => document.querySelector('#aam-sight [data-r="hear"]').textContent === "Hear it", null, { timeout: 60000 }); ok.push("Hear it ends by itself");
    await page.context().close();

    // 13. the warm-up: three short lines that climb; clean takes place the student and start one level lower (20 Dec 2026)
    page = await open(b, { viewport: { width: 390, height: 780 } });
    await page.click(R("warm"));
    expect(/Warm-up line 1 of 3/.test(await txt(page, "rd-sub")) && await S(page, "S.line().nbars") === 4 && await S(page, "S.line().level") === 2, "the warm-up starts with a 4-bar line at level 3");
    // the blue cloud waits on the first note in the count-in, then follows the notes; it goes away when the take stops
    await page.click(R("play")); await page.waitForTimeout(1200);
    const cloud = async () => page.evaluate(() => { const c = document.querySelector('#aam-sight [data-r="cloud"]'); if (c.hidden) return null; const b = c.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; });
    const c1 = await cloud(), n1 = await page.evaluate(() => { const e = document.querySelector("#aam-sight .score .abcjs-note"); const b = e.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) }; });
    const beat = await S(page, "60 / S.line().tempo * S.line().M.beat"), cin = await S(page, "S.line().M.n");
    await page.waitForTimeout(Math.round((cin * beat - 1.2 + beat * 4) * 1000));
    const c2 = await cloud();
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "warmup-cloud.png") });
    expect(c1 && Math.abs(c1.x - n1.x) < 12 && c2 && c2.x > c1.x + 20, "the blue cloud sits on the first note in the count-in and moves on with the music (" + JSON.stringify([c1, n1, c2]) + ")");
    await page.click(R("play")); expect(!(await cloud()), "the cloud goes away when the take stops");
    for (let i = 0; i < 3; i++) {
      r = await takeOnce(page, CLEAN); expect(r && r.score >= 85, "warm-up line " + (i + 1) + " clean (" + (r ? r.score : "none") + "%)");
      if (i < 2) { expect(/Line \d of 3/.test(await txt(page, "cele")), "after warm-up line " + (i + 1) + " the next one is offered"); await page.click('#aam-sight :is([data-r="cele"], .fx-foot) [data-c="0"]'); }
    }
    expect(/You read at Level 45/.test(await txt(page, "cele")) && /Level 44, one step easier/.test(await txt(page, "cele")), "three clean warm-up lines (levels 3, 17 and 45) place at Level 45 and start at 44 (" + await txt(page, "cele") + ")");
    await page.click('#aam-sight :is([data-r="cele"], .fx-foot) [data-c="0"]'); expect(/Level 44/.test(await txt(page, "rd-level")) && await page.isVisible("#aam-sight .sr-bpm"), "Start reading opens a Level 44 line with its tempo");
    // 14. a clean take at the level tempo earns 3 stars and a best; a slowed take is practice: no stars, still counts for today
    r = await takeOnce(page, CLEAN);
    expect(r && r.score >= 90 && await page.evaluate(() => !!document.querySelector('#aam-sight [data-r="msg"] [aria-label="1 of 1 gold"]')) && /Your best here: \d+%/.test(await txt(page, "goal")), "a clean take at the level tempo earns a gold line and a best (" + await txt(page, "msg") + ")");
    await page.click(R("play"));
    for (let k = 0; k < 8; k++) {                         // a line with no speed difficulty to take away stays a counted take even slowed down: find one that has some
      await page.evaluate(() => { const t = document.querySelector('#aam-sight [data-r="tempo"]'); t.value = t.min; t.dispatchEvent(new Event("input")); });
      if (/Practice only/.test(await txt(page, "tempo-chip"))) break; await page.click(R("skip"));
    }
    expect(/Practice only/.test(await txt(page, "tempo-chip")), "slowing a line enough to make it easier makes it practice");
    const before = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")).days);
    r = await takeOnce(page, CLEAN);
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")).days);
    const sum = o => Object.values(o || {}).reduce((a, v) => a + v, 0);
    expect(r && /practice/.test(await txt(page, "msg")) && !(await page.evaluate(() => !!document.querySelector('#aam-sight [data-r="msg"] .lrs'))) && sum(after) === sum(before) + 1, "a slowed take makes no gold line but counts for today (" + await txt(page, "msg") + ")");
    await page.context().close();
    // 15. the streak: days in a row, and up to two missed days a week are rest days
    page = await open(b, {}, PAGE + "?beta", () => { const d = new Date(), k = x => x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate(), days = {};
      for (let i = 1; i <= 5; i++) { const x = new Date(d); x.setDate(d.getDate() - i); if (i !== 2) days[k(x)] = 3; }
      localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 3 }, mic: true, hist: {}, days, total: 20, placed: true, best: {}, stars: {}, goal: 3 })); });
    const st = await S(page, "0") === 0 ? await txt(page, "today-s") : "";
    expect(/^4\s*days in a row/.test(st.replace(/\u00a0/g, " ").trim()), "four days played with one rest day between them is a 4-day streak (" + st + ")");
    expect(await txt(page, "h1") === "Sight-reading" && await txt(page, "lotd") === "Start", "a returning student sees today's line");
    await page.context().close();
    // 16. a save from the old booklet levels moves to the level that brings the same notes (21 Dec 2026)
    page = await open(b, {}, PAGE + "?beta", () => { localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 8, flute: 4 }, mic: true, hist: { "sax|8": [90, 88] }, best: { "sax|8": 90 }, days: {}, total: 9, placed: true })); });
    const mv = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")));
    expect(mv.cv === 2 && mv.level.sax === 23 && mv.level.flute === 13 && mv.hist["sax|23"] && mv.best["sax|23"] === 90 && /Level 24$/.test(await txt(page, "lv-name")), "an old save at the top-of-the-staff level opens at Level 24, Upper B and C, with its scores (" + JSON.stringify([mv.level, Object.keys(mv.hist)]) + ")");
    await page.context().close();

    // 16b. the account form on a phone: no keyboard until a box is tapped, the form moves to the top, a tapped box stays above the keyboard
    page = await open(b, { viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
    await page.locator(R("acct-signup")).scrollIntoViewIfNeeded(); await page.tap(R("acct-signup")); await page.waitForTimeout(400);
    const tt = await page.evaluate(() => document.querySelector('#aam-sight [data-r="acct-title"]').getBoundingClientRect().top);
    expect(await page.evaluate(() => !document.activeElement || document.activeElement.tagName !== "INPUT") && tt >= 0 && tt < 300, "on a phone the form moves up the screen and the keyboard waits for a tap (title at " + Math.round(tt) + "px)");
    await page.tap(R("acct-email")); await page.setViewportSize({ width: 375, height: 667 - 336 }); await page.waitForTimeout(600);
    const eb = await page.evaluate(() => document.querySelector('#aam-sight [data-r="acct-email"]').getBoundingClientRect());
    expect(eb.top >= 0 && eb.bottom <= 667 - 336, "with the keyboard open the email box stays in view (" + Math.round(eb.top) + "-" + Math.round(eb.bottom) + " of " + (667 - 336) + ")");
    await page.keyboard.type("x@example.com"); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.activeElement.getAttribute("data-r")) === "acct-pass", "Next on the keyboard moves to the password box");
    await page.context().close();
    // 17. accounts: create one, confirm the email, progress goes to the account; another device signs in and both progresses merge (21 Dec 2026)
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta", () => { localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 4 }, placed: true, cv: 2, t: 1000, days: {}, total: 5, best: { "sax|4": 80 }, stars: { "sax|4": 2 } })); });
    expect(await page.isVisible(R("acct-signup")) && /Keep your gold on every device/.test(await txt(page, "acct")), "a signed-out student sees the free account offer on the start page");
    await page.click(R("acct-signup")); expect(await page.isVisible(R("acct-form")) && await page.isVisible(R("acct-age")), "Create free account opens the form with the age box");
    await page.fill(R("acct-name"), "Maya"); await page.fill(R("acct-email"), "student@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.click(R("acct-go"));
    expect(/13 or older/.test(await txt(page, "acct-err")), "the age box must be ticked (" + await txt(page, "acct-err") + ")");
    await page.check(R("acct-age")); await page.fill(R("acct-pass"), "short"); await page.click(R("acct-go")); expect(/at least 8/.test(await txt(page, "acct-err")), "a short password is refused");
    await page.fill(R("acct-pass"), "longenough1"); await page.click(R("acct-go"));
    await page.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 });
    await page.waitForFunction(() => (JSON.parse(localStorage.getItem("__fbmock")).sent || []).length > 0, null, { timeout: 8000 }).catch(() => {});
    let fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    expect(/student@example\.com/.test(await txt(page, "acct-text")) && fb.sent.some(x => x[0] === "verify" && x[1] === "student@example.com" && /^https:\/\/alexattardmusic\.com\/sight-reading\/\?beta$/.test(x[2])), "signing up sends the confirmation email and says where it went");
    expect(fb.users["student@example.com"].displayName === "Maya", "the first name goes on the account, so the email says Hello Maya");
    await page.click(R("acct-go")); await page.waitForTimeout(300); expect(/Not confirmed yet/.test(await txt(page, "acct-err")), "before the link is clicked, the page says it isn't confirmed yet");
    expect(!Object.keys(fb.docs).length, "nothing is saved to the account before the email is confirmed");
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["student@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); });
    await page.click(R("acct-go"));
    await page.waitForFunction(() => /Progress saved/.test(document.querySelector('#aam-sight [data-r="acct-sync"]').textContent), null, { timeout: 8000 });
    fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    const uid = fb.users["student@example.com"].uid, d0 = fb.docs["users/" + uid];
    expect(/student@example\.com/.test(await txt(page, "acct-who")) && d0 && d0.sight.stars["sax|4"] === 2 && d0.sight.level.sax === 4, "once confirmed: signed in, and this device's progress is saved to the account");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-signed-in.png") });
    await page.evaluate(() => { window.AAM_ACCT = Object.assign({ v: 1, busy() {} }, window.AAM_ACCT, { leave: () => Promise.resolve(true) }); });   // the account core comes with the site's menu-bar script, which this page doesn't load
    await press(page, "acct-out-btn"); await page.waitForFunction(() => !localStorage.getItem("aam-owner"), null, { timeout: 12000 }); await page.waitForTimeout(1500);      // saved, cleared, and the page starts again
    expect(await page.isVisible(R("acct-signup")) && await page.evaluate(() => localStorage.getItem("aam-acct") === null), "Sign out shows the offer again");
    const mock = await page.evaluate(() => localStorage.getItem("__fbmock")); await page.context().close();
    //    another device: its own progress at a higher level, played later; signing in keeps both
    page = await open(b, {}, PAGE + "?beta", (m) => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("__fbmock", m); localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 9 }, placed: true, cv: 2, t: 5000, days: {}, total: 3, best: { "sax|9": 95 }, stars: { "sax|9": 3 } })); }, mock);
    await page.click(R("acct-signin")); await page.fill(R("acct-email"), "student@example.com"); await page.fill(R("acct-pass"), "wrongpass1"); await page.click(R("acct-go"));
    await page.waitForFunction(() => !document.querySelector('#aam-sight [data-r="acct-err"]').hidden, null, { timeout: 8000 });
    expect(/don't match/.test(await txt(page, "acct-err")), "a wrong password gets a plain message (" + await txt(page, "acct-err") + ")");
    await page.fill(R("acct-pass"), "longenough1"); await page.click(R("acct-go"));
    await page.waitForFunction(() => /Progress saved/.test(document.querySelector('#aam-sight [data-r="acct-sync"]').textContent), null, { timeout: 8000 });
    const here = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")));
    fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    const d1 = fb.docs["users/" + uid].sight;
    expect(here.stars["sax|4"] === 2 && here.stars["sax|9"] === 3 && here.level.sax === 9 && here.total === 5 && d1.stars["sax|4"] === 2 && d1.stars["sax|9"] === 3 && /Level 10$/.test(await txt(page, "lv-name")),
      "signing in on a second device keeps the stars from both, and the device played last decides the level (" + JSON.stringify([here.level, here.stars]) + ")");
    //    the merge on its own: newer side wins the level, stars and days only ever go up
    expect(await S(page, "JSON.stringify(S.mergeSave({ t: 2, level: { sax: 3 }, stars: { a: 1 }, days: { d: 2 } }, { t: 1, level: { sax: 7 }, stars: { a: 3 }, days: { d: 1, e: 1 } }))") === JSON.stringify({ t: 2, level: { sax: 3 }, stars: { a: 3 }, days: { d: 2, e: 1 }, best: {}, hist: {}, total: 0, bestStreak: 0, placed: false, names: {}, cv: 2 }), "merging two progresses keeps the best of each");
    //    reload: still signed in, no sign-in needed
    await page.reload(); await page.waitForFunction(() => /Progress saved/.test((document.querySelector('#aam-sight [data-r="acct-sync"]') || {}).textContent || ""), null, { timeout: 8000 });
    expect(/student@example\.com/.test(await txt(page, "acct-who")), "a signed-in student stays signed in after a reload");
    //    a level change is saved to the account a moment later
    await myLevel(page); if (!(await page.isVisible(R("lv-up")))) await page.click(R("more")); await page.click(R("lv-up")); await page.waitForTimeout(3200);
    fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    expect(fb.docs["users/" + uid].sight.level.sax === 10, "changing level saves to the account within a few seconds");
    //    delete the account: the account and its progress go (practice days, library and theory too), this device keeps its own
    await page.evaluate(u => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.docs["users/" + u + "/days/2026-12-20"] = { player: 60 }; s.docs["users/" + u + "/data/library"] = { pdfs: {} }; s.docs["users/" + u + "/data/theory"] = { v: {} }; localStorage.setItem("__fbmock", JSON.stringify(s)); }, uid);
    let planCalls = 0, planOk = false; await page.context().route(/run\.app\/account-planners-delete/, r => { planCalls++; return r.fulfill({ status: planOk ? 200 : 502, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ok: planOk }) }); });
    page.once("dialog", d => d.accept()); await press(page, "acct-del"); await page.waitForTimeout(600);
    fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    expect(planCalls === 1 && fb.users["student@example.com"] && fb.docs["users/" + uid] && /nothing was deleted/.test(await txt(page, "acct-sync")), "the planners can't be deleted: nothing else is, and the page says so");
    planOk = true; page.once("dialog", d => d.accept()); await press(page, "acct-del"); await page.waitForTimeout(700);
    expect(planCalls === 2, "Delete my account deletes the planners first");
    fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    expect(!Object.keys(fb.docs).some(k => k.startsWith("users/" + uid + "/")), "Delete my account also removes the practice days, library and theory progress");
    expect(!fb.users["student@example.com"] && !fb.docs["users/" + uid] && await page.isVisible(R("acct-signup")) && (await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")).stars["sax|9"])) === 3, "Delete my account removes the account and its progress; this device keeps its own");
    await page.context().close();

    // 18. the links in the emails open this page: confirm the email, choose a new password; an old link says so (21 Dec 2026)
    const seed = (codes) => () => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("__fbmock", JSON.stringify({ users: { "kid@example.com": { pass: "firstpass1", uid: "k1", verified: false } }, current: "kid@example.com", docs: {}, sent: [], codes: { V1: { mode: "verifyEmail", email: "kid@example.com" }, R1: { mode: "resetPassword", email: "kid@example.com" } } }));
      localStorage.setItem("aam-acct", "1"); };
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta&mode=verifyEmail&oobCode=V1&apiKey=k&lang=en", seed());
    await page.waitForFunction(() => /kid@example\.com/.test((document.querySelector('#aam-sight [data-r="acct-who"]') || {}).textContent || ""), null, { timeout: 8000 }).catch(() => {});
    expect(/kid@example\.com/.test(await txt(page, "acct-who")) && !/oobCode/.test(await page.evaluate(() => location.search)) && /beta/.test(await page.evaluate(() => location.search)),
      "the confirmation link opens this page, confirms the email, signs the student in and takes the code out of the address (" + await page.evaluate(() => location.search) + ")");
    await page.goto(PAGE + "?beta&mode=verifyEmail&oobCode=V1"); await page.waitForTimeout(800);
    expect(/expired or was already used/.test(await txt(page, "acct-err")), "a used link says it has expired or was already used");
    await page.context().close();
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta&mode=resetPassword&oobCode=R1", seed());
    await page.waitForFunction(() => /Choose a new password/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 });
    expect(/kid@example\.com/.test(await txt(page, "acct-text")) && !(await page.isVisible(R("acct-email"))), "the reset link asks for a new password for that email");
    await page.fill(R("acct-pass"), "newpass123"); await page.click(R("acct-go")); await page.waitForTimeout(800);
    const fb2 = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    expect(fb2.users["kid@example.com"].pass === "newpass123", "the new password is saved");
    await page.context().close();

    // 30. clarinet (25 Dec 2026, test copy only until Alex has checked the note order)
    page = await open(b, { viewport: { width: 320, height: 640 } });
    await page.click(R("know"));
    await page.click(R("chip"));      // the instrument line under the title opens the list
    const cb = await page.evaluate(() => { const bs = [...document.querySelectorAll('#aam-sight [data-r="inst"] button')]; return { names: bs.map(x => x.textContent), fit: bs.every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().height <= 60), wide: document.documentElement.scrollWidth <= window.innerWidth + 1 }; });
    expect(cb.names.join() === "Alto saxophone,Tenor saxophone,Clarinet,Flute" && cb.fit && cb.wide, "clarinet: the test copy offers Clarinet, and four instruments fit a small phone (" + JSON.stringify(cb) + ")");
    await page.click(R("inst") + ' [data-id="clarinet"]');
    expect(/Level 1$/.test(await txt(page, "lv-name")) && /^G, F and E$/.test(await txt(page, "lv-book")), "clarinet: level 1 is G, F and E (" + await txt(page, "lv-book") + ")");
    const cl = await page.evaluate(() => {
      const S = document.getElementById("aam-sight").__sight, L = S.levels.clarinet, bad = [], firstAt = {}; let lines = 0;
      L.forEach((lv, li) => { lv.pitches.forEach(p => { if (!(p in firstAt)) firstAt[p] = li + 1; });
        for (let k = 1; k <= 5; k++) { const ln = S.make("clarinet", li, lv.bars, 300 + k), ps = ln.notes.filter(x => !x.rest).map(x => x.midi); lines++;
          if (!ps.length || ps.some(p => lv.pitches.indexOf(p) < 0)) bad.push("level " + (li + 1) + " line " + k + " uses a note the level has not taught");
          if (ln.below !== 2) bad.push("level " + (li + 1) + " is not read a whole step down");
          if (ln.bars.length !== lv.bars) bad.push("level " + (li + 1) + " has " + ln.bars.length + " bars"); } });
      return { n: L.length, lines, bad, lo: Math.min(...L[79].pitches), hi: Math.max(...L[79].pitches), brk: Math.min(...Object.keys(firstAt).filter(p => +p >= 71).map(p => firstAt[p])), throat: firstAt[70], lowE: firstAt[52], names: L.every((l, i) => !/Upper E$|New note: C$|B, A and G/.test(l.name) || i > 12) };
    });
    expect(cl.n === 80 && cl.lines === 400 && !cl.bad.length, "clarinet: 80 levels, and five lines of every level use only the notes taught so far (" + (cl.bad.slice(0, 3).join("; ") || cl.lines + " lines") + ")");
    expect(cl.lo === 52 && cl.hi === 89 && cl.lowE === 13 && cl.brk === 14 && cl.throat === 31, "clarinet: low E to high F; low E by level 13, the break at level 14, B flat in the staff at level 31 (" + JSON.stringify([cl.lo, cl.hi, cl.lowE, cl.brk, cl.throat]) + ")");
    await page.context().close();
    for (const [lvl, what] of [[13, "the low notes, down to a sounding D"], [14, "over the break"]]) {
      page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta&i=clarinet&l=" + lvl + "&b=8&n=4");
      const info = await S(page, "({ lo: Math.min.apply(null, S.line().notes.filter(x => !x.rest).map(x => x.midi)), hi: Math.max.apply(null, S.line().notes.filter(x => !x.rest).map(x => x.midi)), below: S.line().below })");
      r = await takeOnce(page, CLEAN);
      expect(r && r.score >= 85 && info.below === 2, "clarinet: a clean take of a level " + lvl + " line is heard a whole step down, " + what + " (written " + info.lo + " to " + info.hi + ", " + (r ? r.score : "none") + "%)");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "clarinet-" + lvl + ".png") });
      await page.context().close();
    }
    STAMP.on = true;                                       // a released copy: clarinet is there since 30 Dec 2026, and a device that chose it keeps it
    page = await open(b, { viewport: { width: 390, height: 780 } }, PAGE + "?beta", () => { localStorage.setItem("aam-sight", JSON.stringify({ inst: "clarinet", level: { clarinet: 5, sax: 2 }, placed: true, cv: 2, total: 3, days: {}, hist: {}, best: {}, stars: {} })); });
    const rel = await page.evaluate(() => ({ names: [...document.querySelectorAll('#aam-sight [data-r="inst"] button')].map(x => x.textContent).join(), v: document.getElementById("aam-sight").__sight.version, lv: document.querySelector('#aam-sight [data-r="lv-name"]').textContent }));
    expect(rel.v === "v9.9 check" && rel.names === "Alto saxophone,Tenor saxophone,Clarinet,Flute" && /Level 6$/.test(rel.lv), "clarinet: a released copy offers it, and a save that chose it opens on it (" + JSON.stringify(rel) + ")");
    STAMP.on = false; await page.context().close();
  } finally { await b.close(); }
  console.log(problems.length ? problems.length + " PROBLEM(S), " + ok.length + " passed" : ok.length + " sight-reading checks passed in " + Math.round((Date.now() - t0) / 1000) + "s");
  process.exit(problems.length ? 1 : 0);
})();
