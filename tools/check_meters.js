/* Scans in 5/4, 6/4, 7/4 and 3/2 (26 Dec 2026), and a scan that can't be added says so on the full screen. The reader service is stood in for.
   Usage: AAM_CODE=<master code> node tools/check_meters.js */
const tapIn = async (p, r, tap) => { const s = `#aam-play [data-r="${r}"]`; if (!(await p.isVisible(s)) && await p.$('#aam-play .m-shelf')) { if (await p.isVisible('#aam-play [data-r="sh-ax"]')) await p.click('#aam-play [data-r="sh-ax"]'); await p.click('#aam-play [data-r="sh-add"]'); await p.waitForTimeout(250); } await (tap ? p.tap(s) : p.click(s)); };      // on a phone the three ways to add music are behind the gold button (2 Jan 2027)
const { chromium } = require("playwright");
const { wire, CODE } = require("./wire.js");
const fs = require("fs"), path = require("path"), FX = f => path.join(__dirname, "tests", "mymusic", f);
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const A = r => '#aam-play [data-r="' + r + '"]', png = fs.readFileSync(path.join(__dirname, "tests", "scanpages", "page_b_bb_segno.png"));
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await wire(ctx); let reply = "";
  await ctx.route("https://aam-tunes-793937527349.us-west1.run.app/**", r => r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(new URL(r.request().url()).pathname === "/lines" ? { ok: true, lines: [] } : { ok: true, musicxml: reply, bars: 4, notes: 20 }) }));
  const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
  const home = async () => { await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(2300); };
  const add = (xml, inst, scan) => page.evaluate(async ([xml, inst, scan]) => { try { const r = AAM_MINE.addText([xml], "T", scan ? { scan: true, inst, chrom: 0, title: "T" } : {}); await AAM_MINE.kept(); return { slug: r.slug, bars: r.bars, tune: JSON.parse(localStorage.getItem("aam-mymusic")).tunes[r.slug] }; } catch (e) { return { err: e.message }; } }, [xml, inst, scan]);
  await home();
  { // the page Alex and a friend each waited 3 1/2 minutes for
    const r = await add(fs.readFileSync(FX("liebestraum-64.musicxml"), "utf8"), "piano", true), truth = new Set(JSON.parse(fs.readFileSync(FX("liebestraum-64.truth.json"))).map(x => x[0].toFixed(2) + ":" + x[1]));
    expect(!r.err && r.bars === 15, "Liebestraum No. 3, page 1 in 6/4: " + (r.err || r.bars + " bars"));
    if (!r.err) { const got = new Set(); ["rh", "lh"].forEach(h => (r.tune.sections[0][h] || []).forEach(e => [].concat(e[1]).forEach(m => got.add((Math.round(e[0] * 100) / 100).toFixed(2) + ":" + m))));
      const right = [...truth].filter(x => got.has(x)).length; expect(right >= 203 && got.size - right === 0, right + " of " + truth.size + " notes where the score has them, " + (got.size - right) + " extra");
      expect(/M:6\/4/.test(r.tune.sections[0].abc.rh[0]) && /6\/4/.test(r.tune.subtitle), "the time signature is printed 6/4 (" + r.tune.subtitle + ")"); expect(/ EAcAE|\(EAcAE/.test(r.tune.sections[0].abc.rh[1].replace(/[_=^()]/g, m => m === "(" ? "(" : "")) , "five running eighths share a beam: " + r.tune.sections[0].abc.rh[1]);
      await page.goto("https://alexattardmusic.com/play/?player=test&tune=" + encodeURIComponent(r.slug)); await page.waitForTimeout(4000); expect(await page.evaluate(() => document.querySelectorAll("#aam-play svg .abcjs-note").length) > 150, "the piece is drawn");
      await page.evaluate(() => (document.querySelector('#aam-play [data-r="p-play"]') || document.querySelector('#aam-play [data-r="play"]')).click()); await page.waitForTimeout(9000); expect(await page.evaluate(() => /pause|stop/i.test([...document.querySelectorAll('#aam-play [data-r="p-play"], #aam-play [data-r="play"]')].map(e => (e.getAttribute("aria-label") || "") + e.textContent).join())), "and it plays"); }
  }
  const step = "CDEFGAB".split(""), score = (sig, len) => { const [nb, bt] = sig.split("/"); return '<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>Part</part-name></score-part></part-list><part id="P1">' + [1, 2, 3, 4].map(m => '<measure number="' + m + '">' + (m === 1 ? "<attributes><divisions>2</divisions><key><fifths>0</fifths></key><time><beats>" + nb + "</beats><beat-type>" + bt + "</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>" : "") +
    Array.from({ length: len * 2 }, (_, i) => "<note><pitch><step>" + step[(i + m) % 7] + "</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><voice>1</voice></note>").join("") + "</measure>").join("") + "</part></score-partwise>"; };
  await home();
  for (const [sig, len] of [["5/4", 5], ["6/4", 6], ["7/4", 7], ["3/2", 6], ["12/8", 6], ["4/4", 4], ["3/4", 3], ["6/8", 3]]) for (const scan of [true, false]) {
    const r = await add(score(sig, len), "", scan); expect(!r.err && r.bars === 4 && r.tune.subtitle.includes(sig) && r.tune.sections[0].rh.length === len * 8 && Math.abs(r.tune.sections[0].rh[len * 2][0] - len) < 0.01, (scan ? "a scan" : "a file") + " in " + sig + ": " + (r.err || r.tune.subtitle));
  }
  { // one that can't be added (5/8): said on the full screen, and OK puts it away
    reply = score("5/8", 2.5); await page.click(A("lib-btn")); await page.waitForTimeout(200); await tapIn(page, "scan-btn"); await page.waitForTimeout(200); await page.fill(A("scan-code"), CODE); await page.setInputFiles(A("scan-file"), { name: "p.png", mimeType: "image/png", buffer: png }); await page.waitForTimeout(400); await page.click(A("scan-read"));
    await page.waitForSelector(A("scan-fail") + ":not([hidden])", { timeout: 15000 }).catch(() => {}); const f = await page.evaluate(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(); return { on: !e.hidden && r.width >= innerWidth - 1 && r.height >= innerHeight - 1, t: e.textContent, wait: document.querySelector('#aam-play [data-r="scan-wait"]').hidden }; }, A("scan-fail"));
    expect(f.on && f.wait && /This music is in 5\/8/.test(f.t), "a scan that can't be added says why on the full screen: " + f.t); await page.screenshot({ path: "/tmp/shots/fail-phone.png" }).catch(() => {}); await page.click(A("scan-fail") + " button"); expect(await page.evaluate(q => document.querySelector(q).hidden, A("scan-fail")), "OK closes it");
  }
  { // a free page that could not be opened is given back, and the person is told
    const TOK = "eyJhIjoiYkBleGFtcGxlLmNvbSJ9abcdefgh.0123456789abcdef0123456789abcdef01234567", c2 = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); await wire(c2); const back = [];
    await c2.route("https://aam-tunes-793937527349.us-west1.run.app/**", r => { const p = new URL(r.request().url()).pathname; if (p === "/scan-back") back.push(r.request().postData()); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(p === "/lines" ? { ok: true, lines: [] } : p === "/scan-back" ? { ok: true } : { ok: true, back: "abc123", musicxml: reply, bars: 4, notes: 20 }) }); });
    const g = await c2.newPage(); g.on("pageerror", e => expect(false, "script error: " + e.message)); await g.goto("https://alexattardmusic.com/play/?pass=" + TOK + "&player=test"); await g.waitForTimeout(2600); await g.tap('#aam-play .first [data-inst="alto"]'); await g.waitForTimeout(150);
    await g.setInputFiles(A("first-pick-file"), { name: "p.png", mimeType: "image/png", buffer: png }); await g.click(A("first-read")); await g.waitForSelector(A("scan-fail") + ":not([hidden])", { timeout: 15000 }).catch(() => {}); await g.waitForTimeout(500);
    const t = await g.evaluate(q => document.querySelector(q).textContent, A("scan-fail")); expect(back.length === 1 && /abc123/.test(back[0]) && /5\/8/.test(back[0]), "the free page is asked back once, with the reason"); expect(/didn\u2019t use up your free page/.test(t), "and the person is told: " + t);
    await g.click(A("scan-fail") + " button"); reply = score("4/4", 4); await g.setInputFiles(A("first-pick-file"), { name: "p.png", mimeType: "image/png", buffer: png }); await g.click(A("first-read")); await g.waitForURL(/tune=/, { timeout: 15000 }).catch(() => {}); expect(/tune=/.test(g.url()) && back.length === 1, "another page can be scanned straight after; a page that opens is not given back"); await c2.close();
  }
  await b.close(); console.log(bad ? "METERS: " + bad + " of " + n + " FAILED" : "METERS: clear (" + n + ")"); process.exit(bad ? 1 : 0);
})();
