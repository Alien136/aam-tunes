/* The play-along with a student's account (21 Dec 2026): booklets saved to the account open on a new device without a code, the
   booklets here go back to the account with their names, and a signed-in student gets the free scanner without the emailed link.
   Firebase is replaced by tools/test_fb. Usage: AAM_CODE=<master code> node tools/check_player_account.js */
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const { ROOT, NM } = require("./wire.js");
(async () => {
  const b = await chromium.launch(); let bad = 0, n = 0, passAsked = 0;
  const expect = (c, what) => { n++; if (!c) { bad++; console.log("FAIL " + what); } else console.log("ok   " + what); };
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 } });
  const H = { "access-control-allow-origin": "*" };
  await ctx.route("**/*", route => {
    const u = new URL(route.request().url());
    const file = f => fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: /\.json$/.test(f) ? "application/json" : /\.js$/.test(f) ? "application/javascript" : "text/plain; charset=utf-8", headers: H }) : route.abort();
    if (u.hostname === "alexattardmusic.com" && u.pathname.startsWith("/play"))           // the play page: the player's loader, then the site's menu-bar script (with the account core)
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body style='margin:0'>" + fs.readFileSync(path.join(ROOT, "player/loader.html"), "utf8") + "<script>" + fs.readFileSync(path.join(ROOT, "account/header.js"), "utf8") + "</script>" });
    if (u.hostname === "raw.githubusercontent.com") { const rel = u.pathname.replace(/^\/[^/]+\/[^/]+\/[^/]+\//, ""); return file(rel === "release/player.html" ? path.join(ROOT, "player/aam-player.html") : path.join(ROOT, rel)); }
    if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
    if (u.hostname === "cdn.jsdelivr.net" && u.pathname.startsWith("/npm/")) return file(path.join(NM, u.pathname.replace(/^\/npm\/([^@/]+)@[^/]+/, "$1")));
    if (/run\.app$/.test(u.hostname) && u.pathname === "/account-pass") { passAsked++; return route.fulfill({ contentType: "application/json", headers: H, body: JSON.stringify({ ok: true, pass: "PASSFROMACCOUNT0123456789.abcdef" }) }); }
    return route.abort();
  });
  // a new device: signed in (Maya, confirmed), nothing unlocked here; her account holds the alto Beginner Booklet
  await ctx.addInitScript(() => { try { if (!localStorage.getItem("aam-auto")) localStorage.setItem("aam-auto", "0"); } catch (e) {} });      // the one-time "listen while I practice?" card has its own check (check_auto.js)
  await ctx.addInitScript(() => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
    localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
    localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "u1x", verified: true } }, current: "maya@example.com", sent: [],
      docs: { "users/u1x/data/library": { pdfs: { "sax-beginner-alto": { title: "sax-beginner-alto", at: 1 } }, keys: { "sax-beginner-alto": "00ff" } } } })); });
  const page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
  await page.goto("https://alexattardmusic.com/play/?player=test"); await page.waitForTimeout(5000);
  const st = await page.evaluate(() => ({ gate: !!document.querySelector('#aam-play [data-r="gate"]:not([hidden])') && document.querySelector('#aam-play [data-r="gate"]').offsetParent !== null,
    lib: JSON.parse(localStorage.getItem("aam-library") || "{}"), url: location.search, title: (document.querySelector("#aam-play h1, #aam-play [data-r=title]") || {}).textContent || "" }));
  expect(st.lib.pdfs && st.lib.pdfs.indexOf("sax-beginner-alto") >= 0 && st.lib.keys && st.lib.keys["sax-beginner-alto"] === "00ff", "the booklet in the account is unlocked on this device too, with its file key");
  expect(/^sax-beginner-alto-/.test(st.lib.last || "") && await page.evaluate(() => !!document.querySelector("#aam-play .score svg")), "the player opens the booklet's first tune, not the code screen (" + st.lib.last + ")");
  await page.waitForTimeout(1500);
  const fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
  const L = fb.docs["users/u1x/data/library"];
  expect(L.pdfs["sax-beginner-alto"].title === "Saxophone Beginner Booklet · Alto" && /^sax-beginner-alto-/.test(L.pdfs["sax-beginner-alto"].first || ""), "the account gets the booklet's real name and first tune (" + JSON.stringify(L.pdfs) + ")");
  expect(passAsked >= 1 && await page.evaluate(() => localStorage.getItem("aam-scan-pass")) === "PASSFROMACCOUNT0123456789.abcdef", "signed in: the free scanner pass comes from the account, no email needed");
  const btn = await page.evaluate(() => { const b = document.querySelector('#aam-play [data-r="acct-btn"]'), r = b.getBoundingClientRect(), l = document.querySelector('#aam-play [data-r="lib-btn"]').getBoundingClientRect();
    return { shown: !b.hidden && r.width > 0, text: b.textContent, label: b.getAttribute("aria-label"), href: b.href, beside: Math.abs(r.top + r.height / 2 - l.top - l.height / 2) < 4 && r.left >= l.right }; });
  expect(btn.shown && /^(Hi, M\w*)?M$/.test(btn.text) && /saved/.test(btn.label) && btn.href === "https://alexattardmusic.com/account/" && btn.beside, "the account button shows M beside My tunes and goes to My account (" + JSON.stringify(btn) + ")");
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(800);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "on a phone the header still fits with the account button");
  if (process.argv.includes("--shots")) await page.screenshot({ path: process.argv[process.argv.indexOf("--shots") + 1] + "/player-account-phone.png" });
  await b.close();
  console.log(bad ? bad + " PROBLEM(S) of " + n : n + " player account checks passed");
  process.exit(bad ? 1 : 0);
})();
