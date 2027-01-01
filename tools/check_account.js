// Browser checks for the My account page and the menu-bar account button (Firebase replaced by tools/test_fb stand-ins).
//   AAM_NODE_MODULES=<node_modules with abcjs> NODE_PATH=<playwright> node tools/check_account.js [--shots dir]
const { home, pick } = require("./lab/home.js"); 
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const HEADER = fs.readFileSync(path.join(__dirname, "test_fb", "site-header.html"), "utf8");
const problems = [], ok = [];
const expect = (c, m) => { (c ? ok : problems).push(m); if (!c) console.log("  FAIL: " + m); };
const R = r => '#aam-sight [data-r="' + r + '"]';
const txt = (p, r) => p.evaluate(s => (document.querySelector(s) || {}).textContent || "", R(r));
async function wire(ctx, opt = {}) {                        // opt.noGoogle: www.gstatic.com out of reach (opt.server: our own server answers, as in a Private tab) · opt.mail(form): our own mailer answers · opt.band: the site page's own heading
  await ctx.addInitScript(() => { window.AAM_NOLETTER = true; });      // the letter of a new planner has its own check (check_letter.js)
  if (!opt.board) await ctx.addInitScript(() => { window.AAM_OPEN = window.AAM_OPEN || "hw"; });      // the homework drawer is open, as with /account/?open=hw (section 11 checks the board as a student finds it)
  await ctx.route("**/*", route => {
    const u = new URL(route.request().url()), H = { "access-control-allow-origin": "*" };
    if (u.hostname === "alexattardmusic.com") {
      const band = u.pathname.startsWith("/account") && opt.band ? "<section class='elementor-top-section' style='background:#15181d;color:#fff;padding:80px 28px 40px'><h2 style='font:700 32px/1 Georgia,serif;margin:0 auto;max-width:1040px'>My account</h2></section><div style='height:24px'></div>" : "";
      const loader = u.pathname.startsWith("/account") ? fs.readFileSync(path.join(ROOT, "account", "loader.html"), "utf8") : u.pathname.startsWith("/sight") ? fs.readFileSync(path.join(ROOT, "sight", "loader.html"), "utf8") : "<p style='padding:20px'>Another page</p>";
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body>" + HEADER + band + loader + fs.readFileSync(path.join(ROOT, "account", "header-loader.html"), "utf8") + "</body>" });
    }
    if (u.hostname === "raw.githubusercontent.com") {
      const f = { "/account/account.html": LIVE ? "release/account.html" : "account/account.html", "/account/header.js": LIVE ? "release/account-header.js" : "account/header.js", "/sight/sight.html": "sight/sight.html", "/account/firebase-12.0.0.js": "account/firebase-12.0.0.js",
        "/release/account.html": LIVE ? "release/account.html" : "account/account.html", "/release/account-header.js": LIVE ? "release/account-header.js" : "account/header.js", "/release/sight.html": "sight/sight.html" };      // the live addresses, with the files about to be released
      for (const k in f) if (u.pathname.endsWith(k)) return route.fulfill({ body: fs.readFileSync(path.join(ROOT, f[k])), contentType: "text/plain; charset=utf-8", headers: H });
      return route.fulfill({ status: 404, body: "", headers: H });
    }
    if (u.pathname === "/generate_204" && !opt.noGoogle) return route.fulfill({ status: 204, headers: H });
    if (u.hostname === "www.gstatic.com" && opt.noGoogle) return route.abort();
    if (/run\.app$/.test(u.hostname) && opt.server && u.pathname === "/") return route.fulfill({ body: "{}", contentType: "application/json", headers: H });
    if (u.pathname === "/account-mail" && opt.mail) { const a = opt.mail(route.request().postData() || ""); return route.fulfill({ status: a[0], body: JSON.stringify(a[1]), contentType: "application/json", headers: H }); }
    if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
    if (u.hostname === "cdn.jsdelivr.net") { const f = path.join(process.env.AAM_NODE_MODULES || "", "abcjs/dist/abcjs-basic-min.js"); return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: "application/javascript", headers: H }) : route.abort(); }
    return route.abort();
  });
}
const LIVE = process.argv.includes("--live");
(async () => {
  const t0 = Date.now(), b = await chromium.launch();
  try {
    // a student who already plays on this device: Level 24 on alto, some stars and days
    const seed = () => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      const d = new Date(), k = x => x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate(), days = {}; for (let i = 0; i < 3; i++) { const x = new Date(d); x.setDate(d.getDate() - i); days[k(x)] = 3; }
      localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 23 }, placed: true, cv: 2, t: 1, total: 42, bestStreak: 5, days, stars: { "sax|23": { 1: 3, 2: 3, 3: 2 }, "sax|22": { 1: 2 } }, best: {} })); };
    let ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await wire(ctx); await ctx.addInitScript(seed);
    let page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
    // 1. signed out: the menu bar says Sign in and goes to the account page, which opens the sign-in form
    await page.goto("https://alexattardmusic.com/sight/?beta"); await page.waitForSelector("nav.links .aam-acct", { timeout: 8000 });
    expect(/^Free apps$/.test((await page.textContent("nav.links .aam-acct > a")).trim()) && /\/student-login\/$/.test(await page.getAttribute("nav.links .aam-acct > a", "href")), "signed out, the menu bar shows Free apps, linking to the student page");
    expect(await page.evaluate(() => { const l = document.querySelector("nav.links"), a = l.querySelector(".aam-acct"), bk = l.querySelector("a.btn"); return a.nextElementSibling === bk; }), "Free apps sits just before Book a free lesson");
    expect(await page.evaluate(() => [...document.querySelectorAll("nav.links > .sub")].filter(x => getComputedStyle(x).display !== "none").length === 1), "the old Students drop-down is gone: one menu item for students");
    expect(await page.evaluate(() => {                          // the home page's own Menu block has no "aam-site" class: the same menu there
      const src = document.querySelector(".aam-site"), copy = src.cloneNode(true); copy.className = "v2 aam aam-dark"; copy.querySelectorAll(".aam-acct, [data-aam-old]").forEach(x => { x.remove ? (x.classList.contains("aam-acct") ? x.remove() : x.removeAttribute("data-aam-old")) : 0; });
      document.body.appendChild(copy); window.__aamHeader();
      const subs = [...copy.querySelectorAll("nav.links > .sub")].filter(x => getComputedStyle(x).display !== "none"); const ok = subs.length === 1 && subs[0].classList.contains("aam-acct"); copy.remove(); return ok; }),
      "a menu block without the aam-site class (the home page) also shows only Free apps");
    expect((await page.$$eval("nav.links .aam-acct .drop a", as => as.map(a => a.textContent).join("|"))) === "Sign in or create a free account|Play-along|Theory|Ear training|Sight-reading|Metronome|Free scanner|Lessons and billing", "Free apps lists sign in first, then the six apps, and lessons and billing");
    await page.hover("nav.links .aam-acct > a"); await page.waitForTimeout(200);
    await page.click("nav.links .aam-acct .drop a.aam-strong"); await page.waitForSelector(R("acct-form") + ":not([hidden])", { timeout: 8000 });
    expect(/^Sign in$/.test(await txt(page, "acct-title")) && await page.isVisible(R("newhere-go")) && !/Not now/.test(await txt(page, "acct-links")), "My account, signed out: the sign-in form is open, with New here? below it");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-signed-out.png") });
    {   // 27 Dec 2026: someone sent here by the metronome signs up, may tick the practice tips (never ticked for them), confirms, and lands back on the metronome
      const c2 = await b.newContext({ viewport: { width: 390, height: 780 } }); await wire(c2, { board: true }); const p2 = await c2.newPage(), posts = []; p2.on("request", r => { if (/mailerlite/.test(r.url())) posts.push(r.url()); });
      await p2.goto("https://alexattardmusic.com/account/?new=1&go=metronome&beta"); await p2.waitForSelector(R("acct-form") + ":not([hidden])", { timeout: 8000 });
      expect(await p2.isVisible(R("acct-tips-l")) && !(await p2.isChecked(R("acct-tips"))), "sign-up offers the practice tips, unticked"); if (SHOTS) await p2.screenshot({ path: path.join(SHOTS, "account-from-metronome.png"), fullPage: true });
      await p2.fill(R("acct-name"), "Sam"); await p2.fill(R("acct-email"), "sam@example.com"); await p2.fill(R("acct-pass"), "longenough1"); await p2.check(R("acct-age")); await p2.check(R("acct-tips")); await p2.click(R("acct-go"));
      await p2.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 }); await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["sam@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); }); expect(!posts.length, "before the email is confirmed, nothing goes to the mailing list");
      await p2.click(R("acct-go")); await p2.waitForURL(/\/metronome\/\?beta$/, { timeout: 8000 }).catch(() => {}); expect(/\/metronome\/\?beta$/.test(p2.url()), "from the metronome: once confirmed, straight back to it (" + p2.url() + ")"); await p2.waitForTimeout(400); expect(posts.length === 1 && /\/2811657\/forms\/\d+\/subscribe$/.test(posts[0]), "once confirmed, the address goes to the list, once (" + posts.join() + ")"); await p2.goto("https://alexattardmusic.com/account/"); await p2.waitForTimeout(900); expect(posts.length === 1, "the next visit sends nothing again");
      await p2.goto("https://alexattardmusic.com/account/?new=1"); await p2.evaluate(() => localStorage.clear()); await p2.goto("https://alexattardmusic.com/account/?new=1"); await p2.waitForSelector(R("acct-form") + ":not([hidden])", { timeout: 8000 }); expect(await p2.isVisible(R("acct-tips-l")) && !(await p2.isChecked(R("acct-tips"))), "visitors see the tips box, unticked");
      await p2.fill(R("acct-name"), "Lee"); await p2.fill(R("acct-email"), "lee@example.com"); await p2.fill(R("acct-pass"), "longenough1"); await p2.check(R("acct-age")); await p2.click(R("acct-go")); await p2.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 });
      await p2.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["lee@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); }); await p2.click(R("acct-go")); await p2.waitForTimeout(1200); expect(posts.length === 1, "box left empty: a confirmed account is not put on the list"); await c2.close();
    }
    // 2. create an account here, confirm it: the page greets by first name and shows this device's progress
    await page.click(R("newhere-go")); expect(!(await page.isVisible(R("newhere-go"))) && await page.isVisible(R("fam")), "Create a free account opens the form, with what the account gives still beside it"); await page.fill(R("acct-name"), "Maya"); await page.fill(R("acct-email"), "maya@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.check(R("acct-age")); await page.click(R("acct-go"));
    await page.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["maya@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); });
    await page.click(R("acct-go")); await page.waitForFunction(() => !document.querySelector('#aam-sight [data-r="prof"]').hidden, null, { timeout: 8000 });
    await page.waitForFunction(() => /Progress saved/.test(document.querySelector('#aam-sight [data-r="acct-sync"]').textContent), null, { timeout: 8000 });
    expect(await txt(page, "hi") === "Hi Maya" && /maya@example\.com/.test(await txt(page, "mail")), "signed in: Hi Maya and the email");
    expect(await txt(page, "st-level") === "Level 24 of 80" && await txt(page, "st-sec") === "New notes: Upper B and Upper C" && /^Section 3, The whole staff: level 4 of 10$/.test(await txt(page, "st-bar-t")) && await txt(page, "st-stars") === "2" && await txt(page, "st-streak") === "3" && /best 5/.test(await txt(page, "st-best")) && await txt(page, "st-lines") === "42",
      "the profile shows level, section, stars, streak and lines (" + [await txt(page, "st-level"), await txt(page, "st-stars"), await txt(page, "st-streak"), await txt(page, "st-lines")].join(" / ") + ")");
    expect(/^Hi Maya/.test((await page.textContent("nav.links .aam-acct > a")).trim()), "the menu bar now says Hi Maya");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-profile.png"), fullPage: true });
    // 3. the menu: My account, Sight-reading, Sign out
    // the home screen covers the site's bar: what its menu holds is under the round button too
    expect((await page.$$eval("nav.links .aam-acct .drop a", as => as.map(a => a.textContent).join("|"))) === "My account|Play-along|Theory|Ear training|Sight-reading|Metronome|Free scanner|Lessons and billing|Sign out", "the Hi menu holds My account, the six apps, Lessons and billing, Sign out");
    await page.click("#aam-sight .fx-who a.hi"); await page.waitForTimeout(300); expect((await page.$$eval("#aam-sight .ac-more a", l => l.map(a => a.textContent).join("|"))) === "Metronome|Free scanner|Lessons and billing|Alex Attard Music" && await page.isVisible(R("acct-out-btn")) && await page.isVisible(".ac-more"), "the round button: the details, the other pages and Sign out");
    // 4. change the first name: the page and the menu bar follow
    await page.fill(R("name"), "Mia"); await page.click(R("name-save")); await page.waitForTimeout(400);
    expect(await txt(page, "hi") === "Hi Mia" && /^Hi Mia/.test((await page.textContent("nav.links .aam-acct > a")).trim()), "saving a new first name updates the page and the menu bar");
    // 5. another page of the site: the menu bar remembers, with no Firebase loaded
    await page.goto("https://alexattardmusic.com/events/?beta"); await page.waitForSelector("nav.links .aam-acct");
    expect(/^Hi Mia/.test((await page.textContent("nav.links .aam-acct > a")).trim()) && !(await page.evaluate(() => [...performance.getEntriesByType("resource")].some(e => /gstatic/.test(e.name)))), "on another page the menu bar says Hi Mia without loading Firebase");
    // 5a. from the scanner page: signing in goes on to the first scan, once
    await page.evaluate(() => localStorage.setItem("aam-go", "scan " + Date.now())); await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForURL(/\/play\/\?first=1/, { timeout: 8000 }).catch(() => {});
    expect(/\/play\/\?first=1&player=test&beta/.test(page.url()) && !(await page.evaluate(() => localStorage.getItem("aam-go"))), "someone who came from the scanner page goes on to the first scan, once (" + page.url() + ")");
    await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(R("prof") + ":not([hidden])", { timeout: 8000 }); expect(/account/.test(page.url()), "the next visit to My account stays there");
    // 5b. the account core (21 Dec 2026): practice minutes, scans, library and theory progress go to the account
    await page.goto("https://alexattardmusic.com/theory/?beta"); await page.waitForFunction(() => window.AAM_ACCT && window.AAM_ACCT.v >= 1, null, { timeout: 8000 });
    expect(await page.evaluate(() => window.__aamFb ? window.__aamFb.then(m => m.from) : "") === "google", "a tool page, signed in: the account core loads Firebase");
    await page.mouse.click(300, 300); await page.waitForTimeout(11000);                   // two ticks of the practice meter while the student is using the page
    const qd = await page.evaluate(() => window.AAM_ACCT.pending());
    const today = Object.keys(qd)[0] || "";
    expect(/^20\d\d-\d\d-\d\d$/.test(today) && qd[today].theory >= 5, "the practice meter counts time on the theory page (" + JSON.stringify(qd) + ")");
    await page.evaluate(() => window.AAM_ACCT.busy("player", "band", true, "sax-beginner-alto-ode-to-joy"));
    await page.waitForTimeout(5600); await page.evaluate(() => { window.AAM_ACCT.busy("player", "band", false); window.AAM_ACCT.count("scans"); });
    await page.evaluate(() => window.AAM_ACCT.flush()); await page.waitForTimeout(500);
    let fbm = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    const uid = fbm.users["maya@example.com"].uid, dd = fbm.docs["users/" + uid + "/days/" + today] || {};
    expect(dd.theory >= 5 && dd.player >= 5 && dd.scans === 1 && dd.tunes && dd.tunes["sax-beginner-alto-ode-to-joy"] >= 5 && !Object.keys(await page.evaluate(() => window.AAM_ACCT.pending())).length,
      "the minutes go to the account: theory, play-along with the tune's name, and a scanned page (" + JSON.stringify(dd) + ")");
    await page.evaluate(() => window.AAM_ACCT.libPut({ pdfs: ["sax-beginner-alto", "all"], keys: { "sax-beginner-alto": "ab12", all: "zz" } }, { "sax-beginner-alto": { title: "Saxophone Beginner Booklet · Alto", first: "sax-beginner-alto-01-first-note" } }));
    await page.waitForTimeout(400); fbm = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
    const lib = fbm.docs["users/" + uid + "/data/library"] || {};
    expect(lib.pdfs && lib.pdfs["sax-beginner-alto"] && lib.pdfs["sax-beginner-alto"].title === "Saxophone Beginner Booklet · Alto" && !lib.pdfs.all && lib.keys["sax-beginner-alto"] === "ab12" && !("all" in lib.keys),
      "a booklet unlocked here goes to the account, and the teacher code never does");
    expect(JSON.stringify(await page.evaluate(() => window.AAM_ACCT.libGet().then(l => Object.keys(l.pdfs)))) === '["sax-beginner-alto"]', "the library comes back from the account");
    await page.evaluate(() => window.AAM_ACCT.dataPut("theory", { best: { a: 7 }, miss: {} })); await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.AAM_ACCT.dataGet("theory"))).best.a === 7, "theory progress is saved to the account and read back");
    await page.evaluate(() => window.AAM_ACCT.dataPut("ear", { best: {}, miss: {}, th: { alto: 4 } })); await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.AAM_ACCT.dataGet("ear"))).th.alto === 4 && (await page.evaluate(() => window.AAM_ACCT.dataGet("theory"))).best.a === 7, "ear training has its own place in the account");
    // when the account can't be read or reached, nothing in it is written over and no minute is lost or counted twice (22 Dec 2026)
    const docs = () => page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).docs);
    await page.evaluate(() => { window.__fbDown = /data\//; });
    expect(await page.evaluate(() => window.AAM_ACCT.dataGet("theory").then(r => r === undefined)), "an account that can't be read says so (not the same as empty)");
    await page.evaluate(() => { const g = window.AAM_ACCT.libPut({ pdfs: ["other-book"], keys: {} }, {}); setTimeout(() => { window.__fbDown = null; }, 0); return g; });
    expect(!!((await docs())["users/" + uid + "/data/library"].pdfs || {})["sax-beginner-alto"], "a booklet unlocked while the account can't be read doesn't wipe the others");
    const old = "2026-01-02", was = ((await docs())["users/" + uid + "/days/" + today] || {}).ear || 0;
    await page.evaluate(([d, o]) => { window.__fbDown = new RegExp("days/" + o); localStorage.setItem("aam-usage-q", JSON.stringify({ [d]: { ear: 60 }, [o]: { ear: 30 } })); return window.AAM_ACCT.flush(); }, [today, old]);
    let pend = await page.evaluate(() => window.AAM_ACCT.pending());
    expect(((await docs())["users/" + uid + "/days/" + today] || {}).ear === was + 60 && !(pend[today] || {}).ear && (pend[old] || {}).ear === 30, "one day saved, one not: only the unsaved one waits (" + JSON.stringify(pend) + ")");
    await page.evaluate(() => { window.__fbDown = null; return window.AAM_ACCT.flush(); });
    expect(((await docs())["users/" + uid + "/days/" + old] || {}).ear === 30, "and it goes in at the next try, once; ear training minutes are taken");
    await page.evaluate(() => { Object.defineProperty(navigator, "onLine", { value: false, configurable: true }); localStorage.setItem("aam-usage-q", JSON.stringify({ "2026-01-03": { theory: 45 } })); return window.AAM_ACCT.flush(); });
    expect(((await page.evaluate(() => window.AAM_ACCT.pending()))["2026-01-03"] || {}).theory === 45, "offline: the minutes stay on the device");
    await page.evaluate(() => { localStorage.removeItem("aam-usage-q"); delete navigator.onLine; });
    // My account shows the week and the library (ten more minutes on that tune, as if played on another device)
    await page.evaluate(([u, d]) => { const s = JSON.parse(localStorage.getItem("__fbmock")), x = s.docs["users/" + u + "/days/" + d]; x.player += 600; x.tunes["sax-beginner-alto-ode-to-joy"] += 600; localStorage.setItem("__fbmock", JSON.stringify(s)); }, [uid, today]);
    await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(R("prof") + ":not([hidden])", { timeout: 8000 });
    await page.waitForFunction(() => /book/.test(document.querySelector('#aam-sight [data-r="t-mu"]').textContent), null, { timeout: 8000 }); await page.waitForTimeout(400);
    const pr = await page.evaluate(() => ({ week: document.querySelector('#aam-sight [data-r="pr-week"]').textContent, bars: document.querySelectorAll('#aam-sight [data-r="pr-chart"] div').length,
      tools: document.querySelector('#aam-sight [data-r="pr-tools"]').textContent, tunes: document.querySelector('#aam-sight [data-r="pr-tunes"]').textContent,
      lib: document.querySelector('#aam-sight [data-r="t-mu"]').textContent }));
    expect(/^\d+ min$/.test(pr.week) && pr.bars === 7 && /Pages scanned 1/.test(pr.tools) && /^Most played: Ode to joy \(10 min\)$/.test(pr.tunes) && /Play-along 10 min/.test(pr.tools), "My account: this week's minutes, seven days, what was used and the most played tune (" + JSON.stringify(pr) + ")");
    expect(/^1 book$/.test(pr.lib), "My account says how many books they have (" + pr.lib + ")");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-practice.png"), fullPage: true });
    // 6. Sign out from the menu: back to Sign in everywhere
    await page.goto("https://alexattardmusic.com/account/?beta&signout=1"); await page.waitForFunction(() => /signed out/.test((document.querySelector('#aam-sight [data-r="acct-ok"]') || {}).textContent || ""), null, { timeout: 8000 });
    expect(/^Free apps$/.test((await page.textContent("nav.links .aam-acct > a")).trim()) && !/signout/.test(page.url()) && await page.isVisible(R("newhere-go")), "Sign out signs out, says so, and the menu bar says Free apps again");
    await ctx.close();
    // 7. phone: one button (27 Dec 2026): Menu, with the student's gold initial in it; the account is the first row of the menu
    ctx = await b.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }); await wire(ctx);
    await ctx.addInitScript(() => { localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); });
    page = await ctx.newPage(); await page.goto("https://alexattardmusic.com/events/?beta"); await page.waitForSelector("header.nav summary.aam-one", { timeout: 8000 });
    const fitsLine = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const br = r("header.nav a.brand"), mm = r("header.nav details.mmenu > summary"); return br.right <= mm.left && mm.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; });
    expect(fitsLine && !(await page.$("header.nav .aam-me")) && /my account \(Maya\)/i.test(await page.getAttribute("header.nav summary.aam-one", "aria-label")) && (await page.textContent("header.nav summary.aam-one")) === "MMenu", "phone: one button in the bar, Menu with a gold M in it, no sideways scroll");
    // the phone menu (22 Dec 2026): full screen, the page locked behind it, booking always in view
    for (const [w, h] of [[375, 548], [390, 664], [430, 740]]) {
      await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => { if (!document.getElementById("tall")) { const t = document.createElement("div"); t.id = "tall"; t.style.height = "3000px"; t.innerHTML = "<p id='spot' style='margin-top:1500px'>spot</p>"; document.body.appendChild(t); } window.scrollTo(0, 780); }); await page.waitForTimeout(400); await page.evaluate(() => window.scrollTo(0, 700)); await page.waitForTimeout(400);      // up a little, so the menu bar is there
      await page.tap("header.nav details.mmenu > summary"); await page.waitForTimeout(300);
      const mv = await page.evaluate(() => { const d = document.getElementById("aam-menu"), r = s => d.querySelector(s).getBoundingClientRect(), y0 = document.body.getBoundingClientRect().top; window.scrollTo(0, 1500); window.scrollBy(0, 300);
        return { open: d.open && d.matches(":modal"), full: d.getBoundingClientRect().height >= innerHeight - 1, still: document.body.getBoundingClientRect().top === y0, book: r(".mfoot a").bottom <= innerHeight, bh: r(".mfoot a").height, close: r(".mtop button").height, over: d.querySelector(".mlist").scrollHeight - d.querySelector(".mlist").clientHeight, items: [...d.querySelectorAll("a")].map(a => a.textContent).join("|"), sw: d.scrollWidth <= innerWidth }; });
      expect(mv.open && mv.full && mv.still && mv.book && mv.bh >= 44 && mv.close >= 44 && mv.sw && mv.items === "MHi MayaMy account and homework|Lessons and billing|Sign out|Lessons|About|Events|Shop|Blog|Play-along|Theory|Ear training|Sight-reading|Metronome|Free scanner|Book a free lesson", "phone menu " + w + "x" + h + ": full screen, the page behind cannot move, booking in view (" + JSON.stringify(mv) + ")");
      if (h >= 664) expect(mv.over <= 0, "phone menu " + w + "x" + h + ": everything fits without scrolling");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "phone-menu-in-" + w + ".png") });
      await page.tap("#aam-menu .mtop button"); await page.waitForTimeout(200);
      expect(await page.evaluate(() => !document.getElementById("aam-menu").open && Math.round(scrollY) === 700 && getComputedStyle(document.body).position !== "fixed"), "Close: the page is back where it was");
    }
    await page.tap("header.nav details.mmenu > summary"); await page.keyboard.press("Escape"); await page.waitForTimeout(200);
    expect(await page.evaluate(() => !document.getElementById("aam-menu").open && Math.round(scrollY) === 700), "Escape closes the menu too, at the same place");
    await page.evaluate(() => { document.querySelector("header.nav details.mmenu a.mbook").href = "#spot"; }); await page.tap("header.nav details.mmenu > summary"); await page.waitForTimeout(200); await page.tap("#aam-menu .mfoot a"); await page.waitForTimeout(400);
    expect(await page.evaluate(() => !document.getElementById("aam-menu").open && document.getElementById("spot").getBoundingClientRect().top >= -1 && document.getElementById("spot").getBoundingClientRect().top < innerHeight), "a link to a place on the same page closes the menu and goes there (" + JSON.stringify(await page.evaluate(() => [scrollY, document.getElementById("spot").getBoundingClientRect().top, location.href, document.getElementById("aam-menu").open])) + ")");
    await page.evaluate(() => { localStorage.removeItem("aam-acct"); window.__aamHeader(); }); await page.tap("header.nav details.mmenu > summary"); await page.waitForTimeout(200);
    expect(/^Sign inOr create a free account\|Lessons\|.*Free scanner\|Lessons and billing\|Book/.test(await page.evaluate(() => [...document.querySelectorAll("#aam-menu a")].map(a => a.textContent).join("|"))) && await page.evaluate(() => document.querySelector("header.nav details.mmenu > summary").textContent === "Menu"), "signed out: the bar says Menu only, and the menu starts with Sign in");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "phone-menu-out.png") });
    // a link in the menu is a real link
    await page.tap("#aam-menu .mapps a:nth-child(2)"); await page.waitForURL(/\/theory\//); expect(true, "a menu link opens its page");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-phone-menu.png") });
    await ctx.close();
    // 7b. one tablet, two students (22 Dec 2026): Maya signs out, Leo signs in, and gets only his own progress; Maya's is back when she returns
    {
      ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await wire(ctx);
      await ctx.addInitScript(() => { if (sessionStorage.getItem("s2")) return; sessionStorage.setItem("s2", "1");
        const sight = (lv, st, t) => ({ inst: "alto", level: { sax: lv }, placed: true, cv: 2, t, total: 9, bestStreak: 1, days: {}, best: { ["sax|" + lv]: 90 }, stars: { ["sax|" + lv]: st }, hist: {}, names: {} });
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "mayapass1", uid: "m1", verified: true, displayName: "Maya" }, "leo@example.com": { pass: "leopass12", uid: "l1", verified: true, displayName: "Leo" } }, current: "maya@example.com", sent: [], docs: { "users/l1": { sight: sight(5, { 11: 2 }, 100) } } }));
        localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya");
        localStorage.setItem("aam-sight", JSON.stringify(sight(40, { 7: 3, 8: 2 }, 200))); localStorage.setItem("aam-library", JSON.stringify({ pdfs: ["sax-beginner-alto"], all: false, last: "x", keys: { "sax-beginner-alto": "ab" } }));
        localStorage.setItem("aam-cards", JSON.stringify({ set: { inst: "piano" }, best: { q: 12 }, miss: {} })); localStorage.setItem("aam-scan-pass", "P"); localStorage.setItem("aam-usage-q", JSON.stringify({ "2026-12-20": { theory: 120 } })); localStorage.setItem("aam-mymusic", "keep"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      const go = u => page.goto("https://alexattardmusic.com/account/?beta" + (u || "")), into = async (e, p) => { await page.waitForSelector(R("acct-form") + ":not([hidden])"); await page.fill(R("acct-email"), e); await page.fill(R("acct-pass"), p); await page.click(R("acct-go")); await page.waitForSelector(R("prof") + ":not([hidden])", { timeout: 12000 }); await page.waitForTimeout(700); };
      const fbs = () => page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
      await go(); await page.waitForSelector(R("prof") + ":not([hidden])"); await page.waitForTimeout(700); await page.reload(); await page.waitForSelector(R("prof") + ":not([hidden])"); await page.waitForTimeout(700);
      let F0 = await fbs(); expect(JSON.stringify(F0.docs["users/m1"].sight.stars["sax|40"]) === '{"7":3,"8":2}' && await txt(page, "st-stars") === "1", "gold lines survive signing in and reloading (" + JSON.stringify(F0.docs["users/m1"].sight.stars) + ", shown " + await txt(page, "st-stars") + ")");
      await go("&signout=1"); await page.waitForFunction(() => /You're signed out\. Your progress is saved/.test(document.querySelector('#aam-sight [data-r="acct-ok"]').textContent), null, { timeout: 12000 });
      F0 = await fbs(); const left = await page.evaluate(() => ["aam-sight", "aam-library", "aam-cards", "aam-usage-q", "aam-scan-pass", "aam-owner"].filter(k => localStorage.getItem(k)));
      expect(!left.length && await page.evaluate(() => localStorage.getItem("aam-mymusic")) === "keep", "sign out clears the student's progress from the device; scans are put aside with their owner (tools/check_shared.js), and nothing is ever deleted (left: " + left + ")");
      expect(F0.docs["users/m1/data/library"].pdfs["sax-beginner-alto"] && F0.docs["users/m1/data/theory"].v.best.q === 12 && F0.docs["users/m1/days/2026-12-20"].theory === 120 && F0.docs["users/m1"].sight.level.sax === 40, "and everything was saved to the account first");
      await into("leo@example.com", "leopass12"); F0 = await fbs();
      expect(/^Level 6 of/.test(await txt(page, "st-level")) && F0.docs["users/l1"].sight.level.sax === 5 && !F0.docs["users/l1"].sight.stars["sax|40"] && !F0.docs["users/l1/data/library"], "the next student gets only his own level and stars (" + await txt(page, "st-level") + ")");
      // the session ended without Sign out (Leo's progress still here): Maya signing in must not get it
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.current = null; localStorage.setItem("__fbmock", JSON.stringify(s)); }); await go(); await page.waitForTimeout(500); await page.reload(); await into("maya@example.com", "mayapass1"); await page.waitForTimeout(1500); F0 = await fbs();
      expect(/^Level 41 of/.test(await txt(page, "st-level")) && !F0.docs["users/m1"].sight.stars["sax|5"] && JSON.stringify(F0.docs["users/m1"].sight.stars["sax|40"]) === '{"7":3,"8":2}', "a session that just ended: the next student still starts clean, and her own progress is back (" + await txt(page, "st-level") + ")");
      // signing out from the page's own button, with the account out of reach: nothing is lost
      await page.evaluate(() => { window.AAM_ACCT.leave = () => Promise.resolve(false); }); await page.evaluate(() => { if (document.querySelector('#aam-sight [data-r="dr-set"]').hidden) document.querySelector("#aam-sight .fx-bar a.hi").click(); }); await page.waitForTimeout(200); await page.click(R("acct-out-btn")); await page.waitForFunction(() => /couldn't save everything/.test(document.querySelector('#aam-sight [data-r="acct-ok"]').textContent), null, { timeout: 12000 });
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem("aam-sight")).level.sax === 40 && localStorage.getItem("aam-owner") === "m1"), "can't save: signed out, but the progress stays here, marked as hers");
      await ctx.close();
      // the streak on My account in January
      ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await wire(ctx); page = await ctx.newPage(); await page.clock.setFixedTime(new Date("2027-01-05T12:00:00"));
      await page.addInitScript(() => { const days = {}; for (let i = 0; i < 10; i++) { const x = new Date(2027, 0, 5 - i); days[x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate()] = 3; } localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 3 }, placed: true, cv: 2, t: 1, total: 9, days, stars: {}, best: {} })); });
      await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(R("acct-form"), { state: "attached" }); await page.waitForTimeout(500);
      await page.evaluate(() => { localStorage.setItem("__fbmock", JSON.stringify({ users: { "j@example.com": { pass: "janpass12", uid: "j1", verified: true, displayName: "Jan" } }, current: null, sent: [], docs: {} })); });
      await page.reload(); await into("j@example.com", "janpass12"); expect(await txt(page, "st-streak") === "10", "January: a 10-day streak shows 10 on My account (" + await txt(page, "st-streak") + ")");
      await ctx.close();
    }
    // 7c. the sign-up page (22 Dec 2026): what the account gives beside the form, our own confirmation email, and it moves on by itself
    for (const [w, h, mob] of [[1640, 1100, false], [1366, 650, false], [1280, 860, false], [390, 664, true], [360, 640, true]]) {
      const mails = [];
      ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob, deviceScaleFactor: mob ? 2 : 1 }); await wire(ctx, { band: true, mail: f => { mails.push(f); return [200, { ok: true }]; } });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.goto("https://alexattardmusic.com/account/?new=1&beta"); await page.waitForSelector(R("acct-form") + ":not([hidden])", { timeout: 8000 }); await page.waitForTimeout(400);
      const u = await page.evaluate(() => { const q = s => document.querySelector('#aam-sight [data-r="' + s + '"]'), r = s => q(s).getBoundingClientRect(), hs = [...document.querySelectorAll("h1, h2")].filter(x => x.offsetParent !== null && !x.closest(".fam"));
        return { h1: hs.map(x => x.textContent).join("|"), tiles: [...document.querySelectorAll("#aam-sight .fam li b")].map(x => x.textContent).join("|"), links: document.querySelectorAll("#aam-sight .fam a").length, side: r("fam").left > r("acct-form").right, below: r("fam").top > r("acct-go").bottom,
          go: r("acct-go").bottom, title: q("acct-title").offsetParent !== null, sw: document.documentElement.scrollWidth, gold: getComputedStyle(q("acct-go")).backgroundColor, btn: q("acct-go").textContent, h: innerHeight }; });
      expect(!u.h1 && u.title && u.tiles === "Free scanner|Play-along|Theory|Ear training|Sight-reading|Metronome" && !u.links && (mob ? u.below : u.side) && u.sw <= w && /226, 181, 82/.test(u.gold) && u.btn === "Create my free account",
        "sign-up at " + w + ": one heading, the six apps " + (mob ? "under" : "beside") + " the form, gold button (" + JSON.stringify(u) + ")");
      expect(u.go <= u.h, w + " x " + h + ": the whole sign-up form and its button are on the first screen (" + Math.round(u.go) + " of " + u.h + ")");
      { const p2 = await ctx.newPage(); await p2.goto("https://alexattardmusic.com/account/?beta"); await p2.waitForSelector(R("newhere-go"), { timeout: 8000 }); await p2.waitForTimeout(500);      // Alex, 23 Dec 2026: "we shouldnt need to scroll down to click the create a free account button"
        const s = await p2.evaluate(() => { const r = x => document.querySelector('#aam-sight [data-r="' + x + '"]').getBoundingClientRect(); return { si: r("acct-go").bottom, nh: r("newhere-go").bottom, top: r("newhere-go").top, y: scrollY, h: innerHeight, fam: r("fam").bottom }; });
        expect(s.nh <= s.h && s.si < s.top && s.y === 0, w + " x " + h + ": signing in, Create a free account is on the first screen too, under Sign in (" + Math.round(s.nh) + " of " + s.h + ")"); if (SHOTS) await p2.screenshot({ path: path.join(SHOTS, "signin-" + w + ".png") }); await p2.close(); }
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "signup-fold-" + w + ".png") });
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "signup-" + w + ".png"), fullPage: true });
      if (w === 360) { await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(R("newhere-go")); await page.waitForTimeout(300); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "signin-360.png"), fullPage: true });
        await page.tap(R("newhere-go")); await page.waitForTimeout(400); const y = await page.evaluate(() => document.querySelector('#aam-sight [data-r="acct-form"]').getBoundingClientRect().top); expect(y > 0 && y < 200 && await txt(page, "acct-go") === "Create my free account", "phone: Create a free account brings the form to the top (" + Math.round(y) + ")"); await ctx.close(); continue; }
      await page.fill(R("acct-email"), "mayalee12@example.com"); await page.check(R("acct-age")); const easy = [];      // 23 Dec 2026: easy passwords and robots
      for (const p of ["password1", "12345678", "aaaaaaaaaa", "mayalee2015", "Saxophone1!", "qwertyuiop"]) { await page.fill(R("acct-pass"), p); await page.click(R("acct-go")); await page.waitForTimeout(80); if (!/easy to guess/.test(await txt(page, "acct-err"))) easy.push(p); }
      await page.fill(R("acct-pass"), "longenough1"); await page.evaluate(() => { document.querySelector('#aam-sight [data-r="acct-web"]').value = "http://spam.example"; }); await page.click(R("acct-go")); await page.waitForTimeout(300);
      expect(!easy.length && !(await page.isVisible(R("acct-web"))) && !mails.length && !(await page.evaluate(() => (JSON.parse(localStorage.getItem("__fbmock") || "{}").users || {})["mayalee12@example.com"])), "sign-up at " + w + ": easy passwords are refused, and a robot that fills the hidden field makes no account (let through: " + (easy.join(", ") || "none") + ")");
      await page.evaluate(() => { document.querySelector('#aam-sight [data-r="acct-web"]').value = ""; });
      await page.fill(R("acct-name"), "Maya"); await page.fill(R("acct-email"), "maya@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.check(R("acct-age")); await page.click(R("acct-go"));
      await page.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 }); await page.waitForTimeout(500);
      const fx = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
      expect(mails.length === 1 && /verify/.test(mails[0]) && /name="token"/.test(mails[0]) && !fx.sent.length && !(await page.isVisible(R("fam"))) && await page.isVisible(R("acct-title")), "our own confirmation email goes out once, and Google's does not");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "signup-check-" + w + ".png") });
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["maya@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); });
      await page.waitForSelector(R("prof") + ":not([hidden])", { timeout: 9000 }).catch(() => {});
      expect(await txt(page, "hi") === "Hi Maya" && await page.evaluate(() => document.querySelector("h2").textContent === "My account") && !(await page.isVisible(R("fam"))), "once the link is opened, the page moves on by itself");
      await ctx.close();
    }
    // 7d. our mailer is down: Google's email goes out; too many asked for: says so and sends nothing
    for (const [st, say] of [[502, ""], [429, "We just sent you a few."]]) {
      ctx = await b.newContext({ viewport: { width: 1280, height: 860 } }); await wire(ctx, { mail: () => [st, { ok: false, error: say }] }); page = await ctx.newPage();
      await page.goto("https://alexattardmusic.com/account/?new=1&beta"); await page.waitForSelector(R("acct-form") + ":not([hidden])"); await page.fill(R("acct-email"), "leo@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.check(R("acct-age")); await page.click(R("acct-go"));
      await page.waitForTimeout(1200); const s = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")).sent.length);
      expect(st === 429 ? s === 0 && await txt(page, "acct-err") === say : s === 1 && !(await txt(page, "acct-err")), "mailer answers " + st + ": " + (st === 429 ? "the page says why" : "Google's own email goes out instead"));
      await ctx.close();
    }
    // 7e. a Private tab on an iPhone (Alex's phone, 22 Dec 2026): every Google address blocked, our own server not. The backup copy loads, and the page says
    // at the top, before anything is typed, to use a normal tab. With no internet at all it says that instead
    for (const server of [true, false]) {
      ctx = await b.newContext({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, permissions: ["clipboard-read", "clipboard-write"] }); await wire(ctx, { noGoogle: true, server, band: true }); page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.goto("https://alexattardmusic.com/account/?new=1&beta"); await page.waitForSelector(R("acct-form") + ":not([hidden])"); await page.waitForTimeout(3000);
      expect(!(await txt(page, "acct-err")) && await page.evaluate(() => window.__aamFb.then(m => m.from + typeof m.A.signOut + typeof m.F.increment)) === "copyfunctionfunction", "Google's address out of reach: the backup copy loads with no red error");
      if (server) {
        const bx = await page.evaluate(() => { const q = s => document.querySelector('#aam-sight [data-r="' + s + '"]').getBoundingClientRect(); return [q("acct-block").top, q("acct-block-copy").bottom, q("acct-name").top, document.documentElement.scrollWidth]; });
        expect(await txt(page, "acct-block-h") === "Open this page in a normal tab" && bx[0] > 60 && bx[1] < 664 && bx[1] < bx[2] && bx[3] <= 390, "a Private tab: the page says to use a normal tab, above the form and in view (" + bx.map(Math.round) + ")");
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "private-tab.png") });
        await page.tap(R("acct-block-copy")); await page.waitForTimeout(300); expect(await page.evaluate(() => navigator.clipboard.readText()) === "https://alexattardmusic.com/account/?new=1&beta" && /^Copied/.test(await txt(page, "acct-block-copy")), "Copy the link copies the sign-up page's address");
      } else {
        expect(!(await page.isVisible(R("acct-block"))), "no internet: no talk of Private tabs");
        await page.fill(R("acct-email"), "leo@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.check(R("acct-age")); await page.click(R("acct-go")); await page.waitForTimeout(1500);
        expect(/can't reach the internet/.test(await txt(page, "acct-err")), "and the button says there is no internet (" + await txt(page, "acct-err") + ")");
      }
      await ctx.close();
    }
    // 8. phone, My account signed out and signed in: the first screen holds the form, or the greeting, the level and Continue
    for (const signed of [false, true]) {
      ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx); await ctx.addInitScript(seed);
      if (signed) await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1");
        const pl = (date, title, email, items) => ({ email, student: "Maya L.", date, title, teacher: "Alex Attard", items: items.map(t => Object.assign({ done: false }, typeof t === "string" ? { t } : t)), path: "planners/" + email + "/" + date + ".pdf", seen: false });
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [],
          docs: { "planners/2026-12-20-a": pl("2026-12-20", "Lesson 12: Blue Bossa", "maya@example.com", ["G major scale, 3 times at 80", "Blue Bossa bars 1-16 with the play-along", "Long tones, 5 minutes"]),
                  "planners/2026-12-13-b": pl("2026-12-13", "Lesson 11", "maya@example.com", ["F major scale"]),
                  "planners/2026-12-20-c": pl("2026-12-20", "Someone else's", "other@example.com", ["not yours"]) } }));
        localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(signed ? R("prof") + ":not([hidden])" : R("acct-form") + ":not([hidden])", { timeout: 8000 }); await page.waitForTimeout(500);
      const m = await page.evaluate(sg => { const q = s => document.querySelector('#aam-sight [data-r="' + s + '"]').getBoundingClientRect(); return { sw: document.documentElement.scrollWidth, last: sg ? q("hi").bottom : q("acct-go").bottom, h: innerHeight }; }, signed);
      expect(m.sw <= 390 && m.last <= m.h, "phone, " + (signed ? "signed in: the greeting" : "signed out: the whole sign-in form") + " fit the first screen (" + Math.round(m.last) + " of " + m.h + ")");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, signed ? "account-phone-profile.png" : "account-phone-signin.png"), fullPage: signed });
      if (signed) {
        // planners: newest first and open, earlier ones folded, nobody else's; ticks save; Open planner opens the PDF and clears New
        await page.waitForSelector("#aam-sight .plan", { timeout: 8000 });
        const pv = await page.evaluate(() => ({ first: document.querySelector("#aam-sight .plan .ph b").textContent, hw: [...document.querySelectorAll("#aam-sight .plan:not(.old) .hw li")].length, older: [...document.querySelectorAll("#aam-sight [data-r=plans-tabs] button")].map(b => b.textContent + (b.getAttribute("aria-selected") === "true" ? "*" : "")).join(), all: document.querySelector("#aam-sight [data-r=plans]").textContent, isNew: !!document.querySelector("#aam-sight .plan .new") }));
        expect(pv.first === "Lesson 12: Blue Bossa" && pv.hw === 3 && pv.older === "This week*,History" && !/Someone else/.test(pv.all) && pv.isNew, "planners: this week's first with its 3 homework lines, the earlier one behind History, none of anyone else's (" + JSON.stringify(pv) + ")");
        await page.click("#aam-sight .plan:not(.old) .hw li:nth-child(2) input"); await page.waitForTimeout(300);
        let fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
        expect(fb.docs["planners/2026-12-20-a"].items[1].done === true && /1 of 3 done/.test(await page.textContent("#aam-sight .plan:not(.old) .done")), "ticking homework saves it and counts 1 of 3 done");
        await page.evaluate(() => { window.__opened = []; window.open = () => ({ location: { set href(u) { window.__opened.push(u); } }, close() {} }); });
        await page.evaluate(() => [...document.querySelectorAll("#aam-sight .plan:not(.old) button")].filter(b => /Open/.test(b.textContent))[0].click()); await page.waitForTimeout(500);
        fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
        expect((await page.evaluate(() => window.__opened))[0] === "https://storage.test/planners/maya@example.com/2026-12-20.pdf" && fb.docs["planners/2026-12-20-a"].seen === true && !(await page.$("#aam-sight .plan:not(.old) .new")), "Open planner opens the PDF and the New mark goes");
        if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, "account-phone-planner.png") }); }
      }
      await ctx.close();
    }
    // 8b. the sample planner of the test copy: works on the device, touches nothing in the account
    { ctx = await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx); await ctx.addInitScript(seed);
      await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1"); localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: {} })); localStorage.setItem("aam-acct", "1"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.goto("https://alexattardmusic.com/account/?beta&sample=1"); await page.waitForSelector("#aam-sight .hw .pr", { timeout: 9000 }); await page.waitForTimeout(1200);
      expect(await page.evaluate(() => { const li = document.querySelector("#aam-sight .hw li:nth-child(1)"); li.scrollIntoView({ block: "center" }); const r = li.getBoundingClientRect(), at = x => document.elementFromPoint(r.left + r.width * x, r.top + r.height / 2); return li.querySelector("input").offsetWidth === 0 && [.05, .4, .97].every(x => at(x) && at(x).closest(".pr")) && !!li.querySelector(".fd svg") && li.querySelectorAll(".aam-days i").length === 7; }), "a line to play has no box to tick: its record, its seven days, and the whole row opens it");
      await page.tap("#aam-sight .hw li:nth-child(7) label"); await page.evaluate(() => { const d = new Date().toISOString().slice(0, 10); localStorage.setItem("aam-hw-q", JSON.stringify({ [d]: { "sample-1_1": 125 } })); return window.AAM_ACCT.hw.sync().then(() => window.AAM_ACCT.hw.list()); });
      const sm = await page.evaluate(() => [window.AAM_ACCT.hw.get(), window.AAM_ACCT.hw.total(1), localStorage.getItem("aam-hw-q"), JSON.stringify(JSON.parse(localStorage.getItem("__fbmock")).docs)]);
      expect(sm[0].id === "sample-1" && sm[0].items[6].done && sm[1] === 125 && sm[2] === "{}" && !/sample/.test(sm[3]), "the sample planner ticks and counts on this device only (" + sm.slice(1).join(" ") + ")");
      await page.reload(); await page.waitForSelector("#aam-sight .hw .pr", { timeout: 9000 }); await page.waitForTimeout(1500);
      expect(/2 min practiced/.test(await page.textContent("#aam-sight .hw li:nth-child(2)")) && await page.isChecked("#aam-sight .hw li:nth-child(7) input"), "and shows them when the page opens again");
      if (SHOTS) await (await page.$("#aam-sight .plan")).screenshot({ path: path.join(SHOTS, "homework-sample.png") });
      await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForTimeout(3500); expect(await page.evaluate(() => !localStorage.getItem("aam-hw")), "leaving the sample clears it"); await ctx.close(); }
    // 8c. from week to week (23 Dec 2026): carried lines, what moved, today's questions
    { ctx = await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx); await ctx.addInitScript(seed);
      await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1"); const D = new Date(), day = D.getFullYear() + "-" + String(D.getMonth() + 1).padStart(2, "0") + "-" + String(D.getDate()).padStart(2, "0"), T = (slug, bpm) => ({ to: "tune", slug, bpm }), S = "sax-beginner-alto-hot-cross-buns", pl = (date, items) => ({ email: "maya@example.com", student: "Maya L.", date, title: "Lesson " + date, teacher: "Alex Attard", items, path: "x.pdf", seen: true });
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: {
          "planners/2026-12-20-b": pl("2026-12-20", [{ t: "New lick", done: false }, { t: "Hot Cross Buns", done: false, carried: 1, go: T(S, 100), clean: 80, from: 60, best: 92, bpm: 80 }]), "planners/2026-12-13-a": pl("2026-12-13", [{ t: "Hot Cross Buns", done: true, how: "passed", moved: true, go: T(S, 100), clean: 80, from: 60 }, { t: "Long tones", done: true }, { t: "Minuet", done: false, go: { to: "scan" } }]),
          "users/m1/data/theory": { v: { th: { alto: 5 }, now: { alto: 6 }, qd: { [day]: 1 } } }, "users/m1/data/ear": { v: { th: { alto: 3 } } } } })); localStorage.setItem("aam-acct", "1"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector("#aam-sight .plan", { timeout: 9000 }); await page.waitForTimeout(1500); await page.tap("#aam-sight .fx-back"); await page.waitForSelector('#aam-sight .fh-tr [data-topic="hw0"]', { timeout: 9000 }); await page.tap("#aam-sight .fh-ln"); await page.waitForTimeout(300);
      const wk = await page.evaluate(() => { const q = s => document.querySelector("#aam-sight " + s); return { carried: q(".plan:not(.old) .hw li:nth-child(2)").innerText.replace(/\s+/g, " "), fresh: q(".plan:not(.old) .hw li:nth-child(1)").innerText, day: [...document.querySelectorAll('#aam-sight .fh-ap > :not(:first-child)')].map(a => a.title + " " + a.getAttribute("href")), sw: document.documentElement.scrollWidth }; });
      expect(/From last week · Started at 60, now 80, goal 100/.test(wk.carried) && !/last week/.test(wk.fresh), "a carried line says From last week and how far it got (" + wk.carried + ")"); expect((await page.$$("#aam-sight .plan")).length === 1, "This week shows only the newest planner");
      expect(/^Theory, level \d. Done today/.test(wk.day[0]) && /^Ear, level 3. Not yet today .*\/theory\/\?beta&ear$/.test(wk.day[1]) && wk.sw <= 390, "the circles: theory is done today, ear is not, both with the level of the account (" + wk.day.join(" | ") + ")");
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-week.png") });
      await page.tap('#aam-sight [data-r=plans-tabs] [data-t=hist]'); await page.waitForTimeout(200); let hi = await page.evaluate(() => [document.querySelector("#aam-sight [data-r=plans]").innerText.replace(/\s+/g, " "), document.querySelectorAll("#aam-sight .plan").length, document.querySelector("#aam-sight .wkh").getBoundingClientRect().height]); expect(/^Dec 13 Lesson 2026-12-13.* 2 of 3$/.test(hi[0]) && hi[1] === 0 && hi[2] <= 64, "History: one short row for the week (" + hi + ")");
      await page.tap("#aam-sight .wkh"); await page.waitForTimeout(200); hi = await page.evaluate(() => [...document.querySelectorAll("#aam-sight .wl li")].map(l => l.innerText.replace(/\s+/g, " "))); expect(hi.length === 3 && /Hot Cross Buns.*Moved to the next week$/.test(hi[0]) && /^✓ Long tones/.test(hi[1]) && /^– Minuet/.test(hi[2]) && await page.isVisible("#aam-sight .wkb >> text=Open planner (PDF)"), "a tap opens the week: what was done, what moved, and its PDF (" + hi.join(" | ") + ")"); await page.tap('#aam-sight [data-r=plans-tabs] [data-t=now]'); await page.waitForTimeout(150); expect((await page.$$("#aam-sight .plan")).length === 1 && await page.isHidden("#aam-sight [data-r=studio]"), "and back; a student never sees My students"); await page.evaluate(() => window.AAM_ACCT.hw.list().then(() => window.AAM_ACCT.hw.sheet(-1))); await page.waitForTimeout(300); expect(/From last week/.test(await page.textContent(".aam-hwd")), "the homework list in the apps says it too"); await ctx.close(); }
    // 8d. My students (23 Dec 2026): only for the teacher's own sign-in; the list, one student, and Keep / New goal / Drop
    { const T = "teacher@example.com", hash = require("crypto").createHash("sha256").update(T).digest("hex"), day = n => { const x = new Date(Date.now() - n * 864e5); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
      const L = (t, o) => Object.assign({ t, done: false, how: null, best: null, times: null, bpm: null, goal: null, to: null, clean: null, from: null, go: null, carried: 0, idle: 0, moved: false, secs: 0, heard: 0, hint: "keep" }, o), G = bpm => ({ to: "tune", slug: "x", bpm });
      const student = { ok: true, account: true, levels: { theory: { alto: 6 }, sight: { sax: 12 } }, daily: { theory: { [day(1)]: 1 } }, weeks: [{ id: "2026-12-20-aa", date: day(5), title: "Lesson 12", seen: true, days: 3, secs: 2520, items: [L("F major", { done: true, how: "passed", go: G(100), goal: 100, clean: 80, from: 60 }), L("Minuet", { go: G(90), goal: 90, secs: 720, best: 62, bpm: 60, carried: 1, tests: [[4, 40], [3, 47], [3, 55], [2, 58], [2, 62], [1, 84], [0, 90]].map((x, k) => Object.assign({ day: day(x[0]), score: x[1], bpm: 60, whole: k > 0 }, k ? {} : { part: "<b>F</b>" })) }), L("Long tones", { idle: 1, carried: 1, hint: "ask" }), L("Saints", { done: true, how: "passed", go: G(80), goal: 80, clean: 80, hint: "" })] }].concat([9, 16, 23, 30, 37].map((n, k) => ({ id: "w" + k, date: day(n + 5), title: "Lesson " + (11 - k), seen: true, days: 2, secs: 1800, items: [L("<b>C major</b>", { done: true, hint: "", tests: [{ day: day(n + 4), score: 74, bpm: 70, whole: true }, { day: day(n + 4), score: 91, bpm: 70, whole: true }] })] }))) };
      const row = (name, o) => Object.assign({ name, email: name.toLowerCase() + "@example.com", date: day(5), title: "x", seen: true, account: true, confirmed: true, done: 2, items: 4, days: 3, secs: 2520, last: day(0), ask: 0, untouched: 0, chosen: 0 }, o);
      for (const w of [390, 360, 1100]) {
        ctx = await b.newContext({ viewport: { width: w, height: 780 }, isMobile: w < 700, hasTouch: w < 700, deviceScaleFactor: 2 }); await wire(ctx, { board: true }); await ctx.addInitScript(seed); const sent = []; let fail = false;
        await ctx.route("https://aam-tunes-*.run.app/studio**", r => { const u = new URL(r.request().url()).pathname, f = {}; (r.request().postData() || "").replace(/name="(\w+)"\r\n\r\n([^\r]*)/g, (_, k, v) => { f[k] = v; }); sent.push([u, f]); return r.fulfill({ status: fail ? 500 : 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify(fail ? { ok: false, error: "x" } : u === "/studio-choice" ? { ok: true, lines: {} } : f.student === "bri@example.com" ? { ok: true, account: true, levels: {}, weeks: [], books: ["Saxophone Welcome Booklet"], days: [{ day: day(0), player: 1260, sight: 420 }] } : f.student ? student : { ok: true, students: [row("Maya", { done: 4, untouched: 0 }), row("Leo", { untouched: 2, tests: 7, average: 62 }), row("Omar", { account: false }), row("Eli", { date: day(40), secs: 0, days: 0, last: null, seen: false, done: 0, items: 5, untouched: 5 }), row("Zoe", { date: day(40), secs: 0, days: 0, last: null }), row("Bri", { new: true, date: null, joined: day(0), seen: false, done: 0, items: 0, days: 1, secs: 1680 }), row("Nora", { new: true, date: null, joined: day(3), confirmed: false, done: 0, items: 0, days: 0, secs: 0, last: null })] }) }); });
        await ctx.addInitScript(([T, hash]) => { window.AAM_TEACHERS = [hash]; if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1"); localStorage.setItem("__fbmock", JSON.stringify({ users: { [T]: { pass: "x", uid: "t1", verified: true, displayName: "Alex" } }, current: T, sent: [], docs: {} })); localStorage.setItem("aam-acct", "1"); }, [T, hash]);
        page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); const S = "#aam-sight ", tap = s => w < 700 ? page.tap(S + s) : page.click(S + s), txt = s => page.evaluate(s => (document.querySelector(s) || { innerText: "" }).innerText.replace(/\s+/g, " ").trim(), S + s);
        await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(S + ".wkh.st", { timeout: 9000 }); await page.waitForTimeout(800);
        const l = await txt("[data-r=studio]"); expect(/3 of 4 practiced/.test(l) && /Maya 3 days, 42 min\. Last played today 4 of 4/.test(l) && /Leo .* 7 tests, average 62% 2 not practiced 2 of 4/.test(l) && /Omar No account yet/.test(l) && /Eli Hasn't opened the planner\. Planner from [A-Z][a-z]+ \d+ 0 of 5/.test(l) && /No planner in four weeks \(1\)/.test(l), w + " px, the teacher: every student's week in one row (" + l + ")"); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + " px: it fits"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-" + w + ".png") });
        await tap(".wkh.st:nth-child(2)"); await page.waitForSelector(S + ".sl"); await page.waitForTimeout(200); const o = await txt("[data-r=one]"); expect((await page.textContent("#aam-sight .fx-nm h2")) === "Leo" && /^Theory Level 6 Sight-reading Level 12 This week History Since .*: 2 of 4 done\. 3 days, 42 min of practice\. 1 daily question answered\. 7 tests, average 62%\./.test(o) && /F major Done ✓ Started at 60, now 80, goal 100/.test(o) && /Minuet Goal 90 bpm · 12 min · came back once 7 tests (47% 55% |55% )?58% 62% 84% 90%/.test(o) && /Long tones Not practiced 2 weeks in a row\. Your call\./.test(o) && await page.isHidden(S + "[data-r=prof]") && !/Delete my account/.test(await page.evaluate(() => document.body.innerText)), w + " px, one student: levels, the week, every line (" + o.slice(0, 420) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-one-" + w + ".png"), fullPage: true });
        const box = await page.evaluate(() => { const c = document.querySelector("#aam-sight .sl .ch"), p = document.querySelector("#aam-sight .panel .tabs").closest(".panel").getBoundingClientRect(), s = getComputedStyle(c), b = [...c.children].map(x => Math.round(x.getBoundingClientRect().top)); return { bg: s.backgroundImage + s.backgroundColor, row: new Set(b).size, out: [...document.querySelectorAll("#aam-sight .panel .sl *, #aam-sight .panel .tabs")].filter(x => x.getClientRects().length && x.getBoundingClientRect().right > p.right).length }; }); expect(/^nonergba\(0, 0, 0, 0\)$/.test(box.bg) && box.row === 1 && !box.out, w + " px: Keep, New goal and Drop stand in one row, no box behind them, and nothing passes the edge (" + JSON.stringify(box) + ")");
        await tap(".tsb"); await page.waitForTimeout(150); const tl = await txt(".tsl"); expect(/^90% [A-Z][a-z]+ \d+ · 60 bpm 84% /.test(tl) && /40% [A-Z][a-z]+ \d+ · <b>F<\/b> · 60 bpm · part of it$/.test(tl) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("#aam-sight .tsb")].every(b => b.lastChild.getBoundingClientRect().right <= b.getBoundingClientRect().right + 1)), w + " px: a tap opens every test, newest first, and it fits (" + tl.slice(0, 200) + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-tests-" + w + ".png"), fullPage: true }); await tap(".tsb");
        const on = () => page.evaluate(() => [...document.querySelectorAll("#aam-sight .sl")].map(s => [...s.querySelectorAll('.ch [aria-pressed="true"]')].map(x => x.textContent).join() + (s.querySelector(".step") && !s.querySelector(".step").hidden ? " " + s.querySelector(".step b").textContent : ""))); expect(JSON.stringify(await on()) === '["","","","Off the list"]', w + " px: nothing looks chosen until he taps (" + JSON.stringify(await on()) + ")");
        sent.length = 0; await tap(".sl:nth-of-type(2) [data-c=goal]"); await tap(".sl:nth-of-type(2) .step button:last-child"); await tap(".sl:nth-of-type(3) [data-c=drop]"); await tap(".sl:nth-of-type(4) [data-c=goal]"); await page.waitForTimeout(1100);
        expect(JSON.stringify(await on()) === '["","New goal 95 bpm","Drop","New goal 90 bpm"]' && JSON.stringify(sent.map(x => [x[0], x[1].id, x[1].line, x[1].do, x[1].bpm, x[1].token]).sort()) === JSON.stringify([["/studio-choice", "2026-12-20-aa", "1", "goal", "95", "t"], ["/studio-choice", "2026-12-20-aa", "2", "drop", "", "t"], ["/studio-choice", "2026-12-20-aa", "3", "goal", "90", "t"]]), w + " px: Drop and New goal are sent once each (" + JSON.stringify(await on()) + JSON.stringify(sent) + ")");
        fail = true; await tap(".sl:nth-of-type(1) [data-c=drop]"); await page.waitForTimeout(500); expect((await on())[0] === "" && /didn't save/.test(await txt(".sl:nth-of-type(1)")), w + " px: a choice that didn't save goes back and says so"); fail = false;
        await tap("[data-r=one] [data-t=hist]"); await page.waitForTimeout(150); expect((await page.$$(S + "[data-r=one] .wk")).length === 4 && /Show older \(1\)/.test(await txt("[data-r=one]")), w + " px: History shows four weeks"); await tap("[data-r=one] .weeks > .link"); await page.waitForTimeout(150); expect((await page.$$(S + "[data-r=one] .wk")).length === 5, "Show older brings the rest"); await tap("[data-r=one] .wkh"); await page.waitForTimeout(150); expect(/<b>C major<\/b>.*2 tests: 74%, 91%/.test(await txt("[data-r=one] .wl")), "words are shown as words"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-hist-" + w + ".png") });
        await page.goBack(); await page.waitForTimeout(300); expect(await page.isVisible(S + "[data-r=studio]") && await page.isHidden(S + "[data-r=one]"), w + " px: the phone's Back returns to the list");
        expect(/New: no planner yet \(2\).*Bri Signed up .*\. 1 day, 28 min\. Last played today/.test(l) && /Nora Signed up .*\. Hasn't confirmed the email yet/.test(l) && /of 4 practiced/.test(l), w + " px: an account with no planner is on the page, and isn't counted as late"); await page.evaluate(() => [...document.querySelectorAll("#aam-sight .wkh.st")].filter(x => /^Bri/.test(x.textContent))[0].click()); await page.waitForTimeout(400); const br = await txt("[data-r=one]"); expect((await page.textContent("#aam-sight .fx-nm h2")) === "Bri" && /1 day, 28 min of practice so far: Play-along 21 min, Sight-reading 7 min\. Books: Saxophone Welcome Booklet\. No planner yet\. Send it to bri@example\.com/.test(br), w + " px: a tap shows what they did and where a planner goes (" + br + ")"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-new-" + w + ".png") }); await ctx.close();
      }
      ctx = await b.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx, { board: true }); await ctx.addInitScript(seed); let asked = 0; await ctx.route("https://aam-tunes-*.run.app/studio**", r => { asked++; r.abort(); });
      await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1"); localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: {} })); localStorage.setItem("aam-acct", "1"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.goto("https://alexattardmusic.com/account/?beta&sample=1"); await page.waitForSelector("#aam-sight .wkh.st", { timeout: 9000 }); await page.waitForTimeout(900); await page.tap("#aam-sight .wkh.st:nth-child(2)"); await page.waitForTimeout(300); await page.tap("#aam-sight .sl:nth-of-type(3) [data-c=drop]"); await page.waitForTimeout(200); expect(asked === 0 && /Leo/.test(await page.textContent("#aam-sight [data-r=one]")), "the sample shows made-up students and asks the service nothing"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "studio-sample.png"), fullPage: true });
      await page.goBack(); await page.waitForTimeout(200); await page.tap('#aam-sight [data-v=me]'); await page.waitForTimeout(150); await page.tap('#aam-sight .fh-ln'); await page.waitForTimeout(500); await page.tap('#aam-sight [data-r=plans-tabs] [data-t=hist]'); await page.waitForTimeout(200); expect((await page.$$("#aam-sight [data-r=plans] .wk")).length === 4, "and a student's History with six weeks, four showing"); if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "sample-hist.png"), fullPage: true });
      await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForTimeout(3000); expect(asked === 0 && await page.isHidden("#aam-sight [data-r=studio]"), "a student: no My students, and nothing asked"); await ctx.close(); }
    // 11. the Today board (24 Dec 2026, Alex: "i want to see everything easily at one glance"), and the bar that folds on a phone
    for (const [w, h] of [[1366, 768], [820, 1100], [390, 780], [360, 640]]) {
      ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 700, hasTouch: w < 700 }); await wire(ctx, { board: true }); await ctx.addInitScript(seed);
      await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1"); const T = (slug, bpm) => ({ to: "tune", slug, bpm }), S = "sax-beginner-alto-hot-cross-buns";
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: {
          "planners/2026-12-20-b": { email: "maya@example.com", student: "Maya L.", date: "2026-12-20", title: "Lesson", items: [{ t: "Long tones", done: true, days: [(x => x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"))(new Date())] }, { t: "Hot Cross Buns", done: false, go: T(S, 100), clean: 70, from: 60, best: 92, bpm: 70 }, { t: "Bring reeds", done: false, go: { to: "none" } }] },
          "users/m1": { sight: { inst: "alto", level: { sax: 11 }, placed: true, total: 9 } }, "users/m1/data/theory": { v: { th: { alto: 5 } } }, "users/m1/data/ear": { v: { th: { alto: 3 } } }, "users/m1/data/library": { pdfs: { a: { title: "Book A", at: 1 } } } } })); localStorage.setItem("aam-acct", "1"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message)); await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForFunction(() => /Level 3/.test((document.querySelector('#aam-sight .fh-ap') || {}).textContent || ""), null, { timeout: 12000 }); await page.waitForTimeout(600);
      const hit = s => w < 700 ? page.tap("#aam-sight " + s) : page.click("#aam-sight " + s), n0 = w + " px: ", open = () => page.evaluate(() => [...document.querySelectorAll("#aam-sight .drawer:not([hidden])")].map(d => d.getAttribute("data-r")).join()); let H = await home(page);
      expect(H.t === "Hot Cross Buns" && /^One clean take at 80 /.test(H.s) && H.m === "60/got 70/got 80/at 90 100" && /hw=2026-12-20-b_1/.test(H.to) && H.go === "Start", n0 + "one thing to do, ready to go: the first line that is left, at its next speed (" + JSON.stringify(H) + ")");
      expect(H.row === "hw0+,hw1*,hw2" && H.names.join("|") === "Long tones|Hot Cross Buns|Bring reeds" && H.sub === "1 today", n0 + "a record for each line: which are done, where we are (" + H.row + ")"); expect(H.seen && H.wide && !(await open()), n0 + "nothing is open, Start is in sight, nothing sideways");
      const ap = await page.$$eval("#aam-sight .fh-ap > *", l => l.map(a => a.title).join("|")); expect(/^Play-along.*Theory, level 5.*Ear, level 3.*Reading, level (12|24)/.test(ap), n0 + "the circles carry the levels of the account (" + ap + ")");
      await pick(page, "hw0"); await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(300); const a2 = await home(page); await page.evaluate(() => window.dispatchEvent(new CustomEvent("aam-acct-ready"))); await page.waitForTimeout(700); const a3 = await home(page); expect(a2.t === "Bring reeds" && a2.go === "Mark it done" && a3.t === a2.t, n0 + "a record and the arrow keys turn it, and it stays there when the page draws itself again (" + [a2.t, a2.go, a3.t] + ")"); await pick(page, "hw1");
      await hit(".fh-ln"); await page.waitForTimeout(400); const o1 = await open(), t1 = await page.textContent("#aam-sight .fx-nm h2"); await hit(".fx-back"); await page.waitForTimeout(300); const o2 = await open(); await hit('.fh-ft [data-c="pr"]'); await page.waitForTimeout(400); const o3 = await open(), t3 = await page.textContent("#aam-sight .fx-nm h2"); await hit(".fx-back"); await page.waitForTimeout(300);
      expect(o1 === "dr-hw" && t1 === "Your homework" && !o2 && o3 === "dr-pr" && t3 === "Your practice" && (await home(page)).t === "Hot Cross Buns", n0 + "the list and the practice open, one at a time, and the arrow comes back (" + [o1, o2, o3] + ")");
      expect(await page.isHidden(R("seg")) && await page.isHidden(R("studio")), n0 + "a student has no teacher switch");
      const dock = () => page.evaluate(() => { const d = document.getElementById("aam-dock"); return d ? [d.classList.contains("on") && getComputedStyle(d).display !== "none", d.classList.contains("fold"), d.querySelector(".do").textContent, d.querySelector(".do").getAttribute("href")] : []; }); expect(!(await dock())[0] || await page.evaluate(() => getComputedStyle(document.getElementById("aam-dock")).display === "none"), n0 + "the home screen has no bottom bar"); await page.goto("https://alexattardmusic.com/lessons/?beta"); await page.waitForTimeout(2500); let d = await dock();
      if (w > 760) { expect(!d[0], n0 + "no bottom bar on a computer or iPad"); await ctx.close(); continue; }
      expect(d[0] && !d[1] && d[2] === "Start homework" && /hw=2026-12-20-b_1/.test(d[3]), n0 + "the bottom bar rests open"); await page.evaluate(() => { const t = document.createElement("div"); t.style.height = "1800px"; document.body.appendChild(t); window.scrollTo(0, 0); }); await page.waitForTimeout(300); await page.evaluate(() => window.scrollTo(0, 300)); await page.waitForTimeout(900); d = await dock(); const small = await page.evaluate(() => [...document.querySelectorAll("#aam-dock a")].filter(a => a.getClientRects().length && getComputedStyle(a).visibility !== "hidden").map(a => a.textContent + ":" + Math.round(a.getBoundingClientRect().height)));
      expect(d[1] && small.length === 1 && /^Start homework/.test(small[0]), n0 + "scrolling down folds it into Start homework (" + small + ")"); await page.evaluate(() => window.scrollTo(0, 200)); await page.waitForTimeout(450); expect(!(await dock())[1], n0 + "scrolling up brings it back");
      await page.goto("https://alexattardmusic.com/account/"); await page.waitForFunction(() => { const d = document.getElementById("aam-dock"); return d && d.classList.contains("on"); }, null, { timeout: 12000 }).catch(() => {}); const live = await page.evaluate(() => [...document.querySelectorAll("#aam-dock a")].map(a => a.getAttribute("href")));
      expect(live.length === 6 && !live.some(x => /beta|player=test/.test(x)) && live[3] === "https://alexattardmusic.com/ear-training/", n0 + "on the live page the bar leads to the live apps (" + live + ")"); await ctx.close();
    }

    // 9. homework (23 Dec 2026): a Practice button on each line that opens what it needs, and the minutes practiced on it; on two phone sizes
    for (const w of [390, 360]) {
      ctx = await b.newContext({ viewport: { width: w, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx); await ctx.addInitScript(seed);
      await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1");
        const D = new Date(), d8 = n => { const x = new Date(D); x.setDate(x.getDate() - n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }, id = "hw1";
        const items = [{ t: "F major scale, 3 times at 80", done: false, go: { to: "tune", slug: "sax-welcome-alto-major-chr", key: "F", bpm: 80 } }, { t: "Jazz band part, bars 9 to 24, slowly and then with the band", done: false, go: { to: "scan" } }, { t: "Long tones, 5 minutes", done: false },
          { t: "Ear training: 10 questions", done: false, go: { to: "app", app: "ear" } }, { t: "Bring your new reeds to the next lesson", done: false, go: { to: "none" } }];
        localStorage.setItem("__fbmock", JSON.stringify({ users: { "maya@example.com": { pass: "x", uid: "m1", verified: true, displayName: "Maya" } }, current: "maya@example.com", sent: [], docs: {
          ["planners/" + id]: { email: "maya@example.com", student: "Maya L.", date: d8(2), title: "Saxophone lesson: F major", teacher: "Alex Attard", items, path: "planners/maya@example.com/x.pdf", seen: false },
          ["users/m1/days/" + d8(1)]: { player: 900, t: 1, hw: { hw1_0: 600, hw1_1: 40 } }, ["users/m1/days/" + d8(0)]: { player: 300, t: 1, hw: { hw1_0: 120 } } } }));
        localStorage.setItem("aam-hw-q", JSON.stringify({ [d8(0)]: { hw1_3: 180 } })); localStorage.setItem("aam-hw-map", JSON.stringify({}));
        localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); });
      page = await ctx.newPage(); page.on("pageerror", e => expect(false, "script error: " + e.message));
      await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector("#aam-sight .hw .pr", { timeout: 9000 }); await page.waitForTimeout(1500);
      const rows = await page.evaluate(() => [...document.querySelectorAll("#aam-sight .plan:not(.old) .hw li")].map(li => { const p = li.querySelector(".pr"), r = p && p.getBoundingClientRect(); return { m: (li.querySelector(".hm") || {}).textContent || "", tag: p && p.tagName, href: p && p.getAttribute("href"), h: r && Math.round(li.getBoundingClientRect().height), right: r && Math.round(r.right), how: [...li.querySelectorAll(".how a")].map(a => a.textContent + "=" + a.getAttribute("href")) }; }));
      expect(rows[0].href === "https://alexattardmusic.com/play/?t=sax-welcome-alto-major-chr&hw=hw1_0&key=F&bpm=80&player=test&beta" && /12 min practiced/.test(rows[0].m), w + " px: the scale line opens the scale, in F at 80, and shows 12 minutes (" + JSON.stringify(rows[0]) + ")");
      expect(rows[1].href === "https://alexattardmusic.com/play/?first=1&hw=hw1_1&player=test&beta" && !rows[1].m, "the band-part line opens the scanner");
      expect(rows[2].tag === "BUTTON" && rows[2].how.length === 2 && /^Scan the page=/.test(rows[2].how[0]) && /play-alongs=.*\/play\/\?hw=hw1_2/.test(rows[2].how[1]), "a line without a link asks: scan the page, or find it in my play-alongs");
      expect(/\/theory\/\?beta&ear$/.test(rows[3].href) && /3 min practiced/.test(rows[3].m) && !rows[4].tag, "ear training opens the app and shows minutes not sent yet; a reminder has no button (" + rows[3].m + ")");
      expect(rows.every(r => !r.tag || (r.h >= 44 && r.right <= w)) && await page.evaluate(() => document.documentElement.scrollWidth) <= w, w + " px: every button is a full tap size and inside the screen");
      { const q = await (await page.$("#aam-sight .hw li:nth-child(3) .fd")).boundingBox(); await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); } await page.waitForTimeout(200);
      expect(await page.evaluate(() => { const h = document.querySelector("#aam-sight .hw li:nth-child(3) .how"); return h.offsetHeight >= 44 && document.documentElement.scrollWidth <= innerWidth; }), "tapping it shows the two choices");
      if (SHOTS) { const el = await page.$("#aam-sight .plan"); await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: path.join(SHOTS, "homework-" + w + ".png") }); }
      const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("aam-hw")));
      expect(kept && kept.id === "hw1" && kept.items.length === 5 && kept.slugs[0] === "sax-welcome-alto-major-chr", "the tools on this device know the homework");
      const fbq = await page.evaluate(() => [localStorage.getItem("aam-hw-q"), JSON.parse(localStorage.getItem("__fbmock")).docs]); const today = Object.keys(fbq[1]).filter(k => /days/.test(k)).sort().pop();
      expect(fbq[0] === "{}" && fbq[1][today].hw.hw1_3 === 180, "minutes waiting on the device reach the account (" + fbq[0] + " " + JSON.stringify(fbq[1][today]) + ")");
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(problems.length ? problems.length + " PROBLEM(S), " + ok.length + " passed" : ok.length + " account checks passed in " + Math.round((Date.now() - t0) / 1000) + "s");
  process.exit(problems.length ? 1 : 0);
})();
