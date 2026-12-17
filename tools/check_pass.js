/* Free scanning passes (17 Dec 2026): the email option in the scan form, the mailed link (?pass=...), and what the reader is sent.
   Usage: AAM_CODE=<master code> node tools/check_pass.js      The reader service is stood in for: nothing is mailed and nothing is read. */
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const TOK = "eyJhIjoiYkBleGFtcGxlLmNvbSJ9abcdefgh.0123456789abcdef0123456789abcdef01234567";
  const open = async (url, scan) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); await wire(ctx); const calls = [];
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      const r = route.request(), u = new URL(r.url()); calls.push({ path: u.pathname, body: r.postData() || "" });
      const ans = u.pathname === "/pass" ? { status: 200, json: { ok: true } } : scan;
      route.fulfill({ status: ans.status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(ans.json) });
    });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto(url); await page.waitForTimeout(2600); return { ctx, page, calls };
  };
  const vis = (page, r) => page.evaluate(r => { const e = document.querySelector('#aam-play [data-r="' + r + '"]'); return !!e && e.offsetParent !== null; }, r);
  const txt = (page, r) => page.evaluate(r => (document.querySelector('#aam-play [data-r="' + r + '"]') || {}).textContent || "", r);
  const showForm = async page => { if (!(await vis(page, "scan-form"))) { if (!(await vis(page, "scan-btn"))) await page.click('#aam-play [data-r="lib-btn"]').catch(() => {}); await page.waitForTimeout(300); if (!(await vis(page, "scan-form"))) await page.click('#aam-play [data-r="scan-btn"]'); await page.waitForTimeout(300); } };
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

  { // a visitor with no code asks for a link
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?player=test", { status: 403, json: { ok: false, error: "x" } });
    await showForm(page);
    expect(await vis(page, "scan-free-btn"), "no code: the free option is offered");
    expect(!(await vis(page, "scan-free-on")), "no code: free scanning is not shown as on");
    await page.click('#aam-play [data-r="scan-free-btn"]'); await page.fill('#aam-play [data-r="scan-free-email"]', "nonsense"); await page.click('#aam-play [data-r="scan-free-go"]'); await page.waitForTimeout(200);
    expect(calls.length === 0 && /email address/.test(await txt(page, "scan-free-said")), "a bad address is not sent");
    await page.fill('#aam-play [data-r="scan-free-email"]', "parent@example.com"); await page.click('#aam-play [data-r="scan-free-go"]'); await page.waitForTimeout(500);
    expect(calls.length === 1 && calls[0].path === "/pass" && /parent@example\.com/.test(calls[0].body) && /name="test"/.test(calls[0].body), "the address goes to /pass, marked for the test player");
    expect(/^Sent\./.test(await txt(page, "scan-free-said")), "the form says the link was sent");
    const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); expect(w <= 1, "no sideways scroll on a phone (" + w + ")");
    await ctx.close();
  }
  { // arriving by the mailed link, then the day's page is already used
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test", { status: 429, json: { ok: false, error: "Your free page for today has been read. Come back tomorrow." } });
    expect(await page.evaluate(() => localStorage.getItem("aam-scan-pass")) === TOK, "the pass is kept on the device");
    expect(!/pass=/.test(page.url()) && /player=test/.test(page.url()), "the pass leaves the address bar; the test copy stays (" + page.url().split("/play/")[1] + ")");
    expect(await vis(page, "scan-form"), "the scan form is opened");
    expect(await vis(page, "scan-free-on") && !(await vis(page, "scan-free-btn")), "free scanning shows as on");
    expect(/Free scanning is on/.test(await txt(page, "mine-err")), "the form says free scanning is on");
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
    const { ctx, page, calls } = await open("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test", { status: 403, json: { ok: false, error: "That free scanning link has run out or is not complete. Ask for a new one with your email address." } });
    await page.setInputFiles('#aam-play [data-r="scan-file"]', { name: "page.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400);
    await page.click('#aam-play [data-r="scan-read"]'); await page.waitForTimeout(2500);
    expect(!(await page.evaluate(() => localStorage.getItem("aam-scan-pass"))), "a refused pass is forgotten");
    expect(await vis(page, "scan-free-btn") && /run out/.test(await txt(page, "mine-err")), "the email option is offered again, with the reason");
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
  await b.close(); console.log(n - bad + " of " + n + " passed"); process.exit(bad ? 1 : 0);
})();
