/* What's on your page? (27 Dec 2026, Upgrade room card scanner-page-type): three picture buttons under the page list in the scan form.
   Usage: AAM_CODE=<master code> node tools/check_kind.js [--shots DIR] [--file COPY.html]
   The reader service is stood in for: nothing is read. */
const tapIn = async (p, r, tap) => { const v = x => p.isVisible(`#aam-play [data-r="${x}"]`), hit = x => (tap ? p.tap(`#aam-play [data-r="${x}"]`) : p.click(`#aam-play [data-r="${x}"]`)); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.click("#aam-play .cm-x"); await p.waitForTimeout(200); if (r === "scan-btn") return; } if (r === "scan-btn" && await v("sc-x")) return hit("sc-x"); if (await v("sh-ax")) { await hit("sh-ax"); await p.waitForTimeout(150); if (r === "code-btn") return; } const ph = { "scan-btn": "sh-scan", "code-btn": "sh-code", "mine-btn": "sh-file" }[r]; if (ph && await v(ph)) await hit(ph); else if (r === "scan-more" && !(await v(r))) await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-more"]').click()); else await hit(r); await p.waitForTimeout(300); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.evaluate(() => { const c = document.querySelector("#aam-play .cm-p"), f = document.querySelector('#aam-play [data-r="scan-file"]'), k = f.click; f.click = () => {}; c.click(); f.click = k; }); } };      // the three ways to add music, wherever this screen keeps them; a live camera is passed by
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const opt = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null, shots = opt("--shots"), copy = opt("--file");
  const xml = fs.readFileSync(path.join(__dirname, "tests", "mymusic", "scan-reply.musicxml"), "utf8");
  const png = fs.readFileSync(path.join(__dirname, "tests", "scanpages", "page_b_bb_segno.png"));
  const A = r => '#aam-play [data-r="' + r + '"]', K = k => A("scan-kind") + ' [data-kind="' + k + '"]';
  const open = async ({ phone, store, first, fail }) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true } : { viewport: { width: 1180, height: 860 } }); await wire(ctx); const calls = [], events = [];
    if (copy) await ctx.route(/\/player\/aam-player\.html/, r => r.fulfill({ status: 200, contentType: "text/html", body: fs.readFileSync(copy, "utf8") }));
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      const r = route.request(), u = new URL(r.url()); calls.push({ path: u.pathname, body: (r.postDataBuffer() || Buffer.alloc(0)).toString("latin1") });
      route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(u.pathname === "/lines" ? { ok: true, lines: [] } : fail ? { ok: false, error: "The page can't be read, not today." } : { ok: true, musicxml: xml, bars: 4, notes: 24, seconds: 1 }) });
    });
    if (store) await ctx.addInitScript(s => { try { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); } catch (e) {} }, store);
    await ctx.addInitScript(() => { window.dataLayer = window.dataLayer || []; window.gtag = function () { try { const l = JSON.parse(sessionStorage.getItem("__ev") || "[]"); l.push([].slice.call(arguments)); sessionStorage.setItem("__ev", JSON.stringify(l)); } catch (e) {} }; });      // kept across the reload that opens the new piece
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    if (first) { await page.goto("https://alexattardmusic.com/play/?pass=" + "0123456789abcdef".repeat(4) + "&player=test"); return { ctx, page, calls }; }
    await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(2400);
    await page.click(A("lib-btn")); await page.waitForTimeout(200); await tapIn(page, "scan-btn"); await page.waitForTimeout(300); await page.fill(A("scan-code"), CODE);
    return { ctx, page, calls };
  };
  const state = page => page.evaluate(q => { const e = document.querySelector(q), vis = !!e && !e.hidden && e.getClientRects().length > 0; return { vis, on: e ? [...e.querySelectorAll('[aria-pressed="true"]')].map(x => x.getAttribute("data-kind")).join(",") : "", n: e ? e.querySelectorAll("[data-kind]").length : 0,
    names: e ? [...e.querySelectorAll("[data-kind]")].map(x => x.querySelector("span").textContent.trim()).join(" | ") : "", pics: e ? e.querySelectorAll("[data-kind] svg").length : 0, h: e ? (e.querySelector("b") || {}).textContent : "" }; }, A("scan-kind"));
  const addPhoto = async page => { await page.setInputFiles(A("scan-file"), { name: "photo.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(500); };
  const read = async (page, calls) => { const was = calls.filter(c => c.path === "/scan").length; await page.click(A("scan-read")); for (let i = 0; i < 80 && calls.filter(c => c.path === "/scan").length === was; i++) await page.waitForTimeout(250); await page.waitForTimeout(600); return calls.filter(c => c.path === "/scan").pop(); };
  const kindOf = c => { const m = c && /name="kind"\r\n\r\n([a-z]*)/.exec(c.body); return m ? m[1] : null; };
  const ev = page => page.evaluate(() => JSON.parse(sessionStorage.getItem("__ev") || "[]").filter(a => a[1] === "aam_scan_kind").map(a => a[2]));

  { // a computer, an alto part: nothing asked before a page is added, then one line is already chosen
    const { ctx, page, calls } = await open({ store: { "aam-scan-inst": "alto" } });
    const s0 = await state(page); expect(!s0.vis, "the question is not shown before a page is added");
    await addPhoto(page); const s1 = await state(page);
    expect(s1.vis && s1.h === "What's on your page?", "after the photo: \"What's on your page?\" (" + s1.h + ")");
    expect(s1.n === 3 && s1.pics === 3 && s1.names === "One line of music | Melody with chords | Piano", "three picture buttons: " + s1.names);
    expect(s1.on === "line", "one is already chosen, and for an alto part it is One line of music (" + s1.on + ")");
    const order = await page.evaluate(q => { const k = document.querySelector(q[0]).getBoundingClientRect(), l = document.querySelector(q[1]).getBoundingClientRect(), r = document.querySelector(q[2]).getBoundingClientRect(); return l.bottom <= k.top + 1 && k.bottom <= r.top + 1; }, [A("scan-kind"), A("scan-pages"), A("scan-read")]);
    expect(order, "it sits between the page list and the Read button");
    if (shots) await page.screenshot({ path: path.join(shots, "kind-computer.png") });
    const c1 = await read(page, calls); expect(kindOf(c1) === "line", "Read without touching it: the reader is told \"line\" (" + kindOf(c1) + ")");
    const e1 = await ev(page); expect(e1.length === 1 && e1[0].kind === "line" && e1[0].chosen === 0, "Analytics hears the kind, and that nobody changed it (" + JSON.stringify(e1) + ")");
    await ctx.close();
  }
  { // a phone: choose Melody with chords; it is remembered for the next scan on this device
    const { ctx, page, calls } = await open({ phone: true, store: { "aam-scan-inst": "tenor" } });
    await addPhoto(page); await page.evaluate(q => document.querySelector(q).scrollIntoView({ block: "center" }), A("scan-kind")); await page.waitForTimeout(200);
    const fit = await page.evaluate(q => { const bs = [...document.querySelectorAll(q + " [data-kind]")].map(x => x.getBoundingClientRect()); return { side: document.documentElement.scrollWidth - innerWidth, row: bs.every(r => Math.abs(r.top - bs[0].top) < 2), tall: Math.min(...bs.map(r => r.height)), wide: Math.min(...bs.map(r => r.width)), cut: [...document.querySelectorAll(q + " [data-kind] span")].some(x => x.scrollWidth > x.clientWidth + 1) }; }, A("scan-kind"));
    expect(fit.side <= 1 && fit.row && fit.tall >= 44 && fit.wide >= 44 && !fit.cut, "on a phone the three sit in one row, big enough to tap, no word cut off (" + JSON.stringify(fit) + ")");
    if (shots) await page.screenshot({ path: path.join(shots, "kind-phone-line.png") });
    await page.click(K("chords")); const s = await state(page); expect(s.on === "chords", "a tap chooses Melody with chords, and only that (" + s.on + ")");
    expect(await page.inputValue(A("scan-inst")) === "tenor", "the instrument stays tenor");
    if (shots) await page.screenshot({ path: path.join(shots, "kind-phone-chords.png") });
    const c = await read(page, calls); expect(kindOf(c) === "chords", "the reader is told \"chords\" (" + kindOf(c) + ")");
    const e = await ev(page); expect(e.length === 1 && e[0].kind === "chords" && e[0].chosen === 1, "Analytics hears that it was chosen by hand (" + JSON.stringify(e) + ")");
    expect(await page.evaluate(() => localStorage.getItem("aam-scan-kind")) === "chords", "the device remembers it");
    await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(2400); await page.click(A("lib-btn")); await page.waitForTimeout(200);
    if (await page.evaluate(q => document.querySelector(q).hidden, A("scan-form"))) { await tapIn(page, "scan-btn"); await page.waitForTimeout(300); }
    await addPhoto(page); expect((await state(page)).on === "chords", "the next scan on this device opens on Melody with chords");
    await ctx.close();
  }
  { // piano and the instrument go together
    const { ctx, page, calls } = await open({ store: { "aam-scan-inst": "piano", "aam-scan-kind": "chords" } });
    await addPhoto(page); expect((await state(page)).on === "piano", "a piano part opens on Piano, whatever the last scan was");
    await page.selectOption(A("scan-inst"), "flute", { force: true }); expect((await state(page)).on === "line", "changing the part to flute moves it to One line of music");
    await page.click(K("piano")); expect(await page.inputValue(A("scan-inst")) === "piano" && (await state(page)).on === "piano", "tapping Piano sets the part to piano");
    const c = await read(page, calls); expect(kindOf(c) === "piano", "the reader is told \"piano\" (" + kindOf(c) + ")");
    await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(2400); await page.click(A("lib-btn")); await page.waitForTimeout(200);
    if (await page.evaluate(q => document.querySelector(q).hidden, A("scan-form"))) { await tapIn(page, "scan-btn"); await page.waitForTimeout(300); }
    await addPhoto(page); await page.click(K("line")); expect(await page.inputValue(A("scan-inst")) === "" && (await state(page)).on === "line", "on a piano part, tapping One line of music sets concert pitch: one staff is not both hands");
    await page.click(A("scan-pages") + ' [data-act="del"]'); await page.waitForTimeout(150); expect(!(await state(page)).vis, "with the page taken away the question goes too");
    await ctx.close();
  }
  // The guided first scan (28 Dec 2026): the same three after the photo, before anything is sent
  const guided = async ({ store, phone, fail }) => {
    const o = await open({ phone, store: Object.assign({ "aam-tour": "1" }, store || {}), first: true, fail }); await o.page.waitForSelector(A("first") + ":not([hidden])", { timeout: 9000 }); await o.page.waitForTimeout(200); return o; };
  const shoot = async page => { await page.setInputFiles(A("first-pick-file"), { name: "photo.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(600); };
  const G = k => A("first-kind") + ' [data-kind="' + k + '"]', on = page => page.$$eval(A("first-kind") + ' [aria-pressed="true"]', e => e.map(x => x.getAttribute("data-kind")).join()), who = page => page.$eval(A("first-for3"), e => e.textContent);
  const seen = (page, r) => page.evaluate(q => { const e = document.querySelector(q); return !!e && e.getClientRects().length > 0; }, A(r)), scans = calls => calls.filter(c => c.path === "/scan");
  { // a phone, an alto player: the likely one is chosen, one tap reads
    const { ctx, page, calls } = await guided({ phone: true });
    expect(/Step 1 of 3/.test(await page.textContent(A("first-n"))), "guided: three steps are announced");
    await page.click(A("first") + ' [data-inst="alto"]'); await page.waitForTimeout(150); await shoot(page);
    expect(await seen(page, "first-3") && !(await seen(page, "first-2")) && /Step 3 of 3/.test(await page.textContent(A("first-n"))), "guided: after the photo comes the question, as step 3");
    expect(!calls.length, "guided: nothing has been sent yet (" + calls.length + ")");
    expect(await on(page) === "line" && /Alto/i.test(await who(page)), "guided: One line of music is chosen for an alto player (" + await on(page) + "; " + await who(page) + ")");
    expect(await page.$$eval(A("first-kind") + " svg", e => e.length) === 3 && await page.$eval(A("first-shot"), e => e.naturalWidth > 0), "guided: three pictures, and the photo itself");
    const f = await page.evaluate(q => { const F = document.querySelector(q[0]), bs = [...document.querySelectorAll(q[1] + " [data-kind]")], r = document.querySelector(q[2]).getBoundingClientRect(); return { side: F.scrollWidth - F.clientWidth, row: bs.every(x => Math.abs(x.getBoundingClientRect().top - bs[0].getBoundingClientRect().top) < 2), cut: bs.some(x => x.scrollWidth > x.clientWidth + 1), low: Math.round(r.bottom), h: innerHeight }; }, [A("first"), A("first-kind"), A("first-read")]);
    expect(f.side <= 1 && f.row && !f.cut && f.low <= f.h, "guided: on a phone it all fits on one screen, the Read button included (" + JSON.stringify(f) + ")");
    if (shots) await page.screenshot({ path: path.join(shots, "kind-guided-line.png") });
    await page.click(A("first-read")); await page.waitForURL(/tune=/, { timeout: 20000 }).catch(() => {});
    expect(scans(calls).length === 1 && kindOf(scans(calls)[0]) === "line" && /tune=/.test(page.url()), "guided: Read my page sends it once, as \"line\", and the piece opens");
    const e = await ev(page); expect(e.length === 1 && e[0].kind === "line" && e[0].chosen === 0, "guided: Analytics hears the kind once (" + JSON.stringify(e) + ")"); await ctx.close();
  }
  { // Melody with chords; then Piano by mistake and back: the instrument comes back too
    const { ctx, page, calls } = await guided({});
    await page.click(A("first") + ' [data-inst="tenor"]'); await page.waitForTimeout(150); await shoot(page);
    await page.click(G("piano")); expect(await on(page) === "piano" && /Piano/.test(await who(page)), "guided: Piano sets the part to piano, and says so (" + await who(page) + ")");
    await page.click(G("chords")); expect(await on(page) === "chords" && await page.inputValue(A("scan-inst")) === "tenor" && /Tenor/i.test(await who(page)), "guided: from Piano back to Melody with chords gives the tenor part back (" + await who(page) + ")");
    await page.click(A("first-again")); await page.waitForTimeout(150); expect(await seen(page, "first-2") && !(await seen(page, "first-3")) && !calls.length, "guided: Use another photo goes back a step, nothing sent");
    await shoot(page); expect(await on(page) === "chords", "guided: the choice is kept for the next photo"); await page.click(A("first-read")); await page.waitForURL(/tune=/, { timeout: 20000 }).catch(() => {});
    expect(kindOf(scans(calls)[0]) === "chords", "guided: the reader is told \"chords\" (" + kindOf(scans(calls)[0]) + ")"); await ctx.close();
  }
  { // a piano player; and a page that can't be read
    const { ctx, page, calls } = await guided({ fail: true });
    await page.click(A("first") + ' [data-inst="piano"]'); await page.waitForTimeout(150); await shoot(page);
    expect(await on(page) === "piano", "guided: a piano player finds Piano chosen"); await page.click(A("first-read")); await page.waitForSelector(A("scan-fail") + ":not([hidden])", { timeout: 15000 }); await page.waitForTimeout(200);
    await page.click(A("scan-fail") + " button"); expect(kindOf(scans(calls)[0]) === "piano" && await seen(page, "first-2") && /not today/.test(await page.textContent(A("first-err"))), "guided: when a page can't be read, the photo step is back with the reason on it"); 
    await shoot(page); await page.click(A("first-skip")); await page.waitForTimeout(150); expect(!(await seen(page, "first-3")) && !(await state(page)).vis && !(await page.$$eval(A("scan-pages") + " .scan-page", e => e.length)), "guided: Skip at the question closes it and leaves no page behind"); await ctx.close();
  }
  await b.close(); console.log(bad ? "\nKIND: " + bad + " of " + n + " failed" : "\nKIND: clear (" + n + ")"); process.exit(bad ? 1 : 0);
})();
