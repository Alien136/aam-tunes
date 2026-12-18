/* Choosing lines before a page is read (18 Dec 2026): the page is shown with each staff a button, and the chosen numbers go to the reader.
   Usage: AAM_CODE=<master code> node tools/check_lines.js [--shots DIR]      The reader service is stood in for: nothing is read. */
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
  const LINES = [0.118, 0.213, 0.315, 0.409, 0.503, 0.597, 0.692, 0.786].map(y => [y, y + 0.024, 0.07, 0.93]);
  const vis = (page, r) => page.evaluate(r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return !!e && e.offsetParent !== null; }, r);
  const pickOpen = page => page.evaluate(() => { const e = document.querySelector('#aam-play [data-r="pick"]'); return !!e && !e.hidden && e.getBoundingClientRect().height > 100; });      // a fixed layer has no offsetParent
  const txt = (page, r) => page.evaluate(r => (document.querySelector('#aam-play [data-r="' + r + '"]') || {}).textContent || "", r);
  const open = async (lines, phone) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1180, height: 860 } }); await wire(ctx); const calls = [];
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      const r = route.request(), u = new URL(r.url()), body = r.postDataBuffer() ? r.postDataBuffer().toString("latin1") : ""; calls.push({ path: u.pathname, body, size: body.length });
      const ans = u.pathname === "/lines" ? lines : { status: 200, json: { ok: true, musicxml: xml, bars: 4, notes: 24, seconds: 1 } };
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
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo });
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
    expect(!!s && s.size === calls[0].size + '\r\n------x\r\nContent-Disposition: form-data; name="keep"\r\n\r\n2,3'.length - 7 || Math.abs(s.size - calls[0].size) < 140, "the same photo goes to both, so the numbers mean the same lines");
    expect(/tune=/.test(page.url()) && !(await pickOpen(page)), "the piece opens and the chooser is gone");
    await ctx.close();
  }
  { // the scan form on a computer: whole page, cancel, and the label on the page row
    const { ctx, page, calls } = await open(good, false);
    await page.click('#aam-play [data-r="first-skip"]').catch(() => {}); await page.waitForTimeout(200);
    if (!(await vis(page, "scan-form"))) { if (!(await vis(page, "scan-btn"))) await page.click('#aam-play [data-r="lib-btn"]').catch(() => {}); await page.waitForTimeout(300); if (!(await vis(page, "scan-form"))) await page.click('#aam-play [data-r="scan-btn"]'); await page.waitForTimeout(300); }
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
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo });
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(800);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && keepOf(s) === null && /tune=/.test(page.url()), what + ": nobody is asked and the whole page is read");
    await ctx.close();
  }
  { // a tilted photo: the buttons are turned with it
    const { ctx, page } = await open({ status: 200, json: { ok: true, lines: LINES, tilt: -3, w: 1301, h: 1683 } }, true);
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: photo });
    await page.waitForSelector('#aam-play [data-r="pick"]:not([hidden])', { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300);
    expect(/rotate\(-3deg\)/.test(await page.evaluate(() => document.querySelector('#aam-play [data-r="pick-lines"]').style.transform)), "the buttons are turned to match a tilted photo");
    await ctx.close();
  }
  await b.close(); console.log(n - bad + " of " + n + " passed"); process.exit(bad ? 1 : 0);
})();
