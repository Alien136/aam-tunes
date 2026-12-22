// Theory cards and ear training against a stand-in account core: levels come from the account, go back to it, and are never written over when
// the account can't be read.   NODE_PATH=<playwright> node tools/check_cards_account.js
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const html = fs.readFileSync(path.join(__dirname, "..", "theory", "cards.html"), "utf8");
let bad = 0; const expect = (c, m) => { if (!c) bad++; console.log((c ? "  ok   " : "  FAIL ") + m); };
(async () => {
  const b = await chromium.launch();
  for (const [app, key, book] of [["", "aam-cards", "theory"], ["ear", "aam-ear", "ear"]]) {
    const run = async (first, saved) => {
      const page = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.route("**/*", r => r.request().url().startsWith("https://alexattardmusic.com/") ? r.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><body>" }) : r.abort());
      await page.goto("https://alexattardmusic.com/x/");
      await page.evaluate(([html, app, key, first, saved]) => {
        localStorage.setItem("aam-acct", "1"); localStorage.setItem(key, JSON.stringify({ set: { inst: "alto", mode: app ? "hilo" : "name", clef: "treble", level: 1, round: "sprint" }, best: {}, miss: {}, lv: {}, clr: {}, th: { alto: 2 } }));
        window.AAM_APP = app; window.__puts = []; window.__down = first === "down";
        window.AAM_ACCT = { v: 1, busy() {}, count() {}, dataGet: () => Promise.resolve(window.__down ? undefined : saved), dataPut: (n, o) => { window.__puts.push([n, JSON.parse(JSON.stringify(o))]); return Promise.resolve(); } };
        const d = document.createElement("div"); d.innerHTML = html; document.body.appendChild(d);
        d.querySelectorAll("script").forEach(s => { const n = document.createElement("script"); n.textContent = s.textContent; s.replaceWith(n); });
      }, [html, app, key, first, saved]);
      await page.waitForTimeout(600); return page;
    };
    const acct = { set: { inst: "alto" }, best: {}, miss: {}, lv: {}, clr: { "alto|name": 3 }, th: { alto: 9 }, now: { alto: 10 } };
    let p = await run("up", acct), puts = await p.evaluate(() => window.__puts);
    expect(puts.length && puts[0][0] === book && puts[0][1].th.alto === 9 && puts[0][1].now.alto === 10, book + ": the higher level in the account wins and is saved back");
    expect(/Level (9|1\d)/.test(await p.evaluate(() => document.body.innerText)), book + ": the page shows the account's level");
    p = await run("down", acct);
    expect(!(await p.evaluate(() => window.__puts)).length, book + ": the account can't be read: nothing is written over it");
    await p.evaluate(() => { window.__down = false; });
    // any change on the page saves: the account is read first, then written
    await p.evaluate(() => { const sel = [...document.querySelectorAll("button")].find(x => /^(Clarinet|Flute|Tenor)/.test(x.textContent.trim())) || document.querySelector("select"); if (sel.tagName === "SELECT") { sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length; sel.dispatchEvent(new Event("change", { bubbles: true })); } else sel.click(); });
    await p.waitForTimeout(3700); puts = await p.evaluate(() => window.__puts);
    expect(puts.length && puts.every(x => x[1].th.alto === 9), book + ": back in reach, the next save reads it first and keeps Level 9 (" + puts.length + " saved)");
  }
  await b.close(); console.log(bad ? bad + " FAILED" : "cards and accounts: all clear"); process.exit(bad ? 1 : 0);
})();
