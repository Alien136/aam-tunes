#!/usr/bin/env node
/* Feature check, run by tools/release.py after the page-by-page check. It proves the things a student relies on still work:

     tuner            names the right note (as the instrument reads it) and how flat it is
     Learn mode       every note turns green for clean playing, for a weak noisy microphone, for tenor low notes and in a shifted key;
                      a wrong note is named; a concert pitch sung against a transposing part is refused
     playback         the blue cloud moves from note to note in time
     contents list    search by number and by name, chapter chips, Enter opens the first match
     PDF download     the newest booklet PDF arrives and really is a PDF
     play bar         Play is in the exact middle and nothing overlaps, at four screen sizes; the phone tempo wheel sets the tempo;
                      the instrument icon and name sit under the title
     demo             a concert-pitch tune shows an instrument, the reader can change it, and Learn follows it in any octave
     install          the home-screen icon, manifest and full-screen flag are on the page; Practice settings explains how to add it
     level            Learn mode's two levels: the microphone check picks Strict for a steady note and Forgiving for a wavering one; Strict
                      asks for a note in tune, Forgiving lets it pass; the student's own choice is remembered; a piano page has no levels
     piano            Learn mode on a piano page: asks which hand, follows that hand to the end, green notes on its staff
     duet             Learn mode on a duet: asks which part, follows part B (or part A) to the end with the green notes on that part's staff;
                      every duet in the library offers both parts; a solo with a piano part is not asked
     apply            repeats, key and instrument changes wait for "Apply changes" while the band plays; the page-turn copy has no cloud
     style            the style picker lists the band styles, each one sounds, the choice is remembered, exercises have none
     assign           assignment links (test copy only): the teacher's link holds the line, tempo and looped bars and no code; it opens
                      set up that way with a note and a Start button; nonsense in a link changes nothing; a released copy ignores them
     spelling         the words a student reads in the player are in US spelling (comments and names in the code are not read)
     mine             My music: a MusicXML melody from the device, plain or compressed, becomes a tune that is drawn, kept
                      on the device and can be removed; a file the player cannot read whole is refused with the reason and nothing is
                      kept; Analytics never hears the tune's name; a released copy shows the buttons too (v1.8.1)

   The microphone is a sound file: saxophone-like tones are generated here and fed to the browser as a fake microphone.

   Usage:  AAM_CODE=<master code> node tools/check_features.js [--file player/aam-player.html] [--only (one group, or several joined by commas: tidy,ai) spelling|tuner|staff|mic|flute|learn|learnfix|level|cloud|contents|pdf|bar|style|apply|etudes|piano|duet|install|demo|cards|mine|eighths|here|fix|assign|heavy|micleave|splash|libtop|tuplets]
   Needs:  playwright, plus the tone and abcjs packages (tools/node_modules or $AAM_NODE_MODULES). Nothing is fetched from the internet. */
const addIn = async p => {};
const tapIn = async (p, r, tap) => { const v = x => p.isVisible(`#aam-play [data-r="${x}"]`), hit = x => (tap ? p.tap(`#aam-play [data-r="${x}"]`) : p.click(`#aam-play [data-r="${x}"]`)); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.click("#aam-play .cm-x"); await p.waitForTimeout(200); if (r === "scan-btn") return; } if (r === "scan-btn" && await v("sc-x")) return hit("sc-x"); if (await v("sh-ax")) { await hit("sh-ax"); await p.waitForTimeout(150); if (r === "code-btn") return; } const ph = { "scan-btn": "sh-scan", "code-btn": "sh-code", "mine-btn": "sh-file" }[r]; if (ph && await v(ph)) await hit(ph); else if (r === "scan-more" && !(await v(r))) await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-more"]').click()); else await hit(r); await p.waitForTimeout(300); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.evaluate(() => { const c = document.querySelector("#aam-play .cm-p"), f = document.querySelector('#aam-play [data-r="scan-file"]'), k = f.click; f.click = () => {}; c.click(); f.click = k; }); } };      // the three ways to add music, wherever this screen keeps them; a live camera is passed by
const fs = require("fs"), path = require("path"), os = require("os");
const { chromium, devices } = require("playwright");
const { wire: wire0, ROOT, CODE, ONLY } = require("./wire.js");
const wire = async (c, ...a) => { c.on("page", q => { q.addLocatorHandler(q.locator("#aam-play .scd"), () => q.click("#aam-play .scd-x"), { noWaitAfter: true }).catch(() => {}); }); return wire0(c, ...a); };      // "Check your scan" comes after every reading (tools/check_scancheck.js looks at it): closed when it is in the way
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "aam-ear-")), SR = 48000;
const URL_OF = slug => "https://alexattardmusic.com/play/?t=" + slug + "&c=" + encodeURIComponent(CODE);
const tune = slug => JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", slug + ".json"), "utf8"));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, "index.json"), "utf8"));
const problems = [], ok = [];
const FILE_OF = path.resolve(ROOT, process.argv.includes("--file") ? process.argv[process.argv.indexOf("--file") + 1] : "player/aam-player.html");
const expect = (cond, what) => { (cond ? ok : problems).push(what); if (!cond) console.log("  FAIL: " + what); };

// ---- sound: a reed-like tone (strong overtones, a little vibrato), silence, hiss
function tone(midi, secs, o) {
  o = o || {}; const f = 440 * Math.pow(2, (midi - 69) / 12 + (o.cents || 0) / 1200), n = Math.round(SR * secs), x = new Float32Array(n), H = [1, .9, .7, .5, .35, .25, .15];
  for (let i = 0; i < n; i++) {
    const t = i / SR, ph = 2 * Math.PI * f * t + 0.02 * Math.sin(2 * Math.PI * 5 * t), env = Math.min(1, t / 0.03) * Math.min(1, (secs - t) / 0.04);
    let v = 0; for (let k = 0; k < H.length; k++) v += H[k] * Math.sin((k + 1) * ph);
    x[i] = (o.amp || 0.25) * v / 3 * env;
  }
  return x;
}
const sil = secs => new Float32Array(Math.round(SR * secs));
function wav(name, parts, noise) {
  const n = parts.reduce((a, p) => a + p.length, 0), buf = Buffer.alloc(44 + 2 * n); let o = 44, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + 2 * n, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(2 * SR, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(2 * n, 40);
  for (const p of parts) for (let i = 0; i < p.length; i++) { const v = Math.max(-1, Math.min(1, p[i] + (noise == null ? 0.002 : noise) * 3.4 * rnd())); buf.writeInt16LE(Math.round(v * 32767), o); o += 2; }
  const f = path.join(TMP, name + ".wav"); fs.writeFileSync(f, buf); return f;
}
const played = (seq, len, gap, o) => [sil(1.5)].concat(...seq.map(m => [tone(m, len, o), sil(gap)]), [sil(3)]);

// ---- browser helpers
async function withMic(file, opts, fn) {
  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + file] });
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["microphone"], acceptDownloads: true, ...opts }); await wire(ctx);
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await fn(page);
  } finally { await b.close(); }
}
const tunerOpen = async page => { await page.click('[data-r="p-gear"]'); await page.waitForTimeout(250); await page.click('[data-r="tuner-btn"]'); };      // the tuner is in the settings
const calibrated = page => page.addInitScript(() => { try { localStorage.setItem("aam-ear", JSON.stringify({ floor: 0.01, off: 0, at: 1 })); } catch (e) {} });
// the one start button (24 Dec 2026): choose above the music, start with the big button; tapping again while it runs is Stop
const ONE = /data-r="m-learn"/.test(fs.readFileSync(FILE_OF, "utf8"));
const learnTap = async page => { if (!ONE) return page.click('[data-r="learn-btn"]'); if ((await txt(page, "p-play-t")) === "Stop") return page.click('[data-r="p-play"]'); await page.click('[data-r="m-learn"]'); await page.click('[data-r="p-play"]'); };
const bandTap = async page => { if (!ONE) return page.click('[data-r="pt-btn"]'); await page.click('[data-r="m-check"]'); await page.click('[data-r="p-play"]'); };      // no account code here, so Test goes straight to the band
const txt = (page, r) => page.evaluate(r => document.querySelector('[data-r="' + r + '"]').textContent, r);
const LEARNT = /every note|^(You played all|All) \d+ notes, /;      // what the page says when Learn has followed the whole line (new words since 2 Jan 2027: how many came on the first try). A line with skipped notes says something else
async function learnRun(page, slug, ms, fresh) {          // start Learn mode and collect what it says until it finishes. fresh: a device that has never done the microphone check
  if (!fresh) await calibrated(page); await page.goto(URL_OF(slug)); await page.waitForTimeout(1600);
  await learnTap(page); const said = [], t0 = Date.now(); let green = 0;
  while (Date.now() - t0 < ms) {
    await page.waitForTimeout(150); const m = await txt(page, "learn-msg"); green = await page.evaluate(() => document.querySelectorAll(".score .lr-ok").length);
    if (said[said.length - 1] !== m) said.push(m);
    if (LEARNT.test(m)) break;
  }
  return { said, green, done: LEARNT.test(said[said.length - 1] || "") };
}
const okFail = page => page.evaluate(() => { const e = document.querySelector('#aam-play [data-r="scan-fail"]'); if (e && !e.hidden) e.querySelector("button").click(); });      // a scan that failed says so on the full screen until OK (26 Dec 2026)
const scanRead = async page => { await okFail(page); await page.click('[data-r="scan-read"]'); };
const want = k => !ONLY || ONLY.split(",").includes(k), WRONG = /^(You played \S+\. This note|Right note, wrong octave)/;

(async () => {
  const t0 = Date.now(), HCB = "sax-beginner-alto-hot-cross-buns", hcb = tune(HCB).sections[0].learn.filter(m => m >= 0);

  if (want("spelling")) {      // 20 Dec 2026: US spelling in the words a student reads in the player (the books have check_us_spelling.py)
    const blank = m => m.replace(/[^\n]/g, " "), html = fs.readFileSync(FILE_OF, "utf8")      // comments are not read: HTML ones in the markup, /* */ in <style>, /* */ and // in <script>
      .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, b, c) => a + b.replace(/\/\*[\s\S]*?\*\//g, blank) + c)
      .replace(/(<script[^>]*>)([\s\S]*?)(<\/script>)/g, (m, a, b, c) => a + b.replace(/\/\*[\s\S]*?\*\//g, blank).split("\n").map(l => l.replace(/(^|[^:"'\\])\/\/.*$/, "$1")).join("\n") + c)
      .replace(/<!--[\s\S]*?-->/g, blank);
    const W = /\b(?:\w*(?:colour|favour|honour|humour|labour|neighbour|behaviour|flavour|rumour)\w*|centr(?:e|es|ed|ing)|metres?|theatres?|practis(?:e|es|ed|ing)|learnt|spelt|whilst|amongst|grey\w*|programmes?|judgement|skilful|fulfil|licences?|\w*(?:labell|travell|cancell|modell|levell|signall|pencill)(?:ed|ing)|(?!Promise)\w+(?:[lmnrt]is|alys)(?:e|es|ed|ing|ation)|crotchets?|quavers?|semiquavers?|minims?|semibreves?|semitones?)\b/gi;
    const found = [];
    html.split("\n").forEach((l, i) => { let m; while ((m = W.exec(l))) {
      if (l[m.index - 1] === "." || /^\s*:/.test(l.slice(m.index + m[0].length))) continue;      // a name in the code (x.licence, a key), not a word on the screen
      found.push((i + 1) + " " + m[0]);
    } });
    expect(found.length === 0, "spelling: the player's words are in US spelling (British found at line " + (found.join(", ") || "none") + ")");
  }

  if (want("tuner")) await withMic(wav("tuner", [sil(2.4), tone(60, 7, { cents: -20 }), sil(1)]), {}, async page => {
    await page.goto(URL_OF(HCB)); await page.waitForTimeout(1500); await tunerOpen(page); await page.waitForTimeout(6500);
    const note = await txt(page, "t-note"), word = await txt(page, "t-word"), msg = await txt(page, "t-msg"), cents = +(/(\d+) cents/.exec(word) || [0, -1])[1];
    expect(note === "A", "tuner: a piano C reads as A on alto (got " + note + ")");
    expect(/^Flat/.test(word) && cents >= 15 && cents <= 25, "tuner: 20 cents flat is shown as flat by 15 to 25 (got \"" + word + "\")");
    expect(await page.evaluate(() => document.querySelectorAll('[data-r="t-fing"] .fg-k.on').length) === 2, "tuner: shows the fingering of the note being played (written A: two keys down)");
    expect(/ready/.test(msg), "tuner: the microphone check finishes (\"" + msg.slice(0, 40) + "\")");
  });

  if (want("tunerlink")) await withMic(wav("tunerlink", [sil(3), tone(60, 8), sil(1)]), { viewport: { width: 390, height: 780 } }, async page => {      // 24 Dec 2026: a link in a blog post opens the tuner itself, with no code and no booklet
    const u = new URL(URL_OF("demo-when-the-saints")); ["tune", "t", "c", "code"].forEach(k => u.searchParams.delete(k)); u.searchParams.set("tuner", "alto");
    await page.goto(u.href); await page.waitForTimeout(3500);
    expect(await page.evaluate(() => !document.querySelector('[data-r="tdlg"]').hidden && !document.querySelector('[data-r="t-start"]').hidden), "tunerlink: ?tuner=alto opens the tuner with a Start button");
    await page.click('[data-r="t-start"]'); await page.waitForTimeout(6500);
    expect((await txt(page, "t-note")) === "A", "tunerlink: it names the note for the alto (a piano C reads as A)");
    await page.goto(URL_OF("demo-when-the-saints")); await page.waitForTimeout(2500);
    expect(await page.evaluate(() => document.querySelector('[data-r="tdlg"]').hidden), "tunerlink: a tune's own link doesn't open the tuner");
    if (ONE) for (const w of [390, 375, 360]) { await page.setViewportSize({ width: w, height: 780 }); await page.waitForTimeout(500);      // the Melody tab was cut to a sliver beside the three practice buttons
      const cut = await page.evaluate(() => { const v = document.querySelector('[data-r="views"]'); return v.scrollWidth - v.clientWidth; }); expect(cut <= 1, "tunerlink: both page tabs show in full at " + w + " wide (cut by " + cut + ")"); }
  });

  if (want("staff")) {      // 27 Dec 2026: the tuner's second view writes the notes on a staff
    const go = async (name, parts, inst, fn, o) => withMic(wav(name, parts), { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, ...o }, async page => {
      await calibrated(page); const u = new URL(URL_OF("demo-when-the-saints")); ["tune", "t", "c", "code"].forEach(k => u.searchParams.delete(k)); u.searchParams.set("tuner", inst); u.searchParams.set("view", "staff");
      await page.goto(u.href); await page.waitForTimeout(3200); await page.click('[data-r="t-start"]'); await page.waitForTimeout(parts.reduce((a, p) => a + p.length, 0) / SR * 1000 + 300);
      const all = await page.evaluate(() => window.AAM_STAFF.notes()); if (process.env.SHOT) await page.screenshot({ path: path.join(process.env.SHOT, name + ".png") }); await fn(page, all);
    });
    // the pretend microphone plays its file round and round, so each check looks for the tune inside what was written
    const has = (all, seq) => { const s = all.map(n => n.w).join(","), q = seq.join(","); return ("," + s + ",").includes("," + q + ","); }, near = (all, w, c) => all.some(n => n.w === w && Math.abs(n.cents - c) <= 5);
    const Cs = [0, 25, 0, -25, 0, 0, 5, 0], scale = [51, 53, 55, 56, 58, 60, 62, 63], up = 9;
    await go("staff-alto", [sil(1.2)].concat(...scale.map((m, i) => [tone(m, 0.55, { cents: Cs[i] }), sil(0.12)]), [sil(1.2)]), "alto", async (page, all) => {
      expect(has(all, scale.map(m => m + up)), "staff: a scale on the alto is written note for note as the student reads it (got " + all.map(n => n.w) + ")");
      expect(near(all, 62, 25) && near(all, 65, -25), "staff: a note 25 cents sharp sits above its line, one 25 cents flat below (" + JSON.stringify(all.map(n => [n.w, n.cents])) + ")");
      expect(/ of \d+ notes in tune/.test(await txt(page, "t-hold")), "staff: it counts the notes in tune (" + await txt(page, "t-hold") + ")");
      const fit = await page.evaluate(() => { const c = document.querySelector('[data-r="tdlg"] .kcard'); return { over: c.scrollWidth - c.clientWidth, tall: c.scrollHeight - c.clientHeight, face: getComputedStyle(document.querySelector(".t-face")).display }; });
      expect(fit.over <= 1 && fit.tall <= 1 && fit.face === "none", "staff: the card fits a phone and the needle is put away (" + JSON.stringify(fit) + ")");
      await page.click('[data-r="tv-needle"]'); expect(await page.evaluate(() => document.querySelector('[data-r="t-staff"]').hidden && getComputedStyle(document.querySelector(".t-face")).display !== "none"), "staff: one tap brings the needle back");
      await page.click('[data-r="tv-staff"]'); await page.click('[data-r="t-clear"]'); expect((await page.evaluate(() => window.AAM_STAFF.notes().length)) <= 2, "staff: Clear empties the staff");
    });
    await go("staff-again", [sil(1.2)].concat(...[1, 1, 1, 1].map(() => [tone(60, 0.4), sil(0.07)]), [sil(1.5)]), "alto", async (page, all) => expect(has(all, [69, 69, 69, 69]), "staff: the same note tongued four times is written four times (got " + all.map(n => n.w) + ")"));
    await go("staff-fast", [sil(1.2)].concat([60, 62, 64, 65, 67, 65, 64, 62, 60].map(m => tone(m, 0.16)), [sil(1.5)]), "flute", async (page, all) => expect(has(all, [60, 62, 64, 65, 67, 65, 64, 62, 60]), "staff: fast notes (160 ms) are all written (got " + all.map(n => n.w) + ")"));
    await go("staff-slur", [sil(1.2), tone(72, 0.7), tone(73, 0.7), tone(72, 0.7), sil(1.5)], "flute", async (page, all) => expect(has(all, [72, 73, 72]), "staff: a half step up and back is three notes (got " + all.map(n => n.w) + ")"));
    await go("staff-tenor", [sil(1.2), tone(44, 0.9), tone(56, 0.9), sil(1.5)], "tenor", async (page, all) => expect(has(all, [58, 70]), "staff: the tenor's low B flat is written where a tenor reads it (got " + all.map(n => n.w) + ")"));
    await go("staff-clarinet", [sil(1.2), tone(50, 0.9), tone(62, 0.9), sil(1.5)], "clarinet", async (page, all) => expect(has(all, [52, 64]), "staff: the clarinet's low E is heard and written (got " + all.map(n => n.w) + ")"));
    await go("staff-piano", [sil(1.2), tone(48, 0.9), tone(60, 0.9), tone(67, 0.9), sil(1.5)], "piano", async (page, all) => expect(has(all, [48, 60, 67]), "staff: a piano's notes, on two staves (got " + all.map(n => n.w) + ")"));
    await go("staff-quiet", [sil(4)], "alto", async (page, all) => expect(all.length === 0, "staff: a quiet room writes nothing"));
    await go("staff-wide", [sil(1.2)].concat(...[69, 71, 73, 74, 76, 78, 80, 81].map((m, i) => [tone(m, 0.5, { cents: i * 4 - 14 }), sil(0.1)]), [sil(1.2)]), "flute", async (page, all) => expect(has(all, [69, 71, 73, 74, 76, 78, 80, 81]), "staff: on a computer too (got " + all.map(n => n.w) + ")"), { viewport: { width: 1280, height: 800 } });
  }

  if (want("flute")) await withMic(wav("flute", [sil(2.4), tone(69, 7), sil(1)]), {}, async page => {      // a flute booklet line: the flute's own fingering chart, read at concert pitch
    await page.goto(URL_OF("flute-beginner-hot-cross-buns")); await page.waitForTimeout(1500);
    expect(/Flute/.test(await page.evaluate(() => (document.querySelector(".who") || document.querySelector('[data-r="who"]') || document.body).textContent)), "flute: the page says it is a flute tune");
    await tunerOpen(page); await page.waitForTimeout(6500);
    const note = await txt(page, "t-note"), fg = await page.evaluate(() => ({ on: document.querySelectorAll('[data-r="t-fing"] .fg-k.on').length, all: document.querySelectorAll('[data-r="t-fing"] .fg-k').length }));
    expect(note === "A", "flute: a piano A reads as A (got " + note + ")");
    expect(fg.all === 12 && fg.on === 4, "flute: the tuner shows the flute fingering for A: thumb, two fingers and the right pinky (" + JSON.stringify(fg) + ")");
  });

  if (want("mic")) {
    await withMic(wav("dead", [sil(9)], 0), {}, async page => {      // a microphone that is on but sends pure silence (an iPad whose sound engine never woke up)
      await page.addInitScript(() => { window.__ev = []; window.gtag = function (a, n) { if (a === "event") window.__ev.push(n); }; });
      await page.goto(URL_OF(HCB)); await page.waitForTimeout(1500); await tunerOpen(page); await page.waitForTimeout(4500);
      const msg = await txt(page, "t-msg");
      expect(/no sound is reaching the player/.test(msg) && !/Step 2|ready/.test(msg), "microphone check: a silent microphone is reported and never passes as a quiet room (\"" + msg.slice(0, 50) + "\")");
      const ev = await page.evaluate(() => window.__ev);
      expect(ev.includes("aam_mic_silent"), "microphone check: Analytics hears about a silent microphone");
    });
    await withMic(wav("handover", played(hcb, 0.55, 0.12)), {}, async page => {      // the first-time check hands the SAME live microphone to Learn mode: no second start
      await page.addInitScript(() => { const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__gum = 0; navigator.mediaDevices.getUserMedia = c => { window.__gum++; return g(c); }; });
      await page.addInitScript(() => { try { localStorage.setItem("aam-ear", JSON.stringify({ floor: 0.01, off: 0, at: 1 })); } catch (e) {} });
      await page.goto(URL_OF(HCB)); await page.waitForTimeout(1500);
      await tunerOpen(page); await page.waitForTimeout(900); await page.click('[data-r="t-close"]'); await page.waitForTimeout(150);
      await learnTap(page); await page.waitForTimeout(1200);
      const st = await page.evaluate(() => ({ gum: window.__gum, bar: !document.querySelector('[data-r="learn-bar"]').hidden }));
      expect(st.gum === 1 && st.bar, "microphone: going from the tuner straight into Learn mode keeps one live microphone (" + JSON.stringify(st) + ")");
    });
  }

  if (want("learnfix")) {                                   // 19 Dec 2026, Alex's new student: the fingering card covered the note on the right, and Play under Learn stopped Learn
    const HCB = "sax-beginner-alto-hot-cross-buns", hcb = tune(HCB).sections[0].learn.filter(m => m >= 0);
    await withMic(wav("fixfing", played(hcb, 0.6, 0.35)), { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async page => {
      await calibrated(page); await page.addInitScript(() => { try { localStorage.setItem("aam-fing", "1"); } catch (e) {} });
      await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600);
      const vis = () => page.evaluate(() => ["play", "p-play"].map(r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return !!e && getComputedStyle(e).visibility !== "hidden" && !!e.offsetParent; }));
      const before = await vis();
      await learnTap(page); await page.waitForTimeout(700);
      const during = await vis(), where = await txt(page, "now-where"), word = await txt(page, "p-play-t");
      let samples = 0, covered = [], t0 = Date.now(), done = false;
      while (Date.now() - t0 < 30000 && !done) {
        await page.waitForTimeout(120);
        const s = await page.evaluate(() => { const b = document.querySelector('[data-r="learn-fing"]'), n = document.querySelector("#aam-play .score .lr-now"), m = document.querySelector('[data-r="learn-msg"]').textContent;
          if (!n || b.hidden) return { m }; const a = b.getBoundingClientRect(), r = n.getBoundingClientRect();
          return { m, hit: a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top, x: Math.round(r.left), side: b.getAttribute("data-side") }; });
        if (s.hit !== undefined) { samples++; if (s.hit) covered.push(s.x + "/" + s.side); }
        done = LEARNT.test(s.m);
      }
      expect(samples > 10 && !covered.length && done, "Learn on a phone with Fingering on: the fingering card never covers the note to play, right side included (" + samples + " looks, covered at " + (covered.slice(0, 5).join(", ") || "none") + ")");
      expect(before[1] && !during[0] && during[1] && word === "Stop" && /^Listening\. Your turn/.test(where), "Learn: the one big button says Stop while Learn listens, so nothing else can start (top Play, bottom Play: before " + before + ", during " + during + ", '" + where + "')");
      await page.keyboard.press("Space"); await page.waitForTimeout(200);
      const after = await vis(), now = await page.evaluate(() => document.querySelector('[data-r="m-play"]').getAttribute("aria-pressed"));
      expect(after[1] && now === "true", "Learn: Play is chosen by itself when the line is finished, so 'Now tap Play' works (" + after + ")");
    });
    await withMic(wav("fixstop", [sil(6)]), {}, async page => {
      await calibrated(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600);
      await learnTap(page); await page.waitForTimeout(700);
      await page.keyboard.press("Space"); await page.waitForTimeout(400);
      const st = await page.evaluate(() => ({ bar: !document.querySelector('[data-r="learn-bar"]').hidden, lbl: document.querySelector('#aam-play [data-r="play"]').getAttribute("aria-label") }));
      await learnTap(page); await page.waitForTimeout(400);
      const back = await page.evaluate(() => ({ cls: document.querySelector("#aam-play").classList.contains("is-learning"), where: document.querySelector('[data-r="now-where"]').textContent }));
      expect(st.bar && st.lbl === "Play" && !back.cls && !/^Listening/.test(back.where), "Learn: the space bar does not start the band while Learn listens; Stop brings Play back (" + JSON.stringify(st) + " " + JSON.stringify(back) + ")");
    });
  }
  if (want("learn")) {
    const withWrong = [sil(1.5)]; hcb.forEach((m, i) => { if (i === 1) withWrong.push(tone(63, 0.9), sil(0.15)); withWrong.push(tone(m, 0.55), sil(0.12)); }); withWrong.push(sil(3));
    await withMic(wav("clean", withWrong), {}, async page => {
      const r = await learnRun(page, HCB, 15000);
      expect(r.done, "Learn, clean playing: the line is finished");
      expect(r.said.some(m => /^You played C\. This note is A\./.test(m)), "Learn: a wrong note is named as the instrument reads it");
      expect(r.said.filter(m => WRONG.test(m)).length === 1, "Learn: no false wrong-note message (" + r.said.filter(m => WRONG.test(m)).join(" / ") + ")");
    });
    const held = [sil(1.5)]; for (let i = 0; i < hcb.length;) { let j = i; while (hcb[j + 1] === hcb[i]) j++; held.push(tone(hcb[i], 0.7 + 1.4 * (j - i), { cents: -25, amp: 0.06 }), sil(0.1)); i = j + 1; } held.push(sil(3));
    await withMic(wav("poor", held, 0.012), {}, async page => {
      const r = await learnRun(page, HCB, 20000);
      expect(r.done, "Learn, weak noisy microphone, 25 cents flat, repeated notes slurred: the line is finished");
      expect(!r.said.some(m => WRONG.test(m)), "Learn, weak microphone: no false wrong-note message");
    });
    // One tap: Learn starts with no microphone check, and works out the room and the player's tuning by itself.
    await withMic(wav("fresh", played(hcb, 0.55, 0.12)), {}, async page => {
      const r = await learnRun(page, HCB, 15000, true);
      const st = await page.evaluate(() => ({ dlg: document.querySelector('[data-r="tdlg"]').hidden, cal: JSON.parse(localStorage.getItem("aam-ear") || "null") }));
      expect(r.done && st.dlg && !r.said.some(m => /Step 1|stay quiet/.test(m)), "one-tap Learn: a new device goes straight into Learn, no microphone check, and finishes the line");
      expect(st.cal && st.cal.auto && st.cal.at > 0 && Math.abs(st.cal.off) <= 8 && st.cal.floor >= 0.006 && st.cal.floor <= 0.02, "one-tap Learn: the level and tuning it worked out are kept for next time (" + JSON.stringify(st.cal) + ")");
    });
    await withMic(wav("freshpoor", held, 0.012), {}, async page => {
      const r = await learnRun(page, HCB, 20000, true);
      const cal = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-ear") || "null"));
      expect(r.done && !r.said.some(m => WRONG.test(m)), "one-tap Learn, weak noisy microphone, 25 cents flat: finished with no false wrong-note message");
      expect(cal && cal.auto && cal.off <= -12 && cal.off >= -35, "one-tap Learn: it notices the player sits flat (" + (cal && cal.off) + " cents)");
    });
    await withMic(wav("freshsilent", [sil(20)], 0.004), {}, async page => {      // a room where nothing is played: after twelve seconds the check is offered, never before
      await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600); await learnTap(page); await page.waitForTimeout(6000);
      const early = await page.evaluate(() => !document.querySelector('[data-r="learn-check"]').hidden);
      await page.waitForTimeout(8500);
      const late = await page.evaluate(() => ({ btn: !document.querySelector('[data-r="learn-check"]').hidden, msg: document.querySelector('[data-r="learn-msg"]').textContent }));
      expect(!early && late.btn && /can't hear a note yet/.test(late.msg), "one-tap Learn: silence for twelve seconds brings \"I can't hear a note yet\" and a Check microphone button (" + late.msg.slice(0, 40) + ")");
      await page.click('[data-r="learn-check"]'); await page.waitForTimeout(900);
      const t = await page.evaluate(() => ({ dlg: !document.querySelector('[data-r="tdlg"]').hidden, msg: document.querySelector('[data-r="t-msg"]').textContent, bar: document.querySelector('[data-r="learn-bar"]').hidden }));
      expect(t.dlg && /Step 1 of 2/.test(t.msg) && t.bar, "one-tap Learn: Check microphone opens the full two-step check");
    });
    // A clean Learn bar: one line and Fingering at the start; Skip only for a note that will not go; Start again and Next line at the end.
    const stuck = [sil(1.5), tone(hcb[0], 0.55), sil(0.12)]; for (let k = 0; k < 4; k++) stuck.push(tone(63, 0.9), sil(0.3)); hcb.slice(1).forEach(m => stuck.push(tone(m, 0.55), sil(0.12))); stuck.push(sil(3));
    await withMic(wav("cleanbar", stuck), { ...devices["iPhone 13"] }, async page => {
      await calibrated(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600); await learnTap(page); await page.waitForTimeout(700);
      const seen = () => page.evaluate(() => [...document.querySelectorAll('#aam-play [data-r="learn-bar"] button')].filter(e => !e.hidden && e.offsetParent).map(e => e.textContent.trim()));
      const s0 = await seen(), msg0 = await txt(page, "learn-msg"), lbl = await page.evaluate(() => document.querySelector('[data-r="p-play-t"]').textContent);
      expect(s0.join("|") === "Fingering" && /^Your turn\. Play the note in the blue cloud: B\.$/.test(msg0) && /Stop/.test(lbl), "Learn bar: it starts with one short line and only the Fingering button; the big button reads Stop (" + s0.join(", ") + " / " + msg0 + ")");
      let skipAt = null, t0 = Date.now(); while (Date.now() - t0 < 9000 && !skipAt) { await page.waitForTimeout(200); if ((await seen()).includes("Skip note")) skipAt = await txt(page, "learn-msg"); }
      expect(!!skipAt && /This note is A/.test(skipAt), "Learn bar: Skip note appears after three wrong tries at the same note (" + (skipAt || "never").slice(0, 40) + ")");
      let end = null; t0 = Date.now(); while (Date.now() - t0 < 14000 && !end) { await page.waitForTimeout(250); if (LEARNT.test(await txt(page, "learn-msg"))) end = await seen(); }
      expect(!!end && end.includes("Start again") && end.includes("Next line ›") && !end.includes("Skip note") && !end.includes("Stop"), "Learn bar: when the line is finished it offers Start again and Next line (" + (end || []).join(", ") + ")");
      await page.waitForTimeout(400);
      const cut = await page.evaluate(() => { const sc = document.querySelector("#aam-play .score"), box = sc.getBoundingClientRect(); return [...sc.querySelectorAll(".abcjs-note, .abcjs-staff")].filter(n => { const r = n.getBoundingClientRect(); return r.height > 0 && (r.bottom > box.bottom + 1 || r.top < box.top - 1); }).length + (sc.scrollHeight > sc.clientHeight + 2 ? 100 : 0); });
      expect(cut === 0, "Learn bar: when the finished message makes the bar taller, no line of music is cut off (" + cut + ")");
      const t1 = await txt(page, "title"); await page.click('[data-r="learn-next"]'); await page.waitForTimeout(2500); const t2 = await txt(page, "title");
      expect(t1 !== t2 && /^6 /.test(t2.trim()) && await page.evaluate(() => document.querySelector('[data-r="learn-bar"]').hidden), "Learn bar: Next line opens the next line of the booklet and closes Learn (" + t2.trim() + ")");
      await learnTap(page); await page.waitForTimeout(700); await learnTap(page); await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.querySelector('[data-r="learn-bar"]').hidden && document.querySelector('[data-r="learn-btn"]').getAttribute("aria-pressed") === "false"), "Learn bar: tapping the big button (now Stop) stops Learn");
    });
    await withMic(wav("cleanphone", played(hcb, 0.55, 0.12)), { ...devices["iPhone 13"] }, async page => {      // as Alex played it: no wrong notes, so nothing else has laid the page out again
      const r = await learnRun(page, HCB, 15000); await page.waitForTimeout(500);
      const cut = await page.evaluate(() => { const sc = document.querySelector("#aam-play .score"), svg = sc.querySelector("svg"), box = sc.getBoundingClientRect(), g = svg.getBoundingClientRect(); return { svgCut: Math.round(g.bottom - box.bottom), scroll: sc.scrollHeight - sc.clientHeight }; });
      expect(r.done && cut.svgCut <= 1 && cut.scroll <= 2, "Learn bar: after a clean run on a phone the finished message does not cut off the music (" + JSON.stringify(cut) + ")");
    });
    const LOW = "sax-beginner-tenor-pinky-push-ups", low = tune(LOW).sections[0].learn.filter(m => m >= 0);
    await withMic(wav("low", played(low, 0.6, 0.12)), {}, async page => { const r = await learnRun(page, LOW, 14000); expect(r.done, "Learn, tenor low notes (down to written low C): the line is finished"); });
    const KEY = "sax-welcome-alto-arpeggios-4ths", kt = tune(KEY), ks = kt.sections[0].rh.slice().sort((a, b) => a[0] - b[0]).map(e => e[1] + (kt.start_key || 0));
    await withMic(wav("key", played(ks, 0.5, 0.12)), {}, async page => {
      const r = await learnRun(page, KEY, 18000);
      expect(r.done && r.green === ks.length, "Learn works on a Welcome Booklet exercise in a shifted key, with no note list in the file (" + r.green + " of " + ks.length + " green)");
    });
    const miss = [sil(1.5), tone(63, 0.9), sil(0.3), tone(64, 0.9), sil(0.3), tone(63, 0.9), sil(2.2)].concat(...hcb.map(m => [tone(m, 0.55), sil(0.12)]), [sil(3)]);
    await withMic(wav("miss", miss), {}, async page => {      // three wrong notes first: the fingering must appear by itself, and Analytics must hear about the session
      await page.addInitScript(() => { window.__ev = []; window.gtag = function (a, n) { if (a === "event") window.__ev.push(n); }; });
      await calibrated(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600); await learnTap(page); await page.waitForTimeout(900);
      await page.evaluate(() => { const sc = document.querySelector('#aam-play [data-r="score"]'); sc.querySelector("svg").__kept = 1; window.__barH = document.querySelector('[data-r="learn-bar"]').offsetHeight; });
      await page.waitForTimeout(4700);
      const f = await page.evaluate(() => { const b = document.querySelector('[data-r="learn-fing"]'); return { shown: !b.hidden, keys: b.querySelectorAll(".fg-k.on").length, cap: (b.querySelector("small") || {}).textContent }; });
      const drop = await page.evaluate(() => { const b = document.querySelector('[data-r="learn-fing"]').getBoundingClientRect(), bar = document.querySelector('[data-r="learn-bar"]'), r = bar.getBoundingClientRect(), svg = document.querySelector('#aam-play [data-r="score"] svg');
        return { same: svg.__kept === 1, barH: bar.offsetHeight === window.__barH, under: b.top >= r.bottom - 1, inView: b.top >= 0 && b.bottom <= window.innerHeight && b.left >= 0 && b.right <= document.documentElement.clientWidth, fixed: getComputedStyle(document.querySelector('[data-r="learn-fing"]')).position }; });
      expect(drop.same && drop.barH && drop.under && drop.inView && drop.fixed === "fixed", "Learn: the fingering drops down over the music; the Learn bar keeps its height and the page is not laid out again (" + JSON.stringify(drop) + ")");
      await page.evaluate(() => { const bar = document.querySelector('[data-r="learn-bar"]'); document.documentElement.style.minHeight = "3000px"; window.scrollTo(0, bar.getBoundingClientRect().bottom + window.scrollY + 40); }); await page.waitForTimeout(250);
      const top = await page.evaluate(() => { const b = document.querySelector('[data-r="learn-fing"]'); const r = b.getBoundingClientRect(), bar = document.querySelector('[data-r="learn-bar"]').getBoundingClientRect(); return { hidden: b.hidden, top: Math.round(r.top), barGone: bar.bottom < 0, barBottom: Math.round(bar.bottom) }; });
      expect(top.hidden || (top.barGone ? top.top >= 0 && top.top <= 12 : top.top >= top.barBottom - 1), "Learn: the fingering follows the Learn bar, and sits at the top of the screen when the bar is scrolled out of sight (" + JSON.stringify(top) + ")");
      await page.evaluate(() => window.scrollTo(0, 0));
      expect(f.shown && f.keys === 1 && /^B/.test(f.cap || ""), "Learn: after two misses the fingering for the note appears (written B: one key down) (" + JSON.stringify(f) + ")");
      await page.waitForTimeout(12000);
      const ev = await page.evaluate(() => window.__ev);
      expect(["aam_open", "aam_learn_start", "aam_fingering", "aam_learn_done"].every(n => ev.includes(n)), "Analytics hears about Learn mode: start, fingering shown, finished (" + ev.join(", ") + ")");
    });
    await withMic(wav("voice", [sil(1.5), tone(59, 1.6), sil(0.4), tone(62, 1.0), sil(3)]), {}, async page => {
      const r = await learnRun(page, HCB, 6000);
      expect(r.said.some(m => /^You played A♭/.test(m)) && r.green === 1, "Learn: a sung piano B is refused for alto's written B, a piano D is accepted");
    });
  }

  const b = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const open = async (opts, slug) => { const ctx = await b.newContext({ acceptDownloads: true, ...opts }); await wire(ctx); const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.goto(URL_OF(slug)); await page.waitForTimeout(1700); return page; };

  if (want("cloud")) {
    const page = await open({ viewport: { width: 1280, height: 800 } }, "sax-beginner-alto-rain-rain-go-away"), seen = [];
    await page.click('[data-r="p-play"]'); const t1 = Date.now();
    while (Date.now() - t1 < 12000) {
      await page.waitForTimeout(110);
      const v = await page.evaluate(() => { const e = document.querySelector(".score .lr-now"), c = e && e.getAttribute("class"); return e ? /mm(\d+)/.exec(c)[1] + "." + /abcjs-n(\d+)/.exec(c)[1] + (document.querySelector(".score .lr-line") ? "" : "!") : ""; });
      if (v && seen[seen.length - 1] !== v) seen.push(v);
    }
    expect(seen.length >= 8 && !seen.some(v => /!/.test(v)), "playback: the blue cloud moves note by note (" + seen.length + " notes followed)");
    expect(seen.join() === seen.slice().sort((x, y) => x.split(".")[0] - y.split(".")[0] || x.split(".")[1] - y.split(".")[1]).join(), "playback: the cloud only moves forward");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
    expect(await page.evaluate(() => !document.querySelector(".score .lr-line")), "playback: the cloud goes away when the music stops");
    await page.context().close();
  }

  if (want("contents")) {
    const page = await open({ viewport: { width: 1280, height: 800 } }, "sax-beginner-alto-away-in-a-manger");
    await page.click('[data-r="title"]'); await page.waitForTimeout(300);
    const rows = () => page.evaluate(() => [...document.querySelectorAll(".toc-row")].filter(r => !r.hidden).map(r => r.dataset.n + " " + r.querySelector("b").textContent));
    expect(await page.evaluate(() => { const l = document.querySelector('[data-r="toc-list"]'), c = l.querySelector('[aria-current]').getBoundingClientRect(), q = l.getBoundingClientRect(); return c.top >= q.top && c.bottom <= q.bottom; }), "contents: opens at the line being played");
    await page.fill('[data-r="toc-q"]', "45"); let r = await rows(); expect(r.length === 1 && /^45 /.test(r[0]), "contents: a number finds that line (" + r.join(", ") + ")");
    await page.fill('[data-r="toc-q"]', "claire"); r = await rows(); expect(r.length === 1 && /Claire/.test(r[0]), "contents: a name finds the tune, accents ignored");
    await page.fill('[data-r="toc-q"]', "zzz"); expect((await rows()).length === 0 && await page.evaluate(() => !document.querySelector(".toc-none").hidden), "contents: nothing found says so");
    await page.fill('[data-r="toc-q"]', ""); await page.click(".toc-chips button:nth-child(6)"); await page.waitForTimeout(200);
    expect(await page.evaluate(() => { const l = document.querySelector('[data-r="toc-list"]'), q = l.getBoundingClientRect(), r = [...l.querySelectorAll(".toc-row")].find(r => r.getBoundingClientRect().top >= q.top + 20); return r && r.dataset.g === "5"; }), "contents: a chapter chip jumps to that chapter");
    await page.fill('[data-r="toc-q"]', "hot cross"); await page.press('[data-r="toc-q"]', "Enter"); await page.waitForTimeout(1500);
    expect(/Hot Cross Buns/.test(await txt(page, "title")), "contents: Enter opens the first match");
    await page.context().close();
  }

  if (want("pdf")) for (const p of index.pdfs.filter(p => p.file)) {
    const shares = index.pdfs.some(q => q.id !== p.id && index.pdfs.indexOf(q) < index.pdfs.indexOf(p) && q.tunes.includes(p.tunes[0]));   // a second shelf over another booklet's tunes (the Starter Pack)
    const ctx0 = await b.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 800 } }); await wire(ctx0);
    if (shares) await ctx0.addInitScript(id => { try { if (!localStorage.getItem("aam-library")) localStorage.setItem("aam-library", JSON.stringify({ pdfs: [id] })); } catch (e) {} }, p.id);   // a student who unlocked THIS booklet
    const page = await ctx0.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.goto(URL_OF(p.tunes[0])); await page.waitForTimeout(1700);
    await page.click('[data-r="title"]'); await page.waitForTimeout(300);
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 25000 }).catch(() => null), page.click("[data-dl]")]);
    let good = false; if (dl) { const f = path.join(TMP, p.id + ".pdf"); await dl.saveAs(f); const fd = fs.openSync(f, "r"), head = Buffer.alloc(5); fs.readSync(fd, head, 0, 5, 0); fs.closeSync(fd); good = head.toString() === "%PDF-" && fs.statSync(f).size === p.file.size; }
    expect(good, "PDF download: " + p.id + " arrives, opens with the code and is the size the catalog says" + (dl ? "" : " (nothing arrived: " + (await page.evaluate(() => (document.querySelector(".toc-dl-msg") || {}).textContent)) + ")"));
    await page.context().close();
  }

  if (want("pdf")) {                                      // the "download the booklet" link in an email: ...&pdf=1 opens the list with the PDF button first
    const ctx0 = await b.newContext({ acceptDownloads: true, ...devices["iPhone 13"] }); await wire(ctx0);
    const page = await ctx0.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto(URL_OF("sax-beginner-alto-count-then-play") + "&pdf=1"); await page.waitForTimeout(2500);
    const st = await page.evaluate(() => { const toc = document.querySelector('[data-r="toc"]'), box = document.querySelector(".toc-dl"), list = document.querySelector('[data-r="toc-list"]'), btn = document.querySelector("[data-dl]");
      const r = btn && btn.getBoundingClientRect(); return { open: toc && !toc.hidden, hi: !!box && box.classList.contains("hi"), above: !!r && (list.offsetParent === null ? !document.querySelector('[data-r="toc-q"]').offsetParent : r.bottom <= list.getBoundingClientRect().top + 1), seen: !!r && r.top >= 0 && r.bottom <= innerHeight, label: btn && btn.textContent, url: location.search }; });
    expect(st.open && st.hi, "PDF link: &pdf=1 opens the contents with the download button marked");
    expect(st.above && st.seen && /Download the booklet \(PDF\)/.test(st.label || ""), "PDF link: the download card shows the button and no list or search, on a phone screen");
    expect(!/pdf=|c=/.test(st.url), "PDF link: the code and the pdf flag leave the address bar");
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 25000 }).catch(() => null), page.click("[data-dl]")]);
    expect(!!dl, "PDF link: the button downloads the booklet");
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => document.querySelector(".toc-next").classList.contains("go")), "PDF link: after the download, \"Now play along\" becomes the main button");
    await page.click(".toc-next"); await page.waitForTimeout(400);
    const t1 = await page.evaluate(() => { const t = document.querySelector("#aam-play .tour"), on = document.querySelector("#aam-play .tour-on"), r = t && t.getBoundingClientRect(); return { toc: document.querySelector('[data-r="toc"]').hidden, tour: !!t, on: on && on.dataset.r, fits: !!r && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, text: t && t.textContent }; });
    expect(t1.toc && t1.tour && t1.on === "inst-name" && t1.fits && /written for alto saxophone/.test(t1.text) && /Reply to the email/.test(t1.text), "tour: leaving the download card starts the tour at the instrument, naming it, on the screen (" + JSON.stringify(t1).slice(0, 160) + ")");
    const order = ["inst-name"]; for (let k = 0; k < 5; k++) { await page.click('#aam-play .tour [data-tour="next"]'); await page.waitForTimeout(150); order.push(await page.evaluate(() => (document.querySelector("#aam-play .tour-on") || { dataset: {} }).dataset.r)); }
    expect(order.join(" ") === "inst-name m-learn p-play p-bpm next-line title", "tour: the notes come in practice order: instrument, Learn, Play, tempo, Next, the title (" + order.join(", ") + ")");
    let stepsSeen = 6; for (let k = 0; k < 6 && await page.$("#aam-play .tour"); k++) { await page.click('#aam-play .tour [data-tour="next"]'); await page.waitForTimeout(150); if (await page.$("#aam-play .tour")) stepsSeen++; }
    expect(stepsSeen >= 6 && !(await page.$("#aam-play .tour")) && !(await page.$("#aam-play .tour-on")), "tour: " + stepsSeen + " steps, then it is gone and nothing stays marked");
    const nx = await page.evaluate(() => { const b = document.querySelector('#aam-play [data-r="next-line"]'), r = b.getBoundingClientRect(); return { seen: !b.hidden && r.width > 0 && r.right <= innerWidth && r.top >= 0, t: document.querySelector('#aam-play [data-r="title"]').textContent }; });
    await page.click('#aam-play [data-r="next-line"]'); await page.waitForTimeout(2500);
    const t2 = await page.textContent('#aam-play [data-r="title"]');
    expect(nx.seen && /^1 /.test(nx.t) && /^2 /.test(t2), "next: the Next button beside Learn and Tuner opens the next line of the booklet (" + nx.t.trim() + " -> " + t2.trim() + ")");
    await page.click('[data-r="title"]'); await page.waitForTimeout(300);
    expect(await page.evaluate(() => !document.querySelector(".toc-dl").classList.contains("hi") && !document.querySelector(".toc-card").classList.contains("pdf-only") && !!document.querySelector('[data-r="toc-list"]').offsetParent), "PDF link: opening the list from the title is the ordinary list");
    await page.click('[data-r="toc-close"]'); await page.reload(); await page.waitForTimeout(2500);
    expect(!(await page.$("#aam-play .tour")), "tour: it shows once for a device, and never by itself on a teacher's device");
    await page.goto(URL_OF("sax-beginner-alto-count-then-play") + "&tour=1"); await page.waitForTimeout(3600);
    expect(!!(await page.$("#aam-play .tour")), "tour: &tour=1 shows it again");
    await page.click('#aam-play .tour [data-tour="skip"]'); expect(!(await page.$("#aam-play .tour")), "tour: Skip closes it");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(600); await page.click('[data-r="p-play"]');
    if (process.env.AAM_STARTER) {                           // a real newcomer: a Starter Pack code and nothing else (the code is given on the command line, never stored)
      const c2 = await b.newContext({ ...devices["iPhone 13"] }); await wire(c2); const p2 = await c2.newPage();
      await p2.goto("https://alexattardmusic.com/play/?t=sax-beginner-alto-count-then-play&c=" + encodeURIComponent(process.env.AAM_STARTER)); await p2.waitForTimeout(4200);
      expect(!!(await p2.$("#aam-play .tour")), "tour: a newcomer with a Starter Pack code sees it without asking"); await c2.close();
    }
    await page.context().close();
  }

  if (want("bar")) {
    for (const [name, opts, slug] of [["phone", { ...devices["iPhone 13"] }, HCB], ["small phone", { viewport: { width: 360, height: 700 } }, "sax-beginner-alto-rain-rain-go-away"],
                                      ["tablet", { viewport: { width: 820, height: 1100 } }, "sax-welcome-alto-long-tones-down"], ["laptop", { viewport: { width: 1280, height: 800 } }, HCB]]) {
      const page = await open(opts, slug);
      const r = await page.evaluate(() => {
        const bar = document.querySelector('[data-r="pbar"]').getBoundingClientRect(), pl = document.querySelector('[data-r="p-play"]').getBoundingClientRect();
        const kids = [...document.querySelectorAll('[data-r="pbar"] button, [data-r="pbar"] input')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
        return { off: Math.round(pl.left + pl.width / 2 - bar.left - bar.width / 2), out: kids.some(k => k.right > bar.right + 1 || k.left < bar.left - 1),
                 lap: kids.some((a, i) => kids.some((q, j) => j > i && a.left < q.right - 1 && q.left < a.right - 1 && a.top < q.bottom - 1 && q.top < a.bottom - 1 && !(a.width > q.width * 3))) };
      });
      expect(Math.abs(r.off) <= 1 && !r.out && !r.lap, "play bar on a " + name + ": Play in the middle, nothing overlapping or cut off");
      const who = await page.evaluate(() => { const e = document.querySelector('[data-r="subtitle"]'), i = e.querySelector(".inst-ic svg"), h = document.querySelector('[data-r="title"]').getBoundingClientRect(), b = e.getBoundingClientRect();
        return { kind: e.getAttribute("data-inst"), name: e.textContent.trim(), icon: !!i && i.getBoundingClientRect().width >= 16, inside: b.right <= innerWidth + 1 && (b.top >= h.bottom - 4 || b.left >= h.right) }; });
      expect(who.kind === "sax" && who.name === "Alto saxophone" && who.icon && who.inside, "under or beside the title on a " + name + ": the saxophone icon and \"Alto saxophone\", nothing else, not cut off");
      if (name === "phone") {
        await page.click('[data-r="p-bpm"]'); await page.waitForTimeout(400);
        await page.keyboard.type("104"); await page.waitForTimeout(150); await page.click('[data-r="tp-close"]'); await page.waitForTimeout(150);
        expect((await txt(page, "p-bpm")) === "104", "tempo on a phone: tap the number, type 104");
      }
      await page.context().close();
    }
  }
  const HAS_STYLES = fs.readFileSync(path.resolve(ROOT, process.argv.includes("--file") ? process.argv[process.argv.indexOf("--file") + 1] : "player/aam-player.html"), "utf8").includes('data-r="stdlg"');
  if (want("style") && !HAS_STYLES) console.log("  (style checks skipped: this copy of the player has no band styles)");
  if (want("style") && HAS_STYLES) {                        // band styles: the picker, each style sounds, the choice is remembered, exercises have none
    const TEN = fs.readdirSync(path.join(ROOT, "tunes")).map(f => f.replace(/\.json$/, "")).find(sl => { const t = tune(sl); return t.instrument === "tenor" && (!t.style || t.style === "swing"); });
    const ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx); const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.addInitScript(() => { window.__starts = 0; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { window.__starts++; return o.apply(this, arguments); }; });
    await page.goto(URL_OF(TEN)); await page.waitForTimeout(2200);
    const ids = await (async () => { await page.click('[data-r="style-btn"]'); const x = await page.$$eval('[data-r="st-list"] button', bs => bs.map(e => e.dataset.id)); await page.click('[data-r="st-close"]'); return x; })();
    expect(ids.length >= 5 && ids[0] === "swing", "style picker: lists the styles, Medium Swing first (" + ids.length + ")");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(7000);
    for (const id of ids) {
      await page.click('[data-r="style-btn"]'); await page.click('[data-r="st-list"] button[data-id="' + id + '"]'); await page.click('[data-r="st-close"]');
      const a0 = await page.evaluate(() => window.__starts); await page.waitForTimeout(3500); const n = await page.evaluate(() => window.__starts) - a0;
      const fit = await page.evaluate(() => { const p = document.querySelector('[data-r="style-btn"]').getBoundingClientRect(), all = [...document.querySelectorAll("#aam-play .head button, #aam-play .head a")].filter(e => e.offsetParent && !e.closest('[data-r="subtitle"]')).map(e => e.getBoundingClientRect());
        return p.right <= innerWidth && !all.some(r => p.right > r.left + 1 && p.left < r.right - 1 && p.bottom > r.top + 1 && p.top < r.bottom - 1); });
      expect(n >= 12, "style " + id + ": the band plays (" + n + " sounds in 3.5 s)");
      expect(fit, "style " + id + ": its name fits beside the instrument on a phone");
    }
    await page.click('[data-r="p-play"]');
    await page.click('[data-r="style-btn"]'); await page.click('[data-r="st-list"] button[data-id="bossa"]'); await page.click('[data-r="st-close"]');
    await page.reload(); await page.waitForTimeout(2200);
    expect((await page.textContent('[data-r="style-btn"]')) === "Bossa Nova", "style: the choice is remembered for the tune");
    await page.goto(URL_OF(HCB)); await page.waitForTimeout(1800);
    expect(!(await page.$('[data-r="style-btn"]')), "style: an exercise with a click has no style picker");
    expect(!ids.some(id => /^waltz/.test(id)), "style: a tune in 4/4 is not offered a waltz");
    const WALTZ = "going-home-alto-arpeggios", html = await page.content();
    const TESTCOPY = /var PLAYER_VERSION = "test copy"/.test(html), isBeta = id => new RegExp("\\b" + id + ":\\s*\\{ name: \"[^\"]+\", beta: true").test(html);
    if (html.includes('jballad:')) {                          // Jazz Ballad (24 Nov): offered in the test copy; in a released copy only once its beta flag is gone
      const wantJB = TESTCOPY || !isBeta("jballad");
      expect(ids.includes("jballad") === wantJB, "jazz ballad: " + (wantJB ? "in" : "not in") + " the style picker of a 4/4 band tune (" + ids.join(", ") + ")");
    }
    if (html.includes('gospel:')) {                           // Gospel Shuffle (25 Nov): a 12/8 feel; offered in the test copy; in a released copy only once its beta flag is gone
      const wantGS = TESTCOPY || !isBeta("gospel");
      expect(ids.includes("gospel") === wantGS, "gospel shuffle: " + (wantGS ? "in" : "not in") + " the style picker of a 4/4 band tune (" + ids.join(", ") + ")");
    }
    if (html.includes("ebassLoad")) {                         // the electric bass (27 Nov): a second sound folder, sounds/v3, fetched only when a style asks for it
      const V3 = path.join(ROOT, "sounds", "v3"), man = fs.existsSync(path.join(V3, "manifest.json")) ? JSON.parse(fs.readFileSync(path.join(V3, "manifest.json"), "utf8")) : null, miss = [];
      if (man && man.ebass) for (const m of man.ebass.notes) for (let l = 1; l <= man.ebass.layers; l++) for (let r = 1; r <= man.ebass.rr; r++) if (!fs.existsSync(path.join(V3, "e-" + m + "-" + l + "-" + r + ".mp3"))) miss.push("e-" + m + "-" + l + "-" + r);
      expect(!!(man && man.ebass && man.ebass.notes.length >= 12) && !miss.length && (man.credits || []).some(c => /CC0/.test(c.licence)), "electric bass: every sound the v3 list names is in sounds/v3, with its credit (" + (man ? miss.length + " missing" : "no list") + ")");
      const run = async (released, extra) => {              // play a band tune for a while: what was fetched from sounds/v3, and how many electric bass notes sounded (they are the only one-channel sounds 3.5 s long)
        const c = await b.newContext({ ...devices["iPhone 13"] }); await wire(c);
        if (released) await c.route(/release\/player\.html/, r => r.fulfill({ body: html0.replace('var PLAYER_VERSION = "test copy"', 'var PLAYER_VERSION = "9.9"'), contentType: "text/plain; charset=utf-8", headers: { "access-control-allow-origin": "*" } }));
        const p = await c.newPage(), got = []; p.on("request", r => { if (/\/sounds\/v3\//.test(r.url())) got.push(r.url().replace(/.*\//, "")); }); p.on("pageerror", e => expect(false, "script error: " + e.message));
        await p.addInitScript(() => { window.__eb = 0; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { const u = this.buffer; if (u && u.numberOfChannels === 1 && u.duration > 3.3 && u.duration < 3.7) window.__eb++; return o.apply(this, arguments); }; });
        await p.goto(URL_OF(TEN) + extra); await p.waitForTimeout(2200); await p.click('[data-r="p-play"]'); await p.waitForTimeout(9000);
        const out = { got, notes: await p.evaluate(() => window.__eb), credit: await p.evaluate(() => document.querySelector('[data-r="snd-credit"]').textContent) };
        await c.close(); return out;
      };
      const html0 = fs.readFileSync(FILE_OF, "utf8"), plain = await run(false, ""), rel = await run(true, "&bass=electric");
      expect(plain.got.length === 0 && plain.notes === 0, "electric bass: a tune whose style does not ask for it fetches nothing from sounds/v3 (" + plain.got.length + " files, " + plain.notes + " notes)");
      expect(rel.got.length === 0 && rel.notes === 0, "electric bass: a released copy ignores ?bass=electric (" + rel.got.length + " files, " + rel.notes + " notes)");
      if (TESTCOPY) {
        const el = await run(false, "&bass=electric");
        expect(el.got.includes("manifest.json") && el.got.filter(f => /^e-\d+-\d-\d\.mp3$/.test(f)).length >= 14, "electric bass: the test copy with ?bass=electric fetches it from sounds/v3 (" + el.got.length + " files)");
        expect(el.notes >= 4, "electric bass: the test copy with ?bass=electric plays the bass line on it (" + el.notes + " notes in 9 s)");
        expect(/Growlybass/.test(el.credit) && /Salamander/.test(el.credit), "electric bass: its credit joins the sounds credit (" + el.credit.slice(-60) + ")");
      }
    }
    if (html.includes("percLoad")) {                          // hand percussion (30 Nov): in sounds/v3 beside the electric bass, fetched only for a style with perc: true
      const V3 = path.join(ROOT, "sounds", "v3"), man = fs.existsSync(path.join(V3, "manifest.json")) ? JSON.parse(fs.readFileSync(path.join(V3, "manifest.json"), "utf8")) : null, miss = [], long = [];
      const P = (man && man.perc) || {}, NEED = ["conga", "congalo", "congamute", "bongohi", "bongolo", "clave", "shaker", "tamb"];
      for (const n of Object.keys(P)) for (let l = 1; l <= P[n].layers; l++) for (let r = 1; r <= P[n].rr; r++) {
        const f = path.join(V3, "k-" + n + "-" + l + "-" + r + ".mp3");
        if (!fs.existsSync(f)) miss.push(n + "-" + l + "-" + r); else if (fs.statSync(f).size > 16000) long.push(n);   // 96 kbit/s: 16 kB is 1.3 s, and the checks tell percussion from the basses by length
      }
      expect(NEED.every(n => P[n]) && !miss.length && !long.length && (man.credits || []).some(c => c.for === "perc" && /CC0/.test(c.licence)),
        "percussion: every sound the v3 list names is in sounds/v3, short, with its credit (" + (man ? miss.length + " missing, " + long.length + " too long, " + Object.keys(P).length + " sounds" : "no list") + ")");
      const src = fs.readFileSync(FILE_OF, "utf8"), i0 = src.indexOf('bossa:  { name: "Bossa Nova",'), i1 = src.indexOf("slow:   {", i0);
      const withPerc = i0 < 0 || i1 < 0 ? null : src.slice(0, i0) + src.slice(i0, i1).replace('name: "Bossa Nova",', 'name: "Bossa Nova", perc: true,').split('["stick",').join('["clave",') + src.slice(i1);   // a stand-in style: Bossa Nova with claves for its rim clicks
      expect(!!withPerc && withPerc !== src && /\["clave",/.test(withPerc), "percussion: the check can build its stand-in style (Bossa Nova with claves)");
      const runP = async (body, need) => {                            // Bossa Nova on a band tune for a while: what came from sounds/v3, and how many short one-channel sounds (percussion only) were played
        const c = await b.newContext({ ...devices["iPhone 13"] }); await wire(c);
        if (body) await c.route(/release\/player\.html/, r => r.fulfill({ body, contentType: "text/plain; charset=utf-8", headers: { "access-control-allow-origin": "*" } }));
        const p = await c.newPage(), got = []; p.on("request", r => { if (/\/sounds\/v3\//.test(r.url())) got.push(r.url().replace(/.*\//, "")); }); p.on("pageerror", e => expect(false, "script error: " + e.message));
        await p.addInitScript(() => { window.__pc = 0; const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { const u = this.buffer; if (u && u.numberOfChannels === 1 && u.duration < 1.4) window.__pc++; return o.apply(this, arguments); }; });
        await p.goto(URL_OF(TEN)); await p.waitForTimeout(2200);
        await p.click('[data-r="style-btn"]'); await p.click('[data-r="st-list"] button[data-id="bossa"]'); await p.click('[data-r="st-close"]');
        await p.click('[data-r="p-play"]'); await p.waitForTimeout(9000);
        for (let i = 0; need && i < 40 && (await p.evaluate(() => window.__pc)) < need; i++) await p.waitForTimeout(500);   // on a busy machine the files arrive late: up to 20 s more
        const out = { got, hits: await p.evaluate(() => window.__pc), credit: await p.evaluate(() => document.querySelector('[data-r="snd-credit"]').textContent) };
        await c.close(); return out;
      };
      const none = await runP(null);
      expect(none.got.length === 0, "percussion: a style that does not ask for it fetches nothing from sounds/v3 (" + none.got.length + " files)");   // none.hits: the count-in's short sounds, taken off below
      if (withPerc) {
        const pc = await runP(withPerc, none.hits + 4), k = pc.got.filter(f => /^k-[a-z]+-\d-\d\.mp3$/.test(f)).length;
        expect(pc.got.includes("manifest.json") && k >= Object.keys(P).length && !pc.got.some(f => /^e-/.test(f)), "percussion: a style with perc: true fetches it from sounds/v3, and not the electric bass (" + k + " percussion files of " + pc.got.length + ")");
        expect(pc.hits - none.hits >= 4, "percussion: a style with perc: true plays the percussion it names (" + (pc.hits - none.hits) + " clave hits)");
        expect(/World Percussion/.test(pc.credit) && /Salamander/.test(pc.credit) && !/Growlybass/.test(pc.credit), "percussion: its credit, and only its credit, joins the sounds credit (" + pc.credit.slice(-70) + ")");
      }
    }
    if (html.includes('soul:')) {                             // "band_new": a tune moves to a new style only where that style is released (beta styles: the test copy)
      await page.goto(URL_OF("cold-duck-time-alto")); await page.waitForTimeout(2200);
      const want = TESTCOPY || !isBeta("soul") ? "Soul Jazz" : "Bossa Nova", got = await page.textContent('[data-r="style-btn"]');
      expect(got === want, "soul style: Cold Duck Time opens with " + want + " (" + got + ")");
    }
    if (html.includes('waltzb:') && !TESTCOPY && isBeta("waltzb")) {
      await page.goto(URL_OF(WALTZ)); await page.waitForTimeout(2200);
      expect(!(await page.$('[data-r="style-btn"]')), "3/4 band: students keep the click on Going Home until the waltz styles are released");
    }
    if (html.includes('waltzb:') && (TESTCOPY || !isBeta("waltzb"))) {      // the band in 3/4: a tune that older players show with a click
      await page.goto(URL_OF(WALTZ)); await page.waitForTimeout(2200);
      expect(/Ballad in 3/.test(await page.textContent('[data-r="style-btn"]')), "3/4 band: Going Home opens with the Ballad in 3 style");
      await page.click('[data-r="style-btn"]'); const w = await page.$$eval('[data-r="st-list"] button', bs => bs.map(e => e.dataset.id)); await page.click('[data-r="st-close"]');
      expect(w.length >= 1 && w.every(id => /^waltz/.test(id)), "3/4 band: a tune in 3/4 is offered only the styles in three (" + w.join(", ") + ")");
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(6000);
      for (const id of w) {
        await page.click('[data-r="style-btn"]'); await page.click('[data-r="st-list"] button[data-id="' + id + '"]'); await page.click('[data-r="st-close"]');
        const a0 = await page.evaluate(() => window.__starts); await page.waitForTimeout(3500); const n = await page.evaluate(() => window.__starts) - a0;
        expect(n >= 8, "3/4 band: style " + id + " plays (" + n + " sounds in 3.5 s)");
      }
      await page.click('[data-r="p-play"]');
    }
    await ctx.close();
  }
  if (want("cards") && fs.existsSync(path.join(ROOT, "theory", "cards.html")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // theory flash cards: the play page steps aside for them; every kind of card draws, answers are counted, a round ends with a score
    const ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx); const page = await ctx.newPage();
    await ctx.addInitScript(() => { window.__n = 0; for (const K of [AudioBufferSourceNode, OscillatorNode]) { const o = K.prototype.start; K.prototype.start = function () { window.__n++; return o.apply(this, arguments); }; } });      // counts the sounds the page starts
    const hearBtn = async (pg, d) => { const s = '#aam-cards [data-c="hearit"]'; if (!(await pg.isVisible(s))) return ""; await pg.waitForTimeout(700); const a = await pg.evaluate(() => window.__n); await pg.click(s); await pg.waitForTimeout(120); return await pg.evaluate(a => window.__n > a, a) ? "" : d + ": the Hear it button makes no sound "; };
    page.on("pageerror", e => { if (!/not a fault/.test(e.message)) expect(false, "flash cards: script error: " + e.message); });
    await page.goto("https://alexattardmusic.com/theory/?beta"); await page.waitForTimeout(2500);
    expect(!!(await page.$("#aam-cards")) && !(await page.$("#aam-play")), "theory page: /theory/?beta opens the test copy of the cards, with no code screen and no player");
    const C = k => '#aam-cards [data-c="' + k + '"]', txt2 = k => page.evaluate(k => document.querySelector('#aam-cards [data-c="' + k + '"]').textContent, k), mem = () => page.evaluate(() => JSON.parse(localStorage.getItem("aam-cards") || "{}")), openTheory = async () => { await page.goto("https://alexattardmusic.com/theory/?beta"); await page.waitForSelector(C("title")); await page.waitForTimeout(700); };
    const pick = async (g, id) => { if (!(await page.isVisible(C("set")))) await page.click(C("chip")); await page.click(C(g) + ' button[data-id="' + id + '"]'); if (await page.isVisible(C("set-x"))) await page.click(C("set-x")); };
    const level = async (deck, l) => { await page.click('#aam-cards [data-deck="' + deck + '"] .lv'); await page.click('#aam-cards [data-deck="' + deck + '"] [data-level="' + l + '"]'); };
    const topic = async t => { if (await page.isVisible(C("back"))) { await page.click(C("back")); await page.waitForTimeout(150); } await page.click('#aam-cards [data-topic="' + t + '"]'); await page.waitForSelector("#aam-cards .deck .lv"); };
    const go = deck => page.click('#aam-cards [data-deck="' + deck + '"] .deck-go');
    // since 27 Dec 2026 a wrong answer opens a small lesson: read like a student would, then "Got it". Gives back its words, or "" when none opened
    const lesson = async (pg, ms) => { const w = '#aam-cards dialog.why[open]', on = await pg.waitForSelector(w, { timeout: ms || 900 }).catch(() => null); if (!on) return ""; const t = await pg.textContent(w); await pg.click(w + ' [data-c="why-ok"]'); await pg.waitForSelector(w, { state: "detached", timeout: 2000 }); return t; };
    const lvName = deck => page.evaluate(d => document.querySelector('#aam-cards [data-deck="' + d + '"] .lv').textContent.trim(), deck);
    // the first visit asks for the instrument, once
    await page.waitForSelector(C("first") + ":not([hidden])");
    expect(!(await page.isVisible(C("decks"))) && !(await page.isVisible(C("chip"))) && await page.$$eval(C("first-inst") + " button", b => b.length === 5 && b.every(e => e.scrollWidth <= e.clientWidth + 1)), "note cards: a first visit asks one question, which instrument");
    await page.click(C("first-inst") + ' [data-id="alto"]');
    const tops = await page.evaluate(() => { const d = [...document.querySelectorAll("#aam-cards [data-c=decks] .h-t")]; return { names: d.map(e => e.lastChild.textContent).join(), bottom: Math.round(d[d.length - 1].getBoundingClientRect().bottom), h: innerHeight, sw: document.documentElement.scrollWidth <= innerWidth }; });
    expect(tops.names === "Notes,Rhythms,Keys,Classical theory,Jazz theory,Train your ear" && tops.sw && !(await page.isVisible(C("back"))) && await page.isVisible(C("test")) && await page.isVisible(C("new")), "theory cards: after the instrument, Find my level (or start at Level 1) and the five topics (" + JSON.stringify(tops) + ")");
    await topic("notes");
    const home = await page.evaluate(() => { const vis = [...document.querySelectorAll("#aam-cards button")].filter(e => e.offsetParent !== null), d = [...document.querySelectorAll("#aam-cards .deck")], q = d[d.length - 1].getBoundingClientRect();
      return { decks: d.map(e => e.dataset.deck).join(), small: vis.filter(e => !e.classList.contains("deck-go") && !e.classList.contains("h-inst") && e.getBoundingClientRect().height < 44).length, other: vis.filter(e => !e.closest(".deck")).length, bottom: Math.round(q.bottom), h: innerHeight, sw: document.documentElement.scrollWidth <= innerWidth, link: (document.querySelector('#aam-cards [data-c="foot"] a') || {}).href }; });
    expect(home.decks === "signs,name,fing,staff" && home.other === 2 && !home.small && home.bottom <= home.h && home.sw, "note cards: four decks, Back and one settings button, all on the first phone screen (" + JSON.stringify(home) + ")");
    expect(/\/account\/\?new=1$/.test(home.link), "note cards: signed out, the footer offers the free account");
    await openTheory(); expect(await page.isVisible(C("decks")) && !(await page.isVisible(C("first"))), "note cards: the instrument is not asked again"); await topic("notes");
    // every deck keeps its own level, any level is open, and it is there after a reload
    await level("fing", 4); await level("name", 2);
    expect(await lvName("fing") === "Expert" && await lvName("name") === "Medium" && await lvName("staff") === "Easy" && !(await page.$("#aam-cards .lvs")), "note cards: each deck has its own level, and Expert is open from the start");
    await openTheory(); await topic("notes"); expect(await lvName("fing") === "Expert" && await lvName("name") === "Medium", "note cards: the levels are remembered");
    await pick("inst", "flute"); expect(await lvName("name") === "Easy", "note cards: another instrument has its own levels"); expect(await page.evaluate(() => document.querySelector('#aam-cards [data-c="clef-grp"]').hidden), "note cards: no clef choice for a treble instrument");
    const NEED = { 1: 2, 2: 3, 3: 4, 4: 4 };
    for (const [inst, mode, clef, lv] of [["piano", "name", "both", 1], ["piano", "key", "bass", 2], ["piano", "staff", "treble", 3], ["alto", "fing", "", 4], ["tenor", "staff", "", 2], ["flute", "fing", "", 3], ["flute", "name", "", 4], ["clarinet", "name", "", 4]]) {
      await pick("inst", inst); if (clef) await pick("clef", clef); await pick("round", "calm"); await level(mode, lv); await go(mode); await page.waitForTimeout(250);
      let ok = true, why = "";
      for (let k = 0; k < 6 && ok; k++) {
        const st = await page.evaluate(() => { const r = document.getElementById("aam-cards"), o = [...r.querySelectorAll(".opt")]; return { n: o.length, pic: !!r.querySelector('[data-c="show"] svg'), faces: o.every(e => e.querySelector("svg") || e.textContent.trim()), fit: o.every(e => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth + 1; }), same: new Set(o.map(e => e.innerHTML)).size }; });
        if (st.n !== NEED[lv] || !st.pic || !st.faces || !st.fit || st.same !== st.n) { ok = false; why = JSON.stringify(st); }
        await page.click("#aam-cards .opt >> nth=" + (k % st.n)); if (await page.$("#aam-cards .opt.wrong")) { if (!(await lesson(page))) { ok = false; why = "no lesson after a wrong answer"; } await page.waitForTimeout(200); } else await page.waitForTimeout(1250);
      }
      expect(ok, "note cards " + inst + " / " + mode + " / level " + lv + ": a picture, " + NEED[lv] + " different answers, all on the screen " + why);
      await page.click(C("quit")); await page.click(C("change"));
    }
    // whole rounds: the answers are read off the staff (the page's own drawing call tells the test which note was drawn)
    await openTheory(); await topic("notes"); await page.evaluate(() => { const f = window.ABCJS.renderAbc; window.ABCJS.renderAbc = function (d, t) { window.__abc = t; return f.apply(this, arguments); }; });
    const round = async wrongs => { for (let k = 0; k < 20; k++) { await page.waitForFunction(() => !document.querySelector("#aam-cards .opt.right") && document.querySelectorAll("#aam-cards .opt").length > 1);
      await page.evaluate(bad => { const L = window.__abc.trim().split("\n").pop().replace(/[^A-Ga-g]/g, "").toUpperCase(), o = [...document.querySelectorAll("#aam-cards .opt")]; o.find(e => (e.textContent.trim()[0] === L) !== bad).click(); }, k < wrongs); if (k < wrongs) await lesson(page); }
      await page.waitForSelector(C("done") + ":not([hidden])", { timeout: 4000 }).catch(() => {}); };
    await pick("inst", "piano"); await pick("clef", "treble"); await pick("round", "calm"); await level("name", 1); await go("name"); await round(4);
    let m = await mem();
    expect(await txt2("score") === "16" && !(await page.isVisible(C("up"))) && await txt2("again") === "Play again", "note cards: 16 of 20 ends the round with 16, and no next level is offered");
    expect(m.best["piano|name|treble|1|calm"] === 16 && Object.keys(m.miss).length > 0, "note cards: the best score and the missed notes are remembered");
    await page.click(C("again")); await round(1); m = await mem();
    expect(await txt2("score") === "19" && await txt2("up-h") === "Ready for Medium?" && await txt2("again") === "Stay on Easy" && m.lv["piano|name"] === 1, "note cards: a strong round offers the next level and changes nothing by itself");
    await page.click(C("up")); await page.waitForTimeout(200); m = await mem();
    expect(m.lv["piano|name"] === 2 && await txt2("title-sub") === "Medium" && await page.$$eval("#aam-cards .opt", o => o.length) === 3, "note cards: Yes moves the deck up and starts the next round");
    await page.click(C("quit")); expect(await page.isVisible(C("decks")), "note cards: Stop before the first answer goes back to the decks");
    // a device from before the decks: the scores and the last level stay
    await page.evaluate(() => { localStorage.removeItem("aam-inst"); localStorage.setItem("aam-cards", JSON.stringify({ set: { inst: "tenor", mode: "fing", clef: "treble", level: 3, round: "sprint" }, best: { "tenor|fing|treble|3|sprint": 21 }, miss: {} })); }); await openTheory(); await topic("notes");
    expect(await lvName("fing") === "Hard" && /Best 21 in 60 seconds/.test(await page.textContent('#aam-cards [data-deck="fing"]')) && !(await page.isVisible(C("first"))), "note cards: a student who used the old screen keeps the instrument, level and best score");
    // the theory decks: each instrument gets its own list; every deck draws at every level and fits a phone; a wrong answer explains itself and waits
    const decks = () => page.$$eval("#aam-cards .deck", d => d.map(e => e.dataset.deck).join());
    await topic("keys"); expect(await decks() === "half,ksig,kacc,ktrans,krel", "theory cards: a tenor gets What key do you play?"); await pick("inst", "flute"); expect(await decks() === "half,ksig,kacc,krel", "theory cards: a flute, which reads the band's own key, does not"); await pick("inst", "alto"); await pick("round", "calm");
    for (const [t, list] of [["rhythms", "beats,bars,fill,hear,say"], ["keys", "half,ksig,kacc,ktrans,krel"], ["classical", "ivl,triad,roman,cad"], ["jazz", "change,modes,sym,tones,two5,scale,blues"]]) {
      await topic(t); expect(await decks() === list, "theory cards: the decks in " + t);
      for (const d of list.split(",")) { let ok = true, why = "", waited = false;
        for (const lv of [1, 2, 3, 4]) { await level(d, lv); await go(d); await page.waitForTimeout(80); await page.evaluate(() => { const b = document.querySelector('#aam-cards [data-c="look-go"]'); if (b && b.offsetParent) b.click(); }); await page.waitForTimeout(60); if (lv < 2) { const h = await hearBtn(page, d); if (h) { ok = false; why = h; } }
          for (let k = 0; k < 3; k++) {
            const st = await page.evaluate(() => { const r = document.getElementById("aam-cards"), o = [...r.querySelectorAll(".opt")]; return { n: o.length, same: new Set(o.map(e => e.dataset.k)).size, faces: o.every(e => e.querySelector("svg") || e.textContent.trim()), fit: o.every(e => e.scrollWidth <= e.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth, ask: r.querySelector('[data-c="ask"]').textContent, bad: /undefined|NaN/.test(r.innerText) }; });
            if (st.n !== NEED[lv] || st.same !== st.n || !st.faces || !st.fit || !st.ask || st.bad) { ok = false; why = lv + JSON.stringify(st); }
            await page.click("#aam-cards .opt >> nth=" + (k % st.n)); await page.waitForTimeout(40);
            if (await page.$("#aam-cards .opt.wrong")) { await page.waitForSelector("#aam-cards dialog.why[open]", { timeout: 1500 }).catch(() => {}); if (!waited) await page.waitForTimeout(1500); waited = true; const said = await lesson(page, 200); if (said.length < 60) { ok = false; why = "the lesson did not wait, or says too little: " + said; } }
            await page.waitForFunction(() => !document.querySelector("#aam-cards .opt.right"), null, { timeout: 3000 }).catch(() => { ok = false; why = "stuck"; });
          }
          await page.click(C("quit")); await page.click(C("change")); }
        expect(ok, "theory cards " + d + ": four levels, the right number of different answers, all fitting; a wrong answer opens a lesson that waits " + why); }
    }
    // the placement test: easy first, a step up for each right answer, three misses in a row end it; the level comes from all the answers.
    // The test reads the right answer from a hook the page does not have: the copy it loads gets one line added.
    await ctx.route("**/theory/cards.html", r => { const t = fs.readFileSync(path.join(ROOT, "theory", "cards.html"), "utf8").replace("var GUIDE = true, GN", "var GUIDE = false, GN"), k = "  home();\n})();\n</script>"; r.fulfill({ body: t.replace(k, "  home(); window.__T = { g: function () { return G; }, skills: skills, S: S, mem: mem, theoryLevel: theoryLevel, need: need, doneIn: doneIn, placeFrom: placeFrom };\n})();\n</script>"), contentType: "text/plain", headers: { "access-control-allow-origin": "*" } }); });
    const fresh = async inst => { await page.evaluate(() => ["aam-cards", "aam-inst"].forEach(k => localStorage.removeItem(k))); await openTheory(); await page.click(C("first-inst") + ' [data-id="' + inst + '"]'); };
    const sit = async know => { const seen = []; await page.click(C("test")); for (let k = 0; k < 50; k++) {        // a student who knows every step up to "know"
      const st = await page.waitForFunction(() => { const g = window.__T.g(); return !g ? "over" : g.lock ? null : { s: g.step, at: g.card.at, n: g.card.opts.length }; }).then(h => h.jsonValue()); if (st === "over") break; seen.push(st.s + "/" + st.n);
      if (st.s <= know) await page.click("#aam-cards .opt >> nth=" + st.at); else await page.click(C("skip")); await page.waitForTimeout(30); }
      return { seen, level: await page.evaluate(() => window.__T.theoryLevel()), said: await txt2("placed-t").catch(() => "") }; };
    for (const [inst, know, want, qs] of [["alto", 0, 1, 3], ["clarinet", 6, 7, 9], ["piano", 13, 14, 16], ["flute", 20, 20, 20]]) { await fresh(inst); const r = await sit(know);
      expect(r.level === want && r.seen.length === qs && r.seen.every(x => +x.split("/")[1] >= 3) && r.said === "You are at Theory Level " + want, "theory level: " + inst + ", knows " + know + " steps: placed at " + want + " after " + qs + " questions (" + JSON.stringify(r) + ")"); }
    // the test's clock: it runs, it stops while the page is hidden, and running out is a miss
    await fresh("alto"); await page.click(C("test")); await page.waitForTimeout(1300); const secs = async () => parseInt(await txt2("secs"), 10), s1 = await secs();
    await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => true }); }); await page.waitForTimeout(300); const h1 = await page.evaluate(() => window.__T.g().until - Date.now()); await page.waitForTimeout(1500); const h2 = await page.evaluate(() => window.__T.g().until - window.__T.g().seen); await page.evaluate(() => { delete document.hidden; });
    expect(s1 >= 17 && s1 <= 19 && Math.abs(h1 - h2) < 350, "theory level: the test has a clock, 20 seconds a question, and it stops while the page is hidden (" + [s1, Math.round(h1), Math.round(h2)] + ")");
    await page.evaluate(() => { window.__T.g().until = Date.now() + 700; }); await page.waitForTimeout(950); expect(await txt2("said") === "Time's up" && await page.evaluate(() => window.__T.g().row === 1), "theory level: out of time counts as a miss"); await page.click(C("quit"));
    // practice moves the level up; a weak round doesn't, and nothing takes it down
    await fresh("alto"); await sit(9); await page.click(C("placed") + " .link"); expect(await page.evaluate(() => window.__T.theoryLevel()) === 9, "theory level: Too hard? starts one level lower"); await page.click(C("placed") + " .go.ghost"); await pick("round", "calm"); const lvNow = () => page.evaluate(() => window.__T.theoryLevel());
    const roundT = async bad => { for (let k = 0; k < 60 && !(await page.isVisible(C("done"))); k++) { await page.waitForFunction(() => { const g = window.__T.g(); return !g || !g.lock; }); if (await page.isVisible(C("done"))) break;
      await page.evaluate(b => { const g = window.__T.g(), o = document.querySelectorAll("#aam-cards .opt"); o[b ? (g.card.at + 1) % o.length : g.card.at].click(); }, k < bad); await page.waitForTimeout(30); if (k < bad) await lesson(page); } };
    const was = await lvNow(); await page.click(C("play")); await roundT(4); expect(was === 9 && await lvNow() === 9 && !(await page.isVisible(C("up"))) && /0 of 3 decks cleared/.test(await txt2("prog")), "theory level: a round with four misses clears nothing (" + was + ")");
    await page.click(C("again")); await roundT(0); expect(/^Cleared\. Theory Level 9: 1 of 3/.test(await txt2("prog")) && /^Next: /.test(await txt2("up")), "theory level: a clean round clears the deck and offers the next one in the level: " + await txt2("up"));
    await page.click(C("up")); await roundT(0); await page.click(C("up")); await roundT(0); expect(await lvNow() === 10 && await page.isVisible(C("rose")) && await txt2("rose-n") === "10", "theory level: three of its four decks cleared: level up to 10");
    await page.click(C("change")); expect(await page.$$eval("#aam-cards .h-lvl h2", h => h.some(e => e.textContent === "Theory Level 10")), "theory level: the home screen shows the new level"); await openTheory(); expect(await lvNow() === 10, "theory level: it is there after a reload");
    await page.click(C("chip")); await page.click(C("retest")); for (let k = 0; k < 3; k++) { await page.waitForFunction(() => { const g = window.__T.g(); return g && !g.lock; }); await page.click(C("skip")); await page.waitForTimeout(60); }
    await page.waitForSelector(C("placed") + ":not([hidden])"); expect(await lvNow() === 10, "theory level: a weaker test later never takes the level down"); expect(!(await page.$(C("placed") + " .link")), "theory level: no lower start is offered below a level earned by practice");
    await page.click(C("placed") + " .go.ghost"); await page.click(C("play")); await page.goBack(); await page.waitForTimeout(200); expect(await txt2("title") === "Theory" && /\/theory\//.test(page.url()), "theory level: Back from a round opened on the home screen goes home"); await topic("jazz");
    // ear training (?ear): its own topics and scores; it plays by itself, and after a miss every answer can be heard. The notes themselves: tools/check_ear.js
    { const p2 = await ctx.newPage(); p2.on("pageerror", e => expect(false, "ear training: script error: " + e.message));
      await p2.goto("https://alexattardmusic.com/theory/?beta&ear"); await p2.waitForSelector("#aam-cards [data-c=decks] .h-t"); await p2.waitForTimeout(500);
      expect(await p2.$$eval("#aam-cards [data-c=decks] .h-t", d => d.map(e => e.lastChild.textContent).join()) === "Notes and melodies,Rhythms,Intervals and scales,Chords,Jazz ears,Know the theory" && await p2.textContent(C("title")) === "Ear training" && !(await p2.isVisible(C("first"))), "ear training: five topics, and the instrument comes from the theory cards");
      for (const [t, list] of [["e-notes", "hilo,degree,tune"], ["e-rhythms", "meter,hear"], ["e-scales", "eiv,escale"], ["e-chords", "etri,enext,ecad"], ["e-jazz", "esev,jprog,swing"]]) { await p2.click('#aam-cards [data-topic="' + t + '"]'); await p2.waitForTimeout(100);
        expect(await p2.$$eval("#aam-cards .deck", d => d.map(e => e.dataset.deck).join()) === list, "ear training: the decks in " + t); let ok = true, why = "";
        for (const d of list.split(",")) for (const lv of [1, 4]) { await p2.click('#aam-cards [data-deck="' + d + '"] .lv'); await p2.click('#aam-cards [data-deck="' + d + '"] [data-level="' + lv + '"]'); const n0 = await p2.evaluate(() => window.__n); await p2.click('#aam-cards [data-deck="' + d + '"] .deck-go');
          await p2.waitForFunction(n => window.__n > n, n0, { timeout: 5000 }).catch(() => { ok = false; why = d + " did not play"; }); { const h = await hearBtn(p2, d + lv); if (h) { ok = false; why = h; } }
          const st = await p2.evaluate(() => { const o = [...document.querySelectorAll("#aam-cards .opt")], g = window.__T.g(); return { w: (g.card.at + 1) % o.length, fit: o.every(e => e.scrollWidth <= e.clientWidth + 1) && document.documentElement.scrollWidth <= innerWidth }; }); if (!st.fit) { ok = false; why = d + lv + " does not fit"; }
          await p2.click("#aam-cards .opt >> nth=" + st.w); const dlg = await p2.waitForSelector("#aam-cards dialog.why[open]", { timeout: 1500 }).catch(() => null);
          if (!dlg) { ok = false; why = d + lv + ": no lesson after a miss"; } else { let heard = 0; for (const k of await p2.$$eval("#aam-cards dialog.why .hearit", b => b.map(e => e.dataset.c))) { const n1 = await p2.evaluate(() => window.__n); await p2.click('#aam-cards dialog.why [data-c="' + k + '"]'); await p2.waitForTimeout(90); if (await p2.evaluate(n => window.__n > n, n1)) heard++; else { ok = false; why = d + lv + ": " + k + " is silent"; } } if (!heard) { ok = false; why = d + lv + ": nothing to hear in the lesson"; } }
          await lesson(p2, 200); await p2.waitForTimeout(80); if (await p2.evaluate(() => !!window.__T.g().held)) { ok = false; why = d + lv + ": Got it does not go on"; } await p2.click(C("quit")); await p2.click(C("change")); }
        expect(ok, "ear training " + t + ": plays by itself, fits, a miss opens a lesson where the right one and yours can be heard " + why); await p2.click(C("back")); await p2.waitForTimeout(150); }
      expect(await p2.evaluate(() => !!localStorage.getItem("aam-ear") && !/hilo|etri/.test(localStorage.getItem("aam-cards") || "")), "ear training: its scores are kept apart from the theory cards");
      expect(/\/theory\/\?beta$/.test(await p2.getAttribute(C("other"), "href")) && /\/theory\/\?beta&ear$/.test(await page.getAttribute(C("other"), "href").catch(() => "") || "/theory/?beta&ear"), "ear training: a row leads to the theory cards and back");
      await p2.goto("https://alexattardmusic.com/ear-training/?beta"); await p2.waitForSelector("#aam-cards [data-c=decks] .h-t"); expect(await p2.textContent(C("title")) === "Ear training" && await p2.evaluate(() => window.AAM_APP === "ear"), "ear training: its own page opens the ear trainer");
      await p2.goto("https://alexattardmusic.com/ear-training/"); await p2.waitForTimeout(1200); const relEar = /window\.AAM_APP/.test(fs.readFileSync(path.join(ROOT, "release", "cards.html"), "utf8")); expect(relEar ? !!(await p2.$("#aam-cards")) : /coming soon/.test(await p2.textContent("body")), "ear training: until it is released, its page says coming soon and never shows the theory cards"); await p2.close(); }
    // the phone's Back button goes one step back and never leaves the page
    await go("sym"); await page.goBack(); await page.waitForTimeout(200); expect(await txt2("title") === "Jazz theory", "theory cards: Back from a round goes to its decks"); await page.goBack(); await page.waitForTimeout(200); expect(await txt2("title") === "Theory" && /\/theory\//.test(page.url()), "theory cards: Back again goes to the topics");
    await ctx.close();
  }
  const HAS_LEVELS = fs.readFileSync(FILE_OF, "utf8").includes('data-r="learn-lvl"');
  if (want("level") && !HAS_LEVELS) console.log("  (level checks skipped: this copy of the player has no Learn mode levels)");
  if (want("level") && HAS_LEVELS) {                        // Learn mode's two levels
    const waver = (midi, secs, wide) => { const n = Math.round(SR * secs), x = new Float32Array(n), H = [1, .9, .7, .5, .35, .25, .15]; let ph = 0;      // a beginner's long note: the pitch drifts up and down
      for (let i = 0; i < n; i++) { const t = i / SR, f = 440 * Math.pow(2, (midi - 69) / 12 + wide * Math.sin(2 * Math.PI * 1.5 * t) / 1200); ph += 2 * Math.PI * f / SR; let v = 0; for (let k = 0; k < H.length; k++) v += H[k] * Math.sin((k + 1) * ph); x[i] = 0.25 * v / 3 * Math.min(1, t / 0.03) * Math.min(1, (secs - t) / 0.04); } return x; };
    for (const [name, sound, lvl] of [["steady", tone(60, 7), "strict"], ["wavering", waver(60, 7, 28), "easy"]])
      await withMic(wav("lvl-" + name, [sil(2.4), sound, sil(1)]), {}, async page => {      // the first-time microphone check chooses the level
        await page.goto(URL_OF(HCB)); await page.waitForTimeout(1500); await tunerOpen(page); await page.waitForTimeout(6500);
        const c = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-ear") || "{}")), msg = await txt(page, "t-msg");
        expect(/ready/.test(msg) && c.lvl === lvl, "levels: a " + name + " long note in the microphone check sets Learn mode to " + (lvl === "strict" ? "Strict" : "Forgiving") + " (got " + c.lvl + ", spread " + c.spread + " cents)");
        if (lvl === "strict") expect(/Strict/.test(msg), "levels: the check tells the student that Learn mode starts on Strict");
      });
    const cal = lvl => page => page.addInitScript(lvl => { try { if (!localStorage.getItem("aam-ear")) localStorage.setItem("aam-ear", JSON.stringify({ floor: 0.01, off: 0, at: 1, lvl: lvl })); } catch (e) {} }, lvl);
    const flat = [sil(1.5)]; hcb.forEach((m, i) => { if (i === 1) flat.push(tone(m, 1.6, { cents: -40 }), sil(0.15)); flat.push(tone(m, 0.7), sil(0.12)); }); flat.push(sil(3));     // the second note is played 40 cents flat first, then in tune
    const run = async (page, ms) => { const said = [], t0 = Date.now(); while (Date.now() - t0 < ms) { await page.waitForTimeout(150); const m = await txt(page, "learn-msg"); if (said[said.length - 1] !== m) said.push(m); if (LEARNT.test(m)) break; } return said; };
    await withMic(wav("lvl-flat", flat), {}, async page => {
      await cal("strict")(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600); await learnTap(page); await page.waitForTimeout(250);
      expect((await txt(page, "learn-lvl")) === "Learn level: Strict" && await page.evaluate(() => !document.querySelector('[data-r="learn-lvl"]').hidden), "levels: the Learn bar shows the level the check chose (Strict)");
      const said = await run(page, 20000);
      expect(said.some(m => /^Right note, but flat/.test(m)), "levels, Strict: a note 40 cents flat is not accepted, and the player says it is flat (" + said.slice(0, 4).join(" / ").slice(0, 120) + ")");
      expect(!said.some(m => WRONG.test(m)), "levels, Strict: an out-of-tune note is never called a wrong note");
      expect(LEARNT.test(said[said.length - 1] || ""), "levels, Strict: once the note is in tune the line carries on to the end");
      expect(await page.evaluate(() => !document.querySelector('[data-r="learn-lvl"]').hidden), "levels: the level stays in the settings when the line is finished");
    });
    await withMic(wav("lvl-flat2", flat), {}, async page => {
      await cal("easy")(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1600); await learnTap(page); await page.waitForTimeout(250);
      expect((await txt(page, "learn-lvl")) === "Learn level: Forgiving", "levels: after a wavering check the Learn bar shows Forgiving");
      const said = await run(page, 20000);
      expect(!said.some(m => /^Right note, but/.test(m)) && LEARNT.test(said[said.length - 1] || ""), "levels, Forgiving: the same playing, 40 cents flat, is accepted without a remark (as before levels existed)");
    });
    await withMic(wav("lvl-pick", [sil(20)]), { ...devices["iPhone 13"] }, async page => {      // the student's own choice, on a phone
      await page.addInitScript(() => { window.__ev = []; window.gtag = function (a, n, p) { if (a === "event") window.__ev.push(n + ":" + (p && p.how || "")); }; });
      await cal("strict")(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1800); await learnTap(page); await page.waitForTimeout(400);
      await page.click('[data-r="p-gear"]'); await page.waitForTimeout(300); await page.evaluate(() => { const r = document.querySelector('[data-r="tune-w-i"]'); if (!r) return document.querySelector('[data-r="learn-lvl"]').click(); r.value = 1; r.dispatchEvent(new Event("input", { bubbles: true })); }); await page.waitForTimeout(200);      // the level lives in the settings sheet now
      const a = await page.evaluate(() => { const bar = document.querySelector('[data-r="learn-bar"]'), r = bar.getBoundingClientRect(), bs = [].slice.call(bar.querySelectorAll("button")).filter(b => !b.hidden).map(b => b.getBoundingClientRect());
        return { label: document.querySelector('[data-r="learn-lvl"]').textContent, msg: document.querySelector('[data-r="learn-msg"]').textContent, kept: localStorage.getItem("aam-lvl"), fits: bs.every(b => b.left >= r.left - 0.5 && b.right <= r.right + 0.5 && b.width > 40) && r.right <= innerWidth + 0.5, ev: window.__ev }; });
      expect(a.label === "Learn level: Forgiving" && a.kept === "easy", "levels: tapping the level button changes Strict to Forgiving and keeps the choice on the device (" + a.label + ", " + a.kept + ")");
      expect(/^Forgiving: /.test(a.msg) && /Next: \S+\./.test(a.msg), "levels: the change is explained in a sentence and the next note is still named (\"" + a.msg.slice(0, 60) + "\")");
      expect(a.fits, "levels: every button of the Learn bar fits inside the bar on a phone");
      expect(a.ev.includes("aam_learn_level:easy"), "levels: Analytics hears which level a student chose");
      await page.reload(); await page.waitForTimeout(1800); await learnTap(page); await page.waitForTimeout(400);
      expect((await txt(page, "learn-lvl")) === "Learn level: Forgiving", "levels: the student's choice wins over the microphone check the next time");
    });
    await withMic(wav("lvl-piano", [sil(12)]), {}, async page => {      // a piano cannot play out of tune and its notes die away: no levels there
      await page.addInitScript(() => { try { localStorage.setItem("aam-lvl", "strict"); } catch (e) {} });
      await cal("strict")(page); await page.goto(URL_OF("gr1-mozart-theme-k265")); await page.waitForTimeout(1800); await learnTap(page); await page.waitForTimeout(300);
      await page.click('[data-r="h-hands"] button[data-hand="rh"]'); await page.waitForTimeout(500);
      const p = await page.evaluate(() => ({ bar: !document.querySelector('[data-r="learn-bar"]').hidden, lvl: document.querySelector('[data-r="learn-lvl"]').hidden }));
      expect(p.bar && p.lvl, "levels: a piano page has no level button (" + JSON.stringify(p) + ")");
    });
  }
  if (want("piano")) {                                      // Learn mode on a piano page: one hand at a time, chosen in a small dialog
    const handSeq = (slug, h) => { const at = {}; tune(slug).sections[0][h].forEach(e => { const k = Math.round(e[0] * 48); at[k] = Math.min(at[k] == null ? 999 : at[k], e[1]); }); return Object.keys(at).map(Number).sort((x, y) => x - y).map(k => at[k]); };
    for (const [slug, h, name] of [["gr1-beethoven-ode-to-joy", "lh", "left"], ["gr1-mozart-theme-k265", "rh", "right"]]) {
      const seq = handSeq(slug, h);
      await withMic(wav("piano-" + h, played(seq, 0.5, 0.16)), { ...devices["iPhone 13"] }, async page => {
        await calibrated(page); await page.goto(URL_OF(slug)); await page.waitForTimeout(1800);
        await learnTap(page); await page.waitForTimeout(300);
        const asked = await page.evaluate(() => !document.querySelector('[data-r="hdlg"]').hidden);
        expect(asked, "piano Learn: it asks which hand (" + slug + ")");
        await page.click('[data-r="h-hands"] button[data-hand="' + h + '"]');
        const said = [], t0 = Date.now(); while (Date.now() - t0 < seq.length * 800 + 9000) { await page.waitForTimeout(200); const m = await txt(page, "learn-msg"); if (said[said.length - 1] !== m) said.push(m); if (LEARNT.test(m)) break; }
        const where = await page.evaluate(h => { const l = document.querySelector(".score .lr-ok"); return l ? (/abcjs-v1/.test(l.getAttribute("class")) ? "lh" : "rh") : "none"; }, h);
        expect(new RegExp("^" + (h === "lh" ? "Left" : "Right") + " hand\\.").test(said[0] || ""), "piano Learn: it says which hand it is listening to (" + (said[0] || "").slice(0, 40) + ")");
        expect(LEARNT.test(said[said.length - 1] || ""), "piano Learn, " + name + " hand: every note of the hand is followed to the end (" + seq.length + " notes; last: " + (said[said.length - 1] || "").slice(0, 50) + ")");
        expect(where === h, "piano Learn, " + name + " hand: the green notes are on that hand's staff");
        expect(said.filter(m => WRONG.test(m)).length === 0, "piano Learn, " + name + " hand: no false wrong-note message (" + said.filter(m => WRONG.test(m)).slice(0, 2).join(" / ") + ")");
      });
    }
    const page = await open({ ...devices["iPhone 13"] }, "winter-wonderland-piano");
    await page.addInitScript(() => { try { localStorage.setItem("aam-ear", JSON.stringify({ floor: 0.01, off: 0, at: 1 })); } catch (e) {} });
    await page.evaluate(() => document.querySelector('[data-r="views"] button:nth-child(3)').click()); await page.waitForTimeout(600);
    const lead = await page.evaluate(() => { const b = document.querySelector('[data-r="learn-btn"]'); return !b.hidden; });
    expect(lead, "piano lead sheet: Learn is offered for the right hand's line (the left hand is all chords)");
    await page.context().close();
  }
  if (want("duet")) {                                       // Learn mode on a duet: either part, chosen in the same small dialog as a piano's hands
    const partSeq = (slug, h) => { const sec = tune(slug).sections[0]; return h === "rh" ? sec.learn.filter(m => m >= 0) : sec.lh.slice().sort((a, b) => a[0] - b[0]).map(e => e[1]); };
    for (const [slug, h, name] of [["sax-beginner-alto-hot-cross-buns-duet", "lh", "B"], ["flute-beginner-london-bridge-duet", "lh", "B"], ["sax-beginner-tenor-aura-lee-duet", "rh", "A"]]) {
      const seq = partSeq(slug, h);
      await withMic(wav("duet-" + name + "-" + slug.split("-")[0], played(seq, 0.5, 0.16)), { ...devices["iPhone 13"] }, async page => {
        await calibrated(page); await page.goto(URL_OF(slug)); await page.waitForTimeout(1800);
        await learnTap(page); await page.waitForTimeout(300);
        const dlg = await page.evaluate(() => { const d = document.querySelector('[data-r="hdlg"]'); return { open: !d.hidden, head: d.querySelector("h2").textContent, names: [].map.call(d.querySelectorAll('[data-r="h-hands"] b'), b => b.textContent).join(", "), note: d.querySelector(".k-note").textContent }; });
        expect(dlg.open && dlg.head === "Which part?" && dlg.names === "Part A, Part B" && !/hand/i.test(dlg.note), "duet Learn: it asks which part, in a duet's words (" + slug + ": " + dlg.head + " " + dlg.names + ")");
        await page.click('[data-r="h-hands"] button[data-hand="' + h + '"]');
        const said = [], t0 = Date.now(); while (Date.now() - t0 < seq.length * 800 + 9000) { await page.waitForTimeout(200); const m = await txt(page, "learn-msg"); if (said[said.length - 1] !== m) said.push(m); if (LEARNT.test(m)) break; }
        const st = await page.evaluate(() => { const ok = [].slice.call(document.querySelectorAll(".score .lr-ok")); return { v1: ok.filter(e => /abcjs-v1/.test(e.getAttribute("class"))).length, v0: ok.filter(e => /abcjs-v0/.test(e.getAttribute("class"))).length, through: !document.querySelector('[data-r="pt-btn"]').hidden }; });
        expect(new RegExp("^Part " + name + "\\.").test(said[0] || ""), "duet Learn: it says which part it is listening to (" + (said[0] || "").slice(0, 40) + ")");
        expect(LEARNT.test(said[said.length - 1] || ""), "duet Learn, part " + name + ": every note of the part is followed to the end (" + slug + ", " + seq.length + " notes; last: " + (said[said.length - 1] || "").slice(0, 50) + ")");
        expect(h === "lh" ? st.v1 === seq.length && !st.v0 : st.v0 === seq.length && !st.v1, "duet Learn, part " + name + ": the green notes are all on that part's staff (" + JSON.stringify(st) + ")");
        expect(said.filter(m => WRONG.test(m)).length === 0, "duet Learn, part " + name + ": no false wrong-note message (" + said.filter(m => WRONG.test(m)).slice(0, 2).join(" / ") + ")");
        expect(st.through, "duet Learn, part " + name + ": Play it through is still offered afterwards (it marks part A)");
      });
    }
    await withMic(wav("duet-wrong", played(partSeq("sax-beginner-alto-hot-cross-buns-duet", "rh"), 0.5, 0.16)), {}, async page => {      // part A's notes played while part B is asked for
      await calibrated(page); await page.goto(URL_OF("sax-beginner-alto-hot-cross-buns-duet")); await page.waitForTimeout(1800);
      await learnTap(page); await page.waitForTimeout(300); await page.click('[data-r="h-hands"] button[data-hand="lh"]');
      const said = [], t0 = Date.now(); while (Date.now() - t0 < 14000) { await page.waitForTimeout(200); const m = await txt(page, "learn-msg"); if (said[said.length - 1] !== m) said.push(m); if (LEARNT.test(m)) break; }
      expect(!LEARNT.test(said[said.length - 1] || "") && said.some(m => WRONG.test(m)), "duet Learn, part B: part A's notes do not pass for part B (" + said.filter(m => WRONG.test(m)).slice(0, 1).join("") + ")");
    });
    const all = fs.readdirSync(path.join(ROOT, "tunes")).filter(f => /\.json$/.test(f)).map(f => f.replace(/\.json$/, "")).filter(sl => { const t = tune(sl); return t.hand_labels && t.hand_labels[1] === "Part B"; });
    const page = await open({ viewport: { width: 1280, height: 800 } }, all[0]), noB = [];
    for (const sl of all) {
      await page.goto(URL_OF(sl)); await page.waitForTimeout(1300);
      await learnTap(page); await page.waitForTimeout(250);
      if (await page.evaluate(() => document.querySelector('[data-r="hdlg"]').hidden)) noB.push(sl); else await page.click('[data-r="h-close"]');
      if (await page.evaluate(() => !document.querySelector('[data-r="learn-bar"]').hidden)) await learnTap(page);
    }
    expect(all.length >= 26 && !noB.length, "duets: every duet in the library offers Learn on both parts (" + all.length + " duets" + (noB.length ? "; part B missing on " + noB.join(", ") : "") + ")");
    await page.goto(URL_OF("sax-beginner-alto-jupiter")); await page.waitForTimeout(1500); await learnTap(page); await page.waitForTimeout(600);
    const solo = await page.evaluate(() => ({ asked: !document.querySelector('[data-r="hdlg"]').hidden, msg: document.querySelector('[data-r="learn-msg"]').textContent }));
    expect(!solo.asked && !/^Part /.test(solo.msg), "duets: a solo with a piano part is not asked which part (" + solo.msg.slice(0, 40) + ")");
    await page.context().close();
  }
  if (want("demo")) {                                       // a concert-pitch tune (the free demo tunes): pick your instrument, and Learn follows it in any octave
    const DJ = "demo-jingle-bells", mel = tune(DJ).sections.find(x => x.id === "melody"), at = {};
    mel.rh.forEach(e => { at[Math.round(e[0] * 48)] = e[1]; }); const seq = Object.keys(at).map(Number).sort((x, y) => x - y).map(k => at[k] - 12);   // an alto plays it an octave under the tune file
    await withMic(wav("demo-alto", played(seq, 0.5, 0.16)), { ...devices["iPhone 13"] }, async page => {
      await calibrated(page); await page.goto(URL_OF(DJ)); await page.waitForTimeout(1800);
      const before = await page.evaluate(() => ({ name: document.querySelector('[data-r="inst-name"]').textContent, kind: document.querySelector('[data-r="subtitle"]').getAttribute("data-inst") }));
      expect(before.name === "Piano" && before.kind === "piano", "demo tune: it opens with an instrument under the title (" + before.name + ")");
      await page.click('[data-r="inst-btn"]'); await page.waitForTimeout(250);
      const n = await page.evaluate(() => document.querySelectorAll('[data-r="p-insts"] button').length);
      await page.click('[data-r="p-insts"] button[data-as="alto"]'); await page.waitForTimeout(900);
      const after = await page.evaluate(() => ({ name: document.querySelector('[data-r="inst-name"]').textContent, key: document.querySelector('[data-r="p-key-k"]').textContent, learn: !document.querySelector('[data-r="learn-btn"]').hidden,
        fit: (() => { const p = document.querySelector('[data-r="inst-btn"]').getBoundingClientRect(), l = document.querySelector('[data-r="lib-btn"]').getBoundingClientRect(); return p.right <= l.left || p.top >= l.bottom; })() }));
      expect(n === 6 && after.name === "Alto saxophone" && after.key === "D" && after.fit, "demo tune: choosing alto saxophone rewrites the page for it (key " + after.key + ") and the name fits");
      expect(after.learn, "demo tune as alto: Learn is still offered");
      await learnTap(page); const said = [], t0 = Date.now(); while (Date.now() - t0 < seq.length * 800 + 9000) { await page.waitForTimeout(200); const m = await txt(page, "learn-msg"); if (said[said.length - 1] !== m) said.push(m); if (LEARNT.test(m)) break; }
      expect(/F♯|F#/.test(said[0] || ""), "demo tune as alto: Learn names the first note as the alto reads it (" + (said[0] || "").slice(0, 60) + ")");
      expect(LEARNT.test(said[said.length - 1] || "") && said.filter(m => WRONG.test(m)).length === 0, "demo tune as alto: the melody played an octave lower is followed to the end, with no wrong-note message (" + (said[said.length - 1] || "").slice(0, 40) + ")");
      await page.reload(); await page.waitForTimeout(1800);
      expect((await txt(page, "inst-name")) === "Alto saxophone", "demo tune: the instrument is remembered");
    });
  }
  if (want("demo")) {                                       // the public demo card on the lessons page: the same instrument button, in its bar, and Analytics hears the choice
    const ctxD = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctxD);
    await ctxD.addInitScript(() => { window.__ev = []; window.gtag = function (a, n, p) { if (a === "event") window.__ev.push(n + (p && p.instrument ? ":" + p.instrument + ":" + (p.where || "") : "")); }; });
    const page = await ctxD.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto("https://alexattardmusic.com/lessons/?player=test"); await page.click("#aam-demo .poster");
    const note = await page.evaluate(() => { const i = document.querySelector(".intro"); return i ? i.textContent : ""; });
    expect(await page.evaluate(() => { const im = document.querySelector(".intro img.shot"); return !!im && im.complete && im.naturalWidth > 300; }), "demo card: the note shows a picture of Learn mode");
    expect(/Learn the notes/.test(note) && /Play along/.test(note) && /Speed up/.test(note), "demo card: it opens with the note on how students practice (learn, play along, speed up)");
    await page.click(".intro .go"); await page.waitForSelector("#aam-demo iframe"); await page.waitForTimeout(4200);
    const f = page.frames().find(x => x !== page.mainFrame());
    const fits = await page.evaluate(() => { const fr = document.querySelector("#aam-demo iframe").getBoundingClientRect(); return !document.getElementById("aam-demo-modal") && fr.top >= 0 && fr.bottom <= innerHeight + 1 && fr.height > innerHeight * .8 && document.documentElement.scrollWidth <= innerWidth && document.documentElement.classList.contains("aam-demo-on"); });
    expect(fits, "demo card on a phone: the player opens in the page, one screen tall and all in view, and tells the page it is on screen");
    const playSeen = await f.evaluate(() => { return ['p-play', 'play'].some(n => { const b = document.querySelector('[data-r="' + n + '"]'); if (!b) return false; const r = b.getBoundingClientRect(); return r.width > 0 && r.bottom <= innerHeight && r.top > 0; }); });
    expect(playSeen, "demo card on a phone: the play button is on screen");
    expect(await f.evaluate(() => !!document.querySelector(".tour")), "demo card: the tour starts after the note"); await f.click('.tour [data-tour="skip"]');
    await f.evaluate(() => { const p = document.querySelector('.demo-inst'); p.style.paddingLeft = "46px"; }); await page.waitForTimeout(400);      // the row gets narrower after it was first laid out
    const chips = await f.evaluate(() => { const c = document.querySelector(".demo-chips"), r = c.getBoundingClientRect(), more = document.querySelector(".demo-more"); const cut = [...c.children].filter(b => { const x = b.getBoundingClientRect(); return !b.classList.contains("part") && (x.left < r.left - 1 || x.right > r.right + 1); }).length; return { cut, whole: [...c.children].filter(b => !b.classList.contains("part")).length, more: !more.hidden }; });
    expect(chips.cut === 0 && chips.whole >= 1 && chips.more, "demo card on a phone: tune names in the top row show whole or not at all, with an arrow for more (" + chips.whole + " shown)");
    const inBar = await f.evaluate(() => { const p = document.querySelector('[data-r="inst-btn"]'); return !!p && !!p.closest(".demo-bar") && p.getBoundingClientRect().width > 40 && !document.querySelector(".demo-inst select") && !document.querySelector('[data-r="gate"]:not([hidden])'); });
    expect(inBar, "demo card: the instrument button sits in the demo's bar, and the tune opened");
    await f.click('[data-r="inst-btn"]'); await page.waitForTimeout(300); await f.click('[data-r="p-insts"] button[data-as="clarinet"]'); await page.waitForTimeout(900);
    const got = await f.evaluate(() => ({ name: document.querySelector('[data-r="inst-name"]').textContent, key: document.querySelector('[data-r="p-key-k"]').textContent, ev: window.__ev }));
    expect(got.name === "Clarinet" && got.key === "G", "demo card: choosing clarinet rewrites the page for a B♭ instrument (key " + got.key + ")");
    expect(got.ev.includes("aam_instrument:clarinet:demo"), "demo card: Analytics hears which instrument was chosen, and that it was in the demo (" + got.ev.filter(x => /instrument/.test(x)).join(", ") + ")");
    await f.click(".demo-chips button:nth-child(2)"); await page.waitForTimeout(2500);
    expect(await page.frames().find(x => x !== page.mainFrame()).evaluate(() => !document.querySelector(".tour")), "demo card: the tour does not start again when another tune is opened");
    const f2 = page.frames().find(x => x !== page.mainFrame());
    expect((await f2.textContent('[data-r="inst-name"]')) === "Clarinet", "demo card: the next tune opens written for the same instrument");
    await ctxD.close();
  }
  if (want("cloud")) {                                      // a piano page: one cloud per hand, and no wash on the bar; a one-line page: one cloud
    const page = await open({ ...devices["iPhone 13"] }, "winter-wonderland-piano");
    const count = () => page.evaluate(() => ({ rh: document.querySelectorAll(".score .lr-line:not(.lr-line2)").length, lh: document.querySelectorAll(".score .lr-line2").length,
      wash: [...document.querySelectorAll(".score .hl.is-now")].some(e => { const c = getComputedStyle(e); return c.fill !== "rgba(0, 0, 0, 0)" && c.fill !== "transparent" && c.fill !== "none"; }) }));
    await page.evaluate(() => document.querySelector('[data-r="views"] button:nth-child(3)').click()); await page.waitForTimeout(500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(8500);
    let c = await count(); expect(c.rh === 1 && c.lh === 1, "piano page: a cloud on the right hand's note and one on the left hand's (" + c.rh + ", " + c.lh + ")");
    expect(!c.wash, "playback: the bar itself is not washed when a note carries the cloud");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('[data-r="views"] button:nth-child(2)').click()); await page.waitForTimeout(500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(8500);
    c = await count(); const tabs = await page.evaluate(() => [...document.querySelectorAll('[data-r="views"] button')].map(x => x.textContent.trim()));
    // Until 23 Nov 2026 the second tab here was the blank "Your solo" page (empty right hand, guide tones in the left). Alex removed that page from
    // every tune, and no tune has a page with an empty right hand now, so this step checks the next page of the study instead.
    expect(c.rh === 1 && c.lh === 1 && !tabs.some(x => /^(Your solo|Solo)$/.test(x)), "piano page, second tab: a cloud for each hand, and no blank Solo tab (" + c.rh + ", " + c.lh + "; " + tabs.join(", ") + ")");
    await page.context().close();
    const one = await open({ ...devices["iPhone 13"] }, "sax-beginner-alto-cuckoo-duet");
    await one.click('[data-r="p-play"]'); await one.waitForTimeout(9000);
    const d = await one.evaluate(() => document.querySelectorAll(".score .lr-line").length); expect(d === 1, "a saxophone duet: one cloud, on the top part only (" + d + ")");
    await one.context().close();
  }
  if (want("bar")) {                                        // less on the screen (Alex, 22 Nov): a printed line has no key controls, the repeats and the tour are in the settings
    const page = await open({ ...devices["iPhone 13"] }, "sax-beginner-alto-hot-cross-buns");
    const lean = await page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'), l = q("lib-btn").getBoundingClientRect();
      return [q("p-key").hidden, q("cycle").hidden, (() => { const b = q("p-reps").getBoundingClientRect(), pl = q("p-play").getBoundingClientRect(), g = q("p-gear").getBoundingClientRect(); return b.width >= 36 && b.left >= pl.right && b.right <= g.left && g.right <= innerWidth && b.left - pl.right < 30; })(), l.width <= 44 && q("lib-btn").getAttribute("aria-label") === "Find or add music", !document.querySelector("ol.tips")].join(); });
    expect(lean === "true,true,true,true,true", "a booklet line: no key button, no \"Through the keys\", the repeats beside Play, the search is one round button, no list of tips (" + lean + ")");
    await page.click('[data-r="p-bpm"]'); await page.waitForTimeout(400);
    await page.keyboard.type("9"); expect((await txt(page, "p-bpm")) !== "9", "tempo: a half-typed number changes nothing yet"); await page.keyboard.type("6"); await page.waitForTimeout(200); expect((await txt(page, "p-bpm")) === "96", "tempo: typed 96");
    await page.click('[data-r="tp-close"]'); await page.waitForTimeout(200);
    await page.evaluate(() => [].forEach.call(document.querySelectorAll(".tour"), t => t.remove()));
    await page.click('[data-r="p-gear"]'); await page.waitForTimeout(300);
    expect(await page.evaluate(() => { const r = document.querySelector('[data-r="reps"]').getBoundingClientRect(); return r.width === 0 && document.querySelector('[data-r="p-reps"]').textContent === "2×"; }), "settings: no repeats here any more; the play bar says a line plays twice");
    await page.click('[data-r="tour-btn"]'); await page.waitForTimeout(500);
    expect(await page.evaluate(() => !!document.querySelector(".tour") && /1 of 7/.test(document.querySelector(".tour").textContent) && !document.querySelector('[data-r="sheet"]').classList.contains("open")), "settings: \"Show me around\" closes the settings and starts the tour");
    await page.context().close();
    for (const [slug, tools, groups] of [["f-blues-alto", "Tuner|Microphone|Key: D", "Each time through|The band"], ["sax-beginner-alto-hot-cross-buns", "Tuner|Microphone", "Note letters|How you're marked"]]) {      // Practice settings as one list (22 Dec 2026)
      const st = await open({ ...devices["iPhone 13"], viewport: { width: 393, height: 660 } }, slug); await st.evaluate(() => [].forEach.call(document.querySelectorAll(".tour"), t => t.remove()));
      await st.click('[data-r="p-gear"]'); await st.waitForTimeout(400);
      const v = await st.evaluate(() => { const vis = e => e.getClientRects().length > 0, t = q => [...document.querySelectorAll(q)].filter(vis).map(e => e.textContent.trim()).join("|"), sh = document.querySelector('[data-r="sheet"]').getBoundingClientRect(), f = document.querySelector(".set-foot").getBoundingClientRect();
        return { tools: [...document.querySelectorAll(".set-tools button")].filter(vis).map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim()).join("|"), groups: t(".set-h"), fits: f.bottom <= sh.bottom, reach: (e => { e.scrollTop = 1e5; const ok = document.querySelector('.set-foot').getBoundingClientRect().bottom <= e.getBoundingClientRect().bottom + 1; e.scrollTop = 0; return ok; })(document.querySelector('[data-r="sheet"]')), long: Math.round(f.bottom - sh.bottom), empty: [...document.querySelectorAll('.set-g')].filter(vis).filter(g => ![...g.children].some(c => c.tagName !== 'H3' && vis(c))).length, small: [...document.querySelectorAll(".set button:not(.set-sw)")].filter(vis).filter(b => !b.closest(".set-foot") && b.getBoundingClientRect().height < 40).length, gone: t('[data-r="range-label"], [data-r="hint"], [data-r="feel"], [data-r="mix-reset"]'), noname: [...document.querySelectorAll(".set-sw")].filter(vis).filter(b => !(b.textContent.trim() || b.getAttribute("aria-label"))).length, side: document.querySelector('[data-r="sheet"]').scrollWidth <= document.querySelector('[data-r="sheet"]').clientWidth }; });
      expect(v.tools === tools && v.groups === groups && !v.empty && v.fits && !v.small && !v.gone && !v.noname && v.side, "settings, " + slug + ": tools, then the groups, none of them empty, in one screen, no scrolling, no picture or tool under 40 px (" + JSON.stringify(v) + ")");
      const pr = r => st.evaluate(x => document.querySelector('[data-r="' + x + '"]').getAttribute("aria-pressed"), r), c0 = await pr("countin");
      if (slug === "f-blues-alto") { await st.click('[data-r="bass"]'); expect(await pr("bass") === "false" && await st.evaluate(() => document.querySelector('[data-mix="bass"]').value === "0"), "settings: the Bass switch turns it off and leaves its volume alone");
        await st.evaluate(() => { const i = document.querySelector('[data-mix="drums"]'); i.value = -6; i.dispatchEvent(new Event("input", { bubbles: true })); }); expect(await st.isVisible('[data-r="mix-reset"]'), "settings: Reset volumes shows once a volume was moved"); await st.click('[data-r="mix-reset"]'); await st.waitForTimeout(100); expect(!(await st.isVisible('[data-r="mix-reset"]')), "settings: and goes again after it"); }
      if (slug === "f-blues-alto") { await st.click('#aam-play [data-view="arpeggios"]').catch(() => {}); } await st.click('[data-r="done"]'); await st.waitForTimeout(300);
      await st.click('[data-r="p-met"]'); await st.waitForTimeout(200); await st.click('[data-r="countin"]'); expect(await pr("countin") !== c0, "the Count-in is a picture in the metronome's window, and works"); await st.click('[data-r="m-close"]');
      await st.context().close(); }
    const ls = await open({ ...devices["iPhone 13"] }, "f-blues-piano");
    for (const w of [320, 360, 393, 430]) { await ls.setViewportSize({ width: w, height: 700 }); await ls.waitForTimeout(150);      // phones: the play bar is a mirror image around Play (22 Dec 2026)
      const m = await ls.evaluate(() => { const b = ["p-bpm", "p-met", "p-play", "p-reps", "p-gear"].map(r => document.querySelector('[data-r="' + r + '"]').getBoundingClientRect()), c = b[2].left + b[2].width / 2, gap = i => b[i + 1].left - b[i].right;
        return { mid: Math.abs(c - innerWidth / 2), out: Math.abs((c - b[0].left) - (b[4].right - c)), inn: Math.abs((c - b[1].left) - (b[3].right - c)), w: Math.abs(b[0].width - b[4].width) + Math.abs(b[1].width - b[3].width), h: Math.max(...[0, 1, 3, 4].map(i => Math.abs(b[i].height - b[0].height))), g: Math.abs(gap(0) - gap(1)) + Math.abs(gap(2) - gap(3)), min: Math.min(gap(0), gap(1), gap(2), gap(3)) }; });
      expect(m.mid < 1 && m.out < 1 && m.inn < 1 && m.w < 1 && m.h < 1 && m.g < 2 && m.min >= 6, "play bar at " + w + ": the same on both sides of Play (" + JSON.stringify(m) + ")"); }
    expect(await ls.evaluate(() => !document.querySelector('[data-r="p-key"]').hidden && !document.querySelector('[data-r="cycle"]').hidden), "a lead sheet keeps its key button and \"Through the keys\"");
    await ls.context().close();
  }
  if (want("scales") && /data-r="kstrip"/.test(fs.readFileSync(FILE_OF, "utf8"))) {      // 23 Dec 2026, Alex: "only one scale shows up and you can't start anywhere else"
    const q = (pg, r) => txt(pg, r), chipOn = pg => pg.evaluate(() => [...document.querySelectorAll('[data-r="ks-keys"] button[aria-pressed="true"]')].map(b => b.textContent).join("|"));
    const chip = (pg, k) => pg.evaluate(k => [...document.querySelectorAll('[data-r="ks-keys"] button')].find(b => b.textContent === k).click(), k);
    for (const [slug, w, h] of [["sax-welcome-alto-major-chr", 390, 664], ["sax-welcome-tenor-thirds-minor-4ths", 360, 640], ["flute-welcome-arpeggios-chr", 390, 745], ["sax-welcome-alto-fours-4ths", 320, 568], ["sax-welcome-alto-lick-1-keys", 390, 664], ["sax-welcome-alto-major-4ths", 1366, 800], ["flute-welcome-minor-chr", 820, 1180]]) {
      const s = await open(w < 700 ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: h } }, slug);
      { const k = await s.$('#aam-play [data-p="key"]'); if (k && await k.isVisible()) { await k.click(); await s.waitForTimeout(350); } }      // a phone: the keys are in a sheet (28 Dec 2026)
      const v = await s.evaluate(() => { const r = x => document.querySelector('[data-r="' + x + '"]'), vis = e => e.getClientRects().length > 0, sc = r("score"), sv0 = sc.querySelector("svg"), sv = sv0 && !sc.hidden ? sv0.getBoundingClientRect() : { height: 0 }, row = r("row-music").getBoundingClientRect();
        return { n: r("ks-keys").children.length, name: r("ks-now").textContent, more: [...r("kmore").children].filter(vis).length, moreH: r("kmore").clientHeight, drawn: [...r("kmore").querySelectorAll("svg")].length, side: document.documentElement.scrollWidth <= innerWidth,
          row: [...r("row-music").children].filter(vis).every(e => e.getBoundingClientRect().right <= row.right + 1), whole: sc.hidden || sc.clientHeight >= Math.min(sv.height - 30, 60), mode: vis(r("ks-mode")), small: [...document.querySelectorAll(".ks-keys button, .ks-mode button")].filter(e => e.getBoundingClientRect().height < 40).length }; });
      expect(v.n === 12 && /^[A-G][♭♯]? (major|minor)$/.test(v.name) && v.side && v.row && v.mode && !v.small && v.whole && (v.more === 0 || (v.more === 11 && v.drawn === 12 && v.moreH >= 50)), "scales page " + slug + " at " + w + ": the key's name, 12 keys to tap, the other keys under it when there is room (" + JSON.stringify(v) + ")");
      await s.context().close();
    }
    const wrong = [];                                      // the name says what the key signature shows: no "G flat" over six sharps
    for (const slug of fs.readdirSync(path.join(ROOT, "tunes")).filter(f => /^(sax-welcome-(alto|tenor)|flute-welcome)-.*(chr|4ths|lick-1-keys)\.json$/.test(f)).map(f => f.slice(0, -5))) {
      const g = await open({ viewport: { width: 1366, height: 900 } }, slug);
      const bad = await g.evaluate(() => [...document.querySelectorAll('[data-r="kmore"] button')].map(c => { const n = c.querySelector("b").textContent, a = [...c.querySelectorAll('[data-name^="accidentals"]')], mi = /minor/.test(n), r = n.split(" ")[0];
        const want = (mi ? { A: 0, E: 1, B: 2, "F♯": 3, "C♯": 4, "G♯": 5, "D♯": 6, D: -1, G: -2, C: -3, F: -4, "B♭": -5, "E♭": -6 } : { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F♯": 6, F: -1, "B♭": -2, "E♭": -3, "A♭": -4, "D♭": -5 })[r];
        const kind = want < 0 ? "flat" : "sharp", k = a.findIndex(e => !e.getAttribute("data-name").endsWith(kind)), got = k < 0 ? a.length : k; return want === undefined || got < Math.abs(want) || (want && !a.length) ? n + " (" + a.map(e => e.getAttribute("data-name").slice(12)).join(",") + ")" : ""; }).filter(Boolean));
      const nn = await g.evaluate(() => document.querySelectorAll('[data-r="kmore"] svg').length); if (bad.length || nn !== 12) wrong.push(slug + ": " + bad.join("; ") + " " + nn); await g.context().close();
    }
    expect(!wrong.length, "scales: in every exercise and all 12 keys the name matches the key signature (" + (wrong.join(" | ") || "all") + ")");
    const s = await open({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }, "sax-welcome-alto-major-chr");
    await s.evaluate(() => { window.__lab = []; const b = window.AAM_ACCT && window.AAM_ACCT.busy; window.AAM_ACCT = window.AAM_ACCT || {}; window.AAM_ACCT.busy = function (t, w, on, l) { if (on) window.__lab.push(l); if (b) b.apply(this, arguments); }; });
    await chip(s, "F"); await s.waitForTimeout(400);
    expect(await q(s, "ks-now") === "F major" && await chipOn(s) === "F", "scales: a tap on F shows F major straight away");
    await s.evaluate(() => document.querySelector('[data-r="kmore"] button:not([style*="none"])').scrollIntoView()); const nx = await s.evaluate(() => { const c = [...document.querySelectorAll('[data-r="kmore"] button')].filter(b => b.style.display !== "none").sort((a, b) => a.style.order - b.style.order)[0]; const n = c.querySelector("b").textContent; c.click(); return n; }); await s.waitForTimeout(400);
    expect(nx === "F♯ major" && await q(s, "ks-now") === nx, "scales: the next key comes first underneath, and a tap on its music opens it (" + nx + ")");
    await s.evaluate(() => document.querySelector('[data-r="ks-one"]').click()); expect(await q(s, "p-reps") === "4×", "scales: Stay in this key plays the same key 4 times");
    await s.evaluate(() => { const r = document.querySelector('[data-r="bpm"]') || document.querySelector('input[type="range"]'); }); await s.click('[data-r="p-play"]'); await s.waitForTimeout(700); const lab = await s.evaluate(() => window.__lab.slice(-1)[0]);
    expect(lab === "sax-welcome-alto-major-chr--fs", "scales: practice time is filed with the key (" + lab + ")");
    await chip(s, "A"); await s.waitForTimeout(300); expect(await s.evaluate(() => !!document.querySelector('[data-r="ks-keys"] .pend')) || await q(s, "ks-now") === "A major", "scales: a key tapped while the band plays is marked, or taken");
    await s.context().close();
    const s2 = await open({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true }, "sax-welcome-alto-arpeggios-chr"); await s2.evaluate(() => document.querySelector('[data-r="ks-all"]').click()); await chip(s2, "D"); await s2.waitForTimeout(300);
    await s2.evaluate(() => { const e = document.querySelector('[data-r="bpm-range"], [data-r="tempo"]'); if (e) { e.value = 240; e.dispatchEvent(new Event("input", { bubbles: true })); } }); await s2.click('[data-r="p-play"]');
    let names = []; for (let i = 0; i < 80 && names.length < 3; i++) { await s2.waitForTimeout(250); const n = await q(s2, "ks-now"); if (names[names.length - 1] !== n) names.push(n); }
    expect(names.join("|") === "D major|E♭ major|E major", "scales: All 12 keys moves on by itself, starting from the key that was tapped, and the name and the lit button follow (" + names.join(", ") + "; " + await chipOn(s2) + ")");
    await s2.context().close();
  }
  if (want("etudes") && fs.existsSync(path.join(ROOT, "tunes", "be1-1-alto.json"))) {      // étude volumes (tools/publish_etudes.py): written for one instrument, Learn mode follows every note, sixteenths and triplets included
    for (const slug of ["be1-1-alto", "be1-4-tenor", "be1-8-flute"]) {
      const page = await open({ ...devices["iPhone 13"] }, slug);
      await page.evaluate(() => document.querySelector('[data-r="views"] button:last-child').click()); await page.waitForTimeout(1200);
      const st = await page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'); return [!q("learn-btn").hidden, q("p-key").hidden, q("cycle").hidden, q("next-line") && !q("next-line").hidden || /-8-/.test(location.search), document.querySelectorAll(".score .abcjs-note").length > 60].join(); });
      expect(st === "true,true,true,true,true", slug + ": Learn is offered, the key is fixed, Next leads on, and the music is drawn (" + st + ")");
      expect((await txt(page, "inst-name")).toLowerCase().indexOf(slug.split("-")[2].slice(0, 4)) >= 0, slug + ": the page says which instrument it is written for");
      await page.context().close();
    }
  }
  if (want("apply")) {                                      // changes made while the band plays wait for "Apply changes"; the page-turn copy carries no cloud
    const page = await open({ ...devices["iPhone 13"] }, "f-blues-piano");
    const pill = () => page.evaluate(() => { const b = document.querySelector('[data-r="apply"]'); return b.hidden ? "" : b.textContent; });
    const setReps = async n => { await page.click('[data-r="p-reps"]'); await page.click('[data-r="p-reps-pop"] button[data-n="' + n + '"]'); await page.waitForTimeout(250); };      // the repeats are on the play bar
    expect(await page.evaluate(() => { const b = document.querySelector('[data-r="p-reps"]'); return b.getBoundingClientRect().width >= 36 && b.getAttribute("aria-label") === "Number of repeats" && getComputedStyle(document.querySelector('[data-r="reps-wrap"]')).display === "none"; }), "repeats: the button is on the play bar, not in the settings");
    await setReps(3);
    expect((await pill()) === "" && (await txt(page, "p-reps")) === "3×", "stopped: a new number of repeats applies at once, with no prompt");
    await page.evaluate(() => document.querySelector('[data-r="views"] button:nth-child(3)').click()); await page.waitForTimeout(500);
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(6000);
    await setReps(5); await page.waitForTimeout(300);
    expect((await pill()) === "Apply changes" && /\/3$/.test(await txt(page, "p-reps")), "playing: a new number of repeats waits, and \"Apply changes\" appears (" + (await txt(page, "p-reps")) + ")");
    const fit = await page.evaluate(() => { const a = document.querySelector('[data-r="apply"]').getBoundingClientRect(), pl = document.querySelector('[data-r="p-play"]').getBoundingClientRect(); return Math.abs(a.left + a.width / 2 - pl.left - pl.width / 2) <= 2 && a.bottom <= pl.top && a.left >= 0 && a.right <= innerWidth; });
    expect(fit, "\"Apply changes\" sits just above the Play button");
    const keyBefore = await txt(page, "p-key-k");
    if (await page.isVisible('[data-r="p-key"]')) await page.click('[data-r="p-key"]'); else { await page.click('[data-r="p-gear"]'); await page.waitForTimeout(400); await page.click('[data-r="key-btn"]'); expect(await page.evaluate(() => !document.querySelector('[data-r="sheet"]').classList.contains("open") && !document.querySelector('[data-r="kdlg"]').hidden), "phone: Key is in the settings; the sheet closes and the key window opens"); await page.waitForTimeout(400); } await page.click('[data-r="k-keys"] button:not([aria-pressed="true"])'); await page.click('[data-r="k-close"]'); await page.waitForTimeout(300);
    expect((await pill()) === "Apply 2 changes" && (await txt(page, "p-key-k")) === keyBefore, "playing: a key change waits too, and the page does not move");
    await page.waitForTimeout(9000);                          // far enough down the page for the page-turn copy to appear
    const over = await page.evaluate(() => { const o = document.querySelector(".score-over"); return o ? [o.querySelectorAll(".lr-line").length, o.querySelectorAll(".lr-now").length, o.querySelectorAll("#lr-soft").length, document.querySelectorAll(".score .lr-line").length].join() : "none"; });
    expect(over === "none" || /^0,0,0,/.test(over), "page turn: the copy of the next page carries no cloud, no blue note and no second filter (" + over + ")");
    await page.click('[data-r="apply"]'); await page.waitForTimeout(700);
    expect((await pill()) === "" && /\/5$/.test(await txt(page, "p-reps")) && (await txt(page, "p-key-k")) !== keyBefore, "Apply changes: the repeats and the key change together, and the prompt goes away");
    await setReps(2); await page.waitForTimeout(200);
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(500);
    expect((await pill()) === "" && (await txt(page, "p-reps")) === "2×", "stopping applies what was waiting");
    await page.context().close();
  }
  if (want("install")) {                                    // install on the phone: icon, manifest, full-screen flag, and the how-to in Practice settings
    const page = await open({ ...devices["iPhone 13"] }, HCB);
    const head = await page.evaluate(() => ({ icon: (document.head.querySelector('link[rel="apple-touch-icon"]') || {}).href || "", icons: document.head.querySelectorAll('link[rel="apple-touch-icon"]').length,
      man: (document.head.querySelector('link[rel="manifest"]') || {}).href || "", cap: (document.head.querySelector('meta[name="apple-mobile-web-app-capable"]') || {}).content || "", name: (document.head.querySelector('meta[name="apple-mobile-web-app-title"]') || {}).content || "" }));
    const app = path.join(ROOT, "player", "app"), file = u => path.join(app, u.split("/player/app/")[1] || "missing");
    expect(head.icons === 1 && /\/player\/app\/icon-180\.png$/.test(head.icon) && fs.existsSync(file(head.icon)), "install: the page carries one home-screen icon, and the file exists");
    let man = null; try { man = JSON.parse(fs.readFileSync(file(head.man), "utf8")); } catch (e) {}
    expect(man && man.display === "standalone" && /^https:\/\/alexattardmusic\.com\/play\//.test(man.start_url) && man.icons.every(i => fs.existsSync(file(i.src))), "install: the manifest opens the play page full screen and its icons exist");
    expect(head.cap === "yes" && head.name.length > 0 && head.name.length <= 12, "install: full-screen flag and a home-screen name that fits under an icon (" + head.name + ")");
    await page.click('[data-r="p-gear"]'); await page.waitForTimeout(400);
    await page.click('[data-r="install-btn"]'); await page.waitForTimeout(300);
    const dlg = await page.evaluate(() => ({ open: !document.querySelector('[data-r="idlg"]').hidden, steps: document.querySelector('[data-r="i-steps"]').textContent, url: location.search }));
    expect(dlg.open && /Share/.test(dlg.steps) && /Add to Home Screen/.test(dlg.steps), "install: on an iPhone the steps say Share, then Add to Home Screen");
    expect(/[?&]t=sax-beginner-alto-hot-cross-buns/.test(dlg.url) && /[?&]c=\w+/.test(dlg.url), "install: the address now names this tune and its code, so the icon opens it unlocked");
    await page.context().close();
    const ctxA = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctxA);                       // the same page opened from the home screen
    await ctxA.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode: standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q); });
    const pa = await ctxA.newPage(); await pa.goto(URL_OF(HCB)); await pa.waitForTimeout(1800);
    const appv = await pa.evaluate(() => { const bar = document.querySelector('[data-r="pbar"]'), pl = document.querySelector('[data-r="p-play"]').getBoundingClientRect(), sc = document.querySelector(".score").getBoundingClientRect();
      return { gap: Math.round(innerHeight - pl.bottom), fit: /viewport-fit=cover/.test((document.querySelector('meta[name="viewport"]') || {}).content || "") || !document.querySelector('meta[name="viewport"]'), clear: sc.bottom <= bar.getBoundingClientRect().top + 1, btn: document.querySelector('[data-r="install-btn"]').hidden }; });
    expect(appv.gap >= 24 && appv.clear, "from the home screen: the play bar keeps clear of the bottom edge and the music stops above it (" + appv.gap + " px under Play)");
    expect(appv.btn, "from the home screen: the \"Add to your home screen\" button is not shown again");
    await ctxA.close();
    const sw = fs.readFileSync(path.join(app, "sw.js"), "utf8");
    expect(/r\.mode === "navigate"/.test(sw) && /"\/play"/.test(sw) && !/respondWith\(fetch\(r\)\)/.test(sw), "install: the offline file only answers the play page and the player's own files");
  }
  if (want("mine")) {                                       // My music: the small x to remove one or several of your own tunes (Alex, 16 Dec 2026)
    const page = await open({ viewport: { width: 393, height: 760 } }, "flute-beginner-ode-to-joy");
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-tidy.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const slugs = await page.evaluate(x => ["Test one", "Test two", "Keep me"].map((n, i) => AAM_MINE.addText(x, n, { scan: true, inst: "flute", chrom: 0, title: n, scanId: "x" + i }).slug), base);
    await page.evaluate(() => AAM_MINE.settle());
    await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(slugs[2])); await page.waitForTimeout(2500);
    await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(250);
    const xs = await page.evaluate(() => [...document.querySelectorAll(".lib-rmx")].map(x => x.getAttribute("aria-label")));
    for (const s of slugs.slice(0, 1)) if (!(await page.isVisible('.lib-rmx[data-x="' + s + '"]'))) await page.evaluate(() => document.querySelectorAll(".lib-row").forEach(r => r.classList.add("more")));      // on a phone they are behind the three dots
    await page.click('.lib-rmx[data-x="' + slugs[0] + '"]'); await page.click('.lib-rmx[data-x="' + slugs[1] + '"]'); await page.waitForTimeout(150);
    const bar = await page.evaluate(() => ({ text: document.querySelector('[data-r="lib-rm-go"]').textContent, shown: !document.querySelector('[data-r="lib-rmbar"]').hidden, marked: document.querySelectorAll(".lib-row.marked").length }));
    page.once("dialog", d => d.accept());
    await page.click('[data-r="lib-rm-go"]'); await page.waitForTimeout(900);
    const after = await page.evaluate(() => ({ order: AAM_MINE.read().order.map(s => AAM_MINE.read().tunes[s].title), rows: [...document.querySelectorAll(".lib-row .lib-tune b")].filter(b => !b.closest(".sh-cv")).map(b => b.textContent), bar: document.querySelector('[data-r="lib-rmbar"]') ? document.querySelector('[data-r="lib-rmbar"]').hidden : true }));
    expect(xs.indexOf("Remove Test one") >= 0 && xs.indexOf("Remove Keep me") >= 0 && !xs.some(l => /Ode/.test(l)), "My music: every tune of your own has a small x, and booklet tunes have none (" + xs.join(", ") + ")");
    expect(bar.shown && bar.text === "Remove 2 tunes" && bar.marked === 2, "My music: two tunes marked with the x show crossed out, with a \"Remove 2 tunes\" button (" + bar.text + ")");
    expect(after.order.length === 1 && after.order[0] === "Keep me" && after.rows.join() === "Keep me" && after.bar, "My music: after one OK both marked tunes are gone from the device and the list; the other stays (" + after.order.join(", ") + ")");
    await page.context().close();
  }
  if (want("mine")) {                                       // My music: a student's own MusicXML file, kept on the device
    const FX = f => path.join(ROOT, "tools", "tests", "mymusic", f), src = fs.readFileSync(FILE_OF, "utf8"), TEST = /var PLAYER_VERSION = "test copy"/.test(src);
    const mineOf = page => page.evaluate(() => { const v = JSON.parse(localStorage.getItem("aam-mymusic") || "null"); return v ? v.order.map(s => v.tunes[s]) : []; });
    if (!src.includes("AAM_MINE")) ok.push("My music: not in this copy of the player (skipped)");
    else {
      // a released copy shows own music and scanning (v1.8.1, 13 Dec 2026: v1.8 shipped with them still hidden)
      const ctxR = await b.newContext({ viewport: { width: 390, height: 844 } }); await wire(ctxR);
      await ctxR.route(/release\/player\.html/, r => r.fulfill({ body: src.replace('var PLAYER_VERSION = "test copy"', 'var PLAYER_VERSION = "9.9"'), contentType: "text/plain; charset=utf-8", headers: { "access-control-allow-origin": "*" } }));
      const pr = await ctxR.newPage(); await pr.goto(URL_OF(HCB)); await pr.waitForTimeout(1700); await pr.click('[data-r="lib-btn"]'); await pr.waitForTimeout(200); await addIn(pr);
      const relSees = await pr.evaluate(() => { const vis = e => !!e && !e.hidden && e.getClientRects().length > 0; return { box: vis(document.querySelector('[data-r="mine"]')), add: vis(document.querySelector('[data-r="sh-file"]')), scan: vis(document.querySelector('[data-r="sh-scan"]')) }; });
      expect(relSees.add && relSees.scan, "My music: a released copy of the player shows \"Add my own music\" and \"Scan a page\" (" + JSON.stringify(relSees) + ")");
      const relTune = await pr.evaluate(x => { try { const a = AAM_MINE.addText(x, "Rel", { scan: true, inst: "alto", chrom: -9, title: "Rel", scanId: "rel1" }); return AAM_MINE.kept().then(() => a.slug); } catch (e) { return "ERR " + e.message; } }, fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-lead-ai.musicxml"), "utf8"));
      await pr.goto(pr.url().split("?")[0] + "?tune=" + encodeURIComponent(relTune)); await pr.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await pr.waitForTimeout(700);
      const relBtns = await pr.evaluate(() => ({ fix: !document.querySelector('[data-r="fix-btn"]').hidden, ch: !document.querySelector('[data-r="ch-btn"]').hidden, v: (window.AAM_PLAYER_VERSION || "") }));
      expect(relBtns.fix && relBtns.ch, "My music: a released copy shows Fix notes and Chords & repeats on a scanned tune (" + JSON.stringify(relBtns) + ")");
      await ctxR.close();
    }
    if (src.includes("AAM_MINE") && TEST) {
      const page = await open({ viewport: { width: 390, height: 844 } }, HCB);
      await page.addInitScript(() => { window.gtag = function (a, n, p) { if (a === "event") { try { sessionStorage.setItem("__ev", (sessionStorage.getItem("__ev") || "") + JSON.stringify([n, p]) + "\n"); } catch (e) {} } }; });   // kept from page to page
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200);
      await addIn(page); expect(await page.evaluate(() => { const e = document.querySelector('[data-r="sh-file"]'); return !!e && e.getClientRects().length > 0 && document.querySelector('[data-r="mine-rm"]').hidden; }), "My music: the test copy shows \"Add my own music\" in the My tunes menu");
      await tapIn(page, "scan-btn"); await page.waitForTimeout(150);
      const tc = await page.evaluate(() => ({ store: localStorage.getItem("aam-scan-code"), kept: !document.querySelector('[data-r="scan-kept"]').hidden, field: !document.querySelector('[data-r="scan-code-lab"]').hidden }));
      expect(tc.store === null && tc.kept && !tc.field, "Scan a page: opened with the teacher code in the link, the form does not ask for a code, and the teacher code is not kept on the device (" + JSON.stringify(tc) + ")");
      await tapIn(page, "scan-btn"); await page.waitForTimeout(100);
      const REFUSED = [["not-music.xml", /not a MusicXML score/], ["five-eight.musicxml", /in 5\/8/], ["short-bar.musicxml", /Bar 1 adds up to 2 beats, not 4/]];
      for (const [f, re] of REFUSED) {
        await page.setInputFiles('[data-r="mine-file"]', FX(f)); await page.waitForTimeout(400);
        const said = await page.textContent('[data-r="mine-err"]');
        expect(re.test(said) && (await mineOf(page)).length === 0 && /hot-cross-buns/.test(page.url()), "My music: " + f + " is refused with the reason and nothing is kept (" + said.slice(0, 60) + ")");
      }
      await page.setInputFiles('[data-r="mine-file"]', FX("melody-alto.musicxml")); await page.waitForTimeout(2600);
      const t = (await mineOf(page))[0] || { sections: [{ abc: { rh: [] }, rh: [] }], notation: {} }, sec = t.sections[0];
      const seen = await page.evaluate(() => ({ title: document.querySelector('[data-r="title"]').textContent.trim(), inst: document.querySelector('[data-r="inst-name"]').textContent.trim(), notes: document.querySelectorAll(".abcjs-note.abcjs-v0").length,
        learn: (function (e) { return !!e && !e.hidden && e.offsetParent !== null; })(document.querySelector('[data-r="m-learn"]')), over: document.documentElement.scrollWidth > innerWidth + 1, url: location.search }));
      expect(/[?&]tune=~[a-z0-9]+/.test(seen.url) && seen.title === "Morning Tune" && seen.inst === "Alto saxophone", "My music: the melody opens as a tune named from the file, for the instrument the part is written for (" + seen.title + ", " + seen.inst + ")");
      expect(sec.abc.rh.join(" | ") === "z4 A2 | d3e f2 | ed B4- | B2 (3ABc z2 | ^G2 A/B/c/d/ e2 | d4 z2" && t.notation.key === "D" && (t.meter || []).join("/") === "3/4",
        "My music: pick-up bar, dotted note, tie, triplet, accidental and sixteenths are written as in the file, in D major and 3/4 (" + sec.abc.rh.join(" | ") + ")");
      expect(sec.rh.length === 17 && sec.rh[0].join() === "2,60,1,90" && sec.rh[6].join() === "7,62,3,90" && sec.rh[7][1] === 60 && Math.abs(sec.rh[8][0] - 10.3333) < 0.001,
        "My music: the sounds are the alto's concert pitches, the tied note is one long sound and the triplet is three even notes");
      expect(seen.notes === 18 && seen.learn && !seen.over, "My music: every written note is drawn on a phone screen and Learn is offered (" + seen.notes + " notes)");
      await page.click('[data-r="p-play"]');
      let clouded = false; for (let k = 0; k < 29; k++) { await page.waitForTimeout(400); clouded = clouded || await page.evaluate(() => !!document.querySelector(".abcjs-note.lr-now, .score .cloud, .abcjs-note.now")); }   // the tune has rests: watch for 11.6 s (the usage count needs that long too) and see the cloud on a note at some point
      expect(clouded, "My music: playing it moves the cloud onto the notes");
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(300);
      await page.reload(); await page.waitForTimeout(1900);
      expect((await page.textContent('[data-r="title"]')).trim() === "Morning Tune", "My music: the tune is still there after the page is loaded again");
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200);
      await page.click('#aam-play [data-tab="own"]'); expect(await page.evaluate(() => { const r = document.querySelector('.lib-row [aria-current="true"]'); return !!r && /Morning Tune/.test(r.textContent) && !!r.closest(".lib-row").querySelector(".sh-more"); }), "My music: it is listed under Scans in My music, with a way to remove it");
      await page.setInputFiles('[data-r="mine-file"]', FX("melody-alto.mxl")); await page.waitForTimeout(2600);
      expect((await page.textContent('[data-r="title"]')).trim() === "Zipped Tune" && (await mineOf(page)).length === 2, "My music: a compressed file (.mxl) is opened the same way");
      const ev = await page.evaluate(() => sessionStorage.getItem("__ev") || "");
      expect(/"aam_open",\{"tune":"my-music","tune_title":"My music"/.test(ev) && /"aam_practice",\{"tune":"my-music"/.test(ev) && !/Morning Tune|Zipped Tune|~[a-z0-9]{6}/.test(ev), "My music: Analytics hears \"my-music\" and never the tune's name or its id");
      page.once("dialog", d => d.accept());
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200); if (await page.$("#aam-play .m-shelf")) { await page.click('#aam-play [data-tab="own"]'); await page.locator('.lib-row:has([aria-current="true"]) .sh-more').click(); await page.locator('.lib-row:has([aria-current="true"]) .lib-rmx').click(); await page.click('[data-r="lib-rm-go"]'); } else await page.click('[data-r="mine-rm"]'); await page.waitForTimeout(2200);
      const left = await mineOf(page);
      expect(left.length === 1 && left[0].title === "Morning Tune" && (await page.textContent('[data-r="title"]')).trim() !== "Zipped Tune", "My music: Remove takes the tune off the device and opens another one");
      await page.setInputFiles('[data-r="mine-file"]', FX("jig-key-change.musicxml")); await page.waitForTimeout(2600);
      const jig = (await mineOf(page)).find(x => x.title === "Jig") || { sections: [{ abc: { rh: [] }, rh: [[]] }], notation: {} }, js = jig.sections[0];
      expect(js.abc.rh.join(" | ") === "[M:6/8] ABc d3 | c2A F3 | [K:D] FGA d3 | c2B A3" && jig.time === "6/8" && (jig.meter || []).join("/") === "3/4" && jig.notation.key === "F" && jig.chart_tempo === 126,
        "My music: a jig in 6/8 that changes key is read: beamed in threes, the new key signature at its bar, the dotted-quarter tempo counted in quarters (" + js.abc.rh.join(" | ") + ", " + jig.chart_tempo + ")");
      expect(js.rh.length === 14 && js.rh[7].join() === "6,57,0.5,90" && await page.evaluate(() => document.querySelectorAll(".abcjs-note.abcjs-v0").length === 14 && document.querySelectorAll(".abcjs-staff-extra.abcjs-key-signature, .abcjs-key-signature").length >= 2),
        "My music: after the change of key the notes sound in the new key and the key signature is drawn again");
      // Scan a page: the photo goes to the reader service with the typed code; its answer becomes a tune for the chosen instrument, kept on the device
      let queue = [], sent = 0;
      let asked = null, reply = { status: 200, body: JSON.stringify({ ok: true, musicxml: fs.readFileSync(FX("scan-reply.musicxml"), "utf8"), bars: 4, notes: 24, seconds: 1 }) };
      await page.route("https://aam-tunes-793937527349.us-west1.run.app/**", async route => { const q = route.request();
        if (new URL(q.url()).pathname === "/" && q.method() === "GET" && !q.postData()) return route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: '{"ok":true}' });      // "can you be told how hard to try?": nothing of the student's goes with it
        if (/\/lines$/.test(new URL(q.url()).pathname)) return route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify({ ok: true, lines: [], tilt: 0 }) });      // where the lines are (18 Dec 2026): none found, so nobody is asked; tools/check_lines.js covers the chooser
        asked = { method: q.method(), body: (q.postDataBuffer() || Buffer.alloc(0)).toString("latin1") };
        const rp = queue.length ? queue.shift() : reply; sent++; if (rp.delay) await new Promise(r => setTimeout(r, rp.delay));
        await route.fulfill({ status: rp.status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: rp.body }); });
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200); await tapIn(page, "scan-btn"); await page.waitForTimeout(150);
      await page.click('[data-r="scan-go"]'); await page.waitForTimeout(150);
      expect(/Type your play-along code first/.test(await page.textContent('[data-r="mine-err"]')) && asked === null, "Scan a page: without a play-along code nothing is sent");
      await page.selectOption('[data-r="scan-inst"]', "alto", { force: true }); await page.$eval('#aam-play [data-r=\"scan-name\"]', (e, v) => { e.value = v; }, "Band part"); await page.fill('[data-r="scan-code"]', "TEST-0000");
      reply = { status: 403, body: JSON.stringify({ ok: false, error: "That play-along code was not recognised, so the page was not read." }) };
      const before = (await mineOf(page)).length;
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200);
      const listed = await page.evaluate(() => ({ n: document.querySelectorAll('[data-r="scan-pages"] .scan-page').length, lab: (document.querySelector('[data-r="scan-pages"] .scan-page b') || {}).textContent, read: document.querySelector('[data-r="scan-read"]').textContent.trim(), go: document.querySelector('[data-r="scan-go"]').textContent.trim() }));
      expect(asked === null && listed.n === 1 && listed.lab === "Page 1" && listed.read === "Read this page" && listed.go === "Add another page", "Scan a page: a chosen photo waits in a numbered list and nothing is sent until Read is tapped (" + JSON.stringify(listed) + ")");
      await scanRead(page); await page.waitForTimeout(1500);
      expect(/code was not recognised/.test(await page.textContent('[data-r="mine-err"]')) && (await mineOf(page)).length === before, "Scan a page: the reader's refusal is shown in its own words and nothing is kept");
      reply = { status: 200, body: JSON.stringify({ ok: true, musicxml: fs.readFileSync(FX("scan-reply.musicxml"), "utf8"), bars: 4, notes: 24, seconds: 1 }) };
      await scanRead(page); await page.waitForTimeout(3000);                    // the page is still in the list after the refusal: Read again
      const sc = (await mineOf(page)).find(x => x.title === "Band part") || { sections: [{ abc: { rh: [] }, rh: [[]] }], notation: {} };
      expect(asked && asked.method === "POST" && /name="code"\r\n\r\nTEST-?0000/.test(asked.body) && /name="image"; filename="page.jpg"/.test(asked.body) && /image\/jpeg/.test(asked.body),
        "Scan a page: the photo is sent as a JPEG with the typed code");
      expect(sc.instrument === "alto" && sc.sections[0].rh.length === 24 && sc.sections[0].rh[0].join() === "0,53,0.5,66" && (sc.meter || []).join("/") === "3/4" && /Read from your photo/.test(sc.sections[0].desc)
        && (await page.textContent('[data-r="title"]')).trim() === "Band part" && (await page.textContent('[data-r="inst-name"]')).trim() === "Alto saxophone",
        "Scan a page: the reading opens as a tune for the chosen instrument (written D sounds as the alto's F), named as typed, with the warning to check it (" + sc.instrument + ", " + (sc.sections[0].rh[0] || []).join() + "; " + (await page.textContent('[data-r="mine-err"]')).slice(0, 160) + "; " + (await mineOf(page)).map(x => x.title).join(",") + ")");
      // a hard page (our own test part): cue notes over a rest, five notes to a beat and a triplet with no number read, thirty-second notes, a bar that does not add up, a change of meter
      reply = { status: 200, body: JSON.stringify({ ok: true, musicxml: fs.readFileSync(FX("scan-hard.musicxml"), "utf8"), bars: 12, notes: 44, seconds: 1 }) };
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200);
      if (await page.evaluate(() => document.querySelector('[data-r="scan-form"]').hidden)) { await tapIn(page, "scan-btn"); await page.waitForTimeout(150); }
      await page.$eval('#aam-play [data-r=\"scan-name\"]', (e, v) => { e.value = v; }, "Hard page");
      const kept1 = await page.evaluate(() => ({ lab: document.querySelector('[data-r="scan-code-lab"]').hidden, kept: !document.querySelector('[data-r="scan-kept"]').hidden, said: document.querySelector('[data-r="scan-kept"]').textContent.trim(), store: localStorage.getItem("aam-scan-code") }));
      expect(kept1.lab && kept1.kept && /remembered on this device/.test(kept1.said) && kept1.store === "TEST0000", "Scan a page: once the reader has taken a code, the form does not ask for it again on this device (" + JSON.stringify(kept1) + ")");
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(3000);
      const hp = (await mineOf(page)).filter(x => /^Hard page/.test(x.title)), h1 = hp[0] || { sections: [{ abc: { rh: [] }, desc: "" }], bars: [] }, hr = h1.sections[0].abc.rh;
      expect(hp.length === 1 && h1.title === "Hard page" && (h1.meter || []).join("/") === "3/4" && JSON.stringify(h1.meters) === '[[0,3,""],[6,3,"6/8"]]' && /Time signatures: 3\/4 from bar 1, 6\/8 from bar 7/.test(h1.sections[0].desc) && (await page.textContent('[data-r="title"]')).trim() === "Hard page",
        "Scan a page: a page that changes meter is one tune, with the new time signature at its bar (" + hp.map(x => x.title + " " + JSON.stringify(x.meters)).join(", ") + ")");
      expect(/name="code"\r\n\r\nTEST0000/.test(asked.body), "Scan a page: the next scan is sent with the remembered code, nothing typed");
      expect(await page.evaluate(() => !document.querySelector('[data-r="learn-btn"]').hidden), "Scan a page: Learn is offered on a piece that changes meter and has five notes to a beat (they fall just off Learn's timing grid)");
      {   // the remembered code: Change brings the field back; a code the reader refuses is forgotten and asked for again
        const openForm = async () => { await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200); if (await page.evaluate(() => document.querySelector('[data-r="scan-form"]').hidden)) { await tapIn(page, "scan-btn"); await page.waitForTimeout(150); } };
        const codeUi = () => page.evaluate(() => ({ field: !document.querySelector('[data-r="scan-code-lab"]').hidden, kept: !document.querySelector('[data-r="scan-kept"]').hidden, store: localStorage.getItem("aam-scan-code") }));
        await openForm(); const c0 = await codeUi(); await page.click('[data-r="scan-code-change"]'); await page.waitForTimeout(100); const c1 = await codeUi();
        expect(!c0.field && c0.kept && c1.field && !c1.kept && c1.store === "TEST0000", "Scan a page: Change brings the code field back (" + JSON.stringify([c0, c1]) + ")");
        await page.reload(); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(800); await openForm();
        const saved = reply; reply = { status: 403, body: JSON.stringify({ ok: false, error: "That play-along code was not recognised, so the page was not read." }) };
        const nBefore = (await mineOf(page)).length;
        await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(1500);
        const c2 = await codeUi();
        expect(c2.field && !c2.kept && c2.store === null && /code was not recognised/.test(await page.textContent('[data-r="mine-err"]')) && (await mineOf(page)).length === nBefore, "Scan a page: a remembered code the reader refuses is forgotten and the field comes back (" + JSON.stringify(c2) + ")");
        reply = saved; await page.evaluate(() => localStorage.setItem("aam-scan-code", "TEST0000")); await page.reload(); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(800);
      }
      expect(hr[1] === "(5:4:5(d/e/f/g/a/) g2 (3(fed)" && /Grace notes were left out/.test(h1.sections[0].desc),
        "Scan a page: five notes to a beat and a triplet are found from the bar's arithmetic when the scanner missed their numbers (" + hr[1] + ")");
      expect(hr[6] === "[M:6/8] z6" && /cue notes over rests were left out/.test(h1.sections[0].desc) && /^\(d\/4e\/4f\/4g\/4/.test(hr[10] || "") && /Bar 11 was hard to read/.test(h1.sections[0].desc),
        "Scan a page: cue notes over a rest are left out, thirty-second notes are written, and a bar that does not add up is kept and named under the music (" + (hr[10] || "") + ")");
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200); const wasOpen = !(await page.evaluate(() => document.querySelector('[data-r="lib-menu"]').hidden));
      await page.click('[data-r="lib-close"]'); await page.waitForTimeout(150);
      expect(wasOpen && await page.evaluate(() => document.querySelector('[data-r="lib-menu"]').hidden), "My tunes: a Close button at the top of the list goes back to the music");
      const pageReply = f => ({ status: 200, body: JSON.stringify({ ok: true, musicxml: fs.readFileSync(FX(f), "utf8"), bars: 14, notes: 60, seconds: 1 }) });
      const openScan = async name => { await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200); if (await page.evaluate(() => document.querySelector('[data-r="scan-form"]').hidden)) { await tapIn(page, "scan-btn"); await page.waitForTimeout(150); }
        await page.$eval('#aam-play [data-r=\"scan-name\"]', (e, v) => { e.value = v; }, name); };
      // the two photos are added in the wrong order on purpose (page 2 first), then put right in the list
      await openScan("Two pages"); queue = [pageReply("scan-p1.musicxml"), pageReply("scan-p2.musicxml")]; sent = 0;
      fs.copyFileSync(FX("page.jpg"), "/tmp/aam-second.jpg"); fs.copyFileSync(FX("page.jpg"), "/tmp/aam-first.jpg");
      await page.setInputFiles('[data-r="scan-file"]', "/tmp/aam-second.jpg"); await page.waitForTimeout(150); await page.setInputFiles('[data-r="scan-file"]', "/tmp/aam-first.jpg"); await page.waitForTimeout(200);
      const names = () => page.evaluate(() => [].map.call(document.querySelectorAll('[data-r="scan-pages"] .scan-page'), r => r.querySelector("b").textContent + "=" + r.querySelector("small").textContent).join(" "));
      const wrong = await names(); await page.click('[data-r="scan-pages"] .scan-page:nth-child(2) [data-act="up"]'); await page.waitForTimeout(150); const right = await names();
      expect(wrong === "Page 1=aam-second.jpg Page 2=aam-first.jpg" && right === "Page 1=aam-first.jpg Page 2=aam-second.jpg" && (await page.textContent('[data-r="scan-read"]')).trim() === "Read these 2 pages",
        "Scan a page: the pages are numbered in a list and an arrow moves a page to its right place before anything is sent (" + wrong + " -> " + right + ")");
      await scanRead(page); await page.waitForTimeout(3500);
      const tp = (await mineOf(page)).filter(x => x.title === "Two pages"), tp0 = tp[0] || { bars: [], sections: [{ desc: "" }], tempo_presets: [] };
      expect(sent === 2 && tp.length === 1 && tp0.bars.length === 28 && tp0.time === "6/8" && /Read from 2 pages/.test(tp0.sections[0].desc),
        "Scan a page: two photos chosen together are read one after another and become one tune; the meter the scanner guessed at the top of page 2 is not believed (" + sent + " sent, " + tp0.bars.length + " bars, " + tp0.time + ")");
      expect(tp0.tempo_presets[0] === 90 && (await page.textContent('[data-r="p-bpm"]')).trim() === "60", "Scan a page: a scan with no tempo opens at 60 clicks a minute (the dotted quarter in 6/8)");
      await openScan("Grow"); queue = [pageReply("scan-p1.musicxml")];
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(3000);
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(250);
      const moreTxt = await page.evaluate(() => { const b = document.querySelector('[data-r="scan-more"]'); return b && !b.hidden ? b.textContent.trim() : "hidden"; });
      queue = [pageReply("scan-p2.musicxml")]; await tapIn(page, "scan-more"); await page.waitForTimeout(200);
     
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200);
      const nextLab = await page.evaluate(() => (document.querySelector('[data-r="scan-pages"] .scan-page b') || {}).textContent + " | " + document.querySelector('[data-r="scan-read"]').textContent.trim());
      expect(nextLab === "Page 2 | Read and add this page", "Scan a page: a page added to a one-page tune is shown as Page 2 (" + nextLab + ")");
      await scanRead(page); await page.waitForTimeout(3000);
      const gr = (await mineOf(page)).filter(x => x.title === "Grow");
      expect(/Add the next page to this tune \(it has 1\)/.test(moreTxt) && gr.length === 1 && gr[0].bars.length === 28 && (await page.textContent('[data-r="title"]')).trim() === "Grow",
        "Scan a page: \"Add the next page\" on a scanned tune reads one more photo and the tune grows from 14 bars to 28, still one tune (" + moreTxt + "; " + gr.map(x => x.bars.length).join(",") + ")");
      // bars in another clef are the piano's cue: left as rests, and the rest of the page is still read
      await openScan("Clef"); queue = [pageReply("scan-clef.musicxml")];
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(3000);
      const cf = (await mineOf(page)).filter(x => x.title === "Clef"), c0 = cf[0] || { bars: [], sections: [{ desc: "", abc: { rh: [] } }] };
      expect(cf.length === 1 && c0.bars.length === 14 && /^[z\d\s\/]+$/.test(c0.sections[0].abc.rh[2]) && /^[z\d\s\/]+$/.test(c0.sections[0].abc.rh[3]) && /[a-gA-G]/.test(c0.sections[0].abc.rh[4]) && /another clef/.test(c0.sections[0].desc),
        "Scan a page: bars in another clef (a piano cue) are left as rests and the page is still read (bar 3: " + c0.sections[0].abc.rh[2] + "; bar 5: " + c0.sections[0].abc.rh[4] + ")");
      // METERS: a piece that changes meter (3/4, 6/8, 2/4, 3/8, 3/8, 3/4) is one tune, and the band's clock follows every bar's own length
      await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200);
      await page.setInputFiles('[data-r="mine-file"]', FX("meters.musicxml")); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(2200);
      const mt = (await mineOf(page)).filter(x => x.title === "Meters")[0] || { sections: [{ abc: { rh: [] }, rh: [], desc: "" }], bars: [] }, ms = mt.sections[0];
      expect(JSON.stringify(mt.meters) === '[[0,3,""],[1,3,"6/8"],[2,2,""],[3,1.5,"3/8"],[5,3,""]]' && mt.bars.length === 6 && mt.bars.map(b => b[0].beats).join() === "3,3,2,1.5,1.5,3" && /the meter changes/.test(mt.subtitle),
        "Meters: a piece that changes meter is one tune with a table of its bar lengths (" + JSON.stringify(mt.meters) + "; " + mt.subtitle + ")");
      expect(ms.abc.rh.join(" | ") === "c2 d2 e2 | [M:6/8] fga gfe | [M:2/4] d2 e2 | [M:3/8] fed | e3 | [M:3/4] c6" && ms.rh.map(e => e[0]).join() === "0,1,2,3,3.5,4,4.5,5,5.5,6,7,8,8.5,9,9.5,11",
        "Meters: each new time signature is written at its bar, 3/8 is beamed in threes, and every note starts where its bar puts it (" + ms.abc.rh.join(" | ") + "; " + ms.rh.map(e => e[0]).join() + ")");
      const drawn = await page.evaluate(() => ({ sigs: document.querySelectorAll('[data-r="score"] .abcjs-time-signature').length, notes: document.querySelectorAll('.abcjs-note.abcjs-v0').length, learn: !document.querySelector('[data-r="learn-btn"]').hidden,
        swing: (function (c) { return !c || c.hidden || c.offsetParent === null; })(document.querySelector('[data-r="eighths"]')) }));
      expect(drawn.sigs >= 5 && drawn.notes === 16 && drawn.learn, "Meters: the page draws all five time signatures and Learn is offered (" + JSON.stringify(drawn) + ")");
      // every bar has a box to tap and light, also the first bar of a line that has a time signature later in it (its box had a width below zero: on an iPhone that hid the whole page until it was scrolled)
      const hl = await page.evaluate(() => { const s = document.querySelector('#aam-play [data-r="score"]'), m = document.querySelector("#aam-play .score-mask"), sq = s.getBoundingClientRect(), mq = m.getBoundingClientRect();
        return { boxes: [].map.call(s.querySelectorAll("rect.hl"), r => [Math.round(+r.getAttribute("width")), Math.round(+r.getAttribute("height"))]), cover: m.hidden ? -1 : Math.round(mq.top - sq.top), lines: s.querySelectorAll(".abcjs-staff-wrapper").length }; });
      expect(hl.boxes.length === 6 && hl.boxes.every(b => b[0] > 20 && b[1] > 20) && (hl.cover < 0 || hl.cover > 60),
        "Meters: every bar has a box with a real width, and the white cover under the last whole line leaves the music in view (" + JSON.stringify(hl.boxes) + "; cover at " + hl.cover + ")");
      // the clock: at 120 the bars start 0, 1.5, 3, 4, 4.75 and 5.5 seconds after bar 1 (a clock that took every bar for 3/4 would say 0, 1.5, 3, 4.5, 6, 7.5)
      await page.evaluate(() => { window.__bars = {}; window.__cnt = 0; const w = document.querySelector('[data-r="p-where"]'), c = document.querySelector('[data-r="cnt"]');
        window.__iv = setInterval(() => { const m = /Bar (\d+)/.exec(w.textContent); if (m && !(m[1] in window.__bars)) window.__bars[m[1]] = performance.now(); if (!c.hidden && !c.classList.contains("msg")) window.__cnt = Math.max(window.__cnt, [].filter.call(c.querySelectorAll("i"), x => x.style.display !== "none").length); }, 15); });
      const tempoNow = +(await page.textContent('[data-r="p-bpm"]'));
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(Math.round((6 + 14 + 2) * 60000 / tempoNow) + 1500);
      const seenBars = await page.evaluate(() => { clearInterval(window.__iv); return { bars: window.__bars, cnt: window.__cnt }; });
      const sb = seenBars.bars, beatsAt = [1, 2, 3, 4, 5, 6].map(n => sb[n] === undefined ? NaN : (sb[n] - sb[1]) * tempoNow / 60000), wantAt = [0, 3, 6, 8, 9.5, 11];
      expect(beatsAt.every((v, i) => Math.abs(v - wantAt[i]) < 0.45) && seenBars.cnt === 3,
        "Meters: playing, each bar starts when its own meter says (beats after bar 1: " + beatsAt.map(v => v.toFixed(2)).join(", ") + "; wanted " + wantAt.join(", ") + "), and the count-in counts the first bar's three (" + seenBars.cnt + ")");
      if (await page.evaluate(() => document.querySelector('[data-r="p-play"]').getAttribute("aria-label") === "Stop")) { await page.click('[data-r="p-play"]'); await page.waitForTimeout(200); }
      await page.setInputFiles('[data-r="mine-file"]', FX("meter-change.musicxml")).catch(() => {}); await page.waitForTimeout(2600);
      const mc = (await mineOf(page)).filter(x => JSON.stringify(x.meters) === '[[0,4,""],[1,3,""]]');
      expect(mc.length === 1 && /^\[M:3\/4\] /.test(mc[0].sections[0].abc.rh[1]), "Meters: a file that goes from 4/4 to 3/4 is taken as one tune (it was refused)");
      // a scanner misreads and misses time signatures: the bar lengths settle them (a 2/4 bar read as 3/4; a 2/4 and a 6/8 not seen at all)
      await openScan("Sigs"); queue = [pageReply("scan-meters.musicxml")];
      await page.setInputFiles('[data-r="scan-file"]', FX("page.jpg")); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(3000);
      const sg = (await mineOf(page)).filter(x => x.title === "Sigs")[0] || { sections: [{ desc: "" }], bars: [] };
      expect(JSON.stringify(sg.meters) === '[[0,3,""],[2,2,""],[3,3,"6/8"],[5,2,""],[8,3,"6/8"]]' && sg.bars.length === 11 && !/hard to read/.test(sg.sections[0].desc) && /the lengths of the bars decided/.test(sg.sections[0].desc),
        "Scan a page: a time signature the scanner misread or missed is worked out from the lengths of the bars, and no bar is left rough (" + JSON.stringify(sg.meters) + ")");
      const dotBar = (sg.sections[0].abc || { rh: [] }).rh[10] || "";
      expect(dotBar === "fed c2d" && /Bar 11: a dot the bar had no room for was left off/.test(sg.sections[0].desc),
        "Scan a page: in 6/8 a dot that makes the bar too long is left off (an accent read as a dot), and no triplet is invented beside it (bar 11: " + dotBar + ")");
      // a waiting screen covers the player while pages are read; an answer that is cut off (the phone left the page) keeps the pages already read
      await openScan("Cut"); queue = [Object.assign({ delay: 900 }, pageReply("scan-p1.musicxml")), { status: 200, body: "     " }]; sent = 0;
      await page.setInputFiles('[data-r="scan-file"]', [FX("page.jpg"), FX("page.jpg")]); await page.waitForTimeout(200); await scanRead(page); await page.waitForTimeout(500);
      const during = await page.evaluate(() => { const w = document.querySelector('[data-r="scan-wait"]'), r = w.getBoundingClientRect(); return { shown: !w.hidden && r.width >= innerWidth && r.height >= innerHeight, text: w.textContent }; });
      await page.waitForTimeout(3000);
      const afterCut = await page.evaluate(() => ({ wait: document.querySelector('[data-r="scan-wait"]').hidden, err: document.querySelector('[data-r="mine-err"]').textContent, kept: [].map.call(document.querySelectorAll('[data-r="scan-pages"] .scan-page small'), x => x.textContent).join("|") }));
      const none = (await mineOf(page)).filter(x => x.title === "Cut").length, sent1 = sent;
      queue = [pageReply("scan-p2.musicxml")]; sent = 0; await scanRead(page); await page.waitForTimeout(3000);
      const ct = (await mineOf(page)).filter(x => x.title === "Cut");
      expect(during.shown && /Reading page 1 \(1 of 2\)/.test(during.text) && /Keep this page open/.test(during.text) && afterCut.wait,
        "Scan a page: a waiting screen covers the player while pages are read and says to keep the page open (" + JSON.stringify(during).slice(0, 160) + ")");
      expect(sent1 === 2 && none === 0 && /pages already read are kept/.test(afterCut.err) && /^Read: kept\|/.test(afterCut.kept) && sent === 1 && ct.length === 1 && ct[0].bars.length === 28,
        "Scan a page: when the answer for page 2 is cut off, page 1 is kept and a second Read sends only page 2 (" + afterCut.err.slice(0, 70) + "; " + afterCut.kept + "; sent " + sent1 + " then " + sent + "; bars " + ct.map(x => x.bars.length) + ")");
      await page.context().close();
    }
  }
  if (want("here") && /function swapPick/.test(fs.readFileSync(FILE_OF, "utf8")) && fs.existsSync(path.join(ROOT, "tunes", "flute-beginner-ode-to-joy.json"))) {
    // start here (7 Dec 2026): a tapped bar is where the music starts and it plays on to the end; its round button switches to a loop from that bar and back; the x goes back to the top
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(600);
    const st = () => page.evaluate(() => { const rs = [].slice.call(document.querySelectorAll('[data-r="score"] rect.hl')), pick = c => rs.map((r, i) => r.classList.contains(c) ? i + 1 : 0).filter(Boolean).join();
      return { kinds: [].map.call(document.querySelectorAll('[data-r="score"] .loop-g'), g => g.getAttribute("data-kind") || "x").join(), start: pick("is-start"), range: pick("in-range"), label: document.querySelector('[data-r="range-label"]').textContent, msg: document.querySelector('[data-r="cnt"]').hidden ? "" : document.querySelector('[data-r="cnt-msg"]').textContent }; });
    const barXY = async n => { const bx = await page.locator('[data-r="score"] rect.hl').nth(n - 1).boundingBox(); return [bx.x + bx.width * 0.6, bx.y + bx.height * 0.8]; };
    const tapBar = async n => { const q = await barXY(n); await page.touchscreen.tap(q[0], q[1]); await page.waitForTimeout(350); };
    const tapG = async sel => { const bx = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.waitForTimeout(350); };
    const ROUND = '[data-r="score"] .loop-g:not(.loop-x)', X = '[data-r="score"] .loop-g.loop-x';
    const s0 = await st();
    expect(s0.kinds === "" && s0.start === "" && s0.range === "", "Start here: before any bar is tapped, no bar is marked (" + JSON.stringify(s0) + ")");
    await tapBar(3); const s1 = await st();
    expect(s1.kinds === "here,x" && s1.start === "3" && s1.range === "" && s1.label === "From bar 3 to the end", "Start here: a tapped bar is marked as the start, with a round start-here button and an x beside it (" + JSON.stringify(s1) + ")");
    await page.evaluate(() => { window.__first = null; const w = document.querySelector('[data-r="p-where"]'); window.__iv = setInterval(() => { const m = /Bar (\d+)/.exec(w.textContent); if (m && window.__first === null) window.__first = +m[1]; }, 20); });
    const bpm = +(await page.textContent('[data-r="p-bpm"]'));
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(Math.round(10.5 * 60000 / bpm) + 900);
    const first = await page.evaluate(() => { clearInterval(window.__iv); return window.__first; });
    if (await page.evaluate(() => document.querySelector('[data-r="p-play"]').getAttribute("aria-label") === "Stop")) { await page.click('[data-r="p-play"]'); await page.waitForTimeout(300); }
    expect(first === 3, "Start here: Play starts the music at the tapped bar (first bar played: " + first + ")");
    await tapG(ROUND); const s2 = await st();
    await tapBar(4); const s3 = await st();
    expect(s2.kinds === "loop,x" && /now tap its last bar/.test(s2.msg) && s3.kinds === "loop,x" && s3.range === "3,4" && s3.start === "" && s3.label === "Bars 3–4" && s3.msg === "",
      "Start here: the round button turns the start into a loop from that bar; the next tapped bar is its last (" + JSON.stringify(s2) + " " + JSON.stringify(s3) + ")");
    await tapG(ROUND); const s4 = await st(); await tapG(ROUND); const s5 = await st();
    expect(s4.kinds === "here,x" && s4.start === "3" && s4.range === "" && s5.kinds === "loop,x" && s5.range === "3,4", "Start here: the round button switches the loop back to \"from here to the end\", and again brings the same loop back (" + JSON.stringify(s4) + " " + JSON.stringify(s5) + ")");
    await tapG(X); const s6 = await st();
    expect(s6.kinds === "" && s6.start === "" && s6.range === "" && /^Bars 1.16$/.test(s6.label), "Start here: the x goes back to the whole tune from the top (" + JSON.stringify(s6) + ")");
    // a press that is held and let go on the same bar is a slow tap: it starts there (it used to make a loop of that one bar)
    const q2 = await barXY(2);
    await page.evaluate(([x, y]) => { const el = document.querySelector('[data-r="score"]'), mk = () => new Touch({ identifier: 7, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent("touchstart", { touches: [mk()], targetTouches: [mk()], changedTouches: [mk()], bubbles: true, cancelable: true })); window.__up = () => el.dispatchEvent(new TouchEvent("touchend", { touches: [], targetTouches: [], changedTouches: [mk()], bubbles: true, cancelable: true })); }, q2);
    await page.waitForTimeout(520); await page.evaluate(() => window.__up()); await page.waitForTimeout(300);
    const s7 = await st();
    expect(s7.kinds === "here,x" && s7.start === "2" && s7.range === "", "Start here: pressing a bar and letting go without sliding starts there, like a tap (" + JSON.stringify(s7) + ")");
    await page.context().close();
  }
  if (want("piano") && /var pianoBar/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Piano pieces in the own-music reader (7 Dec 2026, test copy): a score with two staves is read hand by hand, from a file or from a photo.
    // Each hand is kept as its notes with where they start, drawn as one line with chords, and sounds each note for its true length.
    const FXD = path.join(ROOT, "tools", "tests", "mymusic"), fxml = f => fs.readFileSync(path.join(FXD, f), "utf8"), libTune = f => JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", f + ".json"), "utf8"));
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    await page.addInitScript(() => { window.__snd = 0; [window.AudioBufferSourceNode, window.OscillatorNode].forEach(C => { if (!C) return; const o = C.prototype.start; C.prototype.start = function () { window.__snd++; return o.apply(this, arguments); }; }); });
    const base = page.url().split("?")[0];
    const seen = () => page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'), vis = e => !!e && !e.hidden && e.offsetParent !== null; return { title: q("title").textContent.trim(), inst: q("inst-name").textContent.trim(),
      v0: document.querySelectorAll('[data-r="score"] .abcjs-note.abcjs-v0').length, v1: document.querySelectorAll('[data-r="score"] .abcjs-note.abcjs-v1').length, learn: vis(q("m-learn")), fix: !q("fix-btn").hidden, rh: !q("hand-rh").hidden, lh: !q("hand-lh").hidden,
      over: document.documentElement.scrollWidth > innerWidth + 1, err: q("err").textContent.trim(), desc: (document.querySelector('[data-r="desc"]') || { textContent: "" }).textContent }; });
    const mk = (x, name, o) => page.evaluate(a => { try { const r = AAM_MINE.addText(a.x, a.n, a.o); return { slug: r.slug, t: JSON.parse(localStorage.getItem("aam-mymusic")).tunes[r.slug] }; } catch (e) { return { err: e.message }; } }, { x, n: name, o });
    const keyed = (ev, n) => ev.map(e => e.slice(0, n).join("/")).sort();
    const sameAs = (got, want, upTo, n) => { const g = keyed(got, n), w = keyed(want.filter(e => e[0] < upTo), n); return g.length === w.length ? g.filter((x, i) => x === w[i]).length : -1; };
    // 1. a file from a notation app
    await page.click('[data-r="lib-btn"]'); await page.waitForTimeout(200);
    await page.setInputFiles('[data-r="mine-file"]', path.join(FXD, "piano-hands.musicxml")); await page.waitForTimeout(2800);
    const slugA = decodeURIComponent((page.url().match(/[?&]tune=([^&]+)/) || [])[1] || ""), A = await page.evaluate(s => (JSON.parse(localStorage.getItem("aam-mymusic") || "{}").tunes || {})[s] || null, slugA), sa = await seen();
    const secA = A ? A.sections[0] : { abc: { rh: [], lh: [] }, rh: [], lh: [] };
    expect(!!A && A.instrument === "piano" && A.style === "solo" && A.notation.staves === "piano" && sa.title === "Both Hands" && sa.inst === "Piano", "Piano: a file with two staves opens as a piano piece (it used to be refused) (" + sa.title + ", " + sa.inst + ")");
    expect(secA.abc.rh.join(" | ") === "d2 [Bd]2 g4- | g2 (3aba g4 | fg ab ag fe | G8", "Piano: the right hand is written with its chord, its tie over the bar line and its triplet (" + secA.abc.rh.join(" | ") + ")");
    expect((secA.abc.lh || []).join(" | ") === "G,,2 D,2 B,2 D,2 | [G,,D,]4 [C,E,]4 | [K:clef=treble] [CE]4 [DF]4 | [K:clef=bass] [G,,D,G,]8", "Piano: the left hand is one line of rhythm with chords, and follows its changes of clef (" + (secA.abc.lh || []).join(" | ") + ")");
    expect(secA.rh.length === 17 && JSON.stringify(secA.rh.slice(0, 5)) === "[[0,74,1,90],[1,71,1,90],[1,74,1,90],[2,79,3,90],[5,81,0.3333,90]]", "Piano: a tied note sounds once, for its whole length, and a chord's notes start together (" + JSON.stringify(secA.rh.slice(0, 5)) + ")");
    expect(secA.lh.length === 15 && JSON.stringify(secA.lh.slice(0, 2)) === "[[0,43,4,90],[1,50,1,90]]" && /a note held under moving notes is drawn short/.test(secA.desc || ""), "Piano: a note held under moving notes is drawn short, sounds its full length, and the page says so (" + JSON.stringify(secA.lh.slice(0, 2)) + ")");
    expect(sa.v0 === 17 && sa.v1 === 9 && sa.rh && sa.lh && sa.learn && !sa.fix && !sa.over && !sa.err, "Piano: both staves are drawn, the hands buttons and Learn are offered, Fix notes is not, nothing runs off the screen (" + JSON.stringify({ v0: sa.v0, v1: sa.v1, rh: sa.rh, lh: sa.lh, learn: sa.learn, fix: sa.fix, over: sa.over, err: sa.err }) + ")");
    const sounds = async () => { await page.evaluate(() => { window.__snd = 0; }); await page.click('[data-r="p-play"]'); await page.waitForTimeout(10500); const n = await page.evaluate(() => window.__snd); if (await page.getAttribute('[data-r="p-play"]', "aria-label") === "Stop") await page.click('[data-r="p-play"]'); await page.waitForTimeout(500); return n; };
    const both = await sounds(); await page.evaluate(() => document.querySelector('[data-r="hand-lh"]').click()); const rhOnly = await sounds();
    expect(rhOnly > 0 && both - rhOnly >= 3, "Piano: both hands sound, and the left hand can be switched off (" + both + " sounds with both hands, " + rhOnly + " with the right hand alone)");
    // 2. a pick-up bar
    const P = await mk(fxml("piano-two-staves.musicxml"), "Pick-up", {}), secP = P.t ? P.t.sections[0] : { abc: { rh: [], lh: [] }, rh: [] };
    expect(!P.err && secP.abc.rh.join("|") === "z6 c2" && secP.abc.lh.join("|") === "z8" && JSON.stringify(secP.rh) === "[[3,72,1,90]]", "Piano: a pick-up bar keeps its notes at the end of the bar (" + (P.err || secP.abc.rh.join("|") + " / " + secP.abc.lh.join("|")) + ")");
    // 3. a photo of an easy page: the scanner's reading of our own Minuet in G page, against the library's checked notes. The form said "alto": two staves decide.
    const MIN = libTune("gr1-petzold-minuet-in-g"), B = await mk(fxml("scan-piano.musicxml"), "Minuet", { scan: true, inst: "alto", chrom: -9, title: "Minuet" }), secB = B.t ? B.t.sections[0] : { rh: [], lh: [], desc: "" };
    const br = sameAs(secB.rh, MIN.sections[0].rh, 48, 3), bl = sameAs(secB.lh, MIN.sections[0].lh, 48, 3);
    expect(!B.err && B.t.instrument === "piano" && B.t.bars.length === 16 && br === 64 && bl === 37 && !/hard to read/.test(secB.desc), "Piano scan: an easy page gives every note of both hands, start, pitch and length, as in the library's checked copy (right hand " + br + " of 64, left hand " + bl + " of 37" + (B.err ? ", " + B.err : "") + ")");
    // 4. a hard page: the first page of the Moonlight Sonata (triplets all through, a dotted rhythm over them, octaves in the left hand, cut time)
    const MOON = libTune("classical-beethoven-moonlight-1"), C = await mk(fxml("scan-piano-hard.musicxml"), "Moonlight", { scan: true, inst: "piano", chrom: 0, title: "Moonlight" }), secC = C.t ? C.t.sections[0] : { rh: [], lh: [], desc: "", abc: { rh: [] } };
    const cr = sameAs(secC.rh, MOON.sections[0].rh, 48, 2), cl = sameAs(secC.lh, MOON.sections[0].lh, 48, 2), crl = sameAs(secC.rh, MOON.sections[0].rh, 48, 3);
    expect(!C.err && C.t.time === "2/2" && C.t.bars.length === 12 && cr === 156 && cl === 44 && crl >= 150, "Piano scan: a hard page in cut time gives every note of both hands where the library has it (right hand " + cr + " of 156, left hand " + cl + " of 44; " + crl + " lengths the same" + (C.err ? ", " + C.err : "") + ")");
    expect(secC.abc.rh[4] === "z2 (3G,CE (3G,CE (3:2:4!pp![G,G]CE/G/" && !/hard to read/.test(secC.desc), "Piano scan: a dotted rhythm over triplets is drawn inside the triplet, as the library draws it, and is not called hard to read (" + secC.abc.rh[4] + ")");
    if (C.slug) { await page.goto(base + "?tune=" + encodeURIComponent(C.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500); }
    const sc = await seen();
    expect(sc.inst === "Piano" && sc.v0 > 100 && sc.v1 > 10 && sc.learn && sc.fix && !sc.over && !sc.err, "Piano scan: the hard page opens with both staves, Learn and Fix notes (Fix notes on piano scans since 19 Dec 2026) (" + JSON.stringify({ v0: sc.v0, v1: sc.v1, learn: sc.learn, fix: sc.fix, over: sc.over, err: sc.err }) + ")");
    // 5. two pages, and a one-line page read with "Piano" chosen
    const D = await mk([fxml("scan-piano.musicxml"), fxml("scan-piano.musicxml")], "Two pages", { scan: true, inst: "piano", chrom: 0, title: "Two pages" }), secD = D.t ? D.t.sections[0] : { rh: [], lh: [], desc: "" };
    expect(!D.err && D.t.bars.length === 32 && secD.rh.length === 128 && secD.lh.length === 74 && secD.rh[64][0] === 48 && /Read from 2 pages/.test(secD.desc), "Piano scan: two pages make one piece (" + (D.err || D.t.bars.length + " bars, " + secD.rh.length + " and " + secD.lh.length + " notes") + ")");
    const G = B.slug ? await page.evaluate(a => { try { const r = AAM_MINE.addPages(a.slug, [a.x]), t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[r.slug]; return { bars: t.bars.length, lh: t.sections[0].lh.length, inst: t.instrument }; } catch (e) { return { err: e.message }; } }, { slug: B.slug, x: fxml("scan-piano.musicxml") }) : { err: "no tune" };
    expect(!G.err && G.bars === 32 && G.lh === 74 && G.inst === "piano", "Piano scan: a page added to a piano piece later joins it, both hands (" + JSON.stringify(G) + ")");
    const E = await mk(fxml("scan-fix.musicxml"), "One line", { scan: true, inst: "piano", chrom: 0, title: "One line" });
    expect(!E.err && E.t.instrument === undefined && E.t.notation.staves === "treble" && !E.t.sections[0].lh.length, "Piano scan: a page with one staff stays a one-line tune even when Piano was chosen (" + (E.err || E.t.notation.staves) + ")");
    expect(await page.evaluate(() => !!document.querySelector('[data-r="scan-inst"] option[value="piano"]')), "Piano scan: the scan form offers Piano");
    await page.context().close();
  }
  if (want("lead") && /var chordRow/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Lead sheets (7 Dec 2026, test copy): a scanned melody gets its chords typed bar by bar and its repeats written out in full; the band plays the
    // chords. A file from a notation app brings its chord symbols, repeats and endings with it. The scanner's own endings are not trusted.
    const FXD = path.join(ROOT, "tools", "tests", "mymusic"), fxml = f => fs.readFileSync(path.join(FXD, f), "utf8");
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    await page.addInitScript(() => { window.__snd = 0; [window.AudioBufferSourceNode, window.OscillatorNode].forEach(C => { if (!C) return; const o = C.prototype.start; C.prototype.start = function () { window.__snd++; return o.apply(this, arguments); }; }); });
    const base = page.url().split("?")[0];
    expect(await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').hidden && document.querySelector('[data-r="chp"]').hidden), "Lead sheet: a tune from a booklet has no Chords button");
    const rows = await page.evaluate(() => { const R = (t, b) => { const r = AAM_MINE.chordRow(t, b); return !r ? null : r.err ? "ERR" : r.map(x => (x.c ? x.c.name + x.c.q + x.c.bass + "(" + x.c.pc + "," + x.c.scale.slice(0, 4) + ")" : "hold") + ":" + x.beats).join(" "); };
      return [R("Dm7 G7", 4), R("C . . G7", 4), R(". G7", 4), R("bbmaj7", 4), R("F#m7b5 B7b9", 4), R("C/E", 3), R("C- F-7 Bø Eo7", 4), R("CM7 Cm7 C+ C7sus", 4), R("C G Am", 4), R("C G", 3), R("", 4), R("Hm7", 4), R("C . Am", 4), R("C G Am F", 3)]; });
    expect(JSON.stringify(rows) === JSON.stringify(["Dm7(2,Dori):2 G7(7,Mixo):2", "C(0,Ioni):3 G7(7,Mixo):1", "hold:2 G7(7,Mixo):2", "Bbmaj7(10,Ioni):4", "F#m7b5(6,Locr):2 B7b9(11,Phry):2", "C/E(0,Ioni):3", "Cm(0,Dori):1 Fm7(5,Dori):1 Bm7b5(11,Locr):1 Edim7(4,Dimi):1", "Cmaj7(0,Ioni):1 Cm7(0,Dori):1 C+(0,Whol):1 C7sus(0,Mixo):1", "C(0,Ioni):2 G(7,Ioni):1 Am(9,Dori):1", "ERR", null, "ERR", "C(0,Ioni):3 Am(9,Dori):1", "ERR"]),
      "Lead sheet: typed chords are read as printed (two share a bar, three in a bar of four give the first two beats, a dot holds, small letters, slash chords, the jazz signs), and what cannot be read is refused (" + JSON.stringify(rows).slice(0, 200) + ")");
    const ords = await page.evaluate(() => { const O = a => AAM_MINE.orderOf(a.map(x => { const o = {}; if (/s/.test(x)) o.rs = 1; if (/e/.test(x)) o.re = 1; if (/v/.test(x)) o.v = 1; if (/g/.test(x)) o.sg = 1; if (/c/.test(x)) o.cd = 1; if (/T/.test(x)) o.end = "tocoda"; if (/F/.test(x)) o.end = "fine"; if (/D/.test(x)) o.end = "ds-coda"; if (/X/.test(x)) o.end = "dc-fine"; return o; })).join("");
      return [O(["", "", "e", ""]), O(["", "s", "", "e", ""]), O(["", "", "ve", "", ""]), O(["", "v", "ve", "", "s", "e"]), O(["", "", "", "e"]), O(["", "e", "", "e", ""]), O(["", "g", "", "T", "D", "c", ""]), O(["", "F", "", "X"]), O(["", "", "e", "D"]), O(["g", "", "ve", "", "D", "c"])]; });
    expect(ords.join() === "0120123,01231234,0120134,012034545,0123,010123234,0123412356,012301,01201230123,012013401345", "Lead sheet: a repeated section is played twice, a first ending the first time only, a repeat of the whole tune is left to the player's own repeats, and D.S., D.C., To Coda and Fine are followed: back once, no repeats, the last ending (" + ords.join() + ")");
    // a file from a notation app: chord symbols, a repeat, first and second endings
    const F = await page.evaluate(x => { try { const t = AAM_MINE.parse(x, "lead-sheet.musicxml").tune; return { sub: t.subtitle, road: (t.seq || []).join(""), style: t.style || "", open: t.open_on, hide: (t.hide || []).join(), bars: t.bars.map(bb => bb.map(c => c.sym + ":" + c.beats).join(" ")).join(" | "), abc: t.sections[0].abc.rh.join(" | "), desc: t.sections[0].desc, signs: JSON.stringify(t.signs) }; } catch (e) { return { err: e.message }; } }, fxml("lead-sheet.musicxml"));
    expect(!F.err && F.road === "01201345" && F.bars === "Dm7:4 | G7:4 | Cmaj7:2 A7b9:2 | Dm7:4 | G7:4 | Cmaj7:4 | Fmaj7:2 Bb7:2 | C6:4" && F.abc === "A4 F4 | G4 B4 | e4 ^c4 | e8 | A4 _A4 | G8" && F.style === "" && F.open === "notes" && F.hide === "solo" && /the page's 6 bars are played as 8/.test(F.desc) && F.signs === '[{"rs":1},{},{"re":1,"v":1},{"v":2},{},{}]' ,
      "Lead sheet: a file's chord symbols, repeat and endings are read: its 6 bars are drawn as printed and played as 8, with the band and the Notes page first (" + (F.err || F.bars + " / " + F.road) + ")");
    const DS = await page.evaluate(x => { try { const t = AAM_MINE.parse(x, "lead-ds.musicxml").tune; return { road: (t.seq || []).join(""), bars: t.bars.map(bb => bb.map(c => c.sym + ":" + c.beats).join(" ")).join(" | "), desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, fxml("lead-ds.musicxml"));
    expect(!DS.err && DS.road === "012341235" && /Repeats and the D\.S\. are followed: the page's 6 bars are played as 9/.test(DS.desc) && /^Ebmaj7:4 \| Fm7:4 \| Bb7:2 Cm7:1 F7:1 \|/.test(DS.bars), "Lead sheet: a file's segno, To Coda, D.S. al Coda and coda are followed, and three chords in a bar keep their beats (" + (DS.err || DS.road + "; " + DS.bars.slice(0, 50)) + ")");
    // a scan: the repeat signs are read, the chords are typed, the first ending is marked by hand
    const made = await page.evaluate(x => { try { const a = AAM_MINE.addText(x, "Lead scan", { scan: true, inst: "alto", chrom: -9, title: "Lead scan" }), t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug]; return { slug: a.slug, n: t.bars.length, road: (t.seq || []).join(""), style: t.style, desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, fxml("scan-lead.musicxml"));
    expect(!made.err && made.n === 15 && made.road === "012301234567678" && made.style === "click" && /9 bars are played as 15. If a repeat is wrong, change it under Chords & repeats/.test(made.desc), "Lead sheet scan: the repeat signs the scanner read are followed (9 bars on the page, 15 played), and the page says where to change them (" + (made.err || made.n + " " + made.road) + ")");
    const openTune = async () => { await page.goto(base + "?tune=" + encodeURIComponent(made.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200); };
    const tuneNow = () => page.evaluate(s => { const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[s]; return { n: t.bars.length, road: (t.seq || []).join(""), style: t.style || "", sub: t.subtitle, bars: t.bars.map(bb => bb.map(c => c.sym + ":" + c.beats).join(" ")).join(" | ") }; }, made.slug);
    const cp = () => page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'), rs = [].slice.call(document.querySelectorAll('[data-r="score"] rect.hl')); return { open: !q("chp").hidden, bar: q("ch-bar").textContent, text: q("ch-text").value, said: q("ch-said").textContent, bad: q("ch-said").classList.contains("bad"), marks: ["ch-rs", "ch-re", "ch-v", "ch-sg", "ch-cd"].map(r => q(r).getAttribute("aria-pressed") === "true" ? 1 : 0).join(""), cur: rs.map((r, i) => r.classList.contains("fx-cur") ? i + 1 : 0).filter(Boolean).join(), pbar: getComputedStyle(q("pbar")).display }; });
    const done = async () => { await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => {}), page.tap('[data-r="ch-done"]')]); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500); };
    await openTune(); await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').click()); await page.waitForTimeout(300);
    const p0 = await cp();
    expect(p0.open && p0.bar === "Bar 1 of 9" && p0.text === "" && /the chord before goes on/.test(p0.said) && p0.cur === "1" && p0.pbar === "none" && p0.marks === "00000", "Lead sheet scan: Chords opens a panel on bar 1 in place of the play bar, and rings that bar on the page (" + JSON.stringify(p0) + ")");
    const typed = ["dm7", "G7", "Cmaj7", "A7", "Am7", "Dm7 G7", "Em7 A7", "Dm7", "G7 C6"], saids = [];
    for (let i = 0; i < typed.length; i++) { await page.fill('[data-r="ch-text"]', typed[i]); await page.waitForTimeout(50); saids.push(await page.textContent('[data-r="ch-said"]')); if (i < typed.length - 1) { await page.press('[data-r="ch-text"]', "Enter"); await page.waitForTimeout(80); } }
    const p1 = await cp();
    expect(saids[0] === "Dm7 for 4 beats" && saids[5] === "Dm7 for 2 beats, G7 for 2 beats" && p1.bar === "Bar 9 of 9" && p1.cur === "9", "Lead sheet scan: chords are typed bar after bar with Enter and said back as they will be played (" + saids[0] + "; " + saids[5] + "; " + p1.bar + ")");
    await page.fill('[data-r="ch-text"]', "Xq7"); await page.tap('[data-r="ch-prev"]'); await page.waitForTimeout(150); const p2 = await cp();
    expect(p2.bar === "Bar 9 of 9" && p2.bad && /not a chord name/.test(p2.said), "Lead sheet scan: a chord that cannot be read keeps you on its bar and says why (" + p2.said.slice(0, 50) + ")");
    await page.fill('[data-r="ch-text"]', "G7 C6");
    await page.evaluate(() => document.querySelectorAll('[data-r="score"] rect.hl')[7].dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(200);
    let p3 = await cp(); if (p3.bar !== "Bar 4 of 9") { for (let g = 0; g < 9 && (await cp()).bar !== "Bar 4 of 9"; g++) { await page.tap('[data-r="ch-prev"]'); await page.waitForTimeout(60); } p3 = await cp(); }
    await page.tap('[data-r="ch-v"]'); await page.waitForTimeout(100); const p4 = await cp();
    expect(p3.bar === "Bar 4 of 9" && p3.text === "A7" && p3.marks === "01000" && p4.marks === "01100", "Lead sheet scan: a bar shows its chord and its repeat sign as read, and is marked a first ending with one tap (" + JSON.stringify([p3.bar, p3.text, p3.marks, p4.marks]) + ")");
    await done();
    const t1 = await tuneNow(), seen = await page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'), vis = e => !!e && !e.hidden && e.offsetParent !== null; return { names: [].map.call(document.querySelectorAll('[data-r="score"] .ch-t'), e => e.textContent).join(" "), style: vis(q("style-btn")) ? q("style-btn").textContent.trim() : "", tabs: document.querySelectorAll('[data-r="views"] button').length, notes: document.querySelectorAll('[data-r="score"] .abcjs-note').length, endings: document.querySelectorAll('[data-r="score"] .abcjs-ending').length, rects: document.querySelectorAll('[data-r="score"] rect.hl').length, learn: vis(q("m-learn")), over: document.documentElement.scrollWidth > innerWidth + 1, crowded: document.querySelector("#aam-play").classList.contains("crowded"), err: q("err").textContent.trim() }; });
    expect(t1.n === 14 && t1.road === "01230124567678" && t1.style === "" && /lead sheet/.test(t1.sub) && t1.bars === "Fm7:4 | Bb7:4 | Ebmaj7:4 | C7:4 | Fm7:4 | Bb7:4 | Ebmaj7:4 | Cm7:4 | Fm7:2 Bb7:2 | Gm7:2 C7:2 | Fm7:4 | Gm7:2 C7:2 | Fm7:4 | Bb7:2 Eb6:2",
      "Lead sheet scan: Done writes the tune again: the first ending is played once (14 bars), and the alto's written chords are kept in concert pitch for the band (" + t1.n + " bars, " + t1.road + "; " + t1.bars.slice(0, 60) + ")");
    expect(seen.names === "Dm7 G7 Cmaj7 A7 Am7 Dm7 G7 Em7 A7 Dm7 G7 C6" && /Swing/.test(seen.style) && seen.tabs === 2 && seen.notes === 31 && seen.endings === 2 && seen.rects === 9 && seen.learn && !seen.over && seen.crowded && !seen.err,
      "Lead sheet scan: the page opens as printed (9 bars, its 1st and 2nd endings drawn), the melody with the chords over it, a Chords page beside it, the band's style to choose, and Learn (" + JSON.stringify(seen) + ")");
    await page.evaluate(() => { window.__snd = 0; }); await page.click('[data-r="p-play"]'); await page.waitForTimeout(9000); const snd = await page.evaluate(() => window.__snd);
    if (await page.getAttribute('[data-r="p-play"]', "aria-label") === "Stop") await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
    expect(snd >= 20, "Lead sheet scan: the band plays under the melody (" + snd + " sounds in 9 seconds)");
    // other music above the title: the bars before the tune are left out, and a page added later keeps that
    const L = await page.evaluate(x => { const a = AAM_MINE.addText([x, x], "Two tunes", { scan: true, inst: "alto", chrom: -9, title: "Two tunes", scanId: "cut-test" }); const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug]; return { slug: a.slug, n: t.bars.length, desc: t.sections[0].desc }; }, fxml("scan-lead.musicxml"));
    const lone = await page.evaluate(x => { const a = AAM_MINE.addText(x.replace(/<repeat direction="forward"[^>]*>/g, ""), "Lone", { scan: true, inst: "alto", chrom: -9, title: "Lone" }); return JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug].sections[0].desc; }, fxml("scan-lead.musicxml"));
    expect(/The repeat at bar 4 goes back to bar 1: no start of the repeat was read/.test(lone), "Lead sheet scan: a repeat sign with no start before it is pointed out (" + lone.slice(-140) + ")");
    await page.goto(base + "?tune=" + encodeURIComponent(L.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1000);
    await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').click()); await page.waitForTimeout(300);
    const cut0 = await page.evaluate(() => document.querySelector('[data-r="ch-cut"]').hidden);
    for (let g = 0; g < 12 && (await cp()).bar !== "Bar 10 of 18"; g++) { await page.tap('[data-r="ch-next"]'); await page.waitForTimeout(50); }
    const cutTxt = await page.textContent('[data-r="ch-cut"]');
    await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => {}), page.tap('[data-r="ch-cut"]')]); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200);
    const Lc = await page.evaluate(s => { const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[s]; return { n: t.sections[0].abc.rh.length, cut: v.src[s].cut, desc: t.sections[0].desc, seq: (t.seq || []).join(",") }; }, L.slug);
    expect(cut0 && cutTxt === "The music starts here: leave out bars 1\u20139" && Lc.n === 9 && Lc.cut === 9 && /The first 9 bars read were left out/.test(Lc.desc) && Lc.seq === "0,1,2,3,0,1,2,3,4,5,6,7,6,7,8", "Lead sheet scan: \u201cThe music starts here\u201d leaves out the bars before it, and the repeats now go back inside the tune (" + JSON.stringify([cut0, cutTxt, Lc.n, Lc.cut, Lc.seq]) + ")");
    const La = await page.evaluate(([s, x]) => { const sc = AAM_MINE.scanOf(s); const r = AAM_MINE.addText([x, x, x], "Two tunes", { scan: true, inst: "alto", chrom: -9, title: "Two tunes", scanId: "cut-test" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")); return { n: v.tunes[r.slug].sections[0].abc.rh.length, cut: v.src[r.slug] && v.src[r.slug].cut }; }, [L.slug, fxml("scan-lead.musicxml")]);
    expect(La.n === 18 && La.cut === 9, "Lead sheet scan: a page added later keeps the bars left out at the start (" + JSON.stringify(La) + ")");
    await openTune();
    // the page is played in order: the lit box follows the repeats and the 1st and 2nd endings (page bars 1-4, 1-3, 5-9, 7-8, 9)
    await page.evaluate(() => { const t = document.querySelector('[data-r="tempo"]'); t.value = "240"; t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true }));
      window.__lit = []; new MutationObserver(() => { const r = [...document.querySelectorAll('[data-r="score"] rect.hl')].findIndex(x => x.classList.contains("is-now")); if (r >= 0 && window.__lit[window.__lit.length - 1] !== r) window.__lit.push(r); }).observe(document.querySelector('[data-r="score"]'), { attributes: true, subtree: true, attributeFilter: ["class"] }); });
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(18000); if (await page.getAttribute('[data-r="p-play"]', "aria-label") === "Stop") await page.click('[data-r="p-play"]'); await page.waitForTimeout(300);
    const lit = (await page.evaluate(() => window.__lit)).slice(0, 14).join(",");
    expect(lit === "0,1,2,3,0,1,2,4,5,6,7,6,7,8", "Lead sheet scan: playback lights the printed bars in the order played: back at the repeat, the 2nd ending the second time (" + lit + ")");
    // Fix notes and Chords work on the reading's bars, not on the written-out ones
    await page.evaluate(() => document.querySelector('[data-r="fix-btn"]').click()); await page.waitForTimeout(300);
    { const r4 = page.locator('[data-r="score"] rect.hl').nth(4); await r4.scrollIntoViewIfNeeded(); const bx = await r4.boundingBox(); await page.touchscreen.tap(bx.x + bx.width * 0.6, bx.y + bx.height * 0.8); await page.waitForTimeout(300); }
    const fxBar = await page.textContent('[data-r="fx-bar"]'), fxCur = await page.evaluate(() => [].slice.call(document.querySelectorAll('[data-r="score"] rect.hl')).map((r, i) => r.classList.contains("fx-cur") ? i + 1 : 0).filter(Boolean).join());
    expect(/^Bar 5\b/.test(fxBar) && fxCur === "5", "Lead sheet scan: in Fix notes, a bar tapped on the printed page opens that bar of the reading (" + fxBar + "; ring on " + fxCur + ")");
    await page.tap('[data-r="fx-cancel"]'); await page.waitForTimeout(200);
    // a repeat the scanner got wrong is switched off by hand
    await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').click()); await page.waitForTimeout(300);
    for (let g = 0; g < 9 && (await cp()).bar !== "Bar 8 of 9"; g++) { await page.tap('[data-r="ch-next"]'); await page.waitForTimeout(60); }
    const p5 = await cp(); await page.tap('[data-r="ch-re"]'); await page.waitForTimeout(100); await done();
    const t2 = await tuneNow();
    await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').click()); await page.waitForTimeout(300);
    const goBar = async n => { for (let g = 0; g < 12 && (await cp()).bar !== "Bar " + n + " of 9"; g++) { const cur = +(await cp()).bar.split(" ")[1]; await page.tap(cur > n ? '[data-r="ch-prev"]' : '[data-r="ch-next"]'); await page.waitForTimeout(60); } };
    await goBar(5); await page.tap('[data-r="ch-sg"]'); await goBar(6); await page.selectOption('[data-r="ch-end"]', "fine"); await goBar(9); await page.selectOption('[data-r="ch-end"]', "ds-fine");
    const p6 = await page.evaluate(() => ({ sg: document.querySelector('[data-r="ch-sg"]').getAttribute("aria-pressed"), end: document.querySelector('[data-r="ch-end"]').value, on: document.querySelector('[data-r="ch-end"]').classList.contains("on") }));
    await goBar(5); const p7 = await cp(); await done(); const t3 = await tuneNow();
    expect(p6.end === "ds-fine" && p6.on && p7.marks === "00010" && t3.road === "01230124567845" && t3.n === 14, "Lead sheet scan: a segno, a Fine and a D.S. al Fine are marked in the panel, and the tune goes back to the segno and stops at the Fine (" + JSON.stringify([p6, p7.marks, t3.road]) + ")");
    expect(p5.text === "Dm7" && p5.marks === "01000" && t2.n === 12 && t2.road === "012301245678" && /^Fm7:4 \| Bb7:4/.test(t2.bars), "Lead sheet scan: a repeat sign is switched off by hand and the tune is written again, chords kept (" + t2.n + " bars, " + t2.road + ")");
    await page.context().close();
  }
  if (want("rests") && /function unitsFor/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Alex's "Flow" part (10 Dec 2026): a triplet of mixed lengths (quarter, quarter, two eighths) is one group, and bars of rest in a row are one block.
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    const base = page.url().split("?")[0], x = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-mixed-triplet.musicxml"), "utf8");
    const R = await page.evaluate(x => { try { const a = AAM_MINE.addText(x, "Mixed", { scan: true, inst: "alto", chrom: -9, title: "Mixed" }), t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug]; return { slug: a.slug, abc: t.sections[0].abc.rh.join(" | "), ev: JSON.stringify(t.sections[0].rh.slice(2, 6).map(e => [e[0], e[2]])), desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, x);
    expect(!R.err && R.abc === "g3G (3:2:4G2F2ED | z8 | z8 | z8 | (3e2f2g2 d4" && R.ev === "[[2,0.6667],[2.6667,0.6667],[3.3333,0.3333],[3.6667,0.3333]]" && !/hard to read/.test(R.desc), "Scan: a triplet of a quarter, a quarter and two eighths is written as one group and sounds in triplet time (" + (R.err || R.abc + " " + R.ev) + ")");
    await page.goto(base + "?tune=" + encodeURIComponent(R.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200);
    const D = await page.evaluate(() => ({ boxes: document.querySelectorAll('[data-r="score"] rect.hl').length, trips: document.querySelectorAll('[data-r="score"] .abcjs-triplet').length, rests: document.querySelectorAll('[data-r="score"] .abcjs-rest').length, learn: !document.querySelector('[data-r="learn-btn"]').hidden, err: document.querySelector('[data-r="err"]').textContent.trim() }));
    expect(D.boxes === 3 && D.rests <= 2 && D.trips === 2 && D.learn && !D.err, "Scan: three bars of rest in a row are drawn as one block, and Learn is still offered (" + JSON.stringify(D) + ")");
    await page.evaluate(() => { const t = document.querySelector('[data-r="tempo"]'); t.value = "240"; t.dispatchEvent(new Event("input", { bubbles: true })); t.dispatchEvent(new Event("change", { bubbles: true }));
      window.__lit = []; new MutationObserver(() => { const r = [...document.querySelectorAll('[data-r="score"] rect.hl')].findIndex(x => x.classList.contains("is-now")); const w = document.querySelector('[data-r="p-where"]').textContent; const tag = r + ":" + w; if (r >= 0 && window.__lit[window.__lit.length - 1] !== tag) window.__lit.push(tag); }).observe(document.querySelector("#aam-play"), { attributes: true, subtree: true, attributeFilter: ["class"], childList: true, characterData: true }); });
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(9000); if (await page.getAttribute('[data-r="p-play"]', "aria-label") === "Stop") await page.click('[data-r="p-play"]'); await page.waitForTimeout(300);
    const lit = await page.evaluate(() => window.__lit.filter(t => /Bar \d/.test(t)).map(t => t.replace(/ ·.*/, "")));
    const seen = n => lit.some(t => t === n);
    expect(seen("0:Bar 1") && seen("1:Bar 2") && seen("1:Bar 3") && seen("1:Bar 4") && seen("2:Bar 5"), "Scan: the block of rests stays lit while each of its bars is counted, then the music goes on (" + lit.slice(0, 8).join(", ") + ")");
    await page.context().close();
  }
  if (want("room") && /function settle\(\)/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Room for own tunes (12 Dec 2026): when the browser's small store refuses a save, the tunes go to its large store and are there after
    // a reload; when the browser keeps nothing at all, the page says so in plain words and does not pretend the tune was saved.
    const x = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-lead-ai.musicxml"), "utf8");
    const full = () => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === "aam-mymusic") throw new DOMException("full", "QuotaExceededError"); return set.call(this, k, v); }; };
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    await page.context().addInitScript(full); await page.reload(); await page.waitForTimeout(1700);
    const add = pg => pg.evaluate(x => { try { const a = AAM_MINE.addText(x, "Room", { scan: true, inst: "alto", chrom: -9, title: "Room" }); return AAM_MINE.kept().then(() => ({ slug: a.slug, small: localStorage.getItem("aam-mymusic") }), e => ({ slug: a.slug, err: e.message })); } catch (e) { return { thrown: e.message }; } }, x);
    const A = await add(page);
    expect(A.slug && !A.err && !A.thrown && A.small === null, "Room: a save the small store refuses goes to the large store, with no \"no room left\" message (" + JSON.stringify(A).slice(0, 160) + ")");
    await page.goto(page.url().split("?")[0] + "?tune=" + encodeURIComponent(A.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(800);
    const B = await page.evaluate(() => ({ title: (document.querySelector("#aam-play h1, #aam-play [data-r='title']") || {}).textContent || "", n: AAM_MINE.read().order.length, chords: document.querySelectorAll('#aam-play [data-r="score"] svg .abcjs-chord').length }));
    expect(B.n === 1 && /Room/.test(B.title), "Room: after the page is opened again the tune is there and opens (" + JSON.stringify(B) + ")");
    const C = await page.evaluate(sl => { AAM_MINE.remove(sl); return AAM_MINE.settle().then(() => 1); }, A.slug); await page.reload(); await page.waitForTimeout(1700);
    const D = await page.evaluate(() => AAM_MINE.read().order.length);
    expect(C === 1 && D === 0, "Room: a tune removed from the large store stays removed (" + D + ")");
    await page.context().close();
    const p2 = await open({ viewport: { width: 393, height: 760 } }, "flute-beginner-ode-to-joy");
    await p2.context().addInitScript(full); await p2.context().addInitScript(() => { Object.defineProperty(window, "indexedDB", { get() { return { open() { throw new Error("blocked"); } }; } }); }); await p2.reload(); await p2.waitForTimeout(1700);
    const E = await add(p2);
    expect(E.err && /not letting the player keep tunes/.test(E.err), "Room: a browser that keeps nothing is told so in plain words (" + JSON.stringify(E).slice(0, 160) + ")");
    await p2.context().close();
  }
  if (want("clefs") && /var clefPlan/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Misread clefs and chords line by line (14 Dec 2026; Alex's Fly Me to the Moon page in the Real Book font: lines came back in bass and
    // alto clef, were blanked as "the piano's cue", 30 of 38 bars turned to rests; one extra bar on the last line dropped every chord).
    const page = await open({ viewport: { width: 1280, height: 900 } }, "flute-beginner-ode-to-joy");
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-misclef.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const bar = ch => ({ n: 1, ch, rs: false, re: false, v: 0, sg: false, cd: false, end: "" });
    const marks = { v: 1, lines: [["F", "C7", "F", "C7"], ["F", "F", "C7", "C7"], ["Bb", "Bb", "F", "F"], ["C7", "C7", "F", "F"]].map(l => ({ piece: true, bars: l.map(bar) })) };
    marks.lines[2].bars[1].end = "tocoda"; marks.lines[3].bars[0].cd = true;      // To Coda at the end of bar 10, the Coda from bar 13, and no D.C. printed
    const x = base.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(marks) + "</aam-marks></score-partwise>");
    const r = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Clefs", { scan: true, inst: "flute", chrom: 0, title: "Clefs", scanId: "clefs1" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug];
      const midi = t.sections[0].rh.slice().sort((p, q) => p[0] - q[0]).map(e => e[1]); const mm = v.src[a.slug]; return { ch: mm.bars.map(b => (b.ch || "-") + (b.end ? "/" + b.end : "") + (b.cd ? "/cd" : "")).join("|"), seq: (t.seq || []).map(k => k + 1).join(" "), n: t.bars.length, midi, rests: t.sections[0].abc.rh.filter(b => /^[z\d\s\/]+$/.test(b)).length, chords: t.bars.map(b => b.map(c => c.sym).join(" ")), desc: t.sections[0].desc }; }, x);
    const want = { C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, Bb4: 70, A4: 69, G4: 67, F4: 65, E4: 64, C5b: 72 };
    want["G#4"] = 68;
    const line2 = ["A4", "G4", "F4", "E4", "F4", "A4", "C5", "A4", "Bb4", "A4", "G4", "F4", "E4", "G#4", "C5", "E5"].map(n => want[n]);
    const line3 = ["F5", "E5", "D5", "C5", "Bb4", "D5", "F5", "D5", "C5", "Bb4", "A4", "G4", "A4", "C5", "F5", "C5"].map(n => want[n]);
    expect(r.rests === 0 && JSON.stringify(r.midi.slice(16, 32)) === JSON.stringify(line2) && JSON.stringify(r.midi.slice(32, 48)) === JSON.stringify(line3) && /read as treble clef/.test(r.desc) && !/piano's cue/.test(r.desc),
      "Misread clefs: whole lines the scanner put in bass and in alto clef are read as treble by where the notes sit, B flat from the key and a G sharp the scanner wrote only as an alteration included, and nothing is blanked (" + r.rests + " rest bars; line 2 " + r.midi.slice(16, 20).join(" ") + "; line 3 " + r.midi.slice(32, 36).join(" ") + ")");
    expect(r.ch.split("|").length === 17 && r.chords.slice(0, 12).join("|") === "F|C7|F|C7|F|F|C7|C7|Bb|Bb|F|F" && r.chords.length === 27 && r.chords[22] === "C7" && r.chords[25] === "F" && r.chords[26] === "F" && /On line 4 the scanner found a bar more or fewer/.test(r.desc),
      "Chords line by line: lines 1 to 3 keep their chords, and the last line, with one bar too many, gets its chords placed by the notes under them and is named to check (" + r.chords.slice(22).join("|") + "; the chords follow the playing order; model " + r.ch + ")");
    expect(r.seq === "1 2 3 4 5 6 7 8 9 10 11 12 1 2 3 4 5 6 7 8 9 10 13 14 15 16 17" && /No D\.C\. is printed/.test(r.desc), "To Coda and a Coda with no D.C. printed: the form, the top again, and the Coda at To Coda, as a Real Book chart is played (" + r.seq + ")");
    await page.context().close();
  }
  if (want("tidy") && /var tidyScan/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // After a scan, without the AI (14 Dec 2026, Alex's Fly Me to the Moon): a double bar the scanner saw, a bar read as notes plus a lone
    // rest voice, twin bars (the same chords and notes printed twice) filling each other in, and a note held across two bars kept as two.
    const page = await open({ viewport: { width: 1280, height: 900 } }, "flute-beginner-ode-to-joy");
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-tidy.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const bar = (ch, o) => Object.assign({ n: 1, ch, rs: false, re: false, v: 0, sg: false, cd: false, end: "", dbl: false, sec: "" }, o || {});
    const marks = { v: 1, lines: [{ piece: true, bars: [bar("Dm7"), bar("Am7 A7"), bar("G7"), bar("C6")] }, { piece: true, bars: [bar("Dm7"), bar("Am7 A7"), bar("G7"), bar("C6"), bar("", { dbl: true })] }] };
    const x = base.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(marks) + "</aam-marks><aam-lines>lines: page size1 (9 s)</aam-lines></score-partwise>");
    const r = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Tidy", { scan: true, inst: "flute", chrom: 0, title: "Tidy", scanId: "td1" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug], M = AAM_MINE.srcOf(a.slug);
      return { end: t.sections[0].abc.rh[t.sections[0].abc.rh.length - 1], n: M.bars.length, b6: M.bars[5] && M.bars[5].it.map(i => i.rest ? "r" : i.midi).join(" "), ch8: M.bars[7] && M.bars[7].ch, dbl: (t.signs || []).map((o, i) => o.dbl ? i + 1 : 0).filter(Boolean), desc: t.sections[0].desc, report: AAM_MINE.report(M, "Tidy", "test") }; }, x);
    expect(r.n === 9, "Scan tidy: a note held across the last two bars of a line stays two bars, as printed (" + r.n + " bars)");
    expect(r.ch8 === "C6", "Scan tidy: every chord lands on its own bar (bar 8: " + r.ch8 + ")");
    expect(r.b6 === "60 61", "Scan tidy: a bar read as notes plus a lone rest voice keeps its notes, and its twin bar gives it the sharp it lost (bar 6: " + r.b6 + ")");
    expect(r.dbl.indexOf(4) >= 0, "Scan tidy: a double bar the scanner saw stands (double bars after " + r.dbl.join(",") + ")");
    expect(/Bar 6 was filled in from bar 2/.test(r.desc) && !/joined back/.test(r.desc), "Scan tidy: the page says which bar was filled from its twin");
    // a Coda with no To Coda read (fly test10): the To Coda goes before the bars whose chords open the Coda
    const marksC = { v: 1, lines: [{ piece: true, bars: [bar("Dm7"), bar("Am7 A7"), bar("G7"), bar("C6")] }, { piece: true, bars: [bar("Dm7"), bar("Am7 A7", { cd: true }), bar("G7"), bar("C6"), bar("", { dbl: true })] }] };
    const xC = base.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(marksC) + "</aam-marks></score-partwise>");
    const rC = await page.evaluate(x => { const a = AAM_MINE.addText(x, "TidyC", { scan: true, inst: "flute", chrom: 0, title: "TidyC", scanId: "td2" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug], M = AAM_MINE.srcOf(a.slug);
      return { ends: M.bars.map(b => b.end || "").join(","), seq: (t.seq || []).join(","), desc: t.sections[0].desc }; }, xC);
    expect(rC.ends.split(",")[0] === "tocoda" && rC.seq.startsWith("0,1,2,3,4,0,5") && /No To Coda was read: it was put after bar 1/.test(rC.desc), "Scan tidy: a Coda with no To Coda read gets one where the bars have the Coda's opening chords, and the tune goes back to the top and on to the Coda (" + rC.ends + " / " + rC.seq + ")");
    expect(/tidy \{"dbl":1,"trim":\[\],"twin":\[\[6,2\]\]/.test(r.report) && /lines: page size1/.test(r.report) && /\n6 \| read: C4\/h\. C4\/q \| now: C4\/h\. C#4\/q \| from bar 2/.test(r.report), "Scan tidy: Copy report names the twin fill, the line-by-line reading and the bar's before and after");
    // twin bars that differ on purpose (14 Dec 2026 review): a blue E flat, printed with its flat, against the E of its twin; and the last
    // bar's closing rest against the pick-up note that ends its twin. The scanner drops signs and notes; it does not print them.
    const xB = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-twin-blues.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "").replace("</score-partwise>", "<aam-marks>" + JSON.stringify({ v: 1, lines: [{ piece: true, bars: [bar("C7"), bar("F7"), bar("C7"), bar("C7")] }, { piece: true, bars: [bar("F7"), bar("F7"), bar("C7"), bar("C7")] }] }) + "</aam-marks></score-partwise>");
    const rB = await page.evaluate(x => { const a = AAM_MINE.addText(x, "TwinB", { scan: true, inst: "flute", chrom: 0, title: "TwinB", scanId: "tb1" }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.map(b => b.it.map(i => i.rest ? "r" : i.midi).join(" ")); }, xB);
    // ... but when the music after both bars goes on alike (here: the same chord), a rest that ends the bar is still filled from its twin
    const xB2 = xB.replace("</part>", '<measure number="9"><note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>whole</type></note></measure></part>').replace('{"n":1,"ch":"C7","rs":false,"re":false,"v":0,"sg":false,"cd":false,"end":"","dbl":false,"sec":""}]}]', '{"n":1,"ch":"C7","rs":false,"re":false,"v":0,"sg":false,"cd":false,"end":"","dbl":false,"sec":""},{"n":1,"ch":"F7"}]}]');
    const rB2 = await page.evaluate(x => { const a = AAM_MINE.addText(x, "TwinB2", { scan: true, inst: "flute", chrom: 0, title: "TwinB2", scanId: "tb2" }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.map(b => b.it.map(i => i.rest ? "r" : i.midi).join(" ")); }, xB2);
    expect(rB2.length === 9 && rB2[7] === "72 67", "Scan tidy: a closing rest whose twin goes on into the same chord is filled from it (bar 8 " + rB2[7] + ")");
    expect(rB[0] === "60 63 67 72" && rB[2] === "60 64 67 72" && rB[7] === "72 r","Scan tidy: twin bars that differ on purpose stay as printed: a blue note with its printed flat, and a closing rest against a pick-up note (bar 1 " + rB[0] + "; bar 8 " + rB[7] + ")");
    // voice numbers with no <backup> (15 Dec 2026, Alex's Donna Lee page): the scanner put the first note in voice 2 and the rest in voice 1, one after
    // another; the bar is one line of eight notes, its B natural (in F) kept. A bar with a real second voice (a <backup>) still keeps one voice.
    const nt = (st, oc, v, alt) => '<note><pitch><step>' + st + '</step>' + (alt ? '<alter>' + alt + '</alter>' : '') + '<octave>' + oc + '</octave></pitch><duration>1</duration><voice>' + v + '</voice><type>eighth</type></note>';
    const xV = '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>2</divisions><key><fifths>-1</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
      nt("A", 4, 2) + [["C", 5], ["B", 4], ["G", 4], ["E", 4], ["G", 4], ["B", 4], ["D", 5]].map(p => nt(p[0], p[1], 1)).join("") + '</measure><measure number="2">' +
      [["C", 5], ["A", 4], ["F", 4], ["A", 4]].map(p => nt(p[0], p[1], 1, 0)).join("") + '<backup><duration>4</duration></backup><note><rest/><duration>4</duration><voice>2</voice><type>half</type></note>' +
      [["F", 4], ["B", 4, -1]].map(p => '<note><pitch><step>' + p[0] + '</step>' + (p[2] ? '<alter>-1</alter>' : '') + '<octave>' + p[1] + '</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>').join("") + '</measure></part></score-partwise>';
    const rV = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Voices", { scan: true, inst: "flute", chrom: 0, title: "Voices", scanId: "vo1" }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.map(b => b.it.map(i => i.rest ? "r" : i.midi).join(" ")); }, xV);
    expect(rV[0] === "69 72 71 67 64 67 71 74" && rV.length === 2 && rV[1].split(" ").length < 8, "Scan tidy: a bar whose notes follow one another under two voice numbers (no backup) is one line, its B natural kept; a bar with a real second voice still keeps one (bar 1 " + rV[0] + "; bar 2 " + rV[1] + ")");
    await page.context().close();
  }
  if (want("tidy") && /loneRs/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Bar lines and repeats (15 Dec 2026, Alex's Donna Lee: "a repeat sign at the start of section B instead of a standard double bar line").
    // A made-up 12-bar scan, three lines of four bars (original notes: plain scales). A start repeat with no end repeat after it is a double
    // bar; a real pair stays a repeat; a double bar at the start of a line is the bar line ending the line before; a start repeat with a
    // 1st ending and no end repeat read gets its end repeat at the end of the 1st ending.
    const page = await open({ viewport: { width: 1280, height: 900 } }, "flute-beginner-ode-to-joy");
    const bar = (ch, o) => Object.assign({ n: 1, ch, rs: false, re: false, v: 0, sg: false, cd: false, end: "", dbl: false, sec: "" }, o || {});
    const SC = ["C5", "D5", "E5", "F5", "G5", "A5", "G5", "F5"];
    const scan = (left, right) => '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">' +
      Array.from({ length: 12 }, (_, i) => '<measure number="' + (i + 1) + '">' + (i % 4 === 0 && i ? '<print new-system="yes" />' : "") +
        (i === 0 ? '<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' : "") +
        ((left || {})[i + 1] || "") + [0, 1, 2, 3].map(k => { const p = SC[(i + k) % 8]; return '<note><pitch><step>' + p[0] + '</step><octave>' + p[1] + '</octave></pitch><duration>1</duration><voice>1</voice><type>quarter</type></note>'; }).join("") +
        ((right || {})[i + 1] || "") + '</measure>').join("") + '</part></score-partwise>';
    const withMarks = (x, lines) => x.replace("</score-partwise>", "<aam-marks>" + JSON.stringify({ v: 1, lines: lines.map(L => ({ piece: true, bars: L })) }) + "</aam-marks></score-partwise>");
    const line = (o) => [0, 1, 2, 3].map(k => bar(["C", "Dm7", "G7", "C"][k], (o || {})[k]));
    const run = (x, nm) => page.evaluate(([x, nm]) => { const a = AAM_MINE.addText(x, nm, { scan: true, inst: "flute", chrom: 0, title: nm, scanId: nm }); const t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug], M = AAM_MINE.srcOf(a.slug);
      const at = f => (t.signs || []).map((o, i) => o[f] ? i + 1 : 0).filter(Boolean).join();
      return { slug: a.slug, rs: at("rs"), re: at("re"), dbl: at("dbl"), seq: (t.seq || M.bars.map((_, i) => i)).map(i => i + 1).join(" "), sec: M.bars.map((b, i) => b.sec ? b.sec + "@" + (i + 1) : "").filter(Boolean).join(), desc: t.sections[0].desc }; }, [x, nm]);
    const plain = "1 2 3 4 5 6 7 8 9 10 11 12";
    // 1. the AI reads the start-of-line double bar (with its section letter) as a start repeat; no end repeat anywhere
    const r1 = await run(withMarks(scan(), [line({ 0: { sec: "A" }, 3: { dbl: true } }), line({ 0: { rs: true, sec: "B" } }), line()]), "BarsLone");
    expect(r1.rs === "" && r1.dbl === "4" && r1.seq === plain && r1.sec === "A@1,B@5" && /Bar 5: a start repeat was read with no end repeat after it/.test(r1.desc),
      "Bar lines: a start repeat with no end repeat after it (the AI's reading of a double bar at the start of a line) is a double bar ending the bar before, and the piece plays straight through (rs " + r1.rs + "; dbl " + r1.dbl + "; " + r1.seq + ")");
    // ... and with no double bar read at the end of the line before, the double bar is put there
    const r1b = await run(withMarks(scan(), [line(), line({ 0: { rs: true, sec: "B" } }), line()]), "BarsLone2");
    expect(r1b.rs === "" && r1b.dbl === "4" && r1b.seq === plain, "Bar lines: a lone start repeat becomes the double bar at the end of the bar before it (rs " + r1b.rs + "; dbl " + r1b.dbl + ")");
    // the bars as drawn: a double bar at the end of bar 4, and nothing at the start of the next line
    await page.addInitScript(() => { const iv = setInterval(() => { if (window.ABCJS && !window.ABCJS.__b) { const o = window.ABCJS.renderAbc; window.ABCJS.renderAbc = function (el, s) { if (el && el.getAttribute && el.getAttribute("data-r") === "score-in") window.__abc = s; return o.apply(this, arguments); }; window.ABCJS.__b = 1; clearInterval(iv); } }, 1); });
    await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(r1.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(900);
    const drawn = { svgs: await page.evaluate(() => document.querySelectorAll('#aam-play [data-r="score"] svg').length) }, abc = await page.evaluate(() => window.__abc || "");
    const rows = abc.split("\n").filter(l => /\|/.test(l) && !/^[A-Z%]:|^%%/.test(l));
    expect(drawn.svgs > 0 && rows.length >= 2 && !/\|:|::/.test(abc) && rows.some(l => /\|\|\s*$/.test(l.trim())) && !rows.some(l => /^\s*\|\|/.test(l)),
      "Bar lines: drawn as a double bar (||) at the end of bar 4 and nothing at the start of the next line, no repeat sign (" + rows.map(l => l.trim().slice(0, 3) + "..." + l.trim().slice(-4)).join(" / ") + ")");
    // 2. a real repeat pair stays a repeat and is played twice
    const r2 = await run(withMarks(scan(), [line(), line({ 0: { rs: true }, 3: { re: true } }), line()]), "BarsPair");
    expect(r2.rs === "5" && r2.re === "8" && r2.seq === "1 2 3 4 5 6 7 8 5 6 7 8 9 10 11 12" && !/start repeat was read with no end repeat/.test(r2.desc),
      "Bar lines: a start repeat with its end repeat stays a repeat and the bars are played twice (rs " + r2.rs + "; re " + r2.re + "; " + r2.seq + ")");
    // 3. the scanner's own bar lines: a double bar ending line 1 and the same double bar again at the start of line 2 (after the clef and key),
    //    and a forward repeat the scanner wrote at the start of line 3 with no end repeat: one double bar each, no repeat
    const L = '<barline location="left"><bar-style>light-light</bar-style></barline>', R = '<barline location="right"><bar-style>light-light</bar-style></barline>', F = '<barline location="left"><bar-style>heavy-light</bar-style><repeat direction="forward" /></barline>';
    const r3 = await run(scan({ 5: L, 9: F }, { 4: R }), "BarsLeft");
    expect(r3.rs === "" && r3.dbl === "4,8" && r3.seq === plain, "Bar lines: a double bar the scanner reads at the start of a line is the one ending the line before (one double bar, after bar 4), and its lone forward repeat at a line start is a double bar too (rs " + r3.rs + "; dbl " + r3.dbl + ")");
    const r3b = await run(scan({ 5: L }), "BarsLeft2");
    expect(r3b.dbl === "4", "Bar lines: a double bar read only at the start of a line still ends the bar before it (dbl " + r3b.dbl + ")");
    // 4. a start repeat with a 1st and 2nd ending: a repeat. With its end repeat read, as printed; without it, the end repeat goes on the 1st ending's last bar
    const e1 = await run(withMarks(scan(), [line(), line({ 0: { rs: true }, 2: { v: 1 }, 3: { v: 1, re: true } }), line({ 0: { v: 2 } })]), "BarsEnd1");
    const e2 = await run(withMarks(scan(), [line(), line({ 0: { rs: true }, 2: { v: 1 }, 3: { v: 1 } }), line({ 0: { v: 2 } })]), "BarsEnd2");
    const endSeq = "1 2 3 4 5 6 7 8 5 6 9 10 11 12";
    expect(e1.rs === "5" && e1.re === "8" && e1.seq === endSeq && e2.rs === "5" && e2.re === "8" && e2.seq === endSeq && /An end repeat was put at the end of the 1st ending \(bar 8\)/.test(e2.desc),
      "Bar lines: a start repeat with 1st and 2nd endings stays a repeat; a missed end repeat is put at the end of the 1st ending (" + e1.seq + " / " + e2.seq + "; re " + e2.re + ")");
    await page.context().close();
  }
  if (want("leadfix") && /var fillRests/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Lead sheets, 14 Dec 2026 (Alex: "it makes no sense why you are missing notes like the C# and unable to add double bar lines and codas").
    // A note the scanner missed is filled from the AI's reading of the bar, into a rest only; double bars and section letters come from the
    // AI's road map; and Copy scan report puts the reading, the fixes and the AI's answers on the clipboard.
    const page = await open({ viewport: { width: 1280, height: 900 } }, "flute-beginner-ode-to-joy");
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-lead-rests.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const bar = (ch, o) => Object.assign({ n: 1, ch, rs: false, re: false, v: 0, sg: false, cd: false, end: "", dbl: false, sec: "" }, o || {});
    const marks = { v: 1, lines: [{ piece: true, bars: [bar("", { sec: "A" }), bar(""), bar("F"), bar("Dm7", { dbl: true })] }, { piece: true, bars: [bar("Gm7", { sec: "B" }), bar("C7"), bar("F"), bar("F")] }] };
    // bar 1 is a whole-bar rest the page fills with notes; bar 3 has notes and the AI's "print" disagrees: only the rests may change
    const flags = { v: 1, n: 8, bars: 8, flags: [[1, "missing", 3, "r/h C5/q"], [3, "missing", 3, "B4/q D5/q F5/q"], [7, "missing", 2, "C5/e D5/e"]] };
    // the second set: a bar of rests the AI reads as notes, a sure near-miss pitch, a sure far-off pitch, and a long note split in two
    const flags2 = { v: 1, n: 8, bars: 8, flags: [[2, "rhythm", 3, "E5/h E5/q"], [3, "pitch", 3, "A4/q C5/q F5/q"], [4, "pitch", 3, "C4/e F5/s E5/s D5/h"]] };
    const x2 = base.replace("</score-partwise>", "<aam-flags>" + JSON.stringify(flags2) + "</aam-flags></score-partwise>");
    const r2 = await page.evaluate(x => { const a = AAM_MINE.addText(x, "LeadFix2", { scan: true, inst: "flute", chrom: 0, title: "LeadFix2", scanId: "lf2" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), M = v.src[a.slug]; return M.bars.slice(1, 4).map(b => b.it.map(i => i.rest ? "r" : i.step + (i.alt > 0 ? "#" : i.alt < 0 ? "b" : "") + i.oct).join(" ")); }, x2);
    expect(r2[0] === "E5 E5" && r2[1] === "A4 C5 F5" && r2[2] === "E5 F5 E5 D5", "Lead sheet: a bar read as only rests takes the AI's notes, a sure pitch a step away is put right, and a pitch far away is left for the student (" + r2.join(" | ") + ")");
    const split = '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>E</step><octave>5</octave></pitch><duration>2</duration><type>half</type></note><note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><type>half</type></note></measure><measure number="2"><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type></note></measure><measure number="3"><note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type></note></measure></part><aam-flags>{"v":1,"n":3,"bars":3,"flags":[[3,"extra",3]]}</aam-flags></score-partwise>';
    // a bar the scanner read with the wrong number of beats (5 here), and the AI's repair pass writes it out as printed: the AI's bar is used
    // whole (Donna Lee, 14 Dec 2026); a bar that adds up is never replaced this way
    const bad = '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>2</divisions><key><fifths>-1</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
      ["C5", "D5", "E5", "F5", "G5", "A5", "G5", "F5", "E5", "D5"].map(p => '<note><pitch><step>' + p[0] + '</step><octave>' + p[1] + '</octave></pitch><duration>1</duration><voice>1</voice><type>eighth</type></note>').join("") + '</measure><measure number="2">' +
      ["C5", "A4", "F4", "C4"].map(p => '<note><pitch><step>' + p[0] + '</step><octave>' + p[1] + '</octave></pitch><duration>2</duration><voice>1</voice><type>quarter</type></note>').join("") + '</measure></part></score-partwise>';
    const rb = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Rewrite", { scan: true, inst: "flute", chrom: 0, title: "Rewrite", scanId: "rw1" }); const M = AAM_MINE.srcOf(a.slug), t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[a.slug];
      return { abc1: t.sections[0].abc.rh[0], b1: M.bars[0].it.map(i => i.rest ? "r" : i.midi + "/" + i.d).join(" "), b2: M.bars[1].it.map(i => i.midi).join(" "), desc: t.sections[0].desc }; },
      bad.replace("</score-partwise>", '<aam-flags>{"v":1,"n":2,"bars":2,"flags":[[1,"rhythm",3,"3:C5/e 3:D5/e 3:E5/e F5/e G5/e A5/q G5/e F5/e"],[2,"rhythm",3,"C5/h C4/h"]]}</aam-flags></score-partwise>'));
    expect(/^72\/0\.333\d* 74\/0\.333\d* 76\/0\.333\d* 77\/0\.5 79\/0\.5 81\/1 79\/0\.5 77\/0\.5$/.test(rb.b1) && rb.b2 === "72 69 65 60" && /Bar 1: notes the scanner missed or misread were put right/.test(rb.desc) && /\(3/.test(rb.abc1),
      "Lead sheet: a bar the scanner read with the wrong number of beats takes the AI's bar as printed, triplets drawn as triplets; a bar that adds up is left alone (" + rb.abc1 + " / " + rb.b1 + " / " + rb.b2 + ")");
    // Three or more notes put right in one bar (31 Dec 2026): only when every notehead stays and just its sharp, flat or natural differs. And a printed
    // rest the scanner read as a note, when nothing else in the bar moves. A bar whose noteheads differ more is still left to the student.
    const nt = (p, d, ty) => '<note><pitch><step>' + p[0] + '</step>' + (p[1] === "b" ? "<alter>-1</alter>" : p[1] === "#" ? "<alter>1</alter>" : "") + '<octave>' + p.slice(-1) + '</octave></pitch><duration>' + d + '</duration><voice>1</voice><type>' + ty + '</type></note>';
    const signs = '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>' +
      ["Bb4", "Ab4", "Gb4", "Eb4"].map(p => nt(p, 1, "quarter")).join("") + '</measure><measure number="2">' + ["C5", "D5", "D5", "E5"].map(p => nt(p, 1, "quarter")).join("") + '</measure><measure number="3">' + ["C5", "D5", "E5", "F5"].map(p => nt(p, 1, "quarter")).join("") + '</measure></part></score-partwise>';
    const rs = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Signs", { scan: true, inst: "flute", chrom: 0, title: "Signs", scanId: "sg1" }); return AAM_MINE.srcOf(a.slug).bars.map(b => b.it.map(i => i.rest ? "r" : i.midi).join(" ")).join(" | "); },
      signs.replace("</score-partwise>", '<aam-flags>{"v":2,"n":3,"bars":3,"flags":[[1,"pitch",3,"B4/q A4/q G4/q E4/q"],[2,"rhythm",3,"C5/q D5/q r/q E5/q"],[3,"pitch",3,"D5/q E5/q F5/q G5/q"]]}</aam-flags></score-partwise>'));
    expect(rs === "71 69 67 64 | 72 74 r 76 | 72 74 76 77", "Lead sheet: four missed signs in a bar are put right when no notehead moves, a rest read as a note becomes a rest, and four moved noteheads are left alone (" + rs + ")");
    const r3 = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Split", { scan: true, inst: "flute", chrom: 0, title: "Split", scanId: "sp1" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug]; return { n: v.src[a.slug].bars.length, desc: t.sections[0].desc }; }, split);
    expect(r3.n === 3 && !/joined back/.test(r3.desc), "Lead sheet: a note held across two bars stays two bars even when the AI calls the second one extra (14 Dec 2026: the last bar of Alex's Coda was deleted) (" + r3.n + " bars)");
    const x = base.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(marks) + "</aam-marks><aam-flags>" + JSON.stringify(flags) + "</aam-flags></score-partwise>");
    const r = await page.evaluate(x => { const a = AAM_MINE.addText(x, "LeadFix", { scan: true, inst: "flute", chrom: 0, title: "LeadFix", scanId: "lf1" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug], M = v.src[a.slug];
      return AAM_MINE.kept().then(() => ({ slug: a.slug, form: t.form, dbl: (t.signs || []).map((o, i) => o.dbl ? i + 1 : 0).filter(Boolean), abc: t.sections[0].abc.rh, desc: t.sections[0].desc, read3: M.bars[2].read, report: AAM_MINE.report(M, "LeadFix", "test") })); }, x);
    expect(JSON.stringify(r.form) === '[["A",0],["B",4]]' && r.dbl.join() === "4", "Lead sheet: the section letters (A, B) and a double bar line come from the AI's road map (" + JSON.stringify(r.form) + "; double bar after bar " + r.dbl.join() + ")");
    expect(/c2|C2|c'2|c/.test(r.abc[0]) && !/^[z\d\s\/]+$/.test(r.abc[0]) && r.abc[2] === "A2 c2 e2" && /Bar 1: notes the scanner missed or misread were put right/.test(r.desc), "Lead sheet: a note the scanner read as a rest is filled from the AI's reading of the bar; a bar whose notes it did read is left alone, and a reading that does not add up is ignored (bar 1 " + r.abc[0] + "; bar 3 " + r.abc[2] + ")");
    expect(/^AAM scan report · LeadFix · 8 bars/.test(r.report) && /\n1 \| read: r\/h\. \| now: r\/h C5\/q \| AI flag missing3 \| AI filled 1/.test(r.report) && /AI raw: \{"marks"/.test(r.report) && r.read3 === "A4/q C5/q E5/q", "Copy scan report: each bar the scanner read, as it is now, the AI's flag and fill, and the AI's raw answers (" + r.report.split("\n").slice(3, 5).join(" / ") + ")");
    await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(r.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(900);
    const btn = await page.evaluate(() => { const b = document.querySelector('[data-r="fx-copy"]'); return !!b && (b.getAttribute("aria-label") || b.textContent.trim()); });
    const r4 = await page.evaluate(x => { const a = AAM_MINE.addText(x, "AiErr", { scan: true, inst: "flute", chrom: 0, title: "AiErr", scanId: "ae1" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")); return v.tunes[a.slug].sections[0].desc; }, base.replace("</score-partwise>", "<aam-ai-error>timeout after 150 s</aam-ai-error></score-partwise>"));
    expect(/bar-by-bar check did not come through this time \(timeout after 150 s\)/.test(r4), "Lead sheet: when the AI's bar-by-bar reading fails, the page says so and why, instead of passing off the rougher reading");
    expect(btn === "Copy scan report", "Copy scan report: the button is in the Fix notes panel (" + btn + ")");
    // Empty measures (14 Dec 2026 review): the scanner makes an empty measure of a bar line it reads twice. The service and the AI count it,
    // so the page's flags and chords must still line up with the bars after it, and its double bar or end-repeat ends the bar before.
    const xE = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-empty-bars.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "").replace("</score-partwise>",
      "<aam-marks>" + JSON.stringify({ v: 1, lines: [{ piece: true, bars: [bar("C"), bar("G7"), bar("")] }, { piece: true, bars: [bar("F"), bar("G7"), bar("", { re: true }), bar("C"), bar("")] }] }) + "</aam-marks>" +
      "<aam-flags>" + JSON.stringify({ v: 1, n: 8, bars: 8, flags: [[2, "missing", 3, "G5/h E5/h"], [5, "missing", 3, "B4/h. D5/q"]] }) + "</aam-flags></score-partwise>");
    const rE = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Empty", { scan: true, inst: "flute", chrom: 0, title: "Empty", scanId: "em1" }); const M = AAM_MINE.srcOf(a.slug);
      return { n: M.bars.length, notes: M.bars.map(b => b.it.map(i => i.rest ? "r" : i.step + i.oct).join(" ")).join(" | "), ch: M.bars.map(b => b.ch || "-").join(" "), re: M.bars.map((b, i) => b.re ? i + 1 : 0).filter(Boolean).join(), dbl: M.bars.map((b, i) => b.dbl ? i + 1 : 0).filter(Boolean).join(), guess: !!(M.ai && M.ai.lineGuess) }; }, xE);
    expect(rE.n === 5 && rE.notes === "C5 D5 E5 F5 | G5 E5 | A4 | B4 D5 | C5" && rE.ch === "C G7 F G7 C" && rE.re === "4" && rE.dbl === "2" && !rE.guess,
      "Lead sheet: empty measures the scanner made of bar lines keep their place in the count: the AI's notes fill bars after them, chords stay on their bars, and their double bar and end-repeat end the bar before (" + JSON.stringify(rE) + ")");
    await page.context().close();
  }
  if (want("tuplets") && /var tupletPick/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Tuplets a scan missed (15 Dec 2026, Alex on his Donna Lee: "It's a triplet on beat 3 and 2 eighth notes on beat 4; the reader is seeing it
    // as a 5-tuplet"). When several groupings make a bar add up, the one a musician would read is kept. Made-up notes, our own.
    const page = await open({ viewport: { width: 1280, height: 900 } }, "flute-beginner-ode-to-joy");
    const LQ = { w: [240, "whole"], h: [120, "half"], q: [60, "quarter"], e: [30, "eighth"], s: [15, "16th"] };      // in divisions of 60 to the quarter
    const note = (tk, tm) => { const [p, l] = tk.split("/"), dot = l.endsWith("."), [d0, ty] = LQ[l[0]], d = dot ? d0 * 3 / 2 : d0, tn = tm === 5 ? 4 : 2;
      return "<note>" + (p === "r" ? "<rest/>" : "<pitch><step>" + p[0] + "</step><octave>" + p.slice(-1) + "</octave></pitch>") + "<duration>" + (tm ? d * tn / tm : d) + "</duration><voice>1</voice><type>" + ty + "</type>" + (dot ? "<dot/>" : "") +
        (tm ? "<time-modification><actual-notes>" + tm + "</actual-notes><normal-notes>" + tn + "</normal-notes></time-modification>" : "") + "</note>"; };
    // a bar: "C5/e D5/e"; "5:" or "3:" before a note: the scanner itself marked it as one of five in the time of four, or of a triplet
    const xmlOf = (bars, sig, extra) => '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">' +
      bars.map((b, i) => '<measure number="' + (i + 1) + '">' + (i ? "" : '<attributes><divisions>60</divisions><key><fifths>0</fifths></key><time><beats>' + sig[0] + '</beats><beat-type>' + sig[1] + '</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>') +
        b.split(" ").map(t => note(t.replace(/^[35]:/, ""), /^[35]:/.test(t) ? +t[0] : 0)).join("") + "</measure>").join("") + "</part>" + (extra || "") + "</score-partwise>";
    // a 9/8 stretch whose time signature the scanner missed (critic, 15 Dec 2026): dotted quarters, no note crossing beat 1.5 or 3, so no
    // triplets are made up and the bars keep their length (v18 had forced 4/4 and invented triplets)
    const r98 = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Run98", { scan: true, inst: "flute", chrom: 0, title: "Run98", scanId: "r98" }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.slice(4).map(b => (b.it || []).some(i => i.trip || i.tup) ? "T" : String(Math.round((b.it || []).reduce((s, i) => s + (i.d || 0), 0) * 100) / 100)).join(" "); },
      xmlOf(["C5/w", "C5/w", "C5/w", "C5/w", "C5/q. D5/e E5/e F5/e G5/q.", "C5/q. D5/e E5/e F5/e G5/q.", "C5/q. D5/e E5/e F5/e G5/q.", "A5/q. G5/e F5/e E5/e D5/q."], [4, 4]));
    expect(r98 === "4.5 4.5 4.5 4.5", "Tuplets: a 9/8 stretch with its time signature missed keeps its dotted rhythms, no made-up triplets (" + r98 + ")");
    // every test bar is followed by a bar that adds up, as on a real page (several bars running long in a row are taken as a change of meter)
    const spaced = bars => bars.flatMap(b => [b, "C5/w"]);
    const read = (x, id) => page.evaluate(([x, id]) => { const a = AAM_MINE.addText(x, id, { scan: true, inst: "flute", chrom: 0, title: id, scanId: id }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.filter((b, k) => k % 2 === 0).map(b => b.it.map(i => (i.trip ? "3:" : i.tup ? i.tup[0] + ":" : "") + (i.rest ? "r" : i.step + i.oct) + "/" + Math.round(i.d * 1000) / 1000).join(" ") + (b.rawOff ? " (off)" : "") + (b.aiFill ? " (ai)" : "")); }, [x, id]);
    const four = await read(xmlOf(spaced([
      "r/h C5/e D5/e E5/e G5/e F5/e",                 // 1: Alex's case: a half rest, a triplet on beat 3 and two eighths on beat 4 (read as five eighths)
      "C5/q D5/q E5/q F5/s G5/s A5/s B5/s C6/s",      // 2: five sixteenths on beat 4: a real quintuplet
      "C5/q D5/e E5/e F5/e G5/h",                     // 3: a triplet on beat 2
      "C5/e D5/e E5/e F5/e E5/e G5/h",                // 4: a triplet on beat 2 that turns round its note, after two eighths
      "A4/e B4/e C5/e D5/q E5/e F5/e G5/e A5/q",      // 5: two triplets, on beats 1 and 3
      "C5/e D5/e E5/e F5/e G5/e A5/e B5/h",           // 6: two triplets, on beats 1 and 2
      "r/h 5:C5/e 5:D5/e 5:E5/e 5:G5/e 5:F5/e",       // 7: a group of five the scanner marked itself: kept as read (it may be a real one), the bar marked doubtful for the AI
      "C5/e D5/e E5/e F5/e G5/h"]), [4, 4]), "Tup4");
    const want4 = ["r/2 3:C5/0.333 3:D5/0.333 3:E5/0.333 G5/0.5 F5/0.5 (off)", "C5/1 D5/1 E5/1 5:F5/0.2 5:G5/0.2 5:A5/0.2 5:B5/0.2 5:C6/0.2 (off)",
      "C5/1 3:D5/0.333 3:E5/0.333 3:F5/0.333 G5/2 (off)", "C5/0.5 D5/0.5 3:E5/0.333 3:F5/0.333 3:E5/0.333 G5/2 (off)",
      "3:A4/0.333 3:B4/0.333 3:C5/0.333 D5/1 3:E5/0.333 3:F5/0.333 3:G5/0.333 A5/1 (off)", "3:C5/0.333 3:D5/0.333 3:E5/0.333 3:F5/0.333 3:G5/0.333 3:A5/0.333 B5/2 (off)",
      "r/2 5:C5/0.4 5:D5/0.4 5:E5/0.4 5:G5/0.4 5:F5/0.4 (off)", "C5/0.5 D5/0.5 E5/0.5 F5/0.5 G5/2"];
    const bad4 = want4.map((w, i) => four[i] === w ? "" : "bar " + (i + 1) + ": " + four[i]).filter(Boolean);
    expect(four.length === 8 && !bad4.length, "Tuplets: a missed 3 is put where a musician reads it: a triplet on a beat (beat 3 then two eighths, not a quintuplet), five sixteenths on a beat stay a quintuplet, triplets on beat 2 and two in a bar, a group of five the scanner marked is kept as read, and each such bar still counts as read wrong (" + (bad4.join("; ") || "all as printed") + ")");
    // 6/8: three eighth notes already fill a beat. A bar one eighth too long is left for the AI (no quintuplet over two quarter notes is made up),
    // a bar that adds up is left alone, and a sixteenth triplet (one eighth note's time) is still found
    const six = await read(xmlOf(["C5/e D5/e E5/e F5/e G5/e A5/e B5/e", "C5/h.", "C5/q. D5/e E5/e F5/e", "C5/h.", "C5/s D5/s E5/s F5/e G5/e A5/q.", "C5/h."], [6, 8]), "Tup68");
    expect(six[0] === "C5/0.5 D5/0.5 E5/0.5 F5/0.5 G5/0.5 A5/0.5 B5/0.5 (off)" && six[1] === "C5/1.5 D5/0.5 E5/0.5 F5/0.5" && six[2] === "3:C5/0.167 3:D5/0.167 3:E5/0.167 F5/0.5 G5/0.5 A5/1.5 (off)",
      "Tuplets: 6/8 is left in compound time: no triplet or quintuplet is made up over its beats, and a sixteenth triplet is still found (" + six.join(" | ") + ")");
    // the AI's reading of the bar from the photo, sure and adding up, still replaces the guess (and the scanner's own group of five)
    const fl = { v: 1, n: 4, bars: 4, flags: [[1, "rhythm", 3, "r/h 3:C5/e 3:D5/e 3:E5/e G5/e F5/e"], [3, "rhythm", 3, "r/h 3:C5/e 3:D5/e 3:E5/e G5/e F5/e"]] };
    const ai = await read(xmlOf(spaced(["r/h C5/e D5/e E5/e G5/e F5/e", "r/h 5:C5/e 5:D5/e 5:E5/e 5:G5/e 5:F5/e"]), [4, 4], "<aam-flags>" + JSON.stringify(fl) + "</aam-flags>"), "TupAI");
    expect(ai.length === 2 && ai.every(b => b === "r/2 3:C5/0.333 3:D5/0.333 3:E5/0.333 G5/0.5 F5/0.5 (off) (ai)"), "Tuplets: the AI's sure bar from the photo replaces a guessed bar and a group of five the scanner marked (" + ai.join(" | ") + ")");
    // The tuplet number is what a scanner reads worst, in both directions (our page D bar 4: a printed group of five read as two eighths and a
    // triplet, a bar that adds up). A bar with a tuplet the scanner marked takes the AI's sure RHYTHM reading (written with "5:"), never a
    // pitch flag's; a bar of five plain eighths too long takes the AI's group of five over the guessed triplet.
    const q5 = "5:E5/e 5:D5/e 5:C5/e 5:B4/e 5:A4/e G4/h";
    const fl5 = { v: 2, n: 6, bars: 6, flags: [[1, "rhythm", 3, q5], [3, "pitch", 3, q5], [5, "rhythm", 3, "r/h 5:C5/e 5:D5/e 5:E5/e 5:G5/e 5:F5/e"]] };
    const ai5 = await read(xmlOf(spaced(["E5/e D5/e 3:C5/e 3:B4/e 3:A4/e G4/h", "E5/e D5/e 3:C5/e 3:B4/e 3:A4/e G4/h", "r/h C5/e D5/e E5/e G5/e F5/e"]), [4, 4], "<aam-flags>" + JSON.stringify(fl5) + "</aam-flags>"), "TupAI5");
    expect(ai5[0] === "5:E5/0.4 5:D5/0.4 5:C5/0.4 5:B4/0.4 5:A4/0.4 G4/2 (off) (ai)" && ai5[1] === "E5/0.5 D5/0.5 3:C5/0.333 3:B4/0.333 3:A4/0.333 G4/2 (off)" && ai5[2] === "r/2 5:C5/0.4 5:D5/0.4 5:E5/0.4 5:G5/0.4 5:F5/0.4 (off) (ai)",
      "Tuplets: the AI's sure group of five replaces a triplet the scanner marked in a bar that adds up (a rhythm flag only, not a pitch flag) and a guessed triplet (" + ai5.join(" | ") + ")");
    // A run of bars half a beat too long under a 4/4 that was read is a run of missed triplets when each has three equal eighths in a row, not
    // a change to 9/8 (our hand-written page D and Alex's Donna Lee: the page turned 9/8 and 4/4 by turns and no triplet was found). Bars
    // half a beat too long with no such run (a dotted half, a quarter, an eighth) are still taken as 9/8, as before.
    const meters = (x, id) => page.evaluate(([x, id]) => { const a = AAM_MINE.addText(x, id, { scan: true, inst: "flute", chrom: 0, title: id, scanId: id }); const M = AAM_MINE.srcOf(a.slug);
      return M.bars.map(b => (b.sig || b.bpb) + " " + b.it.map(i => (i.trip ? "3:" : i.tup ? i.tup[0] + ":" : "") + "/" + Math.round(i.d * 1000) / 1000).join(" ")); }, [x, id]);
    const run98 = await meters(xmlOf(["C5/e D5/e E5/e F5/q G5/h", "r/h C5/e D5/e E5/e G5/e F5/e", "C5/q D5/q E5/e F5/e G5/e A5/q", "C5/w"], [4, 4]), "Tup98");
    expect(run98.every(b => /^4\/4 /.test(b)) && run98[0] === "4/4 3:/0.333 3:/0.333 3:/0.333 /1 /2" && run98[1] === "4/4 /2 3:/0.333 3:/0.333 3:/0.333 /0.5 /0.5" && run98[2] === "4/4 /1 /1 3:/0.333 3:/0.333 3:/0.333 /1",
      "Tuplets: bars half a beat too long under a 4/4 that was read, each with three eighths in a row, stay in 4/4 with the triplet found (" + run98.join(" | ") + ")");
    const real98 = await meters(xmlOf(["C5/h. D5/q E5/e", "C5/h. D5/q E5/e", "C5/h. D5/q E5/e", "C5/h. D5/q E5/e"], [4, 4]), "Tup98b");
    expect(real98.every(b => /^9\/8 /.test(b)), "Tuplets: bars half a beat too long with no three eighths in a row are still taken as 9/8 (" + real98.join(" | ") + ")");
    await page.context().close();
  }
  if (want("leadfix") && fs.existsSync(path.join(ROOT, "tools", "tests", "signtest.py")) && /def merge_signs/.test(fs.readFileSync(path.join(ROOT, "scan", "app.py"), "utf8"))) {
    // Sharps, flats and naturals across line readings (15 Dec 2026, Alex's Donna Lee page: "some accidental issues here and there"): the scan
    // service takes a sign another reading of the line saw (by vote: ties to the sign), carries it through the bar, drops a key change homr
    // made up mid-line, and sends bars whose readings differ in a pitch to the AI's bar repair as "pitch" bars. Made-up readings, in Python.
    let res = null, err = "";
    try { const o = require("child_process").execFileSync("python3", [path.join(ROOT, "tools", "tests", "signtest.py")], { cwd: ROOT, encoding: "utf8", timeout: 120000 }).trim().split("\n"); res = JSON.parse(o[o.length - 1]); }
    catch (e) { err = String(e.message || e).slice(0, 200); }
    const W = { "taken and carried": "a natural only another reading saw is taken, and holds for the same note later in the bar",
      "carry stops at a restored flat": "the natural stops where that reading reads the key's flat again (a printed flat after it)",
      "outvoted sign left": "a sign one reading of three saw, against two that read the key's note, is left out (a courtesy natural read as a sharp)",
      "sign wins a tie": "one reading with a sign against the kept one without: the sign is taken",
      "different signs left": "two readings with different signs on one note: left as read, the bar marked for the AI",
      "own sign kept": "a sign the kept reading saw itself is never taken away",
      "a run of one is not used": "a note lined up on its own, out of context, is not used",
      "agreeing bars unmarked": "bars where the readings agree are not marked",
      "mid-line key dropped": "a key change homr made up in the middle of a cut-out line is dropped, the notes keep their pitches",
      "repair asks about the marked bar": "the AI bar repair asks about a marked bar that adds up, after the bars that do not",
      "repair answers a pitch flag": "the AI's answer for it comes back as a sure pitch flag (the player takes at most two pitches a whole step or less from it)" };
    expect(res && !err, "Scan signs: the service's check ran (" + (err || "ok") + ")");
    if (res) Object.keys(W).forEach(k => expect(res[k] && res[k][0], "Scan signs: " + W[k] + " (" + (res[k] ? res[k][1] : "not run") + ")"));
  }
  if (want("flags") && /var pageFlags/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // The note check's flags (14 Dec 2026): a scanned page may carry <aam-flags>, the bars where an AI model saw the print and the
    // reading differ. The player shows nothing and changes nothing; it keeps each flag on its bar and counts, when bars are put right
    // by hand, how many of them were flagged. Analytics hears counts only.
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-lead-rests.musicxml"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    const withFlags = f => base.replace("</score-partwise>", "<aam-flags>" + JSON.stringify(f) + "</aam-flags></score-partwise>");
    // every test bar is followed by a bar that adds up, as on a real page (several bars running long in a row are taken as a change of meter)
    const spaced = bars => bars.flatMap(b => [b, "C5/w"]);
    const read = (x, id) => page.evaluate(([x, id]) => { try { const a = AAM_MINE.addText(x, id, { scan: true, inst: "alto", chrom: -9, title: id, scanId: id }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), m = v.src[a.slug], t = v.tunes[a.slug];
      return { slug: a.slug, fl: m.bars.map(b => b.fl || ""), chk: m.chk || null, abc: JSON.stringify(t.sections[0].abc.rh), desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, [x, id]);
    const P = await read(base, "plain"), A = await read(withFlags({ v: 1, n: 8, bars: 8, flags: [[4, "pitch", 3], [7, "rhythm", 1], [99, "pitch", 2], [5, "nonsense", 2]] }), "flagged");
    expect(!A.err && A.fl.join(",") === ",,,pitch3,,,rhythm1," && A.chk && A.chk.flags === 2 && A.chk.off === 0, "Note check: each flag is kept on its own bar; a bar number off the page and an unknown kind are dropped (" + (A.err || A.fl.join(",") + " " + JSON.stringify(A.chk)) + ")");
    expect(!P.err && A.abc === P.abc && A.desc === P.desc, "Note check: the flags change nothing the student sees: the same notes and the same words under the music as without them");
    const B = await read(withFlags({ v: 1, n: 9, bars: 9, flags: [[4, "pitch", 3]] }), "off");
    expect(!B.err && B.fl.every(x => !x) && B.chk && B.chk.off === 1 && B.chk.flags === 0, "Note check: when the service counted other bars than this reading has, no flag is placed (they would point at the wrong bars) (" + (B.err || JSON.stringify(B.chk)) + ")");
    // putting bar 4 right by hand: Analytics hears that one flagged bar was fixed, and no name
    await page.evaluate(() => { window.__ev = []; window.gtag = function (a, n, p) { if (a === "event") window.__ev.push([n, p]); }; });
    await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(A.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(900);
    const sent = await page.evaluate(sl => { window.__ev = []; window.gtag = function (a, n, p) { if (a === "event") window.__ev.push([n, p]); };
      const M = AAM_MINE.srcOf(sl); M.bars[3].fx = 1; M.bars[5].fx = 1; AAM_MINE.saveFix(sl, M);
      const fxB = M.bars.filter(b => b.fx); return { fixed: fxB.length, fixedFlagged: fxB.filter(b => b.fl).length, kept: AAM_MINE.srcOf(sl).bars.map(b => b.fl || "").join(",") }; }, A.slug);
    expect(sent.fixed === 2 && sent.fixedFlagged === 1 && sent.kept === ",,,pitch3,,,rhythm1,", "Note check: after bars are put right by hand the flags are still on their bars, so flagged-and-fixed can be counted (" + JSON.stringify(sent) + ")");
    const srcTxt = fs.readFileSync(FILE_OF, "utf8");
    // AI bars on the right bars (15 Dec 2026, Alex's Donna Lee test2: a line the scanner first missed came back with an empty first
    // measure, and of 11 bars the AI wrote out one was used). Made-up notes. Line 1: three bars; line 2: an empty measure (homr's reading of
    // the line start), then three bars. The service counts 7 measures; the player makes 6 bars.
    const N = (p, ty, dur, tri) => '<note>' + (p === "r" ? "<rest/>" : '<pitch><step>' + p[0] + '</step><octave>' + p[1] + '</octave></pitch>') + '<duration>' + dur + '</duration><voice>1</voice><type>' + ty + '</type>' + (tri ? '<time-modification><actual-notes>3</actual-notes><normal-notes>2</normal-notes></time-modification>' : "") + '</note>';
    const ATT = '<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>';
    const q4 = ps => ps.map(p => N(p, "quarter", 2)).join(""), e9 = ps => ps.map(p => N(p, "eighth", 1)).join("");      // e9: nine eighths, 4 1/2 beats
    const doc = ms => '<?xml version="1.0"?><score-partwise version="3.1"><part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list><part id="P1">' + ms.map((m, i) => '<measure number="' + (i + 1) + '">' + m + '</measure>').join("") + '</part></score-partwise>';
    const NS = '<print new-system="yes"/>';
    const page7 = doc([ATT + q4(["C5", "E5", "G5", "E5"]), e9(["D5", "E5", "F5", "G5", "A5", "G5", "F5", "E5", "D5"]), q4(["C5", "D5", "E5", "F5"]),
      NS + ATT, e9(["G5", "F5", "E5", "D5", "C5", "D5", "E5", "F5", "G5"]), e9(["A5", "G5", "F5", "E5", "D5", "C5", "B4", "A4", "G4"]), q4(["C5", "G4", "E4", "C4"])]);
    const AI2 = "D5/e E5/e 3:F5/e 3:G5/e 3:A5/e G5/q F5/q", AI5 = "3:G5/e 3:F5/e 3:E5/e D5/q C5/h", AI6 = "A5/q 3:G5/e 3:F5/e 3:E5/e D5/h";
    const run = (x, id) => page.evaluate(([x, id]) => { try { const a = AAM_MINE.addText(x, id, { scan: true, inst: "flute", chrom: 0, title: id, scanId: id }); const M = AAM_MINE.srcOf(a.slug);
      return { n: M.bars.length, b: M.bars.map(b => b.it.map(i => (i.rest ? "r" : i.step + i.oct) + (i.trip ? "3" : "")).join(" ")), fl: M.bars.map(b => b.fl || ""), fill: M.bars.map(b => b.aiFill || 0), sig: M.bars.map(b => b.sig), chk: M.chk || null }; } catch (e) { return { err: e.message }; } }, [x, id]);
    const fx = (x, f) => x.replace("</score-partwise>", "<aam-flags>" + JSON.stringify(f) + "</aam-flags></score-partwise>");
    const WANT = ["C5 E5 G5 E5", "D5 E5 F53 G53 A53 G5 F5", "C5 D5 E5 F5", "G53 F53 E53 D5 C5", "A5 G53 F53 E53 D5", "C5 G4 E4 C4"];
    const F2 = await run(fx(page7, { v: 2, n: 7, bars: 7, flags: [[2, "rhythm", 3, AI2], [5, "rhythm", 3, AI5], [6, "rhythm", 3, AI6]] }), "across");
    expect(!F2.err && F2.n === 6 && F2.b.join(" | ") === WANT.join(" | ") && F2.fl.join(",") === ",rhythm3,,rhythm3,rhythm3," && F2.chk.filled === 3,
      "AI bars: flags numbered by the service's measures land on their bars across an empty measure (measures 5 and 6 are bars 4 and 5), and each sure written-out bar is used (" + JSON.stringify(F2.err || F2.b) + ")");
    // the same page answered by a service before v2: its bar repair counted the empty measure as the line's bar 1, so the bars it wrote out
    // there are numbered one measure early (printed bar 1 of the line as measure 4, the empty one; bar 2 as measure 5)
    const F1 = await run(fx(page7, { v: 1, n: 7, bars: 7, flags: [[2, "rhythm", 3, AI2], [4, "rhythm", 3, AI5], [5, "rhythm", 3, AI6]] }), "legacy");
    expect(!F1.err && F1.b.join(" | ") === WANT.join(" | ") && F1.fl.join(",") === ",rhythm3,,rhythm3,rhythm3,",
      "AI bars: a recovered line opening with an empty measure, answered by a v1 bar repair (one measure early there): its bars go one measure on, to the bars they were written from (" + JSON.stringify(F1.err || F1.b) + ")");
    // two opening bars read as 4 1/2 beats (they would make the opening a 9/8 stretch and the AI's 4-beat bars "not fit"), both written out
    // by the AI with triplets: the page stays in 4/4 and both are used
    const pg9 = doc([ATT + e9(["C5", "D5", "E5", "F5", "G5", "F5", "E5", "D5", "C5"]), e9(["E5", "F5", "G5", "A5", "B5", "A5", "G5", "F5", "E5"]), q4(["D5", "C5", "B4", "C5"])]);
    const M9 = await run(fx(pg9, { v: 2, n: 3, bars: 3, flags: [[1, "rhythm", 3, "3:C5/e 3:D5/e 3:E5/e F5/q G5/q 3:F5/e 3:E5/e 3:D5/e"], [2, "rhythm", 3, "E5/q 3:F5/e 3:G5/e 3:A5/e B5/h"]] }), "meter");
    expect(!M9.err && M9.sig.join() === "4/4,4/4,4/4" && M9.b[0] === "C53 D53 E53 F5 G5 F53 E53 D53" && M9.b[1] === "E5 F53 G53 A53 B5" && M9.fill.join() === "8,5,0",
      "AI bars: a bar the scanner read with the wrong number of beats is replaced by the AI's sure bar with triplets, even where those misread bars would have made the player guess another meter (" + JSON.stringify(M9.err || [M9.sig, M9.b]) + ")");
    expect(/fixed_flagged: fxB\.filter/.test(srcTxt) && /checked: mdl\.chk \? 1 : 0, flagged: flN/.test(srcTxt), "Note check: saving fixed bars and reading a scan both report their counts (fixed, flagged, flagged and fixed) to Analytics");
    await page.context().close();
  }
  if (want("ai") && /var pageMarks/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // The AI reading (10 Dec 2026): a scanned page may carry <aam-marks>, the chords and road map an AI model read from the same photo. The
    // player uses it only when its bar count for the page is the scanner's, and says so under the music.
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    const FXD = path.join(ROOT, "tools", "tests", "mymusic"), fxml = f => fs.readFileSync(path.join(FXD, f), "utf8");
    const bar = (ch, o) => Object.assign({ n: 1, ch: ch || "", rs: false, re: false, v: 0, sg: false, cd: false, end: "" }, o || {});
    const withMarks = (x, m) => x.replace(/<!--[\s\S]*?-->/g, "").replace("</score-partwise>", "<aam-marks>" + JSON.stringify(m).replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</aam-marks></score-partwise>");
    const read = x => page.evaluate(x => { try { const a = AAM_MINE.addText(x, "AI", { scan: true, inst: "alto", chrom: -9, title: "AI" }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug]; return { slug: a.slug, n: t.sections[0].abc.rh.length, seq: (t.seq || []).join(""), tempo: t.chart_tempo, style: t.style || "band", signs: JSON.stringify(t.signs || null), bars: t.bars.map(bb => bb.map(c => c.sym).join(" ")).join("|"), ai: v.src[a.slug].ai, desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, x);
    const A = await read(fxml("scan-lead-ai.musicxml"));
    expect(!A.err && A.n === 9 && A.seq === "01230124567845" && A.tempo === 132 && A.style === "band" && A.signs === '[{"rs":1},{},{},{"re":1,"v":1},{"sg":1,"v":2},{"end":"fine"},{},{},{"end":"ds-fine"}]' && /^Fm7\|Bb7\|Ebmaj7\|C7\|Fm7\|Bb7\|Ebmaj7\|Cm7\|Fm7 Bb7\|Gm7 C7\|Fm7\|/.test(A.bars),
      "AI reading: a scanned page's chords, repeat, endings, segno, Fine, D.S. and tempo arrive with the scan and the chart plays in order, no typing (" + (A.err || A.seq + " " + A.tempo + " " + A.bars.slice(0, 40)) + ")");
    expect(A.ai && A.ai.ok === 1 && A.ai.bad === 1 && /read from the photo by an AI model: check them/.test(A.desc) && /One bar's chords could not be read/.test(A.desc), "AI reading: the page says the chords and signs came from an AI model and are to be checked, and a chord name it cannot read is left empty and counted (" + JSON.stringify(A.ai) + ")");
    const cutM = { v: 1, lines: [{ piece: false, bars: [bar()] }, { piece: true, bars: [bar("", { n: 3 }), bar("F6")] }] };
    const B = await read(withMarks(fxml("scan-mixed-triplet.musicxml"), cutM));
    expect(!B.err && B.n === 4 && B.ai.cut === 1 && /One bar of another piece on the page was left out/.test(B.desc) && /Ab6$/.test(B.bars), "AI reading: a line of another piece on the page is left out, and a multi-bar rest counts as its bars (" + (B.err || B.n + " " + B.bars) + ")");
    const C = await read(withMarks(fxml("scan-mixed-triplet.musicxml"), { v: 1, lines: [{ piece: true, bars: [bar("C"), bar("F")] }] }));
    expect(!C.err && C.n === 5 && C.style === "click" && C.ai.miss.join() === "1" && /could not be lined up with the bars, so they were left out/.test(C.desc), "AI reading: when its bar count is not the scanner's, nothing is guessed: the melody opens as before and the page says so (" + (C.err || JSON.stringify(C.ai)) + ")");
    const D = await read([fxml("scan-lead-ai.musicxml"), fxml("scan-lead.musicxml")]);
    expect(!D.err && D.n === 18 && D.ai.ok === 1 && /^Fm7\|Bb7/.test(D.bars), "AI reading: a page without marks beside one with them keeps the scanner's own reading (" + (D.err || D.n) + ")");
    const F = await read(withMarks(fxml("scan-mixed-triplet.musicxml"), { v: 1, lines: [{ piece: true, bars: [bar("C", { rs: true }), bar("F"), bar("C"), bar("G7", { end: "tocoda" }), bar("C", { cd: true })] }] }));
    await page.goto(page.url().split("?")[0] + "?tune=" + encodeURIComponent(F.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(600);
    const edge = await page.evaluate(() => { const svg = document.querySelector('#aam-play [data-r="score"] svg'), w = svg.viewBox.baseVal.width; const t = [].find.call(svg.querySelectorAll("text"), e => e.textContent.trim() === "To Coda"); if (!t) return null; const r = t.getBoundingClientRect(), s = svg.getBoundingClientRect(); return { in: r.right <= s.right + 1, left: r.left >= s.left }; });
    expect(edge && edge.in && edge.left, "AI reading: \"To Coda\" under the last note of a line stays on the page (" + JSON.stringify(edge) + ")");
    await page.context().close();
  }
  if (want("scantitle") && /function headOf/.test(fs.readFileSync(FILE_OF, "utf8"))) {      // 31 Dec 2026: a scan nobody named takes the title printed on its first page, and shows the composer under it
    const base = fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "scan-reply.musicxml"), "utf8"), shot = process.env.SHOT;
    const withHead = o => o ? base.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(Object.assign({ v: 1, tempo: null, lines: [{ piece: true, bars: [1, 2, 3, 4].map(() => ({ n: 1, ch: "", rs: false, re: false, v: 0, sg: false, cd: false, end: "" })) }] }, o)).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</aam-marks></score-partwise>") : base;
    const R = r => '#aam-play [data-r="' + r + '"]';
    // o: answers (one a page), name (typed in the form), guided, wide, inst
    const scan = async o => {
      const ctx = await b.newContext(o.wide ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await wire(ctx); let k = 0;
      await ctx.addInitScript(() => { try { localStorage.setItem("aam-tour", "1"); localStorage.setItem("aam-scan-tour", "0"); } catch (e) {} });
      await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(new URL(r.request().url()).pathname === "/" ? { ok: true } : /\/lines$/.test(new URL(r.request().url()).pathname) ? { ok: true, lines: [] } : { ok: true, musicxml: withHead(o.answers[Math.min(k++, o.answers.length - 1)]), bars: 4, notes: 24, seconds: 1 }) }));
      const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); const pic = n => ({ name: "photo" + n + ".jpg", mimeType: "image/jpeg", buffer: fs.readFileSync(path.join(ROOT, "tools", "tests", "mymusic", "page.jpg")) });
      if (o.guided) {
        await page.goto("https://alexattardmusic.com/play/?pass=" + "0123456789abcdef".repeat(4) + "&player=test"); await page.waitForSelector(R("first") + ":not([hidden])", { timeout: 15000 }); await page.click(R("first") + ' [data-inst="' + (o.inst || "alto") + '"]'); await page.waitForTimeout(200);
        await page.setInputFiles(R("first-pick-file"), pic(1)); await page.waitForSelector(R("first-read"), { state: "visible", timeout: 9000 }); await page.click(R("first-read"));
      } else {
        await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(2000); await page.click(R("lib-btn")); await page.waitForTimeout(200); await tapIn(page, "scan-btn"); await page.waitForTimeout(200); await page.fill(R("scan-code"), "TEST-0000"); await page.selectOption(R("scan-inst"), o.inst === undefined ? "alto" : o.inst, { force: true });
        if (o.name) await page.$eval('#aam-play [data-r=\"scan-name\"]', (e, v) => { e.value = v; }, o.name);
        for (let i = 0; i < o.answers.length; i++) { await page.setInputFiles(R("scan-file"), pic(i)); await page.waitForTimeout(400); }
        await page.click(R("scan-read"));
      }
      await page.waitForURL(/[?&]t(une)?=(~|%7E)/, { timeout: 20000 }).catch(() => {}); await page.waitForSelector(R("score") + " svg", { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(900);
      const at = () => page.evaluate(() => { const q = r => document.querySelector('#aam-play [data-r="' + r + '"]'), by = q("by"), s = q("subtitle").getBoundingClientRect(), g = by && by.getBoundingClientRect(), v = AAM_MINE.read(), sl = v.order[v.order.length - 1];
        return { title: q("title").textContent.trim(), by: by ? by.textContent : "", sub: q("subtitle").textContent.trim(), fits: !g || (g.width > 30 && g.right <= innerWidth + 1 && Math.abs((g.top + g.bottom) / 2 - (s.top + s.bottom) / 2) < 6), pen: (() => { const h = q("title").getBoundingClientRect(), r = q("ren-btn").getBoundingClientRect(); return r.width > 30 && r.left >= h.right - 1 && r.top < h.bottom && r.bottom > h.top && r.right <= innerWidth; })(), whole: q("title").scrollWidth <= q("title").clientWidth + 1, rows: Math.round(q("title").getBoundingClientRect().height / parseFloat(getComputedStyle(q("title")).lineHeight)), side: document.documentElement.scrollWidth - innerWidth, slug: sl, kept: v.tunes[sl].title, scan: v.scans[v.tunes[sl].scanId].title }; });
      return { ctx, page, at, s: await at() };
    };
    let x = await scan({ answers: [{ title: "First Suite in E\u266d & March", by: "Gustav Holst" }] });
    expect(x.s.title === "First Suite in E\u266d & March" && x.s.kept === x.s.title && x.s.scan === x.s.title && x.s.by === "Gustav Holst" && x.s.fits && x.s.pen && x.s.side <= 1, "Scan title: no name typed on a phone: the printed title is the name, the composer stands under it, the pencil beside it (" + JSON.stringify(x.s) + ")");
    if (shot) await x.page.screenshot({ path: shot + "-phone.png" });
    const again = await x.page.evaluate(s => { const M = AAM_MINE.srcOf(s); AAM_MINE.saveFix(s, M); const t = AAM_MINE.read().tunes[s]; AAM_MINE.rename(s, "My solo"); const u = AAM_MINE.read().tunes[s]; return [t.title, t.by, u.title, u.by]; }, x.s.slug);
    expect(again.join("|") === "First Suite in E\u266d & March|Gustav Holst|My solo|Gustav Holst", "Scan title: Fix notes keeps both, and a new name keeps the composer (" + again + ")"); await x.ctx.close();
    x = await scan({ answers: [{ title: "First Suite", by: "Gustav Holst" }], name: "Band part", wide: true });
    expect(x.s.title === "Band part" && x.s.by === "Gustav Holst" && x.s.fits, "Scan title: a typed name always wins, on a computer (" + JSON.stringify(x.s) + ")"); if (shot) await x.page.screenshot({ path: shot + "-wide.png" }); await x.ctx.close();
    for (const [o, why] of [[null, "no answer from the AI"], [{ title: null }, "no title"], [{ title: "none", by: "N/A" }, "the word none"], [{ title: "The title is not visible in the photo.", by: "(not shown)" }, "a sentence"], [{ title: "\u2014", by: "?" }, "only a dash"]]) {
      x = await scan({ answers: [o] }); expect(x.s.title === "Scanned page" && !x.s.by && x.s.whole && x.s.rows === 1 && x.s.pen, "Scan title: " + why + ": it stays Scanned page, whole and on one line, with the pencil beside it (" + JSON.stringify(x.s) + ")"); if (shot && o === null) await x.page.screenshot({ path: shot + "-none.png" }); await x.ctx.close();
    }
    x = await scan({ answers: [{ title: "Lantern Street", by: "Music by A. Person" }, { title: "Another Piece", by: "B. Person" }] });
    expect(x.s.title === "Lantern Street" && x.s.by === "A. Person", "Scan title: two pages take the first page's title and composer (" + JSON.stringify(x.s) + ")"); await x.ctx.close();
    x = await scan({ answers: [{ title: "Lantern Street", by: "Lantern Street" }], inst: "" });
    expect(x.s.title === "Lantern Street" && !x.s.by && !/Lantern/.test(x.s.sub), "Scan title: the title is not shown twice (" + x.s.sub + ")"); await x.ctx.close();
    x = await scan({ guided: true, answers: [{ title: "Lantern Street", by: "A. Person" }] }); expect(x.s.title === "Lantern Street" && x.s.by === "A. Person", "Scan title: the guided first scan takes it in place of My piece (" + JSON.stringify(x.s) + ")"); if (shot) await x.page.screenshot({ path: shot + "-guided.png" }); await x.ctx.close();
    x = await scan({ guided: true, answers: [{ title: "untitled" }] }); expect(x.s.title === "My piece", "Scan title: the guided first scan with no title found stays My piece (" + x.s.title + ")"); await x.ctx.close();
    x = await scan({ answers: [{ title: "A Very Long Title for a Concert Piece in Several Movements with a Dedication", by: "A Composer with a Remarkably Long Name of Several Words" }] });
    expect(x.s.title === "A Very Long Title for a Concert Piece in Several Movements" && x.s.side <= 1 && x.s.fits && x.s.pen, "Scan title: a long title ends at a whole word and a long name stays on the screen (" + JSON.stringify(x.s) + ")"); if (shot) await x.page.screenshot({ path: shot + "-long.png" });
    await x.page.setViewportSize({ width: 844, height: 390 }); await x.page.waitForTimeout(900); const lie = await x.at(); expect(lie.side <= 1, "Scan title: on a phone on its side, where the title gives way to the music, nothing runs off the screen (" + JSON.stringify(lie) + ")"); if (shot) await x.page.screenshot({ path: shot + "-side.png" });
    const real = await x.page.evaluate(() => ["Not While I'm Around", "No Name Blues", "Etude #3", "1812", "(You're) My Everything", "\u201cBlue Bossa\u201d"].map(t => AAM_MINE.headOf("<aam-marks>" + JSON.stringify({ title: t }) + "</aam-marks>").title).join("|"));
    expect(real === "Not While I'm Around|No Name Blues|Etude #3|1812|(You're) My Everything|Blue Bossa", "Scan title: real titles that look like a no are kept (" + real + ")"); await x.ctx.close();
  }
  if (want("fix") && /function writeBars/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Fix notes (7 Dec 2026, test copy): a scan's notes put right by hand. One bar is shown large; a tapped note is named; the picture buttons are the
    // next longer and shorter note value; a second tap straight after the first selects everything between; Done writes the tune again.
    const FXD = path.join(ROOT, "tools", "tests", "mymusic"), fxml = f => fs.readFileSync(path.join(FXD, f), "utf8");
    const lib = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    expect(await lib.evaluate(() => document.querySelector('[data-r="fix-btn"]').hidden && document.querySelector('[data-r="fxp"]').hidden), "Fix notes: a tune from a booklet has no Fix notes button");
    const slug = await lib.evaluate(x => AAM_MINE.addText(x, "Fixme", { scan: true, inst: "flute", chrom: 0, title: "Fixme" }).slug, fxml("scan-fix.musicxml"));
    const base = lib.url().split("?")[0], page = lib;
    await page.goto(base + "?tune=" + encodeURIComponent(slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(900);
    const st = () => page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]'), rs = [].slice.call(document.querySelectorAll('[data-r="score"] rect.hl')), pick = c => rs.map((r, i) => r.classList.contains(c) ? i + 1 : 0).filter(Boolean).join();
      return { open: !q("fxp").hidden, bar: q("fx-bar").textContent, beats: q("fx-beats").textContent, name: q("fx-name").textContent, longer: q("fx-longer").hidden ? "" : q("fx-longer").getAttribute("aria-label"), shorter: q("fx-shorter").hidden ? "" : q("fx-shorter").getAttribute("aria-label"),
        toks: document.querySelectorAll('[data-r="fx-stage"] .fx-hit').length, on: document.querySelectorAll('[data-r="fx-stage"] .fx-on').length, bad: pick("fx-bad"), fixed: pick("fx-fixed"), cur: pick("fx-cur"), pbar: getComputedStyle(q("pbar")).display }; });
    const tok = async i => { const bx = await page.locator('[data-r="fx-stage"] .fx-hit').nth(i).boundingBox(); await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.waitForTimeout(140); };
    const press = async r => { if (/^(fix|ch)-btn$/.test(r)) await page.evaluate(r => document.querySelector('[data-r="' + r + '"]').click(), r); else await page.tap('[data-r="' + r + '"]'); await page.waitForTimeout(160); };
    const stored = () => page.evaluate(s => { const v = JSON.parse(localStorage.getItem("aam-mymusic")), tu = v.tunes[s]; return tu ? { abc: tu.sections[0].abc.rh, desc: tu.sections[0].desc, src: !!(v.src && v.src[s]), fx: v.src && v.src[s] ? v.src[s].bars.map(b => b.fx ? 1 : 0).join("") : "" } : null; }, slug);
    const before = await stored();
    expect(await page.evaluate(() => !document.querySelector('[data-r="fix-btn"]').hidden) && before.src && /Bar 2 was hard to read/.test(before.desc), "Fix notes: a scanned tune has the button, and its reading is kept with it (" + before.desc.slice(-60) + ")");
    await press("fix-btn"); await page.waitForTimeout(300); const s1 = await st();
    expect(s1.open && s1.pbar === "none" && /^Bar 2 of 4/.test(s1.bar) && s1.beats === "4\u00bd of 6 eighth notes: too few" && s1.toks === 12 && s1.bad === "2" && s1.cur === "2" && s1.name === "Tap a note",
      "Fix notes: the panel takes the play bar's place and opens on the first bar that does not add up, drawn as it was read, with its beats counted (" + JSON.stringify(s1) + ")");
    await tok(0); const s2 = await st(); await tok(5); const s3 = await st();
    expect(s2.name === "Thirty-second note, C" && s2.longer === "Change to sixteenth note" && s2.shorter === "" && s2.on >= 1 && s3.name === "6 thirty-second notes" && s3.longer === "Change to sixteenth notes",
      "Fix notes: a tapped note is named; a second tap straight after selects everything between; the picture button is the next note value (" + s2.name + " / " + s3.name + " / " + s3.longer + ")");
    await press("fx-longer"); const s4 = await st();
    expect(s4.name === "6 sixteenth notes" && s4.beats === "6 of 6 eighth notes" && s4.bad === "" && s4.fixed === "2" && s4.longer === "Change to eighth notes" && s4.shorter === "Change to thirty-second notes",
      "Fix notes: one press turns the whole run into sixteenth notes, the bar adds up, and the page marks it fixed (" + JSON.stringify(s4).slice(0, 200) + ")");
    await press("fx-undo"); const s5 = await st(); await press("fx-longer"); const s5b = await st();
    expect(s5.beats === "4\u00bd of 6 eighth notes: too few" && s5.name === "6 thirty-second notes" && s5.bad === "2" && s5b.beats === "6 of 6 eighth notes", "Fix notes: Undo takes the change back and keeps the selection (" + s5.beats + ")");
    await press("fx-next"); await tok(0); const p0 = await st(); await press("fx-sharp"); const p1 = await st(); await press("fx-lineup"); const p2 = await st(); await press("fx-flat"); const p3 = await st();
    await press("fx-nat"); const p4 = await st(); await press("fx-linedown"); const p5 = await st();
    expect(/^Bar 3 of 4/.test(p0.bar) && p0.name === "Eighth note, G" && p1.name === "Eighth note, G\u266f" && p2.name === "Eighth note, A" && p3.name === "Eighth note, A\u266d" && p4.name === "Eighth note, A" && p5.name === "Eighth note, G",
      "Fix notes: sharp, flat and natural keep the letter and take the sign; the small arrows move a note a line or space, with the key's sign (" + [p0.name, p1.name, p2.name, p3.name, p4.name, p5.name].join(" > ") + ")");
    await tok(3); const d0 = await st(); await press("fx-dot"); const d1 = await st(); await press("fx-dot"); const d2 = await st();
    expect(d0.name === "Quarter note, A" && d1.name === "Dotted quarter note, A" && d1.beats === "7 of 6 eighth notes: too many" && d2.name === "Quarter note, A" && d2.beats === "6 of 6 eighth notes", "Fix notes: Dot adds and takes off a dot, and the beat count follows (" + d1.name + ", " + d1.beats + ")");
    await tok(0); await tok(2); const t0 = await st(); await press("fx-trip"); const t1 = await st(); await tok(1); const t1b = await st(); await press("fx-sharp"); const t1c = await st(); await press("fx-nat"); await press("fx-trip"); const t2 = await st();
    // one note inside a triplet can be tapped and changed on its own; the triplet stays (Alex, 15 Dec 2026)
    expect(/^Eighth note in a triplet, [A-G]$/.test(t1b.name) && /^Eighth note in a triplet, [A-G]\u266f$/.test(t1c.name) && t1c.beats === "5 of 6 eighth notes: too few",
      "Fix notes: a tap on a note inside a triplet selects that one note, and a sharp changes it alone while the triplet stays (" + t1b.name + " > " + t1c.name + ")");
    expect(t0.name === "3 eighth notes" && t1.name === "Triplet of eighth notes" && t1.beats === "5 of 6 eighth notes: too few" && t2.beats === "6 of 6 eighth notes" && !/Triplet/.test(t2.name),
      "Fix notes: 3 makes three equal notes a triplet and undoes one; a note of a triplet selects the whole triplet (" + [t0.name, t1.name, t1.beats, t2.name].join(" > ") + ")");
    await tok(4); await press("fx-rest"); const r1 = await st(); await press("fx-rest"); const r2 = await st();
    expect(r1.name === "Eighth rest" && /^Eighth note, /.test(r2.name), "Fix notes: Rest turns a note into a rest and back (" + r1.name + " > " + r2.name + ")");
    await press("fx-add"); const a1 = await st(); await press("fx-del"); const a2 = await st();
    expect(a1.toks === 6 && a1.beats === "7 of 6 eighth notes: too many" && a2.toks === 5 && a2.beats === "6 of 6 eighth notes", "Fix notes: + adds a note like the selected one and the bin deletes it (" + a1.toks + " then " + a2.toks + " signs)");
    await press("fx-hear"); await page.waitForTimeout(250);
    const b1 = await page.locator('[data-r="score"] rect.hl').nth(0).boundingBox(); await page.touchscreen.tap(b1.x + b1.width * 0.6, b1.y + b1.height * 0.8); await page.waitForTimeout(250); const g1 = await st();
    expect(/^Bar 1 of 4/.test(g1.bar) && g1.cur === "1", "Fix notes: tapping a bar on the page opens that bar in the panel (" + g1.bar + ")");
    await press("fx-cancel"); const c1 = await st(), afterCancel = await stored();
    expect(!c1.open && c1.pbar !== "none" && c1.bad === "" && c1.fixed === "" && JSON.stringify(afterCancel.abc) === JSON.stringify(before.abc), "Fix notes: Cancel closes the panel and keeps nothing");
    await press("fix-btn"); await page.waitForTimeout(300); await tok(0); await tok(5); await press("fx-longer");
    await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.tap('[data-r="fx-done"]')]); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(900);
    const saved = await stored(), shown = await page.evaluate(() => ({ notes: document.querySelectorAll('[data-r="score"] .abcjs-note.abcjs-v0').length, learn: !document.querySelector('[data-r="learn-btn"]').hidden, panel: document.querySelector('[data-r="fxp"]').hidden }));
    expect(saved.abc[1] === "c/d/e/f/g/a/ =b/c'/b/a/g/f/" && !/hard to read/.test(saved.desc) && /One bar was put right by hand/.test(saved.desc) && saved.fx === "0100" && shown.panel && shown.learn && shown.notes === 24,
      "Fix notes: Done writes the tune again from the fixed reading and opens it afresh: the bar is right, nothing is flagged, and Learn is offered (" + saved.abc[1] + "; " + saved.desc.slice(-70) + ")");
    const grown = await page.evaluate(a => { const r = AAM_MINE.addPages(a.slug, [a.x]), v = JSON.parse(localStorage.getItem("aam-mymusic")), tu = v.tunes[r.slug]; return { bars: tu.bars.length, bar2: tu.sections[0].abc.rh[1], fx: v.src[r.slug].bars.slice(0, 4).map(b => b.fx ? 1 : 0).join(""), gone: !v.tunes[a.slug] && !v.src[a.slug] }; }, { slug, x: fxml("scan-fix.musicxml") });
    expect(grown.bars === 8 && grown.bar2 === "c/d/e/f/g/a/ =b/c'/b/a/g/f/" && grown.fx === "0100" && grown.gone, "Fix notes: a page added later keeps the bars that were fixed by hand (" + JSON.stringify(grown) + ")");
    await page.context().close();
  }
  if (want("pianofix") && /var PF = \(function/.test(fs.readFileSync(FILE_OF, "utf8")) && /var PLAYER_VERSION = "test copy"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Piano scans in Fix notes and Chords & repeats (19 Dec 2026; Alex: "i dont see any of the note fixer or lead sheet notation anywhere ... make
    // sure piano scans work properly"). One hand of one bar at a time; a chord's notes are picked one by one; Done writes both staves again.
    const FXD = path.join(ROOT, "tools", "tests", "mymusic"), fxml = f => fs.readFileSync(path.join(FXD, f), "utf8");
    const page = await open({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, "flute-beginner-ode-to-joy");
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    const slug = await page.evaluate(x => AAM_MINE.addText(x, "Piano fix", { scan: true, inst: "piano", chrom: 0, title: "Piano fix" }).slug, fxml("scan-piano.musicxml"));
    const base = page.url().split("?")[0];
    const openTune = async () => { await page.goto(base + "?tune=" + encodeURIComponent(slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200); };
    await openTune();
    const st = () => page.evaluate(() => { const q = r => document.querySelector('[data-r="' + r + '"]');
      return { open: !q("fxp").hidden, hands: !q("fx-hands").hidden, rh: q("fx-rh").getAttribute("aria-pressed"), bar: q("fx-bar").textContent, beats: q("fx-beats").textContent, name: q("fx-name").textContent,
        toks: document.querySelectorAll('[data-r="fx-stage"] .fx-hit').length, bad: [].slice.call(document.querySelectorAll('[data-r="score"] rect.hl')).filter(r => r.classList.contains("fx-bad")).length,
        cnext: q("fx-cnext").disabled, cadd: q("fx-cadd").disabled, cdel: q("fx-cdel").disabled, clef: !!document.querySelector('[data-r="fx-stage"] [data-name="clefs.F"]') }; });
    const tok = async i => { const bx = await page.locator('[data-r="fx-stage"] .fx-hit').nth(i).boundingBox(); await page.touchscreen.tap(bx.x + bx.width / 2, bx.y + bx.height / 2); await page.waitForTimeout(140); };
    const press = async r => { if (/^(fix|ch)-btn$/.test(r)) await page.evaluate(r => document.querySelector('[data-r="' + r + '"]').click(), r); else await page.tap('[data-r="' + r + '"]'); await page.waitForTimeout(160); };
    const stored = () => page.evaluate(s => { const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[s]; return { rh: t.sections[0].rh.slice(0, 3), lh: t.sections[0].lh.slice(0, 4), abcR: t.sections[0].abc.rh[0], abcL: t.sections[0].abc.lh[0], desc: t.sections[0].desc, bars: t.bars.map(b => b.map(c => c.sym).join(" ")).slice(0, 3), hide: t.hide, style: t.style, fx: v.src[s].bars.map(b => b.fx ? 1 : 0).join("").slice(0, 4), its: v.src[s].bars.every(b => !b.it || !b.it.length) }; }, slug);
    const b0 = await stored(), btns = await page.evaluate(() => ({ fix: !document.querySelector('[data-r="fix-btn"]').hidden, ch: !document.querySelector('[data-r="ch-btn"]').hidden }));
    expect(btns.fix && btns.ch, "Piano scan: Fix notes and Chords & repeats are offered on a scanned piano piece (" + JSON.stringify(btns) + ")");
    await press("fix-btn"); await page.waitForTimeout(300); const s1 = await st();
    expect(s1.open && s1.hands && s1.rh === "true" && /^Bar 1 of 16/.test(s1.bar) && s1.toks === 5 && s1.beats === "3 of 3 beats" && s1.bad === 0 && s1.name === "Tap a note",
      "Piano Fix notes: opens on bar 1, right hand, with the Right hand / Left hand switch, every bar adding up (" + JSON.stringify(s1) + ")");
    await tok(0); const s2 = await st(); await press("fx-lineup"); const s3 = await st();
    expect(s2.name === "Quarter note, D" && s3.name === "Quarter note, E" && s2.cnext && !s2.cadd, "Piano Fix notes: a right-hand note is named and moves up a line (" + s2.name + " > " + s3.name + ")");
    await press("fx-lh"); const l1 = await st(); await tok(0); const l2 = await st();
    expect(l1.rh === "false" && l1.toks === 2 && l1.clef && /^Half chord: \[G\] B D$/.test(l2.name) && !l2.cnext && !l2.cdel,
      "Piano Fix notes: the left hand is drawn in its clef; a chord is named with the note the pitch buttons move (" + JSON.stringify({ bar: l1.bar, toks: l1.toks, name: l2.name }) + ")");
    await press("fx-cnext"); const l3 = await st(); await press("fx-flat"); const l4 = await st(); await press("fx-cadd"); const l5 = await st(); await press("fx-cdel"); const l6 = await st();
    expect(/G \[B\] D$/.test(l3.name) && /G \[B\u266d\] D$/.test(l4.name) && /G B\u266d D \[F\u266f\]$/.test(l5.name) && /G B\u266d \[D\]$/.test(l6.name),
      "Piano Fix notes: Chord note picks the next note, a flat moves that note alone, + Note adds a third above in the key, \u2212 Note takes the picked one out (" + [l3.name, l4.name, l5.name, l6.name].join(" > ") + ")");
    await press("fx-undo"); const l7 = await st();
    expect(/G B\u266d D \[F\u266f\]$/.test(l7.name) || /G B\u266d D F\u266f/.test(l7.name) || /Tap a note/.test(l7.name), "Piano Fix notes: Undo takes the last change back (" + l7.name + ")");
    await press("fx-undo");
    await press("fx-rh"); const r1 = await st();
    expect(r1.rh === "true" && r1.toks === 5, "Piano Fix notes: back to the right hand, its change is still there (" + r1.bar + ")");
    await Promise.all([page.waitForNavigation({ timeout: 30000 }).catch(() => {}), page.tap('[data-r="fx-done"]')]); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200);
    const b1 = await stored();
    expect(b1.rh[0][1] === 76 && b0.rh[0][1] === 74 && b1.lh.some(e => e[0] === 0 && e[1] === 58) && !b1.lh.some(e => e[0] === 0 && e[1] === 59) && b1.lh.some(e => e[0] === 0 && e[1] === 55) && b1.fx === "1000" && b1.its,
      "Piano Fix notes: Done writes both staves again: bar 1's right hand starts on E, its left-hand chord is G B\u266d D, the bar is marked fixed (" + JSON.stringify({ rh: b1.rh[0], lh: b1.lh, abcR: b1.abcR, abcL: b1.abcL, fx: b1.fx }) + ")");
    const rep = await page.evaluate(s => AAM_MINE.report(AAM_MINE.srcOf(s), "t", "t"), slug);
    expect(/\n1 \| read: RH D5\/q [^|]*\|\| LH G3\+B3\+D4\/h A3\/q \| now: RH E5\/q [^|]*\|\| LH G3\+Bb3\+D4\/h A3\/q \| fixed/.test(rep), "Piano Fix notes: the scan report shows each hand as read and as fixed (" + (rep.split("\n")[3] || "").slice(0, 160) + ")");
    // Chords & repeats on the same piece
    await page.evaluate(() => document.querySelector('[data-r="ch-btn"]').click()); await page.waitForTimeout(300);
    await page.fill('[data-r="ch-text"]', "G"); await page.press('[data-r="ch-text"]', "Enter"); await page.waitForTimeout(80);
    await page.fill('[data-r="ch-text"]', "D7"); await page.press('[data-r="ch-text"]', "Enter"); await page.waitForTimeout(80);
    await Promise.all([page.waitForNavigation({ timeout: 15000 }).catch(() => {}), page.tap('[data-r="ch-done"]')]); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500);
    const b2 = await stored(), seen = await page.evaluate(() => ({ names: [].map.call(document.querySelectorAll('[data-r="score"] .ch-t'), e => e.textContent).slice(0, 3).join(" "), v1: document.querySelectorAll('[data-r="score"] .abcjs-note.abcjs-v1').length, over: document.documentElement.scrollWidth > innerWidth + 1, err: document.querySelector('[data-r="err"]').textContent.trim() }));
    expect(b2.bars.join(" | ") === "G | D7 | D7" && b2.style === "solo" && b2.rh[0][1] === 76 && /^G D7/.test(seen.names) && seen.v1 > 10 && !seen.over && !seen.err,
      "Piano Chords & repeats: typed chords are kept over the right hand, both staves still drawn, the hand fix kept (" + JSON.stringify({ bars: b2.bars, names: seen.names, v1: seen.v1, style: b2.style }) + ")");
    // the AI's marks on a piano page (a grand staff is one line for it): chords and repeat signs go on the bars, and a repeat is followed
    const mkBar = (ch, o) => Object.assign({ n: 1, ch: ch, rs: false, re: false, v: 0, sg: false, cd: false, end: "", dbl: false, sec: "" }, o || {});
    const marks = { v: 1, title: "Minuet", tempo: null, lines: [{ piece: true, bars: [mkBar("G", { rs: true }), mkBar("D7"), mkBar("C"), mkBar("G"), mkBar("C"), mkBar("G"), mkBar("D7"), mkBar("G", { re: true })] },
      { piece: true, bars: [mkBar("C"), mkBar("D7"), mkBar("G"), mkBar("C"), mkBar("G"), mkBar("D7"), mkBar("C"), mkBar("G")] }] };
    const AI = await page.evaluate(a => { try { const x = a.x.replace("</score-partwise>", "<aam-marks>" + JSON.stringify(a.m).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + "</aam-marks></score-partwise>");
      const r = AAM_MINE.addText(x, "Piano AI", { scan: true, inst: "piano", chrom: 0, title: "Piano AI" }), t = JSON.parse(localStorage.getItem("aam-mymusic")).tunes[r.slug];
      return { n: t.bars.length, seq: (t.seq || []).length, first: t.bars.slice(0, 3).map(b => b.map(c => c.sym).join(" ")).join(" | "), style: t.style, desc: t.sections[0].desc }; } catch (e) { return { err: e.message }; } }, { x: fxml("scan-piano.musicxml"), m: marks });
    expect(!AI.err && AI.first === "G | D7 | C" && AI.seq === 24 && AI.style === "solo" && /Repeats are followed/.test(AI.desc) && /AI model/.test(AI.desc),
      "Piano scan with the AI's marks: its chords are over the bars and its repeat is played (" + JSON.stringify(AI).slice(0, 220) + ")");
    expect(!errs.length, "Piano Fix notes and Chords: no page errors (" + errs.slice(0, 2).join(" | ") + ")");
    await page.context().close();
  }
  if (want("eighths")) {                                    // even or swung eighth notes: the piece sets how it starts, a switch changes it, the choice is kept
    const chip = page => page.evaluate(() => { const c = document.querySelector('[data-r="eighths"]'); const s = document.querySelector('[data-r="sh-eighths"]'); return !c || c.hidden || !s || s.offsetParent === null ? "hidden" : c.textContent.trim() + "|" + (s.querySelector('[aria-pressed="true"]').dataset.v === "swing"); });
    const showChips = async page => { if (await page.evaluate(() => { const c = document.querySelector('[data-r="eighths"]'); return c && !c.hidden && !document.querySelector('[data-r="sheet"]').classList.contains("open"); })) { await page.click('[data-r="p-gear"]'); await page.waitForTimeout(300); } };
    let page = await open({ viewport: { width: 1280, height: 800 } }, "audition-1-alto-2-d-minor-and-f-major-in-a-slow-three"); await showChips(page);
    expect(await chip(page) === "Eighth notes: even|false", "eighth notes: a written piece with no band starts even, and says so (" + await chip(page) + ")");
    await page.click('[data-r="sh-eighths"] [aria-pressed="false"]'); await page.waitForTimeout(150);
    expect(await chip(page) === "Eighth notes: swing|true" && await page.evaluate(() => JSON.parse(localStorage.getItem("aam-eighths"))["audition-1-alto-2-d-minor-and-f-major-in-a-slow-three"] === "swing"), "eighth notes: one tap switches to swing and the choice is kept for that tune");
    await page.reload(); await page.waitForTimeout(1700); await showChips(page);
    expect(await chip(page) === "Eighth notes: swing|true", "eighth notes: the choice is still there after the page is loaded again");
    await page.context().close();
    page = await open({ viewport: { width: 1280, height: 800 } }, "audition-1-alto-6-6-8-tonguing-three-ways");
    expect(await chip(page) === "hidden", "eighth notes: in 6/8 there is no switch (nothing swings there)");
    expect((await page.textContent('[data-r="p-bpm"]')).trim() === "84" && /♩\. = 84/.test(await page.textContent('[data-r="bpm"]')), "6/8: the tempo on the screen is the dotted quarter's, as the page prints it (84, not 126)");
    await page.evaluate(() => document.querySelector('[data-r="p-faster"]').dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 })));
    expect((await page.textContent('[data-r="p-bpm"]')).trim() === "89", "6/8: one step faster is five dotted quarters a minute");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(700);
    const circles = await page.evaluate(() => { const c = document.querySelector('[data-r="cnt"]'); return c.hidden ? -1 : [].filter.call(c.querySelectorAll("i"), x => x.style.display !== "none").length; });
    expect(circles === 2, "6/8: the count-in on the screen counts two, like the click (" + circles + " circles)");
    await page.click('[data-r="p-play"]'); await page.waitForTimeout(200);
    await page.context().close();
    // one choice for a whole Welcome Booklet (24 Dec 2026)
    page = await open({ viewport: { width: 1280, height: 800 } }, "sax-welcome-alto-major-chr"); await showChips(page); const w1 = await chip(page); await page.click('[data-r="sh-eighths"] [aria-pressed="false"]'); await page.goto(page.url().replace("sax-welcome-alto-major-chr", "sax-welcome-alto-thirds-major-chr")); await page.waitForTimeout(1700); await showChips(page);
    expect(w1 === "Eighth notes: swing|true" && await chip(page) === "Eighth notes: even|false", "eighth notes: even on one page of the Welcome Booklet is even on the next (" + w1 + ", " + await chip(page) + ")"); await page.context().close();
    page = await open({ viewport: { width: 1280, height: 800 } }, "sax-welcome-alto-lick-1"); await showChips(page);
    expect(/^(Eighth notes: swing\|true|hidden)$/.test(await chip(page)), "eighth notes: a line from a jazz booklet starts swung, or has its band's style (" + await chip(page) + ")");
    await page.context().close();
    page = await open({ viewport: { width: 1280, height: 800 } }, "audition-1-alto-1-long-tones-soft-starts");
    expect(await chip(page) === "hidden", "eighth notes: a line with no off-beat eighth note has no switch");
    await page.context().close();
  }
  if (want("bar")) {                                        // a piano page shows the piano
    const page = await open({ viewport: { width: 390, height: 844 } }, "winter-wonderland-piano");
    const who = await page.evaluate(() => { const e = document.querySelector('[data-r="subtitle"]'); return e.getAttribute("data-inst") + "|" + e.querySelector('[data-r="inst-name"]').textContent.trim(); });
    expect(who === "piano|Piano", "under the title of a piano tune: the piano icon and \"Piano\"");
    await page.context().close();
  }
  if (want("assign") && /data-r="assign-btn"/.test(fs.readFileSync(FILE_OF, "utf8"))) {   // assignment links (3 Dec): the teacher makes a link from the tempo and loop on screen; it opens that line set up the same way
    const src = fs.readFileSync(FILE_OF, "utf8"), TEST = /var PLAYER_VERSION = "test copy"/.test(src), LIVE = /var ASSIGN_LIVE = true/.test(src);
    const BLUES = "f-blues-piano", HCB3 = "sax-beginner-alto-hot-cross-buns";
    const bar = page => page.evaluate(() => { const b = document.querySelector('[data-r="asg-bar"]'); return b.hidden ? "" : document.querySelector('[data-r="asg-msg"]').textContent; });
    const set = page => page.evaluate(() => ({ bpm: document.querySelector('[data-r="p-bpm"]').textContent, range: document.querySelector('[data-r="range-label"]').textContent, inr: document.querySelectorAll('[data-r="form"] .in-range').length }));
    if (TEST || LIVE) {
      const page = await open({ viewport: { width: 1200, height: 900 } }, BLUES);
      expect((await bar(page)) === "", "assignment: a plain link shows no assignment");
      await page.evaluate(() => { const t = document.querySelector('[data-r="tempo"]'); t.value = 84; t.oninput(); });
      for (const v of await page.$$('[data-r="views"] button')) { if (await page.evaluate(() => { const f = document.querySelector('[data-r="form"]'); return !f.hidden && f.getBoundingClientRect().height > 40; })) break; await v.evaluate(e => e.click()); await page.waitForTimeout(400); }
      const c5 = await (await page.$('[data-r="form"] [data-i="4"]')).boundingBox(), c8 = await (await page.$('[data-r="form"] [data-i="7"]')).boundingBox();   // a loop the way a mouse makes one: drag from bar 5 to bar 8
      await page.mouse.move(c5.x + c5.width / 2, c5.y + c5.height / 2); await page.mouse.down(); await page.mouse.move(c5.x + c5.width, c5.y + c5.height / 2, { steps: 3 }); await page.mouse.move(c8.x + c8.width / 2, c8.y + c8.height / 2, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(600);
      await page.click('[data-r="p-gear"]'); await page.waitForTimeout(300);
      expect(await page.evaluate(() => !document.querySelector('[data-r="assign-btn"]').hidden), "assignment: the teacher's device has \"Make an assignment link\" in Practice settings");
      await page.click('[data-r="assign-btn"]'); await page.waitForTimeout(200);
      const link = await page.evaluate(() => document.querySelector('[data-r="a-link"]').value);
      expect(/\?t=f-blues-piano&how=play&bpm=84&bars=5-8/.test(link) && !/[?&]c(ode)?=/.test(link) && link.indexOf(CODE) < 0 && /&player=test$/.test(link) === TEST, "assignment: the link holds the line, the tempo and the looped bars, and no code (" + link.replace(CODE, "<code>") + ")");
      const hows = await page.evaluate(() => [].map.call(document.querySelector('[data-r="a-how"]').children, b => b.dataset.how + (b.hidden ? "-" : "+")).join(" "));
      expect(/play\+/.test(hows) && /through-/.test(hows), "assignment: a piano page does not offer Play it through (" + hows + ")");
      await page.context().close();
      // the student's side: the same link on another device (the check has only the teacher's code, so the device is unlocked with it)
      const open2 = async (q, slug) => { const ctx = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctx); const p = await ctx.newPage(); p.on("pageerror", e => expect(false, "script error: " + e.message)); await p.goto(URL_OF(slug) + q); await p.waitForTimeout(1900); return p; };
      const st = await open2("&how=play&bpm=84&bars=5-8", BLUES), got = await set(st), msg = await bar(st);
      expect(got.bpm === "84" && /5.8/.test(got.range) && got.inr === 4, "assignment: the link opens at the teacher's tempo with bars 5 to 8 looped (" + JSON.stringify(got) + ")");
      expect(/^From your teacher: Play along, bars 5 to 8, at . = 84\.$/.test(msg), "assignment: the student is told what was set (" + msg + ")");
      expect(await st.evaluate(() => !/[?&]c(ode)?=/.test(location.search)), "assignment: the code does not stay in the address");
      await st.click('[data-r="asg-go"]'); await st.waitForTimeout(2500);
      expect((await bar(st)) === "" && await st.evaluate(() => document.querySelector('[data-r="p-play"]').getAttribute("aria-label") === "Stop"), "assignment: Start plays along and the note goes away");
      await st.context().close();
      const ln = await open2("&how=learn&bpm=60&bars=2-3", HCB3), g2 = await set(ln), m2 = await bar(ln);
      expect(g2.bpm === "60" && /^From your teacher: Learn the notes, at . = 60\.$/.test(m2), "assignment: a Learn link says Learn the notes and leaves the bars alone (" + m2 + " " + JSON.stringify(g2) + ")");
      await ln.context().close();
      const bad = await open2("&how=dance&bpm=999&bars=3-99", BLUES), g3 = await set(bad), m3 = await bar(bad);
      expect(g3.bpm !== "999" && g3.inr === 0 && /^From your teacher: Play along\.$/.test(m3), "assignment: a link with a tempo and bars that do not exist changes nothing (" + m3 + " " + JSON.stringify(g3) + ")");
      await bad.context().close();
      const pn = await open2("&how=through&bpm=90", BLUES), m4 = await bar(pn);
      expect(/^From your teacher: Play along, at . = 90\.$/.test(m4), "assignment: a way of practicing this line does not have falls back to Play along (" + m4 + ")");
      await pn.context().close();
    }
    if (TEST && !LIVE) {                                      // a released copy neither reads nor makes them until Alex has tried them
      const ctxR = await b.newContext({ ...devices["iPhone 13"] }); await wire(ctxR);
      await ctxR.route(/release\/player\.html/, r => r.fulfill({ body: src.replace('var PLAYER_VERSION = "test copy"', 'var PLAYER_VERSION = "9.9"'), contentType: "text/plain; charset=utf-8", headers: { "access-control-allow-origin": "*" } }));
      const pr = await ctxR.newPage(); await pr.goto(URL_OF(BLUES) + "&how=play&bpm=84&bars=5-8"); await pr.waitForTimeout(1900);
      const gr = await set(pr);
      expect((await bar(pr)) === "" && gr.bpm !== "84" && gr.inr === 0 && await pr.evaluate(() => document.querySelector('[data-r="assign-btn"]').hidden), "assignment: a released copy ignores an assignment link and has no button to make one (" + JSON.stringify(gr) + ")");
      await ctxR.close();
    }
  }
  if (want("playthrough") && /data-r="pt-btn"/.test(fs.readFileSync(FILE_OF, "utf8"))) {   // Play it through (29 Nov): the whole line in time, every note marked, the take recorded
    const HCB2 = "sax-beginner-alto-hot-cross-buns", T2 = tune(HCB2), ev = T2.sections[0].rh, beat = 60 / T2.chart_tempo;
    const take = (change) => {                            // the student's sounding notes, lined up with the two bars of count-in
      const parts = [sil(8 * beat + 0.15)]; let t = 0;
      ev.forEach((e, i) => { const c = (change && change[i]) || {}; const st = e[0] * beat + (c.late || 0); if (st > t) parts.push(sil(st - t)); const len = e[2] * beat - 0.09 - (c.late || 0); parts.push(tone(c.midi || e[1], len)); t = st + len; });
      parts.push(sil(5)); return parts;
    };
    const run = async (name, change, fn) => withMic(wav(name, take(change)), process.env.PT_PHONE ? { ...devices["iPhone 13"] } : {}, async page => {
      await calibrated(page); await page.goto(URL_OF(HCB2)); await page.waitForTimeout(1800);
      const hear0 = await page.evaluate(() => document.querySelector('[data-r="hear"]').getAttribute("aria-pressed"));
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(2500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);   // the sounds are loaded first, so the take starts on time
      expect(await page.isVisible('[data-r="m-check"]'), "Play it through: the button is on a one-line exercise");
      await bandTap(page);
      let done = false, t0 = Date.now(); while (!done && Date.now() - t0 < 40000) { await page.waitForTimeout(400); done = /^Score \d+%/.test(await txt(page, "pt-msg")); }
      const r = await page.evaluate(() => ({ msg: document.querySelector('[data-r="pt-msg"]').textContent, g: document.querySelectorAll(".score .pt-good").length, a: document.querySelectorAll(".score .pt-time").length,
        r: document.querySelectorAll(".score .pt-bad, .score .pt-miss").length, hear: document.querySelector('[data-r="hear"]').getAttribute("aria-pressed"), take: !document.querySelector('[data-r="pt-hear"]').hidden }));
      if (process.env.PT_SHOT) await page.screenshot({ path: path.join(process.env.PT_SHOT, name + (process.env.PT_PHONE ? "-phone" : "") + ".png") });
      expect(done && r.hear === hear0, "Play it through (" + name + "): it marks the take, and the melody switch is put back as it was (" + r.msg.slice(0, 60) + ")");
      await fn(page, r);
    });
    await run("pt-clean", null, async (page, r) => {
      const sc = +(/Score (\d+)%/.exec(r.msg) || [0, 0])[1];
      expect(sc >= 85 && r.r === 0 && r.g >= 11, "Play it through: a clean take scores 85% or more with no red notes (" + sc + "%, " + r.g + " green, " + r.a + " amber, " + r.r + " red)");
      let t1 = Date.now(); while (!(await page.isVisible('[data-r="pt-save"]')) && Date.now() - t1 < 4000) await page.waitForTimeout(200);
      expect(await page.isVisible('[data-r="pt-hear"]') && await page.isVisible('[data-r="pt-save"]'), "Play it through: Hear your take and Save take appear once the recording is ready");
      const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 6000 }).catch(() => null), page.click('[data-r="pt-save"]')]);
      const nm = dl ? dl.suggestedFilename() : "";
      expect(/^5 - Hot Cross Buns - take \d+% \d{4}-\d\d-\d\d\.(webm|m4a|ogg)$/.test(nm) && (dl ? fs.statSync(await dl.path()).size > 3000 : false), "Play it through: Save take downloads the recording, named with the tune, score and date (" + nm + ")");
      const best = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-pt") || "{}"));
      expect(Object.keys(best).some(k => /^sax-beginner-alto-hot-cross-buns\|/.test(k)), "Play it through: the best score is kept on this device");
    });
    await run("pt-wrong", { 3: { midi: 65 }, 4: { midi: 67 } }, async (page, r) => {
      expect(r.r === 2, "Play it through: two wrong notes are marked red, and only those (" + r.r + " red)");
      await page.evaluate(() => (e => { const r = (e.querySelector(".abcjs-notehead") || e).getBoundingClientRect(); e.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); })(document.querySelector(".score .pt-bad"))); await page.waitForTimeout(200);
      expect(/you played/.test(await txt(page, "pt-msg")), "Play it through: tapping a red note says which note was played (" + (await txt(page, "pt-msg")) + ")");
    });
    await run("pt-late", { 7: { late: 0.38 } }, async (page, r) => {
      expect(r.a >= 1 && r.r === 0, "Play it through: a note played 0.38 s late is marked amber (" + r.a + " amber, " + r.r + " red)");
      await page.evaluate(() => (e => { const r = (e.querySelector(".abcjs-notehead") || e).getBoundingClientRect(); e.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 })); })(document.querySelector(".score .pt-time"))); await page.waitForTimeout(200);
      expect(/late by/.test(await txt(page, "pt-msg")), "Play it through: tapping an amber note says early or late, and by how much (" + (await txt(page, "pt-msg")) + ")");
    });
    // No line of music cut in half (13 Dec 2026): the bar above the music grows when its message wraps, the box loses that height, and the
    // page must be laid out again for the box as it now is. A two-page own tune, at a phone's size and at a small laptop's.
    if (/boxT = setTimeout/.test(fs.readFileSync(FILE_OF, "utf8"))) for (const [vw, vh] of [[393, 760], [995, 815]]) await withMic(wav("pt-quiet", [sil(30)]), { viewport: { width: vw, height: vh }, isMobile: vw < 500, hasTouch: vw < 500 }, async page => {
      const FX = path.join(ROOT, "tools", "tests", "mymusic");
      await calibrated(page); await page.goto(URL_OF(HCB2)); await page.waitForTimeout(1500);
      const slug = await page.evaluate(x => { const a = AAM_MINE.addText(x, "Long", { scan: true, inst: "alto", chrom: -9, title: "Long", scanId: "long1" }); return AAM_MINE.kept().then(() => a.slug); }, [fs.readFileSync(path.join(FX, "scan-p1.musicxml"), "utf8"), fs.readFileSync(path.join(FX, "scan-p2.musicxml"), "utf8")]);
      await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1200);
      const cutLines = () => page.evaluate(() => { const sc = document.querySelector('#aam-play [data-r="score"]'), box = sc.getBoundingClientRect(), lines = {};
        sc.querySelectorAll('svg [class*="abcjs-l"]').forEach(e => { const m = (e.getAttribute("class") || "").match(/abcjs-l(\d+)/); if (!m) return; const r = e.getBoundingClientRect(); if (!r.height && !r.width) return; const L = lines[m[1]] = lines[m[1]] || { top: 1e9, bot: -1e9 }; L.top = Math.min(L.top, r.top); L.bot = Math.max(L.bot, r.bottom); });
        const cut = Object.keys(lines).filter(k => { const L = lines[k]; return L.bot > box.top + 2 && L.top < box.bottom - 2 && (L.top < box.top - 1.5 || L.bot > box.bottom + 1.5); });
        return { cut, n: Object.keys(lines).length, bar: document.querySelector('[data-r="pt-bar"]').offsetHeight, box: Math.round(box.height) }; });
      const c0 = await cutLines();
      await bandTap(page); await page.waitForTimeout(3500);
      const c1 = await cutLines();
      expect(c0.n >= 5 && !c0.cut.length && c1.bar === 0 && c1.box > 0 && !c1.cut.length, "Play it through at " + vw + " x " + vh + ": during a test nothing stands above the music (v1.25.1) and no line is cut in half (" + JSON.stringify(c0) + " then " + JSON.stringify(c1) + ")");
      await page.click('[data-r="' + (vw < 1000 ? "p-play" : "play") + '"]'); await page.waitForTimeout(1500);      // the big button says Stop (v1.25.1)
      const c2 = await cutLines();
      expect(!c2.cut.length, "Play it through at " + vw + " x " + vh + ": stopped, still no line cut in half (" + JSON.stringify(c2) + ")");
    });
  }
  if (want("ptfast") && /data-r="pt-btn"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Play it through on fast notes (13 Dec 2026; Alex: "the mic is having a hard time identifying the notes when i play fast"): a line of
    // sixteenth notes, played right, tongued, slurred and in an echoing room, through a microphone that is on time and through ones
    // that are up to 0.4 s behind (Bluetooth). Before the take was slid to its delay, 0.25 s behind at 100 scored 8%.
    const FAST = "sax-book2-alto-chromatic-in-sixteenths", TF = tune(FAST), evF = TF.sections[0].rh.slice().sort((a, b) => a[0] - b[0]);
    // how: "" tongued (a short gap between notes), "slur" no gap at all, "room" slurred with the room's echo smearing each note into the next
    const takeF = (bpm, delay, how) => { const beat = 60 / bpm, parts = [sil(8 * beat + 0.15 + delay)]; let t = 0;
      evF.forEach(e => { const st = e[0] * beat; if (st > t + 1e-6) parts.push(sil(st - t)); const len = how ? e[2] * beat : Math.max(0.05, e[2] * beat - 0.03); parts.push(tone(e[1], len)); t = st + len; });
      parts.push(sil(5));
      if (how !== "room") return parts;
      const n = parts.reduce((a, x) => a + x.length, 0), dry = new Float32Array(n); let o = 0; parts.forEach(x => { dry.set(x, o); o += x.length; });
      const wet = new Float32Array(n), taps = [[0.045, 0.5], [0.09, 0.35], [0.15, 0.22], [0.23, 0.12]];
      for (let i = 0; i < n; i++) { let v = dry[i]; for (const [d, g] of taps) { const j = i - Math.round(d * SR); if (j >= 0) v += g * dry[j]; } wet[i] = v * 0.6; }
      return [wet]; };
    const got = {};
    const CASES = process.env.PT_CASES ? JSON.parse(process.env.PT_CASES) : [[100, 0, ""], [132, 0.12, "slur"], [100, 0.25, "slur"], [132, 0.25, "room"], [100, 0.3, ""], [132, 0.4, ""]];
    for (const [bpm, delay, how] of CASES) await withMic(wav("ptfast-" + bpm + "-" + Math.round(delay * 100) + (how || ""), takeF(bpm, delay, how)), {}, async page => {
      await calibrated(page); await page.goto(URL_OF(FAST)); await page.waitForTimeout(1800);
      await page.evaluate(v => { const sl = document.querySelector('#aam-play [data-r="tempo"]'); sl.value = v; sl.dispatchEvent(new Event("input", { bubbles: true })); sl.dispatchEvent(new Event("change", { bubbles: true })); }, bpm);
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(2500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
      await bandTap(page);
      let done = false, t0 = Date.now(); while (!done && Date.now() - t0 < 45000) { await page.waitForTimeout(400); done = /^Score \d+%/.test(await txt(page, "pt-msg")); }
      const r = await page.evaluate(() => ({ key: (e => e && e.getClientRects().length ? e.textContent.trim() : "")(document.querySelector('[data-r="pt-kl"]')), msg: document.querySelector('[data-r="pt-msg"]').textContent, g: document.querySelectorAll(".score .pt-good").length, a: document.querySelectorAll(".score .pt-time").length, r: document.querySelectorAll(".score .pt-bad, .score .pt-miss").length, bpm: (document.querySelector('#aam-play [data-r="bpm"]') || {}).textContent }));
      got[bpm + "/" + delay] = r;
      if (delay >= 0.25) expect(/Your microphone is about 0\.\d s behind/.test(r.key), "Play it through: a take through a late microphone says so, in the line under the score (" + r.key.slice(0, 90) + ")");
      else if (!delay) expect(!/behind/.test(r.msg), "Play it through: a take through a microphone that is on time says nothing about a delay");
      const sc = +(/Score (\d+)%/.exec(r.msg) || [0, 0])[1], need = bpm <= 100 ? 90 : 80;
      if (process.env.PT_SHOW) console.log("  ptfast " + bpm + " bpm, delay " + delay + " " + (how || "tongued") + ": " + sc + "% g" + r.g + " a" + r.a + " r" + r.r + " of " + evF.length);
      expect(done && sc >= need && r.r <= (bpm <= 100 ? 1 : 3), "Play it through, sixteenth notes at " + bpm + (how ? ", " + (how === "room" ? "slurred in an echoing room" : "slurred") : "") + (delay ? " through a microphone " + delay + " s behind" : "") + ": a right take scores " + need + "% or more (" + sc + "%, " + r.g + " green, " + r.a + " amber, " + r.r + " red; " + evF.length + " notes; tempo shown " + r.bpm + ")");
    });
  }
  if (want("barnumbers") && /text\.bar-n/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Bar numbers (14 Dec 2026; Alex: "a small number at the beginning of each new stave line", on every piece): one per line, small,
    // the number of the line's first bar; a pickup bar gets none; a piano system gets one, not one per hand.
    const seen = async (slug, vp) => { const page = await open(vp, slug); await page.waitForTimeout(600);
      if (!(await page.$('#aam-play [data-r="score"] svg'))) { const tab = await page.$('#aam-play [data-view]:not([data-view="chords"])'); if (tab) { await tab.evaluate(e => e.click()); await page.waitForTimeout(1200); } }
      const r = await page.evaluate(() => { const svg = document.querySelector('#aam-play [data-r="score"] svg'), box = svg.getBoundingClientRect();
        const lines = new Set([...svg.querySelectorAll(".abcjs-staff")].map(e => (e.getAttribute("class").match(/abcjs-l(\d+)/) || [])[1])).size;
        const ns = [...svg.querySelectorAll("text.bar-n")].map(e => { const b = e.getBoundingClientRect(), cs = getComputedStyle(e); return { n: +e.textContent, h: Math.round(b.height), inside: b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= box.top - 1, size: parseFloat(cs.fontSize) }; });
        const hits = [...svg.querySelectorAll("text.bar-n")].filter(e => { const b = e.getBoundingClientRect(); return [...svg.querySelectorAll(".abcjs-note, .abcjs-chord, .tag-t, .abcjs-staff-extra")].some(o => { const r = o.getBoundingClientRect(); return r.width && r.height && r.left < b.right - 1 && r.right > b.left + 1 && r.top < b.bottom - 1 && r.bottom > b.top + 1; }); }).length;
        return { lines, ns, hits }; });
      await page.context().close(); return r; };
    const phone = { viewport: { width: 393, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desk = { viewport: { width: 1100, height: 900 } };
    const A = await seen("fly-me-to-the-moon-alto", desk), nA = A.ns.map(x => x.n);
    expect(A.lines >= 4 && A.ns.length === A.lines && nA[0] === 1 && nA.every((n, i) => !i || n > nA[i - 1]) && A.ns.every(x => x.inside && x.size <= 11) && A.hits === 0, "Bar numbers: a study has one small number at the start of every line, rising from 1, clear of the clef, the notes and the section letters (" + nA.join(" ") + "; " + A.lines + " lines; " + A.hits + " touching)");
    const B = await seen("classical-beethoven-moonlight-2", desk), nB = B.ns.map(x => x.n);
    expect(B.lines >= 4 && B.ns.length === B.lines - 1 && nB[0] > 1 && B.hits === 0, "Bar numbers: a piano piece has one number for each system, not one for each hand, and none on the line that opens with a pickup bar (" + nB.slice(0, 6).join(" ") + "…; " + B.lines + " systems)");
    const C = await seen("sax-beginner-alto-hot-cross-buns", phone), nC = C.ns.map(x => x.n);
    expect(C.ns.length === C.lines && nC[0] === 1 && C.ns.every(x => x.inside) && C.hits === 0, "Bar numbers: on a phone every line of a beginner tune has its number (" + nC.join(" ") + ")");
  }
  if (want("ptrests") && /data-r="pt-btn"/.test(fs.readFileSync(FILE_OF, "utf8")) && /function unitsFor/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Play it through on a student's own scanned piece (14 Dec 2026; Alex: "the play it through is still messed up using my audition 1
    // example": 118 bars, a block of rests first, meter changes, triplets). Each test page is read as a scan, a right take of exactly
    // the notes it holds is played through the microphone, and every note must be marked where it is played.
    const FXD2 = path.join(ROOT, "tools", "tests", "mymusic");
    const addOwn = (page, files, id) => page.evaluate(([x, id]) => { const a = AAM_MINE.addText(x.length === 1 ? x[0] : x, id, { scan: true, inst: "alto", chrom: 0, title: id, scanId: id }); const v = JSON.parse(localStorage.getItem("aam-mymusic")), t = v.tunes[a.slug];
      return AAM_MINE.kept().then(() => ({ slug: a.slug, rh: t.sections[0].rh.map(e => [e[0], e[1], e[2]]), tempo: t.chart_tempo, meter: t.meter || null, meters: t.meters || null, bars: t.bars.length })); }, [files, id]);
    const ptOwn = async (name, fixtures, opts) => {
      opts = opts || {};
      const files = fixtures.map(f => fs.readFileSync(path.join(FXD2, f), "utf8"));
      const b0 = await chromium.launch(); let T;
      try { const c0 = await b0.newContext({ viewport: { width: 1280, height: 800 } }); await wire(c0); const p0 = await c0.newPage(); await p0.goto(URL_OF("sax-beginner-alto-hot-cross-buns")); await p0.waitForTimeout(1500); T = await addOwn(p0, files, name); } finally { await b0.close(); }
      const bpm = opts.bpm || T.tempo, beat = 60 / bpm, perBar = T.meters ? T.meters[0][1] : T.meter ? T.meter[0] * 4 / T.meter[1] : 4;
      const ev = T.rh.slice().sort((a, b) => a[0] - b[0]), parts = [sil(2 * perBar * beat + 0.15 + (opts.delay || 0))]; let t = 0;
      ev.forEach(e => { const st = e[0] * beat; if (st > t + 1e-6) parts.push(sil(st - t)); const len = Math.max(0.06, e[2] * beat - (opts.slur ? 0 : 0.04)); parts.push(tone(e[1], len)); t = st + len; }); parts.push(sil(6));
      let out = null;
      await withMic(wav("ptown-" + name, parts), opts.ctx || {}, async page => {
        await calibrated(page); await page.goto(URL_OF("sax-beginner-alto-hot-cross-buns")); await page.waitForTimeout(1500);
        const T2 = await addOwn(page, files, name);
        await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(T2.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500);
        if (opts.bpm) await page.evaluate(v => { const sl = document.querySelector('#aam-play [data-r="tempo"]'); sl.value = v; sl.dispatchEvent(new Event("input", { bubbles: true })); sl.dispatchEvent(new Event("change", { bubbles: true })); }, opts.bpm);
        await page.click('[data-r="p-play"]'); await page.waitForTimeout(2500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
        await bandTap(page);
        const total = (2 * perBar + ev[ev.length - 1][0] + ev[ev.length - 1][2]) * beat * 1000 + 15000;
        let done = false, t0 = Date.now(); while (!done && Date.now() - t0 < total) { await page.waitForTimeout(400); done = /^Score \d+%/.test(await txt(page, "pt-msg")); }
        const r = await page.evaluate(() => { const cls = e => (e.getAttribute("class") || ""); const marked = [...document.querySelectorAll(".score .pt-good, .score .pt-time, .score .pt-bad, .score .pt-miss")];
          const firstBad = marked.findIndex(e => /pt-bad|pt-miss/.test(cls(e)));
          return { msg: document.querySelector('[data-r="pt-msg"]').textContent, g: document.querySelectorAll(".score .pt-good").length, a: document.querySelectorAll(".score .pt-time").length, r: document.querySelectorAll(".score .pt-bad, .score .pt-miss").length, firstBad, marked: marked.length }; });
        r.sc = +(/Score (\d+)%/.exec(r.msg) || [0, 0])[1]; r.done = done; r.n = ev.length; r.bars = T.bars; out = r;
        if (process.env.PT_SHOW) console.log("  ptown " + name + " (" + T.bars + " bars, " + ev.length + " notes, " + bpm + " bpm" + (T.meters ? ", meters " + JSON.stringify(T.meters) : "") + "): " + r.msg.slice(0, 90) + " | g" + r.g + " a" + r.a + " r" + r.r + " first red at " + r.firstBad + " of " + r.marked);
        if (process.env.PT_SHOT) await page.screenshot({ path: path.join(process.env.PT_SHOT, "ptown-" + name + ".png"), fullPage: false });
      });
      return out;
    };
    const CASESO = [["rests", ["scan-mixed-triplet.musicxml"], {}, "a block of three bars of rest in the middle"], ["meters", ["scan-meters.musicxml"], {}, "five changes of meter (3/4, 2/4, 6/8)"], ["twopages", ["scan-p1.musicxml", "scan-p2.musicxml"], {}, "two pages, page turns during the take"],
      ["leadrests", ["scan-lead-rests.musicxml"], { bpm: 99 }, "two bars of rest first, then sixteenths, a triplet and a change of meter, at 99"],
      ["leadrests-phone", ["scan-lead-rests.musicxml"], { bpm: 99, ctx: { viewport: { width: 393, height: 760 }, isMobile: true, hasTouch: true } }, "the same on a phone"]];
    // A take that is stopped early colours nothing beyond where it stopped (13 Dec 2026; Alex: "i see maybe colored notes that i never got
    // to"): the second half of a tie took the mark of the last note marked anywhere, so every tied note to the end of the piece was red.
    if (!process.env.PT_ONLY || process.env.PT_ONLY === "early") await withMic(wav("pt-early", [sil(40)]), {}, async page => {
      await calibrated(page); await page.goto(URL_OF("sax-beginner-alto-hot-cross-buns")); await page.waitForTimeout(1500);
      const T = await addOwn(page, [fs.readFileSync(path.join(FXD2, "scan-ties.musicxml"), "utf8")], "early");   // eight bars at 60; three notes tied over a bar line in bars 4 to 8
      await page.goto(page.url().split("?")[0] + "?player=test&tune=" + encodeURIComponent(T.slug)); await page.waitForSelector('#aam-play [data-r="score"] svg', { timeout: 30000 }); await page.waitForTimeout(1500);
      await page.click('[data-r="p-play"]'); await page.waitForTimeout(2500); await page.click('[data-r="p-play"]'); await page.waitForTimeout(400);
      await bandTap(page); await page.waitForTimeout(8 * 1000 + 6500); await page.evaluate(() => { const v = r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return e && e.getClientRects().length ? e : null; }; (v("p-play") || v("play")).click(); });      // during a take only the music and Stop are on the screen (23 Dec 2026)
      await page.waitForTimeout(1200);   // the count-in and about a bar and a half
      const r = await page.evaluate(() => { const notes = [...document.querySelectorAll('#aam-play [data-r="score"] svg .abcjs-note.abcjs-v0')], col = notes.map(e => /pt-(good|time|bad|miss)/.test(e.getAttribute("class") || ""));
        const firstPlain = col.indexOf(false), strays = firstPlain < 0 ? 0 : col.slice(firstPlain).filter(Boolean).length; return { notes: notes.length, coloured: col.filter(Boolean).length, firstPlain, strays, msg: document.querySelector('[data-r="pt-msg"]').textContent.slice(0, 80) }; });
      if (process.env.PT_SHOW) console.log("  pt-early " + JSON.stringify(r));
      expect(r.coloured >= 3 && r.coloured <= 12 && r.strays === 0, "Play it through, stopped early: only the notes the take reached are coloured, none further on (" + JSON.stringify(r) + ")");
    });
    for (const [name, fx, o, what] of CASESO.filter(c => !process.env.PT_ONLY || c[0] === process.env.PT_ONLY)) {
      const r = await ptOwn(name, fx, o);
      expect(r && r.done && r.sc >= 90 && r.r <= Math.max(0, Math.round(r.n * 0.03)), "Play it through on an own piece, " + what + ": a right take scores 90% or more (" + (r ? r.msg.slice(0, 60) + "; " + r.g + " green, " + r.a + " amber, " + r.r + " red of " + r.n : "no result") + ")");
    }
  }
  if (want("micleave") && /function micRelease/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Leaving the page gives the microphone back (5 Dec): another tab's video call must be able to use it. The page says "Microphone on" while it holds it.
    const leave = (page, hidden) => page.evaluate(h => { Object.defineProperty(document, "hidden", { configurable: true, get: () => h }); document.dispatchEvent(new Event("visibilitychange")); }, hidden);
    const spy = page => page.addInitScript(() => { window.__stops = 0; const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); navigator.mediaDevices.getUserMedia = async c => { const s = await g(c); s.getTracks().forEach(t => { const o = t.stop.bind(t); t.stop = () => { window.__stops++; o(); }; }); return s; }; });
    await withMic(wav("leave", [sil(8)]), {}, async page => {
      await calibrated(page); await spy(page); await page.goto(URL_OF(HCB)); await page.waitForTimeout(1700);
      expect(await page.evaluate(() => document.querySelector('[data-r="mic-on"]').hidden), "microphone: no sign while the page is not listening");
      await learnTap(page); await page.waitForFunction(() => !document.querySelector('[data-r="mic-on"]').hidden, null, { timeout: 8000 }).catch(() => {});
      expect(await page.isVisible('[data-r="mic-on"]') && await page.isVisible('[data-r="learn-bar"]'), "microphone: Learn mode shows the Microphone on sign");
      await leave(page, true); await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.__stops) >= 1, "microphone: leaving the tab during Learn mode releases the microphone");
      expect(!(await page.isVisible('[data-r="mic-on"]')) && !(await page.isVisible('[data-r="learn-bar"]')), "microphone: the sign and the Learn bar are gone after leaving");
      await leave(page, false); await page.waitForTimeout(300);
      expect(/microphone was turned off/.test(await txt(page, "cnt-msg")), "microphone: coming back says it was turned off");
      const n = await page.evaluate(() => window.__stops);
      await tunerOpen(page); await page.waitForFunction(() => !document.querySelector('[data-r="mic-on"]').hidden, null, { timeout: 8000 }).catch(() => {});
      expect(await page.isVisible('[data-r="mic-on"]'), "microphone: the Tuner shows the sign too");
      await page.evaluate(() => window.dispatchEvent(new Event("pagehide"))); await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.__stops) > n && !(await page.isVisible('[data-r="mic-on"]')), "microphone: closing the page during the Tuner releases the microphone");
    });
  }
  if (want("splash") && /aam-splash/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // Opening a tune (5 Dec): a loading screen is on the page before the music is drawn, and gone after. The music is drawn once at start-up, not twice.
    const c = await b.newContext({ viewport: { width: 390, height: 780 } }); await wire(c); const p = await c.newPage(); p.on("pageerror", e => expect(false, "script error: " + e.message));
    await p.addInitScript(() => { window.__s = { up: 0, scoreAtUp: null, draws: 0 }; new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(x => { if (x.className === "aam-splash") { window.__s.up++; window.__s.scoreAtUp = !!document.querySelector(".score svg"); window.__s.title = x.querySelector("b").textContent; } }))).observe(document, { childList: true, subtree: true });
      const iv = setInterval(() => { if (window.ABCJS && !window.ABCJS.__w) { const o = window.ABCJS.renderAbc; window.ABCJS.renderAbc = function (el) { if (el && el.getAttribute && el.getAttribute("data-r") === "score-in") window.__s.draws++; return o.apply(this, arguments); }; window.ABCJS.__w = 1; clearInterval(iv); } }, 1); });
    await p.goto(URL_OF(HCB)); await p.waitForTimeout(2500);
    const r = await p.evaluate(() => ({ ...window.__s, left: document.querySelectorAll(".aam-splash").length, score: !!document.querySelector(".score svg") }));
    expect(r.up === 1 && r.scoreAtUp === false && /Hot Cross Buns/.test(r.title || ""), "opening a tune: the loading screen is up, with the tune's name, before the music is drawn");
    expect(r.left === 0 && r.score, "opening a tune: the loading screen is gone once the music is there");
    expect(r.draws > 0 && r.draws <= 4, "opening a tune: the music is laid out once at start-up, not twice (" + r.draws + " drawings)");
    await c.close();
  }
  if (want("libtop") && /data-r="lib-q"/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // the header (22 Dec 2026): on a phone one search screen (search, three ways to add music, the list); on a computer a bar with the search box, Add music and the account
    const c = await b.newContext({ ...devices["iPhone 13"] }); await wire(c); const p = await c.newPage(); p.on("pageerror", e => expect(false, "script error: " + e.message));
    await p.goto(URL_OF(HCB)); await p.waitForTimeout(2200); await p.evaluate(() => [].forEach.call(document.querySelectorAll(".tour"), t => t.remove()));
    const look = pg => pg.evaluate(() => { const q = x => document.querySelector('[data-r="' + x + '"]'), vis = e => !!e && e.getClientRects().length > 0, m = q("lib-menu").getBoundingClientRect(), rows = x => [...document.querySelectorAll(x + " .lib-tune")].filter(vis).map(e => e.textContent);
      return { bar: vis(q("tbar")), menu: vis(q("lib-menu")), full: m.width >= innerWidth - 1 && m.height >= innerHeight - 1, q: vis(q("lib-q")), qh: q("lib-qbox").getBoundingClientRect().height, tiles: ["scan-btn", "code-btn", "mine-btn"].filter(x => vis(q(x))).length, tile: Math.min(...["scan-btn", "code-btn", "mine-btn"].map(x => q(x).getBoundingClientRect().height)), list: rows(".lib-list"), found: rows(".lib-found"), scan: vis(document.querySelector(".lib-scan-row")), none: vis(q("lib-none")), home: vis(q("home-b")), sw: document.documentElement.scrollWidth <= innerWidth,
        acct: ["acct-in", "acct-up", "acct-btn"].filter(x => vis(q(x))).join(), up: q("acct-up").getAttribute("href") }; });
    let a = await look(p); expect(!a.bar && a.acct === "acct-up" && /\/account\/\?new=1/.test(a.up) && a.sw, "phone header, signed out: no bar, a search button and Sign up, which opens the sign-up form (" + a.acct + ", " + a.up + ")");
    await p.tap('[data-r="lib-btn"]'); await p.waitForTimeout(300); a = await look(p);
    const SHELF = !!(await p.$("#aam-play .m-shelf")); if (SHELF) { const bar = await p.evaluate(() => ["sh-scan", "sh-code", "sh-file"].map(x => document.querySelector('[data-r="' + x + '"]').getBoundingClientRect()).filter(r => r.width && r.bottom <= innerHeight + 1).map(r => r.height)); a.tiles = bar.length; a.tile = Math.min(...bar); a.list = { length: (await p.$$("#aam-play .sh-b")).length }; }
    expect(a.menu && a.full && a.q && a.qh >= 44 && a.tiles === 3 && a.tile >= 44 && a.list.length > 8 && a.home && a.sw, "phone: the search screen fills the phone, with the search box, three ways to add music, the list and All apps (" + JSON.stringify({ ...a, list: a.list.length }) + ")");
    await p.evaluate(() => { document.querySelector('[data-r="lib-menu"]').scrollTop = 1500; }); await p.waitForTimeout(150); expect(await p.evaluate(() => { const r = document.querySelector('[data-r="lib-q"]').getBoundingClientRect(); return r.top >= 0 && r.bottom < 130; }), "phone: the search box stays at the top while the list scrolls");
    for (const [w, re] of [["hot cross", /Hot Cross Buns/], ["LIGHTLY row", /Lightly Row/], ["saints", /Saints/i], ["beginner booklet", /Beginner Booklet/]]) { await p.fill('[data-r="lib-q"]', w); await p.waitForTimeout(120); a = await look(p); expect(a.found.length >= 1 && a.found.every(x => re.test(x)) && !a.list.length && a.scan, "search: \"" + w + "\" finds it inside the booklets (" + a.found.length + ", first: " + a.found[0] + ")"); }
    await p.fill('[data-r="lib-q"]', "hot cross"); await p.waitForTimeout(120); a = await look(p); expect(/^5 · Hot Cross Buns/.test(a.found[0]) && /Alto/.test(a.found[0]), "search: the booklet that is open comes first (" + a.found[0] + ")");
    await p.fill('[data-r="lib-q"]', "zzzz"); await p.waitForTimeout(120); a = await look(p); expect(!a.found.length && a.none && a.scan, "search: no match says so and offers the scanner");
    await p.tap(".lib-scan-row"); await p.waitForTimeout(200); expect(await p.isVisible('[data-r="scan-form"]') && (await p.inputValue('[data-r="lib-q"]')) === "", "search: \"Not here? Scan the page\" opens the scan form");
    if (await p.isVisible("#aam-play .cm-x")) await p.tap("#aam-play .cm-x"); else await p.tap('[data-r="sc-x"]'); await p.waitForTimeout(250); expect(await p.isVisible('[data-r="sh-code"]'), "its X leads back to My music"); await tapIn(p, "code-btn", 1); await p.waitForTimeout(150); expect(await p.isVisible('[data-r="add-code"]') && !(await p.isVisible('[data-r="scan-form"]')), "Enter a code opens the code box and puts the scan form away");
    if (SHELF) { await p.tap('[data-r="sh-ax"]'); await p.waitForTimeout(150); } await p.fill('[data-r="lib-q"]', "zz 0000"); await p.waitForTimeout(120); expect((await p.textContent('.lib-found [data-code]')) === "Unlock with this codeZZ 0000", "search: something that looks like a code offers to unlock it");
    await p.tap('.lib-found [data-code]'); await p.waitForTimeout(900); expect(/didn't match/.test(await p.textContent('[data-r="add-err"]')) && await p.isVisible('[data-r="add-err"]'), "search: a wrong code says so, in view");
    if (SHELF) { await p.tap('[data-r="sh-ax"]'); await p.waitForTimeout(150); } await p.tap('[data-r="lib-close"]'); await p.waitForTimeout(150); expect(!(await look(p)).menu, "phone: Close goes back to the music");
    await p.tap('[data-r="lib-btn"]'); await p.fill('[data-r="lib-q"]', "lightly row"); await p.waitForTimeout(120); await p.keyboard.press("Enter"); await p.waitForTimeout(4000); expect(/Lightly Row/.test(await p.textContent('[data-r="title"]')), "search: Enter opens the first result");
    await p.tap('[data-r="lib-btn"]'); await p.waitForTimeout(200); expect(await p.evaluate(() => { const l = document.querySelector('[data-r="lib-list"]'), k = l.querySelector('[data-tab="one"]'); if (k) k.click(); return k ? /Hot Cross Buns/.test(l.querySelector('[data-s="rec"]').textContent) : l.firstChild.textContent === "Recent" && /Hot Cross Buns/.test(l.children[1].textContent); }), "the list starts with Recent: the tune open before this one");
    for (const w of [760, 1024, 1440]) { const cw = await b.newContext({ viewport: { width: w, height: 800 } }); await wire(cw); if (w === 1440) await cw.addInitScript(() => { localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Alexandra Maria"); });
      const d = await cw.newPage(); d.on("pageerror", e => expect(false, "script error: " + e.message)); await d.goto(URL_OF(HCB)); await d.waitForSelector("#aam-play.is-open", { timeout: 20000 }); await d.waitForTimeout(1500); await d.evaluate(() => [].forEach.call(document.querySelectorAll(".tour"), t => t.remove()));
      const g = await d.evaluate(() => { const kids = ["lib-qbox", "lib-btn", "acct-in", "acct-up", "acct-btn"].map(x => document.querySelector('[data-r="' + x + '"]')).filter(e => e.getClientRects().length).map(e => e.getBoundingClientRect()), t = document.querySelector('[data-r="tbar"]').getBoundingClientRect(); return { over: kids.some((k, i) => i && k.left < kids[i - 1].right + 4), inside: kids.every(k => k.left >= 0 && k.right <= innerWidth && k.top >= 0 && k.bottom <= t.bottom), wide: t.left <= 0 && t.right >= innerWidth, n: kids.length, title: document.querySelector('[data-r="title"]').getBoundingClientRect().top >= t.bottom }; });
      expect(!g.over && g.inside && g.wide && g.title && g.n === (w === 1440 ? 3 : 4), "computer header at " + w + ": everything in the bar, nothing touching (" + JSON.stringify(g) + ")");
      await d.click('[data-r="lib-btn"]'); await d.waitForTimeout(150); a = await look(d); expect(a.menu && a.tiles === 3 && !a.list.length && !a.found.length, "computer at " + w + ": Add music shows the three ways, not the list");
      await d.click('[data-r="lib-q"]'); await d.waitForTimeout(150); a = await look(d); expect(a.menu && !a.tiles && a.list.length > 8, "computer: a click in the search box shows the list instead"); await d.keyboard.type("hot cross"); await d.waitForTimeout(150); a = await look(d); expect(a.found.length >= 2 && a.found.every(x => /Hot Cross/.test(x)), "computer: typing searches");
      await d.keyboard.press("ArrowDown"); await d.keyboard.press("ArrowDown"); expect(await d.evaluate(() => document.activeElement === document.querySelectorAll(".lib-found .lib-tune")[1]), "computer: the arrow keys walk through the results"); await d.keyboard.press("Escape"); await d.waitForTimeout(100); expect(!(await look(d)).menu, "computer: Escape closes the search");
      if (w === 1440) { await d.click('[data-r="acct-btn"]'); await d.waitForTimeout(150); expect(await d.evaluate(() => [...document.querySelectorAll('[data-r="acct-menu"] a')].map(x => x.textContent).join("|")) === "My account|Lessons and billing|Sign out" && /Hi, Alexandra Maria/.test(await d.textContent('[data-r="acct-btn"]')), "signed in: Hi, name opens My account, Lessons and billing and Sign out"); await d.mouse.click(300, 600); await d.waitForTimeout(100); expect(!(await d.isVisible('[data-r="acct-menu"]')), "a click elsewhere closes it");
        await d.setViewportSize({ width: 390, height: 780 }); await d.waitForTimeout(700); a = await look(d); expect(!a.bar && a.acct === "acct-btn" && a.sw, "made narrow: the phone header takes over, with the initial"); }
      await cw.close(); }
    await c.close();
  }
  if (want("heavy") && fs.existsSync(path.join(ROOT, "tunes", "score-nutcracker-pas-de-deux.json")) && /function cullMeasure/.test(fs.readFileSync(FILE_OF, "utf8"))) {
    // A long piano piece (5 Dec): thousands of drawn shapes. While the band plays, only the page being played stays in the drawing, the cloud is its own layer
    // under the music, the page-turn copy holds only the lines it shows, and the page is never frozen for long at a turn.
    const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); await wire(c); const p = await c.newPage(); p.on("pageerror", e => expect(false, "script error: " + e.message));
    await p.addInitScript(() => { window.__long = []; try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ["longtask"] }); } catch (e) {} });
    await p.goto(URL_OF("score-nutcracker-pas-de-deux")); await p.waitForTimeout(4000);
    const groups = () => p.evaluate(() => { const g = [].slice.call(document.querySelectorAll(".score .abcjs-container > svg > g.abcjs-staff-wrapper")); return { n: g.length, hidden: g.filter(x => x.style.display === "none").length }; });
    const all = await groups();
    await p.evaluate(() => { const t = document.querySelector('[data-r="p-range"]'); t.value = 240; t.dispatchEvent(new Event("input", { bubbles: true })); });
    await p.click('[data-r="p-play"]'); await p.waitForTimeout(2500); await p.evaluate(() => { window.__long.length = 0; });
    await p.waitForSelector(".score-over", { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(300);
    const live = await groups(), st = await p.evaluate(() => ({ cloud: [].map.call(document.querySelectorAll(".score .lr-line"), e => e.tagName + ":" + (e.parentNode.className || "").split(" ")[0]), over: document.querySelectorAll(".score-over *").length, whole: document.querySelectorAll(".score .abcjs-container svg *").length, long: window.__long, heavy: document.querySelector(".score").classList.contains("heavy") }));
    expect(all.n > 8 && all.hidden === 0, "long piece: every line is drawn before the band starts (" + all.n + " lines)");
    expect(st.heavy && live.hidden >= all.n - 6, "long piece: while it plays, only the page being played stays in the drawing (" + live.hidden + " of " + live.n + " lines taken out)");
    expect(st.cloud.length === 2 && st.cloud.every(x => x === "DIV:score"), "long piece: each hand's cloud is its own layer under the music (" + st.cloud.join(", ") + ")");
    expect(st.over > 0 && st.over < st.whole / 2, "long piece: the page-turn copy holds only the lines it shows (" + st.over + " shapes of " + st.whole + ")");
    expect(Math.max(0, ...st.long) < 120, "long piece: a page turn never freezes the page for long (longest pause " + Math.max(0, ...st.long) + " ms)");
    await p.click('[data-r="p-play"]'); await p.waitForTimeout(500);
    const back = await groups(); expect(back.hidden === 0 && !(await p.evaluate(() => document.querySelector(".score .lr-line"))), "long piece: when the band stops, every line is back and the cloud is gone");
    await c.close();
    // Pages are counted line by line (5 Dec): the lines of this piece are not all the same height, and on a phone the last line of a taller page was off the screen while it played.
    if (/function pgOf/.test(fs.readFileSync(FILE_OF, "utf8"))) {
      const c2 = await b.newContext({ ...devices["iPhone 13"] }); await wire(c2); const p2 = await c2.newPage(); p2.on("pageerror", e => expect(false, "script error: " + e.message));
      await p2.goto(URL_OF("score-nutcracker-pas-de-deux")); await p2.waitForTimeout(4500);
      await p2.evaluate(() => { const t = document.querySelector('[data-r="p-range"]'); t.value = 240; t.dispatchEvent(new Event("input", { bubbles: true }));
        window.__bad = {}; window.__seen = {}; setInterval(() => { const sc = document.querySelector(".score"), now = sc.querySelector(".hl.is-now"), bar = document.querySelector('[data-r="p-where"]').textContent; if (!now || !bar) return;
          const r = sc.getBoundingClientRect(), nb = now.getBoundingClientRect(), m = document.querySelector(".score-mask"), mt = m && !m.hidden ? m.getBoundingClientRect().top : 1e9, o = document.querySelector(".score-over"), ob = o ? o.getBoundingClientRect().bottom : -1;
          window.__seen[bar] = 1; if (nb.top < r.top - 3 || nb.bottom > r.bottom + 3 || nb.bottom > mt + 3 || nb.top < ob - 3) window.__bad[bar] = 1; }, 120); });
      await p2.click('[data-r="p-play"]'); await p2.waitForTimeout(27000);
      const pg = await p2.evaluate(() => ({ bad: Object.keys(window.__bad), seen: Object.keys(window.__seen).length }));
      expect(pg.seen >= 20 && pg.bad.length === 0, "long piece on a phone: the bar being played is always fully on the screen (" + pg.seen + " bars watched" + (pg.bad.length ? "; cut off: " + pg.bad.join(", ") : "") + ")");
      await c2.close();
    }
  }
  if (want("pulse") && fs.existsSync(path.join(ROOT, "tunes", "sax-book2-alto-the-irish-washerwoman.json"))) {   // Book 2 (29 Nov): 6/8 shows 6/8 and clicks the dotted quarter; cut time clicks the half note
    const html = fs.readFileSync(FILE_OF, "utf8"), hasPulse = /var PULSE = /.test(html);
    for (const [slug, sig, step] of [["sax-book2-alto-the-irish-washerwoman", "6/8", 288], ["sax-book2-alto-showpiece-2-devil-s-dream", "C|", 384], ["sax-book2-alto-the-rakes-of-mallow", "2/4", 192]]) {
      const c = await b.newContext({ viewport: { width: 900, height: 1100 } }); await wire(c);
      const p = await c.newPage();
      await p.addInitScript(() => { window.__met = []; const iv = setInterval(() => { try { const T = window.Tone && window.Tone.Transport; if (!T || T.__w) return; const o = T.schedule.bind(T); T.schedule = (fn, t) => { if (/metTick/.test(fn.toString())) window.__met.push(parseInt(t)); return o(fn, t); }; T.__w = 1; clearInterval(iv); } catch (e) {} }, 10); });
      await p.goto(URL_OF(slug)); await p.waitForTimeout(2500);
      const abc = JSON.parse(fs.readFileSync(path.join(ROOT, "tunes", slug + ".json"), "utf8")).sections[0].abc.rh[0];
      expect(sig === "2/4" || abc.startsWith("[M:" + sig + "]"), "Book 2: " + slug + " prints its time signature " + sig);
      await p.click('[data-r="p-play"]'); await p.waitForTimeout(1200);
      const m = await p.evaluate(() => window.__met.slice(0, 4)), want2 = hasPulse || sig === "2/4" ? step : 192;
      expect(m.length === 4 && m.every((t, i) => t - m[0] === i * want2), "Book 2: the click in " + sig + " falls every " + want2 + " ticks (" + m.join(", ") + ")");      // from the first click on: since 6 Dec 2026 the count-in's clicks are set when playing starts, so the first ones seen are bar 1's
      if (/var BT = /.test(html)) {                             // with the count-in's own clicks, the metronome is heard from the first tick, two bars before the music, at the same spacing
        const all = await p.evaluate(() => Array.from(new Set(window.__met)).sort((x, y) => x - y).slice(0, 8));
        expect(all.length === 8 && all.every((t, i) => t === i * want2), "Book 2: in " + sig + " the metronome also clicks through the two count-in bars, from the first tick (" + all.join(", ") + ")");
      }
      await c.close();
    }
  }
  await b.close();
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(ok.length + " feature checks passed" + (problems.length ? ", " + problems.length + " FAILED" : "") + " in " + Math.round((Date.now() - t0) / 1000) + "s");
  if (problems.length) process.exit(1); else console.log("All clear.");
})().catch(e => { console.error(e); process.exit(1); });
