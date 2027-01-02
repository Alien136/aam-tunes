/* Free scanning passes (17 Dec 2026): the email option in the scan form, the mailed link (?pass=...), and what the reader is sent.
   Usage: AAM_CODE=<master code> node tools/check_pass.js      The reader service is stood in for: nothing is mailed and nothing is read. */
const tapIn = async (p, r, tap) => { const v = x => p.isVisible(`#aam-play [data-r="${x}"]`), hit = x => (tap ? p.tap(`#aam-play [data-r="${x}"]`) : p.click(`#aam-play [data-r="${x}"]`)); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.click("#aam-play .cm-x"); await p.waitForTimeout(200); if (r === "scan-btn") return; } if (r === "scan-btn" && await v("sc-x")) return hit("sc-x"); if (await v("sh-ax")) { await hit("sh-ax"); await p.waitForTimeout(150); if (r === "code-btn") return; } const ph = { "scan-btn": "sh-scan", "code-btn": "sh-code", "mine-btn": "sh-file" }[r]; if (ph && await v(ph)) await hit(ph); else if (r === "scan-more" && !(await v(r))) await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-more"]').click()); else await hit(r); await p.waitForTimeout(300); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.evaluate(() => { const c = document.querySelector("#aam-play .cm-p"), f = document.querySelector('#aam-play [data-r="scan-file"]'), k = f.click; f.click = () => {}; c.click(); f.click = k; }); } };      // the three ways to add music, wherever this screen keeps them; a live camera is passed by
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const TOK = "eyJhIjoiYkBleGFtcGxlLmNvbSJ9abcdefgh.0123456789abcdef0123456789abcdef01234567";
  const open = async (url, scan) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await wire(ctx); const calls = [];
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      if (new URL(route.request().url()).pathname === "/" && route.request().method() === "GET") return route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true}' });      // asking whether the reader can be told how hard to try sends nothing
      const r = route.request(), u = new URL(r.url()); calls.push({ path: u.pathname, body: r.postData() || "" });
      const ans = u.pathname === "/pass" ? { status: 200, json: { ok: true } } : scan;
      route.fulfill({ status: ans.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(ans.json) });
    });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto(url); await page.waitForTimeout(2600); return { ctx, page, calls };
  };
  const vis = (page, r) => page.evaluate(r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return !!e && e.offsetParent !== null; }, r);
  const txt = (page, r) => page.evaluate(r => (document.querySelector('#aam-play [data-r="' + r + '"]') || {}).textContent || "", r);
  const showForm = async page => { if (!(await vis(page, "scan-form"))) { if (!(await vis(page, "scan-btn"))) await page.click('#aam-play [data-r="lib-btn"]').catch(() => {}); await page.waitForTimeout(300); if (!(await vis(page, "scan-form"))) await tapIn(page, "scan-btn"); await page.waitForTimeout(300); } };
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

  { // a visitor with no code asks for a link
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?player=test", { status: 403, json: { ok: false, error: "x" } });
    await showForm(page);
    expect(await vis(page, "scan-free-btn"), "no code: the free option is offered");
    expect(!(await vis(page, "scan-free-on")), "no code: free scanning is not shown as on");
    await page.click('#aam-play [data-r="scan-free-btn"]'); await page.waitForTimeout(150);
    const hrefs = await page.evaluate(() => ["scan-free-new", "scan-free-in"].map(r => document.querySelector('#aam-play [data-r="' + r + '"]').href));
    expect(hrefs[0] === "https://alexattardmusic.com/account/?go=scan&beta&new=1" && hrefs[1] === "https://alexattardmusic.com/account/?go=scan&beta" && await vis(page, "scan-free-new") && calls.length === 0, "free scanning leads to the free account, or to signing in (" + hrefs + ")");
    const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect(w <= 1, "no sideways scroll on a phone (" + w + ")");
    await ctx.close();
  }
  { // arriving by the mailed link, then the day's page is already used
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test", { status: 429, json: { ok: false, error: "Your free page for today has been read. Come back tomorrow." } });
    expect(await page.evaluate(() => localStorage.getItem("aam-scan-pass")) === TOK, "the pass is kept on the device");
    expect(!/pass=/.test(page.url()) && /player=test/.test(page.url()), "the pass leaves the address bar; the test copy stays (" + page.url().split("/play/")[1] + ")");
    expect(await vis(page, "first-1") && !(await vis(page, "first-2")) && /Step 1 of 3/.test(await txt(page, "first-n")), "the guided first scan opens on step 1");
    expect(await page.evaluate(() => document.querySelectorAll('#aam-play .first [data-inst]').length) === 9, "step 1 offers every instrument");
    await page.click('#aam-play .first [data-inst="tenor"]'); await page.waitForTimeout(150);
    expect(await vis(page, "first-2") && !(await vis(page, "first-1")) && await page.evaluate(() => document.querySelector('#aam-play [data-r="scan-inst"]').value) === "tenor", "picking an instrument goes to step 2 and sets it");
    expect(!(await vis(page, "first-cam")) && await page.evaluate(() => document.querySelector('#aam-play [data-r="first-pick"]').className) === "first-big", "on a computer the one big button chooses a file");
    { const w = await page.evaluate(() => { const f = document.querySelector('#aam-play .first'); return f.scrollWidth - f.clientWidth; }); expect(w <= 1, "the guided screen has no sideways scroll (" + w + ")"); }
    await page.setInputFiles('#aam-play [data-r="first-pick-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.click('#aam-play [data-r="first-read"]'); await page.waitForTimeout(2500);
    { const s1 = calls.find(c => c.path === "/scan"); expect(!!s1 && s1.body.includes("pass:" + TOK), "the guided photo is sent to the reader with the pass");
      expect(/free page for today/.test(await txt(page, "first-err")) && await vis(page, "first-2"), "the reader's answer is shown on the guided screen"); expect(/free page for today/.test(await txt(page, "scan-fail")), "and on the full screen, until OK"); await page.click('#aam-play [data-r="scan-fail"] button'); calls.length = 0; }
    await page.click('#aam-play [data-r="first-back"]'); await page.waitForTimeout(100); expect(await vis(page, "first-1"), "\"Change instrument\" goes back to step 1");
    await page.click('#aam-play [data-r="first-skip"]'); await page.waitForTimeout(150);
    expect(!(await vis(page, "first-n")), "Skip closes the guided screen");
    await showForm(page);
    expect(await vis(page, "scan-free-on") && !(await vis(page, "scan-free-btn")), "free scanning shows as on");
    expect(!(await vis(page, "scan-code-lab")) && (await vis(page, "scan-free-code")), "with a free pass the code box is hidden");
    await page.click('[data-r="scan-free-code"]');
    expect((await vis(page, "scan-code-lab")) && !(await vis(page, "scan-free-code")), "\"I have a code\" brings the code box back");
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForTimeout(2500);
    const s = calls.find(c => c.path === "/scan");
    expect(!!s && s.body.includes("pass:" + TOK), "the reader is sent the pass in place of a code");
    expect(/free page for today/.test(await txt(page, "mine-err")), "the reader's words about the daily page are shown");
    expect(await page.evaluate(() => localStorage.getItem("aam-scan-pass")) === TOK && !(await page.evaluate(() => localStorage.getItem("aam-scan-code"))), "the pass is still kept and was not stored as a code");
    await ctx.close();
  }
  { // a pass the reader refuses is forgotten and the email option comes back
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test", { status: 403, json: { ok: false, error: "Free scanning has run out on this device. Sign in to your free account to turn it back on." } });
    await page.click('#aam-play [data-r="first-skip"]'); await showForm(page);
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForTimeout(2500);
    expect(!(await page.evaluate(() => localStorage.getItem("aam-scan-pass"))), "a refused pass is forgotten");
    expect(await vis(page, "scan-free-btn") && /run out/.test(await txt(page, "mine-err")), "the free account is offered again, with the reason");
    await ctx.close();
  }
  { // a student with a code never sees the free option, and the code wins over a pass
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?t=flute-beginner-ode-to-joy&c=" + encodeURIComponent(CODE) + "&player=test", { status: 429, json: { ok: false, error: "busy" } });
    await page.evaluate(t => localStorage.setItem("aam-scan-pass", t), TOK);
    await showForm(page);
    expect(!(await vis(page, "scan-free")), "with a code the free option is hidden");
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForTimeout(2500);
    const s = calls.find(c => c.path === "/scan"); expect(!!s && !s.body.includes("pass:"), "the reader is sent the code, not the pass");
    await ctx.close();
  }
  { // the guided screen on a device with no pass and no code offers the free account, not a photo
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?player=test&first=1", { status: 403, json: { ok: false, error: "x" } });
    await page.click('#aam-play .first [data-inst="flute"]'); await page.waitForTimeout(150);
    expect(await vis(page, "first-new") && await vis(page, "first-in") && !(await vis(page, "first-pick")) && !(await vis(page, "first-cam")), "no pass on the device: step 2 offers the free account and no photo button");
    expect(await page.evaluate(() => document.querySelector('#aam-play [data-r="first-new"]').href) === "https://alexattardmusic.com/account/?go=scan&beta&new=1" && calls.length === 0, "it goes to the sign-up page and comes back to scanning; nothing is mailed");
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    { const w = await page.evaluate(() => { const f = document.querySelector('#aam-play .first'); return f.scrollWidth - f.clientWidth; }); expect(w <= 1, "the account step has no sideways scroll (" + w + ")"); }
    await page.goto("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test"); await page.waitForTimeout(2600);      // a link mailed before 22 Dec 2026 still works
    expect(await vis(page, "first-2") && !(await vis(page, "first-1")) && /Set up for: Flute\./.test(await txt(page, "first-for")) && await page.evaluate(() => document.querySelector('#aam-play [data-r="scan-inst"]').value) === "flute", "coming back, the instrument is not asked again: straight to the photo, set up for flute");
    await ctx.close();
  }
  { // on a phone the big button opens the camera; a page that is read opens the piece with its pointers
    const fs = require("fs"), path = require("path"), xml = fs.readFileSync(path.join(__dirname, "tests", "mymusic", "scan-reply.musicxml"), "utf8");
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await wire(ctx);
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ ok: true, musicxml: xml, bars: 4, notes: 24, seconds: 1 }) }));
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test"); await page.waitForTimeout(2600);
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(150);
    expect(await vis(page, "first-cam") && await page.evaluate(() => document.querySelector('#aam-play [data-r="first-cam-file"]').getAttribute("capture")) === "environment", "on a phone \"Take a photo\" is there and asks for the camera");
    { const bad2 = await page.evaluate(() => [...document.querySelectorAll('#aam-play .first button')].filter(e => e.offsetParent !== null && e.getBoundingClientRect().height < 43.5).map(e => e.textContent)); expect(!bad2.length, "every button on the guided screen is big enough to tap " + bad2.join()); }
    await page.setInputFiles('#aam-play [data-r="first-cam-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.click('#aam-play [data-r="first-read"]');
    await page.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(3200);
    expect(/tune=/.test(page.url()) && /player=test/.test(page.url()), "the piece opens in the test player (" + page.url().split("/play/")[1] + ")");
    expect(await page.isVisible("#aam-play .scd") && !(await page.$("#aam-play .tour")), "first \"Check your scan\", on its own"); await page.tap("#aam-play .scd-go"); await page.waitForTimeout(900);
    const tip = await page.evaluate(() => (document.querySelector('#aam-play .tour p') || {}).textContent || "");
    expect(/This is your piece/.test(tip), "the piece opens with its first pointer (" + tip.slice(0, 40) + ")");
    let seenTips = [tip]; for (let i = 0; i < 6; i++) { const nx = await page.$('#aam-play .tour [data-tour="next"]'); if (!nx) break; await nx.tap(); await page.waitForTimeout(150); const t = await page.evaluate(() => (document.querySelector('#aam-play .tour p') || {}).textContent || ""); if (t) seenTips.push(t); }
    expect(seenTips.length >= 4 && seenTips.some(t => /Learn/.test(t)) && !(await page.$('#aam-play .tour')), "the pointers cover Learn and close at the end (" + seenTips.length + ")");
    expect(!(await page.evaluate(() => localStorage.getItem("aam-scan-tour"))), "the pointers are shown once");
    await ctx.close();
  }
  await b.close(); console.log(n - bad + " of " + n + " passed"); process.exit(bad ? 1 : 0);
})();
