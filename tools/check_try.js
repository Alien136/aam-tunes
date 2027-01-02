// "How hard should the scanner try?" (2 Jan 2027) and the lines to line the page up with. Our reader is stood in for.
//   . /tmp/env.sh; node tools/check_try.js [--shots folder]
const { launch, open } = require("./lab/open.js"), fs = require("fs"), path = require("path"); let n = 0, bad = 0; const ok = (c, t) => { n++; if (!c) bad++; console.log((c ? "ok   " : "FAIL ") + t); };
const shots = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : "", FX = f => path.join(__dirname, "tests", "mymusic", f), A = r => '#aam-play [data-r="' + r + '"]';
(async () => {
  const b = await launch();
  const run = async (o, f) => {
    const sent = []; const p = await open(b, "player", { header: true, w: o.w, h: o.h, query: "player=test&beta&t=sax-beginner-alto-hot-cross-buns&c=" + encodeURIComponent(process.env.AAM_CODE), wait: 4500, service: async (u, r) => { if (u === "/") return { body: { ok: true, tries: o.tries !== false } }; if (/lines$/.test(u)) return { body: { ok: true, lines: [] } }; if (/scan$/.test(u)) { const d = r.postData() || ""; sent.push((/name="try"\r\n\r\n(\d)/.exec(d) || [])[1]); return { body: { ok: true, musicxml: fs.readFileSync(FX("scan-reply.musicxml"), "utf8"), bars: 4, notes: 24, seconds: 1 } }; } return { body: { ok: true } }; } });
    await p.evaluate(i => { [...document.querySelectorAll("dialog[open] button")].filter(e => /Not now/.test(e.textContent)).forEach(e => e.click()); localStorage.setItem("aam-inst", JSON.stringify({ i, at: 1 })); }, o.inst || "alto");
    await p.click(A("lib-btn")); await p.waitForTimeout(500); await p.click(A(o.w < 760 ? "sh-scan" : "scan-btn")); await p.waitForTimeout(900);
    const cam = await p.isVisible("#aam-play .cm-g"); if (await p.isVisible("#aam-play .cm-p")) { await p.evaluate(() => { const i = document.querySelector('[data-r="scan-file"]'), k = i.click; i.click = () => {}; document.querySelector("#aam-play .cm-p").click(); i.click = k; }); await p.waitForTimeout(250); }
    await f(p, sent, cam); ok(!p.errors.length, o.w + ": no script errors " + p.errors); await p.context().close(); };
  const see = p => p.evaluate(() => { const q = document.querySelector('[data-r="sc-try"]'), B = [...q.querySelectorAll("button")].filter(e => e.getClientRects().length), r = B.map(e => e.getBoundingClientRect()); return { on: !!q.getClientRects().length, t: B.map(e => e.textContent).join("|"), k: (B.find(e => e.getAttribute("aria-pressed") === "true") || {}).textContent, s: q.querySelector("small").textContent, under: q.getBoundingClientRect().top >= document.querySelector('[data-r="scan-kind"]').getBoundingClientRect().bottom, fit: r.every(x => x.height >= 44 && x.left >= 0 && x.right <= innerWidth) && B.every(e => e.scrollWidth <= e.clientWidth + 1) }; });
  for (const [w, h] of [[393, 660], [320, 568], [1280, 800]]) await run({ w, h }, async (p, sent, cam) => {
    if (w < 760) ok(cam, w + ": the camera has its lines"); ok(!(await see(p)).on, w + ": nothing asked before there is a page");
    await p.setInputFiles(A("scan-file"), FX("page.jpg")); await p.waitForTimeout(900); let s = await see(p); ok(s.on && s.t === "Quick|Careful" && s.fit && s.under, w + ": the question under What's on your page, two answers, none cut off " + JSON.stringify(s));
    ok(s.k === "Careful" && /every line/.test(s.s), w + ": it starts on Careful"); await p.click(A("sc-try") + ' [data-try="1"]'); s = await see(p); ok(s.k === "Quick" && /once/.test(s.s), w + ": Quick says what it does");
    if (shots) { await p.evaluate(() => document.querySelector('[data-r="sc-try"]').scrollIntoView({ block: "center" })); await p.waitForTimeout(200); await p.screenshot({ path: path.join(shots, "try-" + w + ".png") }); }
    await p.click(A("scan-read")); await p.waitForTimeout(w === 393 ? 2500 : 1500); ok(sent.join() === "1", w + ": the reader is told how hard to try (" + sent + ")"); });
  await run({ w: 393, h: 660, inst: "piano" }, async p => { await p.setInputFiles(A("scan-file"), FX("page.jpg")); await p.waitForTimeout(900); ok(!(await see(p)).on, "a piano page: not asked, it is read once either way"); });
  await run({ w: 393, h: 660, tries: false }, async (p, sent) => { await p.setInputFiles(A("scan-file"), FX("page.jpg")); await p.waitForTimeout(900); ok(!(await see(p)).on, "a reader that can't choose: no question"); });
  await b.close(); console.log(bad ? bad + " of " + n + " FAILED" : n + " effort checks passed"); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
