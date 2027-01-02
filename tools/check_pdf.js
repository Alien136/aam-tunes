/* PDFs in the scanner (26 Dec 2026): a PDF opens on the device, its pages are chosen, and each goes to the reader as a picture.
   Usage: AAM_CODE=<master code> node tools/check_pdf.js [--shots DIR] [--pdf FILE --out FILE.jpg]
   The reader service is stood in for: nothing is read. --pdf/--out only saves the picture the reader would be sent for page 1 of a real PDF. */
const tapIn = async (p, r, tap) => { const v = x => p.isVisible(`#aam-play [data-r="${x}"]`), hit = x => (tap ? p.tap(`#aam-play [data-r="${x}"]`) : p.click(`#aam-play [data-r="${x}"]`)); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.click("#aam-play .cm-x"); await p.waitForTimeout(200); if (r === "scan-btn") return; } if (r === "scan-btn" && await v("sc-x")) return hit("sc-x"); if (await v("sh-ax")) { await hit("sh-ax"); await p.waitForTimeout(150); if (r === "code-btn") return; } const ph = { "scan-btn": "sh-scan", "code-btn": "sh-code", "mine-btn": "sh-file" }[r]; if (ph && await v(ph)) await hit(ph); else if (r === "scan-more" && !(await v(r))) await p.evaluate(() => document.querySelector('#aam-play [data-r="scan-more"]').click()); else await hit(r); await p.waitForTimeout(300); if (await p.isVisible("#aam-play .cm-x").catch(() => false)) { await p.evaluate(() => { const c = document.querySelector("#aam-play .cm-p"), f = document.querySelector('#aam-play [data-r="scan-file"]'), k = f.click; f.click = () => {}; c.click(); f.click = k; }); } };      // the three ways to add music, wherever this screen keeps them; a live camera is passed by
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const opt = k => process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null, shots = opt("--shots");
  const TOK = "eyJhIjoiYkBleGFtcGxlLmNvbSJ9abcdefgh.0123456789abcdef0123456789abcdef01234567", DIR = fs.mkdtempSync(path.join(require("os").tmpdir(), "aam-pdf-")), FX = f => path.join(DIR, f);
  require("child_process").execFileSync("python3", [path.join(__dirname, "tests", "make_pdfs.py"), DIR]);
  const xml = fs.readFileSync(path.join(__dirname, "tests", "mymusic", "scan-reply.musicxml"), "utf8");
  const png = fs.readFileSync(path.join(__dirname, "tests", "scanpages", "page_b_bb_segno.png"));
  const A = r => '#aam-play [data-r="' + r + '"]';
  const open = async ({ phone, pass, block }) => {
    const ctx = await b.newContext(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1180, height: 860 } }); await wire(ctx); const calls = [], lib = [];
    await ctx.route(/pdfjs-dist/, r => { const u = r.request().url(); lib.push(u); return block && block(u) ? r.abort() : r.fallback(); });
    await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", route => {
      const r = route.request(), u = new URL(r.url()), buf = r.postDataBuffer() || Buffer.alloc(0); calls.push({ path: u.pathname, buf });
      route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(u.pathname === "/lines" ? { ok: true, lines: [] } : { ok: true, musicxml: xml, bars: 4, notes: 24, seconds: 1 }) });
    });
    const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    await page.goto("https://alexattardmusic.com/play/?" + (pass ? "pass=" + TOK + "&" : "") + "player=test"); await page.waitForTimeout(2400);
    if (!pass) { await page.click(A("lib-btn")); await page.waitForTimeout(200); await tapIn(page, "scan-btn"); await page.waitForTimeout(300); await page.fill(A("scan-code"), CODE); }
    return { ctx, page, calls, lib };
  };
  const jpg = c => { const i = c.buf.indexOf(Buffer.from([0xff, 0xd8, 0xff])), j = c.buf.lastIndexOf(Buffer.from([0xff, 0xd9])); return i < 0 ? null : c.buf.subarray(i, j + 2); };
  const size = async (page, buf) => page.evaluate(async s => { const im = new Image(); im.src = "data:image/jpeg;base64," + s; await im.decode(); const c = document.createElement("canvas"); c.width = 200; c.height = 200; const x = c.getContext("2d"); x.drawImage(im, 0, 0, 200, 200);
    const d = x.getImageData(0, 0, 200, 200).data; let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200) dark++; return { w: im.naturalWidth, h: im.naturalHeight, dark }; }, buf.toString("base64"));
  const gone = page => page.waitForSelector(A("pdf"), { state: "detached", timeout: 20000 }).then(() => true, () => false);
  const txt = (page, r) => page.evaluate(q => (document.querySelector(q) || {}).textContent || "", A(r));
  const rows = page => page.evaluate(() => [...document.querySelectorAll("#aam-play .scan-page")].map(e => e.querySelector("b").textContent + " | " + e.querySelector("small").textContent));

  if (opt("--pdf")) {
    const { ctx, page, calls } = await open({}); await page.setInputFiles(A("scan-file"), opt("--pdf")); await page.waitForTimeout(3000);
    if (await page.$(A("pdf-grid") + " button")) { await page.click(A("pdf-grid") + ' button[data-page="' + (opt("--page") || 1) + '"]'); await page.click(A("pdf-go")); }
    console.log("closed", await gone(page), await rows(page), await txt(page, "mine-err")); await page.click(A("scan-read")); await page.waitForTimeout(5000);
    const j = jpg(calls.find(c => c.path === "/scan")); fs.writeFileSync(opt("--out"), j); console.log("saved", j.length, await size(page, j).catch(() => "")); await b.close(); return;
  }

  { // with a code, on a computer: a 12-page PDF, two pages of it, beside a photo
    const { ctx, page, calls, lib } = await open({});
    expect(lib.length === 0, "the PDF opener is not fetched before a PDF is chosen");
    expect(/pdf/.test(await page.getAttribute(A("scan-file"), "accept")) && /image/.test(await page.getAttribute(A("scan-file"), "accept")), "the file picker offers photos and PDFs");
    expect(await txt(page, "scan-go") === "Choose a photo or PDF", "the button says so");
    await page.setInputFiles(A("scan-file"), FX("twelve_pages.pdf")); await page.waitForSelector(A("pdf-grid") + " button", { timeout: 15000 }); await page.waitForTimeout(1800);
    const g = await page.evaluate(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(), go = e.querySelector('[data-r="pdf-go"]'); return { n: e.querySelectorAll(".pdf-grid button").length, drawn: e.querySelectorAll(".pdf-grid canvas").length, side: e.scrollWidth - e.clientWidth, full: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, off: go.disabled, bottom: go.getBoundingClientRect().bottom <= innerHeight }; }, A("pdf"));
    expect(g.n === 12 && g.drawn >= 5, "every page is shown (" + g.n + " pages, " + g.drawn + " drawn so far)"); expect(g.full && g.side <= 1 && g.bottom, "the chooser covers the player, no sideways scroll, its button on screen"); expect(g.off, "nothing chosen: the button waits");
    if (shots) await page.screenshot({ path: path.join(shots, "pdf-computer.png") });
    await page.click(A("pdf-grid") + ' button[data-page="2"]'); await page.click(A("pdf-grid") + ' button[data-page="1"]');
    expect(await txt(page, "pdf-go") === "Use these 2 pages", "two chosen: \"Use these 2 pages\"");
    for (const k of [4, 5, 6, 7, 8, 9, 10]) await page.click(A("pdf-grid") + ' button[data-page="' + k + '"]');
    expect(await txt(page, "pdf-go") === "Use these 8 pages" && /8 pages, the most/.test(await txt(page, "pdf-p")), "a ninth page is refused in words");
    for (const k of [4, 5, 6, 7, 8, 9]) await page.click(A("pdf-grid") + ' button[data-page="' + k + '"]');
    await page.click(A("pdf-go")); expect(await gone(page), "the chooser closes"); await page.waitForTimeout(200);
    expect(JSON.stringify(await rows(page)) === JSON.stringify(["Page 1 | twelve pages, page 1", "Page 2 | twelve pages, page 2"]), "both pages wait in the list, in the PDF's order (" + (await rows(page)).join("; ") + ")");
    expect(await page.inputValue(A("scan-name")) === "twelve pages", "the piece takes the PDF's name");
    await page.setInputFiles(A("scan-file"), { name: "photo.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400); expect((await rows(page)).length === 3, "a photo still joins the list after it");
    await page.click(A("scan-read")); await page.waitForURL(/tune=/, { timeout: 20000 }).catch(() => {}); const s = calls.filter(c => c.path === "/scan"); expect(s.length === 3, "three pages were sent to the reader (" + s.length + ")");
    if (s.length) { const z = await size(page, jpg(s[0])); expect(Math.max(z.w, z.h) === 2600 && z.dark > 400, "page 1 went as a " + z.w + " x " + z.h + " picture with music on it"); expect(!s.some(c => c.buf.includes("%PDF")), "the PDF itself never leaves the device"); }
    await ctx.close();
  }
  { // one page: no question asked; a blank, a broken and a locked PDF are said in words; Cancel leaves the list as it was
    const { ctx, page } = await open({});
    await page.setInputFiles(A("scan-file"), FX("one_page.pdf")); await page.waitForTimeout(300); expect(await gone(page), "a one-page PDF asks nothing"); await page.waitForTimeout(200); expect((await rows(page))[0] === "Page 1 | one page", "and is in the list (" + (await rows(page))[0] + ")");
    await page.setInputFiles(A("scan-file"), FX("locked.pdf")); await page.waitForTimeout(300); await gone(page); expect(/locked with a password/.test(await txt(page, "mine-err")), "a locked PDF: " + await txt(page, "mine-err"));
    await page.setInputFiles(A("scan-file"), FX("broken.pdf")); await page.waitForTimeout(300); await gone(page); expect(/could not be opened/.test(await txt(page, "mine-err")), "a broken PDF: " + await txt(page, "mine-err"));
    await page.setInputFiles(A("scan-file"), FX("twelve_pages.pdf")); await page.waitForSelector(A("pdf-grid") + " button"); await page.click(A("pdf-grid") + ' button[data-page="3"]'); await page.click(A("pdf-go")); await gone(page); expect(/Page 3 of that PDF came out blank/.test(await txt(page, "mine-err")), "a blank page is not sent to be read");
    await page.setInputFiles(A("scan-file"), FX("twelve_pages.pdf")); await page.waitForSelector(A("pdf-grid") + " button"); await page.click(A("pdf-cancel")); expect(await gone(page) && (await rows(page)).length === 1, "Cancel leaves the list as it was");
    await page.setInputFiles(A("scan-file"), FX("twelve_pages.pdf")); await page.waitForSelector(A("pdf-grid") + " button"); await page.keyboard.press("Escape"); expect(await gone(page), "Escape closes it too");
    await ctx.close();
  }
  { // the opener's first address is down: the second serves it (stood in for); both down: said in words
    const { ctx, page } = await open({ block: () => true }); await page.setInputFiles(A("scan-file"), FX("one_page.pdf")); await page.waitForTimeout(400); await gone(page);
    expect(/could not be loaded/.test(await txt(page, "mine-err")), "no opener: " + await txt(page, "mine-err")); await ctx.close();
  }
  { // the guided first scan on a phone, with the free page of the day
    const { ctx, page, calls } = await open({ phone: true, pass: true });
    await page.tap('#aam-play .first [data-inst="alto"]'); await page.waitForTimeout(200); expect(/PDF/.test(await txt(page, "first-pick")), "the guided screen offers a PDF");
    if (shots) await page.screenshot({ path: path.join(shots, "first-phone.png") });
    await page.setInputFiles(A("first-pick-file"), FX("twelve_pages.pdf")); await page.waitForSelector(A("pdf-grid") + " button", { timeout: 15000 }); await page.waitForTimeout(1500);
    expect(/one page a day/.test(await txt(page, "pdf-p")), "a free page a day: it asks for one page");
    await page.tap(A("pdf-grid") + ' button[data-page="1"]'); await page.tap(A("pdf-grid") + ' button[data-page="2"]'); expect(await page.$$eval(A("pdf-grid") + ' button[aria-pressed="true"]', e => e.map(x => x.dataset.page).join()) === "2", "a second tap moves the choice");
    const w = await page.evaluate(q => { const e = document.querySelector(q); return [e.scrollWidth - e.clientWidth, Math.min(...[...e.querySelectorAll(".pdf-grid button")].map(x => x.getBoundingClientRect().width))]; }, A("pdf")); expect(w[0] <= 1 && w[1] > 130, "phone: no sideways scroll, pages wide enough to tell apart (" + Math.round(w[1]) + " px)");
    if (shots) await page.screenshot({ path: path.join(shots, "pdf-phone.png") });
    await page.tap(A("pdf-go")); await page.waitForSelector(A("first-3") + ":not([hidden])", { timeout: 15000 }); await page.waitForTimeout(400); expect(await page.evaluate(q => document.querySelector(q).naturalWidth, A("first-shot")) > 0, "the PDF page chosen is shown with the question"); await page.tap(A("first-read")); await page.waitForURL(/tune=/, { timeout: 20000 }).catch(() => {}); expect(calls.filter(c => c.path === "/scan").length === 1 && /tune=/.test(page.url()), "the page is read and the piece opens"); await ctx.close();
  }
  await b.close(); console.log(bad ? "PDF: " + bad + " of " + n + " FAILED" : "PDF: clear (" + n + ")"); process.exit(bad ? 1 : 0);
})();
