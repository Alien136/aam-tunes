/* Choosing lines before a page is read (18 Dec 2026): the page is shown with each staff a button, and the chosen numbers go to the reader.
   Usage: AAM_CODE=<master code> node tools/check_lines.js [--shots DIR]      The reader service is stood in for: nothing is read. */
const tapIn = async (p, r, tap) => { const v = x => p.isVisible(`#aam-play [data-r="${x}"]`), hit = x => (tap ? p.tap(`#aam-play [data-r="${x}"]`) : p.click(`#aam-play [data-r="${x}"]`)); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.click("#aam-play .cm-x"); await p.waitForTimeout(200); if (r === "scan-btn") return; } if (r === "scan-btn" && await v("sc-x")) return hit("sc-x"); if (await v("sh-ax")) { await hit("sh-ax"); await p.waitForTimeout(150); if (r === "code-btn") return; } const ph = { "scan-btn": "sh-scan", "code-btn": "sh-code", "mine-btn": "sh-file" }[r]; if (ph && await v(ph)) await hit(ph); else if (r === "scan-more" && !(await v(r))) await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-more"]').click()); else await hit(r); await p.waitForTimeout(300); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.evaluate(() => { const c = document.querySelector("#aam-play .cm-p"), f = document.querySelector('#aam-play [data-r="scan-file"]'), k = f.click; f.click = () => {}; c.click(); f.click = k; }); } };      // the three ways to add music, wherever this screen keeps them; a live camera is passed by
const { chromium } = require("playwright");
const { wire } = require("./wire.js");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
  const TOK = "eyJhIjoiYkBleGFtcGxlLmNvbSJ9abcdefgh.0123456789abcdef0123456789abcdef01234567";
  const xml = fs.readFileSync(path.join(__dirname, "tests", "mymusic", "scan-reply.musicxml"), "utf8");
  const photo = fs.readFileSync(path.join(__dirname, "tests", "scanpages", "page_b_bb_segno.png"));
  // a reading of two lines for the measure checks: line one has C, D, E, F (a measure each); line two has G, a three-bar rest, A
  const note = st => "<note><pitch><step>" + st + "</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><voice>1</voice></note>";
  const rest = "<note><rest measure=\"yes\"/><duration>4</duration><type>whole</type><voice>1</voice></note>";
  const head = "<attributes><divisions>1</divisions><key><fifths>0</fifths></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>";
  const two = extra => '<?xml version="1.0" encoding="UTF-8"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name></part-name></score-part></part-list><part id="P1">' +
    ["C", "D", "E", "F"].map((st, i) => '<measure number="' + (i + 1) + '">' + (i ? "" : head) + note(st) + "</measure>").join("") +
    '<measure number="5"><print new-system="yes"/>' + note("G") + "</measure>" +
    '<measure number="6"><attributes><measure-style><multiple-rest>3</multiple-rest></measure-style></attributes>' + rest + '</measure><measure number="7">' + rest + '</measure><measure number="8">' + rest + "</measure>" +
    '<measure number="9">' + note("A") + "</measure></part>" + (extra || "") + "</score-partwise>";
  const pickOf = lines => "<aam-pick>" + JSON.stringify({ v: 1, lines }) + "</aam-pick>";
  const LINES = [0.118, 0.213, 0.315, 0.409, 0.503, 0.597, 0.692, 0.786].map(y => [y, y + 0.024, 0.07, 0.93]);
  const vis = (page, r) => page.evaluate(r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return !!e && e.offsetParent !== null; }, r);
  const pickOpen = page => page.evaluate(() => { const e = document.querySelector('#aam-play [data-r="pick"]'); return !!e && !e.hidden && e.getBoundingClientRect().height > 100; });      // a fixed layer has no offsetParent
  const txt = (page, r) => page.evaluate(r => (document.querySelector('#aam-play [data-r="' + r + '"]') || {}).textContent || "", r);
  const open = async (lines, phone, reply) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1180, height: 860 } }); await wire(ctx); const calls = [];
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      const r = route.request(), u = new URL(r.url()), body = r.postDataBuffer() ? r.postDataBuffer().toString("latin1") : ""; calls.push({ path: u.pathname, body, size: body.length });
      const ans = u.pathname === "/lines" ? lines : { status: 200, json: { ok: true, musicxml: reply || xml, bars: 4, notes: 24, seconds: 1 } };
      if (ans === "hang") return;      // never answers
      route.fulfill({ status: ans.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(ans.json) });
    });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test"); await page.waitForTimeout(2600);
    return { ctx, page, calls };
  };
  const keepOf = c => { const m = /name="keep"\r\n\r\n([^\r]*)/.exec(c.body); return m ? m[1] : null; };
  const good = { status: 200, json: { ok: true, lines: LINES, tilt: 0, w: 1301, h: 1683 } };

  { // the guided first scan on a phone: the page comes up with its lines, two are chosen, the reader is sent their numbers
    const { ctx, page, calls } = await open(good, true);
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
    expect(await pickOpen(page), "after the photo, the page comes up for choosing lines");
    expect(calls.filter(c => c.path === "/lines").length === 1 && !calls.some(c => c.path === "/scan"), "the service was asked where the lines are, and nothing was read yet");
    expect(calls[0].body.includes("pass:" + TOK), "the question carries the pass");
    expect(/Which lines do you want\?/.test(await txt(page, "pick-h")), "the heading asks which lines");
    const g = await page.evaluate(() => { const P = document.querySelector('#aam-play .pick-sheet').getBoundingClientRect(), im = document.querySelector('#aam-play [data-r="pick-img"]');
      return { n: document.querySelectorAll('#aam-play .pick-lines button').length, w: P.width, h: P.height, nat: im.naturalWidth, side: document.querySelector('#aam-play .pick').scrollWidth - document.querySelector('#aam-play .pick').clientWidth,
        rows: [...document.querySelectorAll('#aam-play .pick-lines button')].map(e => { const r = e.getBoundingClientRect(); return [(r.top - P.top) / P.height, (r.bottom - P.top) / P.height, r.height]; }) }; });
    expect(g.n === 8, "one button for each of the 8 lines (" + g.n + ")");
    expect(g.nat > 0 && g.h > 300, "the photo is shown (" + Math.round(g.w) + " x " + Math.round(g.h) + ")");
    expect(g.rows.every((r, i) => r[0] < LINES[i][0] && r[1] > LINES[i][1]), "each button covers its staff");
    expect(g.rows.every((r, i) => !i || Math.abs(r[0] - g.rows[i - 1][1]) < 0.004), "the buttons meet with no gap and no overlap");
    expect(g.rows.every(r => r[2] >= 36), "every line is tall enough to tap on a phone (smallest " + Math.round(Math.min(...g.rows.map(r => r[2]))) + " px)");
    expect(g.side <= 1, "no sideways scroll (" + g.side + ")");
    expect(/Read the whole page/.test(await txt(page, "pick-go")), "with nothing chosen the button reads the whole page");
    await page.tap('#aam-play .pick-lines button[data-line="2"]'); await page.waitForTimeout(80);
    expect(/Read this line/.test(await txt(page, "pick-go")), "one line chosen: \"Read this line\"");
    await page.tap('#aam-play .pick-lines button[data-line="3"]'); await page.tap('#aam-play .pick-lines button[data-line="5"]'); await page.waitForTimeout(80);
    expect(/Read these 3 lines/.test(await txt(page, "pick-go")), "three chosen: \"Read these 3 lines\"");
    await page.tap('#aam-play .pick-lines button[data-line="5"]'); await page.waitForTimeout(80);
    expect(/Read these 2 lines/.test(await txt(page, "pick-go")) && await page.evaluate(() => document.querySelectorAll('#aam-play .pick-lines button[aria-pressed="true"]').length) === 2, "a second tap takes a line out");
    { const r = await page.evaluate(() => { const e = document.querySelector('#aam-play [data-r="pick-go"]').getBoundingClientRect(); return [e.top, e.bottom, innerHeight]; }); expect(r[0] >= 0 && r[1] <= r[2] + 1, "the Read button stays on screen without scrolling"); }
    if (shots) await page.screenshot({ path: path.join(shots, "pick-phone.png") });
    await page.tap('#aam-play [data-r="pick-go"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1500);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === "2,3", "the reader is sent lines 2,3 (" + (s && keepOf(s)) + ")");
    const photoOf = c => { const h = c.body.indexOf('name="image"'), a = c.body.indexOf("\r\n\r\n", h) + 4; return h < 0 ? "" : c.body.slice(a, c.body.indexOf("\r\n------", a)); };      // the photo itself, not the size of the whole form: other answers travel beside it
    expect(!!s && photoOf(s).length > 1000 && photoOf(s) === photoOf(calls[0]), "the same photo goes to both, so the numbers mean the same lines");
    expect(/tune=/.test(page.url()) && !(await pickOpen(page)), "the piece opens and the chooser is gone");
    await ctx.close();
  }
  { // the scan form on a computer: whole page, cancel, and the label on the page row
    const { ctx, page, calls } = await open(good, false);
    await page.click('#aam-play [data-r="first-skip"]').catch(() => {}); await page.waitForTimeout(200);
    if (!(await vis(page, "scan-form"))) { if (!(await vis(page, "scan-btn"))) await page.click('#aam-play [data-r="lib-btn"]').catch(() => {}); await page.waitForTimeout(300); if (!(await vis(page, "scan-form"))) await tapIn(page, "scan-btn"); await page.waitForTimeout(300); }
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    expect(await pickOpen(page), "from the scan form, Read brings up the chooser");
    if (shots) await page.screenshot({ path: path.join(shots, "pick-computer.png") });
    await page.click('#aam-play .pick-lines button[data-line="0"]'); await page.click('#aam-play [data-r="pick-cancel"]'); await page.waitForTimeout(300);
    expect(!(await pickOpen(page)) && !calls.some(c => c.path === "/scan") && await vis(page, "scan-form"), "Cancel closes the chooser and nothing is read");
    expect(!(await page.evaluate(() => document.querySelector('#aam-play [data-r="scan-read"]').disabled)), "after Cancel the Read button works again");
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    expect(await pickOpen(page) && await page.evaluate(() => document.querySelectorAll('#aam-play .pick-lines button[aria-pressed="true"]').length) === 0, "Read asks again, with nothing chosen");
    await page.keyboard.press("Tab"); await page.keyboard.press("Space"); await page.waitForTimeout(80);
    expect(await page.evaluate(() => document.querySelectorAll('#aam-play .pick-lines button[aria-pressed="true"]').length) === 1, "the lines can be chosen from the keyboard");
    await page.keyboard.press("Space"); await page.click('#aam-play [data-r="pick-go"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1200);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === null, "\"Read the whole page\" sends no line numbers");
    await ctx.close();
  }
  for (const [what, ans] of [["a page with one line", { status: 200, json: { ok: true, lines: [[0.4, 0.43, 0.1, 0.9]], tilt: 0 } }], ["a page where no lines were found", { status: 200, json: { ok: true, lines: [], tilt: 0 } }],
    ["an older service with no /lines", { status: 404, json: { ok: false } }], ["a service that is busy", { status: 429, json: { ok: false, error: "busy" } }]]) {
    const { ctx, page, calls } = await open(ans, true);
    await page.tap('#aam-play .first [data-inst="flute"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === null && /tune=/.test(page.url()), what + ": nobody is asked and the whole page is read");
    await ctx.close();
  }
  { // a tilted photo: the buttons are turned with it
    const { ctx, page } = await open({ status: 200, json: { ok: true, lines: LINES, tilt: -3, w: 1301, h: 1683 } }, true);
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    expect(/rotate\(-3deg\)/.test(await page.evaluate(() => document.querySelector('#aam-play [data-r="pick-lines"]').style.transform)), "the buttons are turned to match a tilted photo");
    await ctx.close();
  }
  // ---------- measures (19 Dec 2026)
  const BARS = LINES.map((L, i) => { const k = i === 5 ? 12 : i === 3 ? 3 : 4, w = (0.93 - 0.07) / k; return Array.from({ length: k }, (_, q) => [0.07 + q * w, 0.07 + (q + 1) * w]); });
  const withBars = { status: 200, json: { ok: true, lines: LINES, bars: BARS, tilt: 0, w: 1301, h: 1683 } };
  const model = page => page.evaluate(() => { const v = AAM_MINE.read(), slug = v.order[v.order.length - 1], m = AAM_MINE.srcOf(slug); return { n: m.bars.length, first: m.bars.map(b => (b.it || []).map(x => x.r ? "r" : (x.n || x.p || x.nm || JSON.stringify(x))).join(" ")), picked: m.picked || null }; });
  { // the importer by itself: only the tapped measures are left, a long rest counts as one measure, and a wrong count leaves the line whole
    const { ctx, page } = await open(good, false);
    const run = async extra => { await page.evaluate(x => { AAM_MINE.addText(x, "Pick test", { scan: true, inst: "flute", chrom: 0, title: "Pick test" }); }, two(extra)); return model(page); };
    const whole = await run("");
    expect(whole.n === 9 && !whole.picked, "no measures chosen: all 9 bars (" + whole.n + ")");
    const letters = m => m.first.map(f => (/[A-G]/.exec(f.toUpperCase()) || ["r"])[0]).join("");
    const base = letters(whole);
    const a = await run(pickOf([{ n: 4, k: [1, 2] }, { n: 3, k: [0, 1] }]));
    expect(a.n === 6 && a.picked && a.picked.cut === 3 && !a.picked.off, "measures 2 and 3 of line one, 1 and 2 of line two: 6 bars left, 3 taken out (" + a.n + ")");
    expect(letters(a) === base[1] + base[2] + base[4] + base[5] + base[6] + base[7], "the bars left are the ones tapped, the three-bar rest whole (" + letters(a) + " of " + base + ")");
    const c2 = await run(pickOf([{ n: 5, k: [0] }, { n: 3, k: [2] }]));
    expect(c2.n === 5 && c2.picked.off === 1 && letters(c2) === base.slice(0, 4) + base[8], "a line whose measures do not match the photo stays whole; the other is cut (" + letters(c2) + ")");
    const c3 = await run(pickOf([{ n: 4, k: [0] }, null, { n: 3, k: [0] }]));
    expect(c3.n === 9 && c3.picked.off === 2, "other lines than the photo: nothing is cut");
    const c4 = await run(pickOf([null, { n: 3, k: [1] }]));
    expect(c4.n === 7 && letters(c4) === base.slice(0, 4) + base.slice(5, 8), "a line with no choice is whole; only the long rest is left of the other (" + letters(c4) + ")");
    const c5 = await run("<aam-pick>not json</aam-pick>");
    expect(c5.n === 9, "a broken note about the measures changes nothing");
    await page.evaluate(x => { const r = AAM_MINE.addText(x, "Pick note", { scan: true, inst: "flute", chrom: 0, title: "Pick note" }); location.hash = ""; window.__slug = r.slug; }, two(pickOf([{ n: 5, k: [0] }, { n: 3, k: [2] }])));
    await ctx.close();
  }
  { // on a phone: lines, then measures
    const { ctx, page, calls } = await open(withBars, true, two(""));
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
    await page.tap('#aam-play .pick-lines button[data-line="2"]'); await page.tap('#aam-play .pick-lines button[data-line="3"]'); await page.waitForTimeout(80);
    expect(/Next: choose measures/.test(await txt(page, "pick-go")), "with lines chosen the button goes on to the measures");
    await page.tap('#aam-play [data-r="pick-go"]'); await page.waitForTimeout(300);
    const g = await page.evaluate(() => ({ h: document.querySelector('#aam-play [data-r="pick-h"]').textContent, pageHidden: document.querySelector('#aam-play [data-r="pick-page"]').hidden,
      strips: [...document.querySelectorAll('#aam-play .pick-strip')].map(s => { const c = s.querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 100) dark++;
        return { bars: s.querySelectorAll("button").length, w: c.width, h: c.height, dark, rows: [...s.querySelectorAll("button")].map(b => { const r = b.getBoundingClientRect(); return [r.width, r.height]; }) }; }),
      labels: [...document.querySelectorAll('#aam-play .pick-strips small')].map(e => e.textContent), calls: 0 }));
    expect(/Which measures\?/.test(g.h) && g.pageHidden && g.strips.length === 2, "step two shows the two chosen lines by themselves (" + g.strips.length + ")");
    expect(g.labels.join() === "Line 3,Line 4", "each strip says which line it is (" + g.labels.join() + ")");
    expect(g.strips[0].bars === 4 && g.strips[1].bars === 3, "a button for each measure (" + g.strips.map(s => s.bars).join(", ") + ")");
    expect(g.strips.every(s => s.w > 500 && s.h > 40 && s.dark > 300), "each strip is drawn from the photo (" + g.strips.map(s => s.w + "x" + s.h + ", " + s.dark + " dark").join("; ") + ")");
    expect(g.strips.every(s => s.rows.every(r => r[1] >= 80)), "the lines are shown tall enough to read on a phone (" + Math.round(g.strips[0].rows[0][1]) + " px)");
    expect(/Swipe a line sideways/.test(await txt(page, "pick-p")), "and the text says a line can be swiped sideways");
    expect(g.strips.every(s => s.rows.every(r => r[0] >= 44 && r[1] >= 44)), "every measure is big enough to tap (smallest " + Math.round(Math.min(...g.strips.flatMap(s => s.rows.map(r => Math.min(r[0], r[1]))))) + " px)");
    expect(!calls.some(c => c.path === "/scan"), "nothing is read yet");
    expect(/Read these 2 lines whole/.test(await txt(page, "pick-go")), "with no measure tapped the button reads the lines whole");
    await page.tap('#aam-play .pick-strip button[data-line="2"][data-bar="1"]'); await page.waitForTimeout(60);
    expect(/Read this measure/.test(await txt(page, "pick-go")), "one tapped: \"Read this measure\"");
    await page.tap('#aam-play .pick-strip button[data-line="2"][data-bar="2"]'); await page.tap('#aam-play .pick-strip button[data-line="3"][data-bar="0"]'); await page.tap('#aam-play .pick-strip button[data-line="3"][data-bar="1"]'); await page.waitForTimeout(60);
    expect(/Read these 4 measures/.test(await txt(page, "pick-go")), "four tapped: \"Read these 4 measures\"");
    await page.tap('#aam-play [data-r="pick-cancel"]'); await page.waitForTimeout(200);
    expect(/Which lines/.test(await txt(page, "pick-h")) && await page.evaluate(() => document.querySelectorAll('#aam-play .pick-lines button[aria-pressed="true"]').length) === 2, "\"Back to the lines\" shows the page again with the two lines still chosen");
    await page.tap('#aam-play [data-r="pick-go"]'); await page.waitForTimeout(250);
    expect(await page.evaluate(() => document.querySelectorAll('#aam-play .pick-strip button[aria-pressed="true"]').length) === 4, "and going on again, the four measures are still tapped");
    if (shots) await page.screenshot({ path: path.join(shots, "pick-measures-phone.png") });
    await page.tap('#aam-play [data-r="pick-go"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1500);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === "2,3", "the reader is sent the two lines (" + (s && keepOf(s)) + ")");
    const m = await model(page);
    expect(m.n === 6 && m.picked && m.picked.cut === 3, "the piece that opens has the tapped measures only: 6 bars of 9 (" + m.n + ")");
    await ctx.close();
  }
  { // measures tapped on one line only: the other line is not read at all; a long line scrolls sideways
    const { ctx, page, calls } = await open(withBars, true, two(""));
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
    await page.tap('#aam-play .pick-lines button[data-line="5"]'); await page.tap('#aam-play .pick-lines button[data-line="6"]'); await page.tap('#aam-play [data-r="pick-go"]'); await page.waitForTimeout(300);
    const sc = await page.evaluate(() => { const s = document.querySelector('#aam-play .pick-strip'); return [s.scrollWidth, s.clientWidth, document.querySelector('#aam-play .pick').scrollWidth - document.querySelector('#aam-play .pick').clientWidth]; });
    expect(sc[0] > sc[1] + 100 && sc[2] <= 1, "a line of 12 measures scrolls sideways inside its strip, and the screen does not (" + sc.join(", ") + ")");
    await page.tap('#aam-play .pick-strip button[data-line="6"][data-bar="0"]'); await page.tap('#aam-play [data-r="pick-go"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1200);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === "6", "only the line with a tapped measure is read (" + (s && keepOf(s)) + ")");
    await ctx.close();
  }
  { // nothing tapped in step two: the lines are read whole, as before
    const { ctx, page, calls } = await open(withBars, false, two(""));
    await page.click('#aam-play [data-r="first-skip"]').catch(() => {}); await page.waitForTimeout(200);
    if (!(await vis(page, "scan-form"))) { if (!(await vis(page, "scan-btn"))) await page.click('#aam-play [data-r="lib-btn"]').catch(() => {}); await page.waitForTimeout(300); if (!(await vis(page, "scan-form"))) await tapIn(page, "scan-btn"); await page.waitForTimeout(300); }
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    await page.click('#aam-play .pick-lines button[data-line="0"]'); await page.click('#aam-play .pick-lines button[data-line="1"]'); await page.click('#aam-play [data-r="pick-go"]'); await page.waitForTimeout(300);
    if (shots) await page.screenshot({ path: path.join(shots, "pick-measures-computer.png") });
    await page.click('#aam-play [data-r="pick-go"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1200);
    const s = calls.find(c => c.path === "/scan"), m = await model(page);
    expect(!!s && keepOf(s) === "0,1" && m.n === 9 && !m.picked, "no measure tapped: lines 1 and 2 are read whole (" + (s && keepOf(s)) + ", " + m.n + " bars)");
    await ctx.close();
  }
  { // a line that is one long rest, or where no measures were found, does not take the step away from the others (28 Dec 2026, a student's part with an intro of rests)
    const bb = BARS.map((x, i) => i === 2 ? [x[0]] : i === 0 ? [] : x);
    for (const how of ["some", "one", "all"]) {
      const { ctx, page, calls } = await open({ status: 200, json: { ok: true, lines: LINES, bars: bb, tilt: 0 } }, true, two("")), go = '#aam-play [data-r="pick-go"]';
      await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
      await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo }); await page.click('#aam-play [data-r="first-read"]');
      await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(400);
      for (const l of { some: [0, 2, 3], one: [2], all: [0, 1, 2, 3, 4, 5, 6, 7] }[how]) await page.tap('#aam-play .pick-lines button[data-line="' + l + '"]'); await page.waitForTimeout(80);
      const said = await txt(page, "pick-go"); await page.tap(go); await page.waitForTimeout(500);
      if (how === "one") expect(said === "Read this line", "only the line without measures chosen: it is read whole (" + said + ")");
      else {
        const k = await page.evaluate(() => [...document.querySelectorAll("#aam-play .pick-strip-in")].map(s => s.querySelectorAll("button").length));
        expect(said === "Next: choose measures" && k[0] === 1 && k[how === "all" ? 2 : 1] === 1 && k[k.length - 1] >= 3, (how === "all" ? "every line chosen" : "a line of one long rest among them") + ": the measures are asked for, that line is one button (" + said + " " + k + ")");
        await page.tap('#aam-play .pick-strip-in button[data-line="3"][data-bar="1"]'); if (how === "all") await page.tap('#aam-play .pick-strip-in button[data-line="0"][data-bar="0"]'); await page.tap(go);
      }
      await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800); const want = { some: "3", one: "2", all: "0,3" }[how], c = calls.find(c => c.path === "/scan");
      expect(!!c && keepOf(c) === want, how + ": the right lines go to the reader (" + (c && keepOf(c)) + ")"); await ctx.close();
    }
  }
  await b.close(); console.log(n - bad + " of " + n + " passed"); process.exit(bad ? 1 : 0);
})();
