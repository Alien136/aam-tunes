// Browser checks for the My account page and the menu-bar account button (Firebase replaced by tools/test_fb stand-ins).
//   AAM_NODE_MODULES=<node_modules with abcjs> NODE_PATH=<playwright> node tools/check_account.js [--shots dir]
const fs = require("fs"), path = require("path"), { chromium } = require("playwright");
const ROOT = path.join(__dirname, ".."), SHOTS = process.argv.includes("--shots") ? process.argv[process.argv.indexOf("--shots") + 1] : null;
const HEADER = fs.readFileSync(path.join(__dirname, "test_fb", "site-header.html"), "utf8");
const problems = [], ok = [];
const expect = (c, m) => { (c ? ok : problems).push(m); if (!c) console.log("  FAIL: " + m); };
const R = r => '#aam-sight [data-r="' + r + '"]';
const txt = (p, r) => p.evaluate(s => (document.querySelector(s) || {}).textContent || "", R(r));
async function wire(ctx) {
  await ctx.route("**/*", route => {
    const u = new URL(route.request().url()), H = { "access-control-allow-origin": "*" };
    if (u.hostname === "alexattardmusic.com") {
      const loader = u.pathname.startsWith("/account") ? fs.readFileSync(path.join(ROOT, "account", "loader.html"), "utf8") : u.pathname.startsWith("/sight") ? fs.readFileSync(path.join(ROOT, "sight", "loader.html"), "utf8") : "<p style='padding:20px'>Another page</p>";
      return route.fulfill({ contentType: "text/html", body: "<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><body>" + HEADER + loader + fs.readFileSync(path.join(ROOT, "account", "header-loader.html"), "utf8") + "</body>" });
    }
    if (u.hostname === "raw.githubusercontent.com") {
      const f = { "/account/account.html": "account/account.html", "/account/header.js": "account/header.js", "/sight/sight.html": "sight/sight.html" };
      for (const k in f) if (u.pathname.endsWith(k)) return route.fulfill({ body: fs.readFileSync(path.join(ROOT, f[k])), contentType: "text/plain; charset=utf-8", headers: H });
      return route.fulfill({ status: 404, body: "", headers: H });
    }
    if (u.hostname === "www.gstatic.com" && /firebase-(app|auth|firestore|storage)\.js$/.test(u.pathname)) return route.fulfill({ body: fs.readFileSync(path.join(__dirname, "test_fb", path.basename(u.pathname))), contentType: "application/javascript", headers: H });
    if (u.hostname === "cdn.jsdelivr.net") { const f = path.join(process.env.AAM_NODE_MODULES || "", "abcjs/dist/abcjs-basic-min.js"); return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: "application/javascript", headers: H }) : route.abort(); }
    return route.abort();
  });
}
(async () => {
  const t0 = Date.now(), b = await chromium.launch();
  try {
    // a student who already plays on this device: Level 24 on alto, some stars and days
    const seed = () => { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      const d = new Date(), k = x => x.getFullYear() + "-" + (x.getMonth() + 1) + "-" + x.getDate(), days = {}; for (let i = 0; i < 3; i++) { const x = new Date(d); x.setDate(d.getDate() - i); days[k(x)] = 3; }
      localStorage.setItem("aam-sight", JSON.stringify({ inst: "alto", level: { sax: 23 }, placed: true, cv: 2, t: 1, total: 42, bestStreak: 5, days, stars: { "sax|23": 3, "sax|22": 2 }, best: {} })); };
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
    expect((await page.$$eval("nav.links .aam-acct .drop a", as => as.map(a => a.textContent).join("|"))) === "Play-along|Theory|Sight-reading|Free scanner|Sign in or create a free account|Lessons and billing", "Free apps lists the four apps, sign in, and lessons and billing");
    await page.hover("nav.links .aam-acct > a"); await page.waitForTimeout(200);
    await page.click("nav.links .aam-acct .drop a.aam-strong"); await page.waitForSelector(R("acct-form") + ":not([hidden])", { timeout: 8000 });
    expect(/^Sign in$/.test(await txt(page, "acct-title")) && await page.isVisible(R("prof-out")) && await page.isVisible(R("newhere")) && !/Not now/.test(await txt(page, "acct-links")), "My account, signed out: the sign-in form is open, with New here? below it");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-signed-out.png") });
    // 2. create an account here, confirm it: the page greets by first name and shows this device's progress
    await page.click(R("newhere-go")); expect(!(await page.isVisible(R("newhere"))), "New here? hides once the create form is open"); await page.fill(R("acct-name"), "Maya"); await page.fill(R("acct-email"), "maya@example.com"); await page.fill(R("acct-pass"), "longenough1"); await page.check(R("acct-age")); await page.click(R("acct-go"));
    await page.waitForFunction(() => /Check your email/.test(document.querySelector('#aam-sight [data-r="acct-title"]').textContent), null, { timeout: 8000 });
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("__fbmock")); s.users["maya@example.com"].verified = true; localStorage.setItem("__fbmock", JSON.stringify(s)); });
    await page.click(R("acct-go")); await page.waitForFunction(() => !document.querySelector('#aam-sight [data-r="prof"]').hidden, null, { timeout: 8000 });
    await page.waitForFunction(() => /Progress saved/.test(document.querySelector('#aam-sight [data-r="acct-sync"]').textContent), null, { timeout: 8000 });
    expect(await txt(page, "hi") === "Hi Maya" && /maya@example\.com/.test(await txt(page, "mail")), "signed in: Hi Maya and the email");
    expect(await txt(page, "st-level") === "Level 24 of 80" && await txt(page, "st-sec") === "New notes: Upper B and Upper C" && /^Section 3, The whole staff: level 4 of 10$/.test(await txt(page, "st-bar-t")) && await txt(page, "st-stars") === "5" && await txt(page, "st-streak") === "3" && /best 5/.test(await txt(page, "st-best")) && await txt(page, "st-lines") === "42",
      "the profile shows level, section, stars, streak and lines (" + [await txt(page, "st-level"), await txt(page, "st-stars"), await txt(page, "st-streak"), await txt(page, "st-lines")].join(" / ") + ")");
    expect(/^Hi Maya/.test((await page.textContent("nav.links .aam-acct > a")).trim()), "the menu bar now says Hi Maya");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-profile.png"), fullPage: true });
    // 3. the menu: My account, Sight-reading, Sign out
    await page.hover("nav.links .aam-acct > a"); await page.waitForTimeout(200);
    expect((await page.$$eval("nav.links .aam-acct .drop a", as => as.map(a => a.textContent).join("|"))) === "My account|Play-along|Theory|Sight-reading|Free scanner|Lessons and billing|Sign out", "the Hi menu holds My account, the four apps, Lessons and billing, Sign out");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-menu.png"), clip: { x: 600, y: 0, width: 680, height: 260 } });
    // 4. change the first name: the page and the menu bar follow
    await page.fill(R("name"), "Mia"); await page.click(R("name-save")); await page.waitForTimeout(400);
    expect(await txt(page, "hi") === "Hi Mia" && /^Hi Mia/.test((await page.textContent("nav.links .aam-acct > a")).trim()), "saving a new first name updates the page and the menu bar");
    // 5. another page of the site: the menu bar remembers, with no Firebase loaded
    await page.goto("https://alexattardmusic.com/events/?beta"); await page.waitForSelector("nav.links .aam-acct");
    expect(/^Hi Mia/.test((await page.textContent("nav.links .aam-acct > a")).trim()) && !(await page.evaluate(() => [...performance.getEntriesByType("resource")].some(e => /gstatic/.test(e.name)))), "on another page the menu bar says Hi Mia without loading Firebase");
    // 5b. the account core (21 Dec 2026): practice minutes, scans, library and theory progress go to the account
    await page.goto("https://alexattardmusic.com/theory/?beta"); await page.waitForFunction(() => window.AAM_ACCT && window.AAM_ACCT.v >= 1, null, { timeout: 8000 });
    expect(await page.evaluate(() => [...performance.getEntriesByType("resource")].some(e => /gstatic/.test(e.name))), "a tool page, signed in: the account core loads Firebase");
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
    // My account shows the week and the library (ten more minutes on that tune, as if played on another device)
    await page.evaluate(([u, d]) => { const s = JSON.parse(localStorage.getItem("__fbmock")), x = s.docs["users/" + u + "/days/" + d]; x.player += 600; x.tunes["sax-beginner-alto-ode-to-joy"] += 600; localStorage.setItem("__fbmock", JSON.stringify(s)); }, [uid, today]);
    await page.goto("https://alexattardmusic.com/account/?beta"); await page.waitForSelector(R("prof") + ":not([hidden])", { timeout: 8000 });
    await page.waitForFunction(() => document.querySelectorAll('#aam-sight [data-r="lib"] li').length > 0, null, { timeout: 8000 }); await page.waitForTimeout(400);
    const pr = await page.evaluate(() => ({ week: document.querySelector('#aam-sight [data-r="pr-week"]').textContent, bars: document.querySelectorAll('#aam-sight [data-r="pr-chart"] div').length,
      tools: document.querySelector('#aam-sight [data-r="pr-tools"]').textContent, tunes: document.querySelector('#aam-sight [data-r="pr-tunes"]').textContent,
      lib: document.querySelector('#aam-sight [data-r="lib"] li b').textContent, href: document.querySelector('#aam-sight [data-r="lib"] li a').href }));
    expect(/^\d+ min$/.test(pr.week) && pr.bars === 7 && /Pages scanned 1/.test(pr.tools) && /^Most played: Ode to joy \(10 min\)$/.test(pr.tunes) && /Play-along 10 min/.test(pr.tools), "My account: this week's minutes, seven days, what was used and the most played tune (" + JSON.stringify(pr) + ")");
    expect(pr.lib === "Saxophone Beginner Booklet · Alto" && pr.href === "https://alexattardmusic.com/play/?tune=sax-beginner-alto-01-first-note&player=test&beta", "My account lists the booklet with an Open button into the play-along");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-practice.png"), fullPage: true });
    // 6. Sign out from the menu: back to Sign in everywhere
    await page.goto("https://alexattardmusic.com/account/?beta&signout=1"); await page.waitForFunction(() => /signed out/.test((document.querySelector('#aam-sight [data-r="acct-ok"]') || {}).textContent || ""), null, { timeout: 8000 });
    expect(/^Free apps$/.test((await page.textContent("nav.links .aam-acct > a")).trim()) && !/signout/.test(page.url()) && await page.isVisible(R("prof-out")), "Sign out signs out, says so, and the menu bar says Free apps again");
    await ctx.close();
    // 7. phone: a round account button next to Menu; My account at the top of the Menu list
    ctx = await b.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }); await wire(ctx);
    await ctx.addInitScript(() => { localStorage.setItem("aam-acct", "1"); localStorage.setItem("aam-acct-name", "Maya"); });
    page = await ctx.newPage(); await page.goto("https://alexattardmusic.com/events/?beta"); await page.waitForSelector("header.nav .aam-me.on", { timeout: 8000 });
    const fitsLine = await page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(); const br = r("header.nav a.brand"), me = r("header.nav .aam-me"), mm = r("header.nav details.mmenu > summary"); return Math.abs(br.top - me.top) < 30 && me.right <= mm.left && mm.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; });
    expect(fitsLine && await page.getAttribute("header.nav .aam-me", "aria-label") === "My account (Maya)" && (await page.textContent("header.nav .aam-me.in b")) === "M", "phone: the account button sits between the name and Menu, a gold circle with M, no sideways scroll");
    await page.tap("header.nav details.mmenu > summary"); await page.waitForTimeout(200);
    expect((await page.textContent("header.nav details.mmenu nav > a")).trim() === "My account (Maya)", "phone: My account (Maya) is first in the Menu list");
    expect(await page.evaluate(() => { const g = document.querySelector("header.nav details.mmenu details.msub.aam-acct-m"), old = [...document.querySelectorAll("header.nav details.mmenu details.msub")].filter(x => !x.classList.contains("aam-acct-m"));
      return !!g && g.open && [...g.querySelectorAll("a")].map(a => a.textContent).join("|") === "Play-along|Theory|Sight-reading|Free scanner|Lessons and billing|Sign out" && old.every(x => getComputedStyle(x).display === "none") && g.nextElementSibling && g.nextElementSibling.matches("a.mbook"); }),
      "phone: the Menu list shows the four apps open, Lessons and billing and Sign out, in place of Students");
    if (SHOTS) await page.screenshot({ path: path.join(SHOTS, "account-phone-menu.png") });
    await ctx.close();
    // 8. phone, My account signed out and signed in: the first screen holds the form, or the greeting, the level and Continue
    for (const signed of [false, true]) {
      ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); await wire(ctx); await ctx.addInitScript(seed);
      if (signed) await ctx.addInitScript(() => { if (sessionStorage.getItem("fbseeded")) return; sessionStorage.setItem("fbseeded", "1");
        const pl = (date, title, email, items) => ({ email, student: "Maya L.", date, title, teacher: "Alex Attard", items: items.map(t => ({ t, done: false })), path: "planners/" + email + "/" + date + ".pdf", seen: false });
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
        const pv = await page.evaluate(() => ({ first: document.querySelector("#aam-sight .plan .ph b").textContent, hw: [...document.querySelectorAll("#aam-sight .plan:not(.old) .hw li")].length, older: (document.querySelector("#aam-sight details.older > summary") || {}).textContent, all: document.querySelector("#aam-sight [data-r=plans]").textContent, isNew: !!document.querySelector("#aam-sight .plan .new") }));
        expect(pv.first === "Lesson 12: Blue Bossa" && pv.hw === 3 && pv.older === "Earlier planners (1)" && !/Someone else/.test(pv.all) && pv.isNew, "planners: this week's first with its 3 homework lines, one earlier folded away, none of anyone else's (" + JSON.stringify(pv) + ")");
        await page.click("#aam-sight .plan:not(.old) .hw li:nth-child(2) label"); await page.waitForTimeout(300);
        let fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
        expect(fb.docs["planners/2026-12-20-a"].items[1].done === true && /1 of 3 done/.test(await page.textContent("#aam-sight .plan:not(.old) .done")), "ticking homework saves it and counts 1 of 3 done");
        await page.evaluate(() => { window.__opened = []; window.open = () => ({ location: { set href(u) { window.__opened.push(u); } }, close() {} }); });
        await page.click("#aam-sight .plan:not(.old) button"); await page.waitForTimeout(500);
        fb = await page.evaluate(() => JSON.parse(localStorage.getItem("__fbmock")));
        expect((await page.evaluate(() => window.__opened))[0] === "https://storage.test/planners/maya@example.com/2026-12-20.pdf" && fb.docs["planners/2026-12-20-a"].seen === true && !(await page.$("#aam-sight .plan:not(.old) .new")), "Open planner opens the PDF and the New mark goes");
        if (SHOTS) { await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: path.join(SHOTS, "account-phone-planner.png") }); }
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  console.log(problems.length ? problems.length + " PROBLEM(S), " + ok.length + " passed" : ok.length + " account checks passed in " + Math.round((Date.now() - t0) / 1000) + "s");
  process.exit(problems.length ? 1 : 0);
})();
