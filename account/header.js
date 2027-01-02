/* Alex Attard Music · the account button in the site's menu bar (TEST COPY; released copy: release/account-header.js).
   Loaded on every page by the small loader in WPCode > Header & Footer > Footer (account/header-loader.html).
   One menu item for everything a student uses (22 Dec 2026; it replaces the old "Students" drop-down and "Sign in"):
   signed out it reads "Free apps" (Sign in or create a free account first, then Play-along, Theory, Ear training, Sight-reading, Free scanner, Lessons and billing);
   signed in it reads "Hi <name>" (My account, the five apps, Lessons and billing, Sign out). The phone menu gets the same list.
   It does not load Firebase: the account code keeps "aam-acct" and "aam-acct-name" up to date on this device. */
(function () {
  "use strict";
  var BETA = /[?&]beta(=|&|$)/.test(location.search), SITE = "https://alexattardmusic.com";
  var ACCOUNT = SITE + "/account/" + (BETA ? "?beta" : ""), SIGHT = SITE + "/sight/" + (BETA ? "?beta" : "");
  var APPS = [["Play-along", SITE + "/play/" + (BETA ? "?player=test&beta" : "")], ["Theory", SITE + "/theory/" + (BETA ? "?beta" : "")], ["Ear training", SITE + (BETA ? "/theory/?beta&ear" : "/ear-training/")], ["Sight-reading", SIGHT], ["Metronome", SITE + "/metronome/" + (BETA ? "?beta" : "")], ["Free scanner", SITE + "/scan/"]];
  var HUB = SITE + "/student-login/", BILLING = ["Lessons and billing", HUB + "#billing"];
  var item = function (x, cls) { return '<a href="' + x[1] + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + x[0] + "</a>"; };
  var who = function () { try { return localStorage.getItem("aam-acct") === "1" ? { name: localStorage.getItem("aam-acct-name") || "" } : null; } catch (e) { return null; } };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var PERSON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // ---- the phone menu (22 Dec 2026): a full-screen panel with the page locked behind it and the booking button always in view; the
  // account is its first row (27 Dec 2026, Alex: one button in the bar, not two; signed in, that button carries their gold initial). It is a <dialog>, so Escape, screen readers and focus work by themselves.
  var D = "dialog.aam-dlg", MENU_CSS =
    D + "{box-sizing:border-box;border:0;padding:0;margin:0;max-width:none;max-height:none;color:#15181d;background:#fff;font:600 17px/1.3 Figtree,system-ui,sans-serif;-webkit-text-size-adjust:100%}" + D + " *{box-sizing:border-box}" +
    D + "#aam-menu{position:fixed;inset:0;width:100%;height:100%;height:100dvh;overflow:hidden}" + D + "#aam-menu[open]{display:flex;flex-direction:column}" +
    D + " .mtop{flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px;padding:env(safe-area-inset-top) 20px 0;background:#15181d;color:#fff}" +
    D + " .mtop b{font:600 18px/1.2 Fraunces,Georgia,serif}" +
    D + " button{-webkit-appearance:none;appearance:none;cursor:pointer;margin:0;box-shadow:none;text-transform:none;letter-spacing:0}" +
    D + " .mtop button{min-height:44px;padding:0 16px;border:1px solid #fff;border-radius:999px;background:transparent;color:#fff;font:700 14px/1 Figtree,system-ui,sans-serif}" +
    D + " .mlist{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:6px 20px 16px}" +
    D + " a{display:flex;align-items:center;min-height:48px;color:#15181d;text-decoration:none;border-bottom:1px solid #d7dbe0}" +
    D + " h2{margin:18px 0 10px;padding:0;color:#626b78;font:600 15px/1.2 Figtree,system-ui,sans-serif;letter-spacing:0;text-transform:none}" +
    D + " .mapps{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px}" + D + " .mapps a{justify-content:center;border:1px solid #d7dbe0;border-radius:12px;background:#f1f2f4;padding:0 8px;font-size:16px;text-align:center}" + D + " .mapps a:last-child:nth-child(odd){grid-column:1/-1}" +
    D + " .mlist > a:last-child{border-bottom:0}" + D + " .mpages{display:grid;grid-template-columns:1fr 1fr;column-gap:24px}" +
    D + " .mfoot{flex:none;padding:12px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #d7dbe0;background:#fff}" +
    D + " .mfoot a{justify-content:center;min-height:52px;border:0;border-radius:999px;background:#e2b552;color:#15181d;font-weight:700}" +
    D + " .mme{margin:10px 0 6px;border-radius:16px;background:#fbf7ee;padding:4px 14px}" + D + " .mme a.mw{gap:12px;min-height:68px;border-bottom:0}" + D + " .mme .mw b{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#e2b552;font:700 19px/1 Figtree,system-ui,sans-serif}" + D + " .mme.out .mw b{background:#fff;border:1px solid #d7dbe0}" +
    D + " .mme strong{display:block;font-size:18px;font-weight:700}" + D + " .mme small{display:block;margin-top:2px;font-size:15px;font-weight:500;color:#4a525e}" + D + " .mme div{display:flex;gap:22px;border-top:1px solid #e3dac6}" + D + " .mme div a{border:0;min-height:44px;font-size:15px;color:#1766a6}" +
    D + "::backdrop{background:rgba(21,24,29,.45)}" + D + " a:active," + D + " button:active{opacity:.65}" + D + " a:focus-visible," + D + " button:focus-visible{outline:3px solid #1766a6;outline-offset:2px}" + D + " .mtop button:focus-visible{outline-color:#e9b949}" +
    "@media (prefers-reduced-motion:no-preference){" + D + "[open]{animation:aam-in .16s ease-out}}@keyframes aam-in{from{opacity:0}to{opacity:1}}";
  var CAN = typeof HTMLDialogElement === "function" && !!HTMLDialogElement.prototype.showModal;   // an older phone keeps the drop-down menu
  function dlg(id, label, html) {
    var o = document.getElementById(id); if (o) { if (o.open) o.close(); o.remove(); }
    var d = document.createElement("dialog"); d.id = id; d.className = "aam-dlg"; d.setAttribute("aria-label", label); d.innerHTML = html; document.body.appendChild(d); return d;
  }
  function face(u) { return u.name ? esc(u.name.charAt(0).toUpperCase()) : PERSON; }
  function lockPage() {                                    // iPhones scroll a page behind a panel unless the page itself is pinned; it goes back to the same place
    var b = document.body, y = window.scrollY, was = b.getAttribute("style"), set = { position: "fixed", top: -y + "px", left: "0", right: "0", width: "100%" };
    Object.keys(set).forEach(function (k) { b.style.setProperty(k, set[k], "important"); });
    return function () { if (was === null) b.removeAttribute("style"); else b.setAttribute("style", was); try { window.scrollTo({ top: y, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, y); } };
  }
  function leaves(d) {                                     // a link to a place on this same page: close first, then go there. Any other link: the panel stays until the next page shows
    [].forEach.call(d.querySelectorAll("a"), function (a) { a.addEventListener("click", function () {
      if (a.hash && a.pathname === location.pathname && a.origin === location.origin) (d.aamClose || d.close).call(d); }); });
    window.addEventListener("pagehide", function () { if (d.open) d.close(); }, { once: true });
  }
  function openMenu(h) {
    var u = who(), nav = h.querySelector("details.mmenu nav"), book = nav.querySelector("a.mbook");
    var pages = [].filter.call(nav.children, function (a) { return a.tagName === "A" && a !== book && !a.classList.contains("aam-acct-m"); });
    var link = function (a) { return item([esc(a.textContent.trim()), esc(a.href)]); };
    var me = u ? '<div class="mme"><a class="mw" href="' + ACCOUNT + '"><b aria-hidden="true">' + face(u) + '</b><span><strong>' + (u.name ? "Hi " + esc(u.name) : "My account") + '</strong><small>My account and homework</small></span></a><div>' + item(BILLING) + item(["Sign out", ACCOUNT + (BETA ? "&" : "?") + "signout=1"]) + "</div></div>"
      : '<div class="mme out"><a class="mw" href="' + ACCOUNT + '"><b aria-hidden="true">' + PERSON + '</b><span><strong>Sign in</strong><small>Or create a free account</small></span></a></div>';
    var d = dlg("aam-menu", "Menu", '<div class="mtop"><b>Alex Attard Music</b><button type="button" autofocus>Close</button></div><nav class="mlist" aria-label="Main">' + me + '<div class="mpages">' + pages.map(link).join("") + "</div>" +
      '<h2>Free apps</h2><div class="mapps">' + APPS.map(function (x) { return item(x); }).join("") + "</div>" + (u ? "" : item(BILLING)) + "</nav>" + (book ? '<div class="mfoot">' + link(book) + "</div>" : ""));
    var free = lockPage(), undo = function () { if (free) { var f = free; free = null; f(); } };
    d.aamClose = function () { undo(); d.close(); };          // unlock before closing: "close" is announced a moment later, too late for a jump to a place on the page
    d.querySelector("button").onclick = d.aamClose; d.addEventListener("close", undo); d.showModal();
    leaves(d);
  }
  // ".aam header.nav": the site-wide header (class "aam aam-site") and the home page's own Menu block (class "aam", no "aam-site") alike
  var st = document.getElementById("aam-acct-css");        // a newer copy replaces the styles of an older one
  if (!st) { st = document.createElement("style"); st.id = "aam-acct-css"; document.head.appendChild(st); }
  {
    st.textContent =
      ".aam header.nav details.mmenu > summary.aam-one{display:inline-flex!important;align-items:center;gap:8px;padding-left:6px!important}" +
      ".aam header.nav .aam-one i{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#e2b552;color:#15181d;font:700 15px/1 Figtree,system-ui,sans-serif}" + ".aam header.nav .aam-one i svg{width:18px;height:18px}" +
      ".aam header.nav .aam-acct > a:focus-visible{outline:3px solid #e9b949;outline-offset:2px}" +
      ".aam header.nav nav.links .aam-acct > a{display:inline-flex;align-items:center;gap:6px}" +
      ".aam header.nav nav.links .aam-acct > a svg{flex:none}" +
      ".aam header.nav .mmenu nav .aam-acct-m{font-weight:700}" +
      ".aam header.nav [data-aam-old]{display:none!important}" +
      ".aam header.nav nav.links .aam-acct > a{white-space:nowrap}" +
      ".aam header.nav nav.links .aam-acct .drop .aam-sep{border-top:1px solid rgba(21,24,29,.12);margin-top:6px;padding-top:12px}.aam header.nav nav.links .aam-acct .drop .aam-first{border-bottom:1px solid rgba(21,24,29,.12);margin-bottom:6px;padding-bottom:12px}" +
      ".aam header.nav nav.links .aam-acct .drop .aam-strong{font-weight:700}" + MENU_CSS;
  }

  function draw() {
    var u = who(), name = u && u.name ? u.name : "";
    var label = u ? (name ? "Hi " + esc(name) : "My account") : "Sign in";
    [].forEach.call(document.querySelectorAll("header.nav"), function (h) {
      // computer: a menu item before "Book a free lesson", built like the Students drop-down so it uses the same styles
      var links = h.querySelector("nav.links");
      if (links) {
        var old = links.querySelector(".aam-acct"); if (old) old.remove();
        var box = document.createElement("div"); box.className = "sub aam-acct";
        [].forEach.call(links.querySelectorAll(":scope > .sub:not(.aam-acct)"), function (x) { var a = x.querySelector("a"); if (a && /^\s*Students/.test(a.textContent)) x.setAttribute("data-aam-old", ""); });   // the old Students drop-down: its links are in this one now
        if (u) box.innerHTML = '<a href="' + ACCOUNT + '" aria-haspopup="true">' + PERSON + "<span>" + label + '</span><span class="car" aria-hidden="true"></span></a><div class="drop">' +
          item(["My account", ACCOUNT], "aam-strong") + APPS.map(function (x) { return item(x); }).join("") + item(BILLING, "aam-sep") + item(["Sign out", ACCOUNT + (BETA ? "&" : "?") + "signout=1"]) + "</div>";
        else box.innerHTML = '<a href="' + HUB + '" aria-haspopup="true"><span>Free apps</span><span class="car" aria-hidden="true"></span></a><div class="drop">' +
          item(["Sign in or create a free account", ACCOUNT], "aam-first aam-strong") + APPS.map(function (x) { return item(x); }).join("") + item(BILLING, "aam-sep") + "</div>";
        var book = links.querySelector("a.btn"); links.insertBefore(box, book || null);
      }
      // phone: the account is inside Menu, at the top of its list
      var mm = h.querySelector("details.mmenu");
      if (mm) {
        [].forEach.call(h.querySelectorAll(".aam-me"), function (x) { x.remove(); });
        var sum = mm.querySelector("summary"); if (sum) { var app = /^\/(account|theory|ear-training|sight)(\/|$)/.test(location.pathname) && !!u; sum.innerHTML = (u && !app ? '<i aria-hidden="true">' + face(u) + "</i>" : "") + "Menu"; sum.classList.toggle("aam-one", !!u && !app); if (u) sum.setAttribute("aria-label", "Menu and my account" + (name ? " (" + name + ")" : "")); else sum.removeAttribute("aria-label"); }
        if (sum && CAN) { sum.setAttribute("aria-haspopup", "dialog"); sum.onclick = function (e) { e.preventDefault(); openMenu(h); }; }
        var mnav = mm.querySelector("nav");
        if (mnav) {
          [].forEach.call(mnav.querySelectorAll(".aam-acct-m"), function (x) { x.remove(); });
          [].forEach.call(mnav.querySelectorAll("details.msub:not(.aam-acct-m)"), function (x) { var sm = x.querySelector("summary"); if (sm && /^\s*Students/.test(sm.textContent)) x.setAttribute("data-aam-old", ""); });
          var first = mnav.firstElementChild;
          var a1 = document.createElement("a"); a1.className = "aam-acct-m"; a1.href = ACCOUNT; a1.textContent = u ? (name ? "My account (" + name + ")" : "My account") : "Sign in or create a free account"; mnav.insertBefore(a1, first);
          // the apps, where the Students list was (just before "Book a free lesson"), open so a phone shows them at once
          var apps = document.createElement("details"); apps.className = "msub aam-acct-m"; apps.open = true;
          apps.innerHTML = '<summary>Free apps<span class="car" aria-hidden="true"></span></summary>' + APPS.map(function (x) { return item(x); }).join("") + item(BILLING) + (u ? item(["Sign out", ACCOUNT + (BETA ? "&" : "?") + "signout=1"]) : "");
          mnav.insertBefore(apps, mnav.querySelector("a.mbook"));
        }
      }
    });
  }
  window.__aamHeader = draw;
  draw();
  window.addEventListener("storage", function (e) { if (e.key === "aam-acct" || e.key === "aam-acct-name") draw(); });   // signed in or out in another tab
})();

/* ---------------------------------------------------------------------------------------------------------------------------
   Alex Attard Music · ACCOUNT CORE (21 Dec 2026). One small layer that every tool shares, loaded with the menu-bar button above.
   - Practice time: on the tool pages (/play/, /theory/, /ear-training/, /sight/) it counts the minutes a student is really practicing: the page
     is in front and they touched it in the last minute, or the band is playing, or the microphone is listening. Seconds pile up
     on the device per day and per tool ("aam-usage-q"); a signed-in student's pile goes to their account (users/<uid>/days/<date>),
     so practice done before they signed up is credited too. Only minutes: no recordings, nothing about the music itself
     except which tunes were played.
   - Library: the booklets a student has unlocked go to their account (users/<uid>/data/library) and come back on any device
     where they sign in. The teacher code is never stored.
   - Theory progress: users/<uid>/data/theory. Ear training: users/<uid>/data/ear. Both, and "ear" in the practice days, need the rules in tools/firestore.rules
     to be published BEFORE this file is released: a day with a field the rules do not know is refused whole.
   - Scanner: a signed-in, confirmed student gets the free scanner without the emailed link (the service makes the same pass).
   - Homework (23 Dec 2026): the newest planner is kept on the device ("aam-hw") so the tools know which line a tune, a scan or an app belongs to;
     those seconds also go to users/<uid>/days/<date>.hw["<planner>_<line>"], in a write of their own, so rules that do not know "hw" yet cost nothing.
   Firebase loads only on tool pages, and only when this device is signed in ("aam-acct" = "1"). Rules: tools/firestore.rules.
   Tools call window.AAM_ACCT (or wait for the "aam-acct-ready" event): busy(tool, what, on, label), count(what), libGet(),
   libPut(lib, titles), dataGet(name), dataPut(name, obj), scanPass(), usage(days). */
(function () {
  "use strict";
  // An older copy of this script, kept on the device, is already running: this one is for the next page. The site's loader has just saved it, unless the browser's storage was full. Then the device would run the old copy
  // for good (30 Dec 2026: a computer with full storage had no Practice buttons for a week). Room is made (our saved copies of the apps, which are only for a day without internet), or the old copy goes; then one reload.
  if (window.AAM_ACCT && window.AAM_ACCT.v >= 1) {
    try {
      var OWN = "aam-acct-header", me = document.currentScript && document.currentScript.textContent || "", kept = localStorage.getItem(OWN);
      if (me.length > 50000 && kept && kept !== me && !/[?&]beta(=|&|$)/.test(location.search)) {
        ["player", "theory", "sight", "ear", "account", "met", "start", "demo"].forEach(function (k) { localStorage.removeItem("aam-" + k + "-copy"); });
        try { localStorage.setItem(OWN, me); } catch (e) { localStorage.removeItem(OWN); }
        if (!sessionStorage.getItem("aam-healed") && performance.now() < 20000 && !document.querySelector("dialog[open]") && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "")) { sessionStorage.setItem("aam-healed", "1"); location.reload(); }
      }
    } catch (e) {}
    return;
  }
  var CFG = { apiKey: "AIzaSyCSu4Prn24Rv85s7Sx0RNoC_7m1AwUNyEc", authDomain: "alex-attard-music.firebaseapp.com", projectId: "alex-attard-music",
    storageBucket: "alex-attard-music.firebasestorage.app", messagingSenderId: "793937527349", appId: "1:793937527349:web:1cf31f2e80497144b5e77c" };
  var SERVICE = "https://aam-tunes-793937527349.us-west1.run.app";
  var P = location.pathname, PAGE_TOOL = /^\/play(\/|$)/.test(P) ? "player" : /^\/ear-training(\/|$)/.test(P) || window.AAM_APP === "ear" || /^\/theory(\/|$)/.test(P) && /[?&]ear(=|&|$)/.test(location.search) ? "ear" : /^\/theory(\/|$)/.test(P) ? "theory" : /^\/sight(\/|$)/.test(P) ? "sight" : "";
  var TOOLS = ["player", "theory", "ear", "sight"], QK = "aam-usage-q";
  var signedHere = function () { try { return localStorage.getItem("aam-acct") === "1"; } catch (e) { return false; } };
  // A made-up week to look at (test copy only: /play/?player=test&beta&week=2): its planner, days and ticks live in this page and are gone with it; nothing is read from the student's own homework or written to it.
  var WK = PAGE_TOOL === "player" && /[?&]beta(=|&|$)/.test(location.search) && /[?&]week=[1-9](&|$)/.test(location.search) ? { n: +/[?&]week=([1-9])/.exec(location.search)[1], mem: {}, date: "" } : null, WKK = /^aam-hw(-(q|band|map|loose|seen))?$/;
  var day = function (t) { if (WK && t === undefined) return WK.date; var d = new Date(t || Date.now()); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  var getQ = function () { try { return JSON.parse(localStorage.getItem(QK) || "{}") || {}; } catch (e) { return {}; } };
  var putQ = function (q) { try { localStorage.setItem(QK, JSON.stringify(q)); } catch (e) {} };
  var slugOk = function (s) { s = String(s || ""); return /^[a-z0-9][a-z0-9-]{0,80}$/.test(s) ? s : ""; };   // a scanned tune ("~...") or anything odd is not named
  function add(tool, secs, label) { if (WK) return;       // pile seconds (or a count) onto today's line on this device
    var q = getQ(), d = day(), e = q[d] = q[d] || {};
    e[tool] = (e[tool] || 0) + secs;
    var s = slugOk(label); if (s && tool === "player") { e.tunes = e.tunes || {}; e.tunes[s] = (e.tunes[s] || 0) + secs; }
    var keys = Object.keys(q).sort(); while (keys.length > 60) delete q[keys.shift()];            // two months at most waits on one device
    putQ(q);
    if (tool !== "scans") hwAdd(tool, secs, label);
  }

  // ---- homework: which line of the newest planner this practice belongs to
  var jget = function (k) { if (WK && WKK.test(k)) return JSON.parse(WK.mem[k] || "null"); try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }, jput = function (k, v) { if (WK && WKK.test(k)) { WK.mem[k] = JSON.stringify(v); return; } try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var hwNow = function (v) { try { if (v === undefined) return sessionStorage.getItem("aam-hw-now") || ""; if (v) sessionStorage.setItem("aam-hw-now", v); else sessionStorage.removeItem("aam-hw-now"); } catch (e) {} return ""; };      // the line whose Practice button was just pressed
  var keyN = function (k) { var m = /^([a-g])([b♭]|[s#♯])?/.exec(String(k || "").toLowerCase()); return m ? "k" + (({ c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 })[m[1]] + (!m[2] ? 0 : /[b♭]/.test(m[2]) ? 11 : 1)) % 12 : ""; };      // C♯ and D♭ are the same key here
  // Every day again (24 Dec 2026, Alex: "that exercise and homework is supposed to be everyday not just one time ... it needs to reset each day so when they do it again
  // the next day they get the same reward and by the end of the week we can tally the number of days"). On the planner's item: days, the dates it was done; done: done at
  // least once; how: the last time; n and nd: good times through, and the day they are of; pd: the day it was last passed. What the pages read is today's view (hwView):
  // done means done today. Not every day: a line that opens nothing, a thing to bring or buy, and go.once.
  function hwDaily(it) { var g = it && it.go; return g ? g.to !== "none" && !g.once : !!it && !/^\s*(please\s+)?(bring|buy|order|email|text|call|send|print|ask|pay|sign|get|pick up|book)\b/i.test(it.t || ""); }
  function hwView(it) {
    var o = {}, d = day(); Object.keys(it || {}).forEach(function (k) { o[k] = it[k]; }); if (it && hwKeys(it).length) o.pn = hwKeys(it); if (!it || !hwDaily(it)) return o;
    o.done = (it.days || []).indexOf(d) >= 0; if (!o.done) delete o.how; if (it.nd !== d) delete o.n; if (it.tk !== d) delete o.tk; if ((it.pp || {}).d !== d) delete o.pp; return o;
  }
  function hwRaw(it, c) {                                  // a change of today, written on the planner's own item
    var d = day(), daily = hwDaily(it), set = function (f, v) { if (v === null || v === undefined) delete it[f]; else it[f] = v; };
    if (c.log1) it.log = (it.log || []).concat(c.log1).slice(-20);      // every Test of this line, for the teacher's page: d the day, s the percent, b the speed, k which key or part, w it was the whole line (31 Dec 2026)
    Object.keys(c).forEach(function (f) { if (f !== "log1") if (!daily || (f !== "done" && f !== "how")) set(f, c[f]); }); if (!daily) return it;
    if (c.n) it.nd = d; else if ("n" in c) delete it.nd;
    if ("done" in c) { var ds = (it.days || []).filter(function (x) { return x !== d; }); if (c.done) { ds.push(d); it.how = c.how || "self"; if (c.how === "passed") it.pd = d; } else delete it.how; ds = ds.sort().slice(-90); if (ds.length) it.days = ds; else delete it.days; it.done = ds.length > 0; }
    return it;
  }
  function hwDays(it) { return (it.days || []).length; }      // done before the days were kept (24 Dec 2026): none are known, so none are said
  function hwWeek(date) {                                  // the seven days of this lesson week, from the lesson's day: 2026-12-24, 2026-12-25, ...
    var at = function (t, n) { var x = new Date(t + "T12:00:00"); x.setDate(x.getDate() + n); return day(x.getTime()); }, d = day(), s = /^\d{4}-\d\d-\d\d$/.test(date || "") && date <= d ? date : d; for (var k = 0; k < 200 && at(s, 7) <= d; k++) s = at(s, 7);
    return [0, 1, 2, 3, 4, 5, 6].map(function (n) { return at(s, n); });
  }
  function hwInWeek(it, date) { var w = hwWeek(date); return (it.days || []).filter(function (x) { return w.indexOf(x) >= 0; }).length; }
  function hwTally(it, date) {                             // "3 days this week"; a planner that has run longer: "3 days this week, 9 in all". Without a date (a past week, the teacher's page): "4 days"
    if (!hwDaily(it)) return ""; var all = hwDays(it), n = date ? hwInWeek(it, date) : all, D = function (x) { return x + (x === 1 ? " day" : " days"); }; if (!all) return "";
    return !date ? D(all) : !n ? D(all) + " in all" : D(n) + " this week" + (all > n ? ", " + all + " in all" : "");
  }
  function hwDots(it, date) {                              // the week as seven circles, the lesson's day first
    hwCss(); var b = el("div", "aam-days"), t = day(); b.setAttribute("role", "img"); b.setAttribute("aria-label", "Done on " + (hwTally(it, date) || "0 days this week"));
    hwWeek(date).forEach(function (d) { var on = (it.days || []).indexOf(d) >= 0, i = el("i", (on ? "on" : "") + (d === t ? " now" : "") + (d > t ? " later" : "")), L = "SMTWTFS".charAt(new Date(d + "T12:00:00").getDay()); i.appendChild(el("b", "", on ? "\u2713" : "")); i.appendChild(el("span", "", L)); b.appendChild(i); }); return b;
  }
  // The first plan (28 Dec 2026, start/start.html): someone who left an email practices at once, and has a day and a half to confirm it. Until then the plan and its ticks live on this device.
  var planHere = function () { var f = jget("aam-first"); return !!(f && f.email && f.plan && Date.now() - (f.joined || 0) < 1296e5); };
  var hwGet = function () { var h = signedHere() || planHere() ? jget("aam-hw") : null; if (!h || !h.id || !h.items || !h.items.length) return null; h.items = h.items.map(hwView); return h; };
  var hwKey = function (h, i) { return h.id + "_" + i; };
  var free = function (it) { return !it.go || it.go.to === "scan"; };                     // a line that names no tune: any tune or scan can be it
  // A line that names several scales (30 Dec 2026, Alex: "if i say practice x, y, and z scales and they go to practice x all of them should not get crossed off and we need to account for them all"):
  // "Major scales: C, F and B♭", "Major scales, all 12 keys". Each key is counted on its own, and the line is done when every one of them is. -> [{ id: "k9", name: "A" }], or [] for any other line.
  var hwKeyFor = {}, KEYS12 = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], hwFam = function (s) { return String(s || "").replace(/-(chr|4ths)$/, "-keys*"); };      // the same scales are printed twice in a booklet, in two orders: both pages are the same homework
  function hwKeys(it) {
    var g = (it && it.go) || {}, x = String((it && it.t) || ""), out = [], seen = {}, m, re = /(?:^|[\s,:(\/&])([A-G])(♭|♯|b|#|[ -]flat|[ -]sharp)?m?(?=\s*(?:,|and\b|&|\/|major\b|minor\b|$|\.|;|:|\)))/g; if (g.to !== "tune" || g.key || !/-(chr|4ths|keys)$/.test(g.slug || "")) return out;
    if (hwKeyFor[x]) return hwKeyFor[x];
    if (/\ball (the )?(12|twelve|keys|major|minor|scales)\b|\b(12|twelve) (keys|major|minor|scales)\b|\bevery key\b/i.test(x)) out = KEYS12.map(function (n, k) { return { id: "k" + k, name: n }; });
    else while ((m = re.exec(x))) { var a = /flat|b|♭/.test(m[2] || "") ? "♭" : m[2] ? "♯" : "", id = keyN(m[1] + a); re.lastIndex = m.index + 1; if (!seen[id]) { seen[id] = 1; out.push({ id: id, name: m[1] + a }); } }
    return hwKeyFor[x] = out.length > 1 ? out : [];
  }
  // A line in many keys (30 Dec 2026, Alex: "if i assign all twelve major scales and the student worked on c F G Bb ... we need to still make the students feel acomplished"): four keys are a day's work. The week keeps them:
  // kd on the planner's item, { k0: the dates C was done }. Any four count; the next one offered is the one not played for longest, the easier keys first.
  var KEASY = ["k0", "k5", "k7", "k10", "k2", "k3", "k9", "k8", "k4", "k1", "k11", "k6"];
  function hwShareOf(it) { var n = hwKeys(it).length; return n > 4 ? 4 : n; }
  function hwKd(it, id) { var o = JSON.parse(JSON.stringify(it.kd || {})), a = o[id] = o[id] || [], d = day(); if (a.indexOf(d) < 0) a.push(d); o[id] = a.slice(-14); return o; }
  function hwWkKeys(it, date) { var w = hwWeek(date), pp = it.pp || {}, kd = it.kd || {}; return hwKeys(it).filter(function (x) { return (pp[x.id] || {}).ok || (kd[x.id] || []).some(function (d) { return w.indexOf(d) >= 0; }); }); }
  function hwNextKey(it, date) { var pp = it.pp || {}, kd = it.kd || {}, last = function (x) { return (kd[x.id] || []).slice(-1)[0] || ""; }; return hwKeys(it).filter(function (x) { return !(pp[x.id] || {}).ok; }).sort(function (a, b) { var p = last(a), q = last(b); return p < q ? -1 : p > q ? 1 : KEASY.indexOf(a.id) - KEASY.indexOf(b.id); })[0] || null; }
  // The week on a line, for the ring around its circle: { f: 0 to 1, s: the words }. Keys: how many of them this week. A goal speed: the steps earned, for good. Anything else: the days, and five of seven close the ring.
  function hwWk(it, date) {
    var K = hwKeys(it), g = hwGoal(it), n; if (K.length > 4) { n = hwWkKeys(it, date).length; return { f: n / K.length, s: n ? n === K.length ? "all " + n + " keys this week \u2605" : n + " of " + K.length + " keys this week" : "" }; }
    if (g) { var S = hwSteps(it); n = S.filter(function (v) { return v === g ? hwAtGoal(it) : hwGot(it, v); }).length; return { f: n / S.length, s: hwAtGoal(it) ? "goal reached \u2605" : hwClean(it) ? "clean at " + hwClean(it) + ", goal " + g : "goal " + g }; }
    if (!hwDaily(it)) return { f: it.done ? 1 : 0, s: "" }; return { f: Math.min(1, hwInWeek(it, date) / 5), s: hwTally(it, date) };
  }
  function hwMarkKeys(box, i) {                            // the key buttons on the page: gold for the keys of this week, a tick for today's
    var h = hwGet(), it = h && h.items[i], K = it ? hwKeys(it) : [], w = {}; if (K.length) hwWkKeys(it, h.date).forEach(function (x) { w[x.id] = ((it.pp || {})[x.id] || {}).ok ? 2 : 1; });
    [].forEach.call(box.children, function (b) { var v = w[keyN(b.textContent)] || 0; b.classList.toggle("wk", v > 0); b.classList.toggle("td", v > 1); });
  }
  var hwPlayed = { base: "", k: "" };                      // the exercise and the key that sounded last
  function hwKeyOn(it) { var K = hwKeys(it); return K.length && hwFam(hwPlayed.base) === hwFam((it.go || {}).slug) ? K.filter(function (x) { return x.id === hwPlayed.k; })[0] || null : null; }
  function hwShare(it) { return Math.max(30, Math.round(hwNeed(it) / Math.max(1, hwShareOf(it)))); }      // seconds each key wants when nobody can hear it: its part of the line's minutes, half a minute at least
  function hwKeySecs(i, id, kind, secs) {                  // kind: t all the practice, b with the band and no microphone, h heard. Of today, on this device
    var b = jget("aam-hw-band") || {}, h = hwGet(), k = h && hwKey(h, i), o; if (!k) return {}; if (b.d !== day()) b = { d: day() }; o = b[k] = b[k] || { v: {}, s: {} }; o = o[id] = o[id] || {}; if (secs) { o[kind] = (o[kind] || 0) + secs; jput("aam-hw-band", b); } return o;
  }
  function hwKeyGot(i, id, how) {                          // this key is done for today; the last one finishes the line
    var h = hwGet(), it = h && h.items[i], K = it ? hwKeys(it) : [], big = K.length > 4, H = K.length ? hwShareOf(it) : 0; if (!it || it.done && !big) return; var pp = JSON.parse(JSON.stringify(it.pp || {})), e = pp[id] = pp[id] || {}; if (e.ok) return; e.ok = true; e.w = how; pp.d = day();
    var nm = K.filter(function (x) { return x.id === id; })[0].name, kd = hwKd(it, id), wn = big ? hwWkKeys({ t: it.t, go: it.go, kd: kd }, h.date).length : 0, wk = big ? wn === K.length ? "All " + wn + " keys this week \u2605" : wn + " of " + K.length + " this week" : ""; if (it.done) { hwPut(i, { pp: pp, pn: K, kd: kd }).catch(function () {}); hwNote(nm + " \u2713  " + wk); return; }      // more than the day asks for: the week still gets it
    var got = K.filter(function (x) { return (pp[x.id] || {}).ok; }).length, c = { pp: pp, pn: K, kd: kd }, fin = got >= H && hwLeft(i, it) <= 0, w = K.some(function (x) { return (pp[x.id] || {}).w === "band"; }) ? "band" : "practiced"; if (fin) { hwNoted.t = 0; c.done = true; c.how = w; ga("aam_hw_done", { how: w }); } else if (got >= H) c.tk = day();
    hwPut(i, c).catch(function () {}); if (fin) hwCheer(i, { kind: w }); else { var nx = got < H ? hwNextKey({ t: it.t, go: it.go, pp: pp, kd: kd }, h.date) : null; hwNote(nm + " done ✓ " + got + " of " + H + (big ? " today" : "") + (nx ? ". Next: " + nx.name : big ? ". " + wk : "")); }
  }
  var hwKeyAt = {};                                        // the key each exercise on this page was last played in: { slug: "e" }
  var hwStay = {};                                         // two lines on one tune ("to 120" and "without the letters"): the one that is being practiced stays it, also when it is done. The other is not finished by playing on
  function hwPressed(h) { var n = hwNow(); return h && n.indexOf(h.id + "_") === 0 ? +n.slice(h.id.length + 1) : -1; }
  function hwPlays(label) {                                // the band or the microphone starts, or the key changes while it runs: the bar follows, and a key that is not homework says so
    var at = String(label || "").indexOf("--"); if (at < 0) return; var base = label.slice(0, at), k = label.slice(at + 2), h = hwGet(), was = hwKeyAt[base], same = hwPlayed.base === base && hwPlayed.k === keyN(k); hwPlayed = { base: base, k: keyN(k) }; if (!h) return; if (!same) fire("aam-hw-tick");
    var before = hwLine("player", base); hwKeyAt[base] = k; if (hwLine("player", base) !== before) fire("aam-hw-change");
    if (was === k || hwLine("player", label) >= 0) return; var own = [];      // not one of the keys asked for: the bar says which are
    h.items.forEach(function (it) { var g = it.go || {}; if (g.to !== "tune" || hwFam(g.slug) !== hwFam(base)) return; (g.key ? [g.key.replace(/b$/, "\u266d").replace(/#$/, "\u266f")] : hwKeys(it).map(function (x) { return x.name; })).forEach(function (n) { if (own.indexOf(n) < 0) own.push(n); }); });
    if (own.length) hwNote("Your homework is in " + own.slice(0, 4).join(", "));
  }
  function hwLine(tool, label) {                           // -> the line's number, or -1. label: the tune's slug, with "--<key>" on an exercise that goes through the keys
    var h = hwGet(); if (!h) return -1;
    var hit = -1, better = function (i) { if (hit < 0 || (h.items[hit].done && !h.items[i].done)) hit = i; };
    if (tool !== "player") { h.items.forEach(function (it, i) { if (it.go && it.go.to === "app" && it.go.app === tool) better(i); }); return hit; }
    if (!label) return -1;
    var at = label.indexOf("--"), base = at > 0 ? label.slice(0, at) : label, key = at > 0 ? keyN(label.slice(at + 2)) : "";
    // Two lines can be the same exercise in two keys. The key that sounds says which one it is; before anything has sounded, the line whose Practice button was pressed (30 Dec 2026: the bar on the page
    // stayed on the first of them, while the minutes went to the right one).
    var on = hwPressed(h), asked = function (i) { var g = i >= 0 && (h.items[i] || {}).go; if (!g || g.to !== "tune" || hwFam(g.slug) !== hwFam(base)) return false; var K = hwKeys(h.items[i]); return !key || (g.key ? keyN(g.key) === key : !K.length || K.some(function (x) { return x.id === key; })); };
    if (!key && hwKeyAt[base]) { var s = hwLine(tool, base + "--" + hwKeyAt[base]); if (s >= 0) return s; }
    if (asked(on)) return on;
    if (asked(hwStay[label])) return hwStay[label];
    h.items.forEach(function (it, i) { if (asked(i)) better(i); });
    if (hit >= 0) return hit;
    var m = (jget("aam-hw-map") || {})[base] || ""; h.items.forEach(function (it, i) { if (m === hwKey(h, i)) hit = i; });
    return hit;
  }
  function hwAdd(tool, secs, label) {
    var i = hwLine(tool, String(label || "")); if (i < 0) { if (tool === "player") hwLoose(label, secs); return; }
    var q = jget("aam-hw-q") || {}, d = q[day()] = q[day()] || {}, k = hwKey(hwGet(), i); d[k] = (d[k] || 0) + secs; jput("aam-hw-q", q); if (tool === "player") { hwStay[label] = i; var kn = hwKeyOn(hwGet().items[i]); if (kn) hwKeySecs(i, kn.id, "t", secs); } fire("aam-hw-tick"); hwTime(i); if (tool === "player") hwBand(i, secs); if (tool === "sight" && label === "free") hwFree(i);
  }
  // Sight-reading without a microphone: nobody can mark the line, so the minutes of reading with the click finish it for today
  function hwFree(i) { var h = hwGet(), it = h && h.items[i]; if (!it || it.done || !hwNeed(it) || hwDay(i) < hwNeed(it)) return; ga("aam_hw_done", { how: "band" }); hwPut(i, { done: true, how: "band" }).catch(function () {}); hwCheer(i, { kind: "band" }); }
  // Practice with Play and no microphone (27 Dec 2026, Alex: "the students computer is not allowing the mic ... she should get credit for practicing via the minutes required because shes playing and speeding it up"):
  // the minutes with the band finish the line for today, and it says so, so the teacher knows that nobody heard it. A page that listens needs a good take or five heard minutes, as before.
  // A line that names parts of a study wants a minute of each of them. The fastest speed counts from half a minute on.
  // "Listens" means it has heard somebody play on this device in the last three days (31 Dec 2026: a microphone that was on but dead, the wrong one or taken by a video call, stopped the minutes from counting, and heard nothing itself)
  function hwEars(yes) { if (!yes) return (lsg("aam-ears") || "") >= day(Date.now() - 3 * 864e5); try { localStorage.setItem("aam-ears", day(Date.now())); } catch (e) {} return true; }
  function hwBand(i, secs) {
    var C = window.AAM_CHECK, p = C && C.playing && C.playing(), h = hwGet(), it = h && h.items[i]; if (!p || p.ears && (hwEars() || document.querySelector("#aam-play.is-take")) || !it || it.done || !it.go || !hwNeed(it)) return;
    var kn = hwKeyOn(it); if (hwKeys(it).length) { if (kn && hwKeySecs(i, kn.id, "b", secs).b >= hwShare(it)) hwKeyGot(i, kn.id, "band"); return; }
    var b = jget("aam-hw-band") || {}, k = hwKey(h, i), o; if (b.d !== day()) b = { d: day() }; o = b[k] = b[k] || { v: {}, s: {} }; o.v[p.view] = (o.v[p.view] || 0) + secs; o.s[p.bpm] = (o.s[p.bpm] || 0) + secs; jput("aam-hw-band", b);
    var parts = (C.parts ? C.parts(it.t) : []), need = hwNeed(it) * (parts.length > 1 ? 2 : 1); if (hwDay(i) < need || parts.length > 1 && !parts.every(function (x) { return (o.v[x.id] || 0) >= 60; })) return;
    var top = Object.keys(o.s).map(Number).filter(function (v) { return o.s[v] >= 30; }).sort(function (x, y) { return y - x; })[0] || 0, c = { done: true, how: "band" }; if (top && !it.best) c.bpm = top;
    ga("aam_hw_done", { how: "band", bpm: top }); hwPut(i, c).catch(function () {}); hwCheer(i, { kind: "band", bpm: top });
  }
  // Minutes on a piece that is no homework line (yet): kept on this device by day, so that a student who practices first and says "this is my homework"
  // afterwards gets them (24 Dec 2026: 11 minutes on a scanned Chaconne, and the Chaconne line still said 0).
  function hwLoose(label, secs, heard) {
    if (heard && secs > 0) hwEars(true);
    var b = String(label || "").replace(/--.*$/, ""), l = jget("aam-hw-loose") || {}, d = day(), e; if (!b || !(secs > 0)) return;
    e = l[b] = l[b] || {}; e = e[d] = e[d] || [0, 0]; e[heard ? 1 : 0] += secs; var ks = Object.keys(l); while (ks.length > 40) delete l[ks.shift()]; jput("aam-hw-loose", l);
  }
  function hwCollect(slug, i) {                            // ...and here they go to the line, from the lesson's day on
    var l = jget("aam-hw-loose") || {}, e = l[slug], h = hwGet(), now = 0; if (!e || !h) return; var q = jget("aam-hw-q") || {}, k = hwKey(h, i);
    Object.keys(e).forEach(function (d) { if (d < h.date) return; var o = q[d] = q[d] || {}; if (e[d][0]) o[k] = (o[k] || 0) + e[d][0]; if (d === day()) now = e[d][1]; else if (e[d][1]) o[k + "h"] = (o[k + "h"] || 0) + e[d][1]; });
    delete l[slug]; jput("aam-hw-loose", l); jput("aam-hw-q", q); fire("aam-hw-tick"); if (now) hwHear(i, now); ga("aam_hw_late", {});
  }
  function hwTotal(i) {                                    // seconds on this line: what the account had, and what this device has not sent yet
    var h = hwGet(), q = jget("aam-hw-q") || {}, k = h && hwKey(h, i); if (!h) return 0;
    return (+(h.secs || {})[i] || 0) + Object.keys(q).reduce(function (n, d) { return n + (+q[d][k] || 0); }, 0);
  }
  function hwDay(i) {                                      // the same, today only: every day starts at 0 of 5 minutes
    var h = hwGet(), q = jget("aam-hw-q") || {}, d = day(); if (!h) return 0; return (h.today && h.today.d === d ? +(h.today.secs || {})[i] || 0 : 0) + (+(q[d] || {})[hwKey(h, i)] || 0);
  }
  function hwSaved(h, d, i, n) { h.secs = h.secs || {}; h.secs[i] = (+h.secs[i] || 0) + n; if (d !== day()) return; if (!h.today || h.today.d !== d) h.today = { d: d, secs: {} }; h.today.secs[i] = (+h.today.secs[i] || 0) + n; }      // seconds the account has now
  var hwBusy = null;
  function hwFlush() {
    if (hwBusy) return hwBusy;
    var sq = jget("aam-hw-q") || {}, sh = jget("aam-hw"), any = 0; Object.keys(sq).forEach(function (d) { Object.keys(sq[d]).forEach(function (k) { if (k.indexOf("sample-") !== 0) return;      // minutes on the sample planner never leave the device
      any = 1; if (sh && k.indexOf(sh.id + "_") === 0) { var i = k.slice(sh.id.length + 1); hwSaved(sh, d, i, sq[d][k]); } delete sq[d][k]; }); if (!Object.keys(sq[d]).length) delete sq[d]; });
    if (any) { jput("aam-hw-q", sq); if (sh) jput("aam-hw", sh); }
    if (!user || !fb || navigator.onLine === false) return Promise.resolve();
    var q = jget("aam-hw-q") || {}, days = Object.keys(q); if (!days.length) return Promise.resolve();
    return hwBusy = fb.then(function (o) { return days.reduce(function (p, d) { return p.then(function () {
      var sent = q[d], out = {}; Object.keys(sent).forEach(function (k) { out[k] = o.F.increment(Math.round(sent[k])); });
      return o.F.setDoc(o.F.doc(o.db, "users", user.uid, "days", d), { hw: out, t: o.F.serverTimestamp() }, { merge: true }).then(function () {
        var now = jget("aam-hw-q") || {}, h = jget("aam-hw"); Object.keys(sent).forEach(function (k) {      // only what went in comes off: seconds counted meanwhile stay
          if (now[d]) { now[d][k] = (now[d][k] || 0) - sent[k]; if (now[d][k] <= 0) delete now[d][k]; }
          if (h && k.indexOf(h.id + "_") === 0) { var i = k.slice(h.id.length + 1); hwSaved(h, d, i, sent[k]); } });
        if (now[d] && !Object.keys(now[d]).length) delete now[d]; jput("aam-hw-q", now); if (h) jput("aam-hw", h);
      });
    }); }, Promise.resolve()); }).catch(function () {}).then(function () { hwBusy = null; });
  }
  function hwList() {                                      // the newest planner from the account, kept on the device -> it, or what the device had
    if (WK) return Promise.resolve(hwGet());
    return me().then(function (u) {
      var had = hwGet(); var first = had && had.id === "sample-first" ? jget("aam-first") : null; if (!u || (had && !first && /^sample-/.test(had.id) && Date.now() - had.at < 864e5)) return had;      // the sample planner of the test copy stays for a day
      return fb.then(function (o) {
        var F = o.F, em = String(u.email || "").toLowerCase();
        return F.getDocs(F.query(F.collection(o.db, "planners"), F.where("email", "==", em))).then(function (qs) {
          var all = []; qs.forEach(function (d) { var x = d.data(); x.id = d.id; all.push(x); });
          all.sort(function (a, b) { return (b.date || "").localeCompare(a.date || "") || (b.id || "").localeCompare(a.id || ""); });
          var p = all[0]; if (first && !p) return planMake(u, first).then(function (ok) { return ok ? hwList() : had; });      // a confirmed student with a first plan on this device and none in the account
          if (!p) { localStorage.removeItem("aam-hw"); return null; }
          if (first) { localStorage.removeItem("aam-hw"); if (p.auto && !first.moved) return planMove(o, p, had, first).then(hwList); }
          var n = Math.max(1, Math.min(28, Math.round((Date.now() - new Date(p.date + "T00:00:00").getTime()) / 86400000) + 2)), list = []; for (var i = 0; i < n; i++) list.push(day(Date.now() - i * 86400000));
          return Promise.all(list.map(function (d) { return F.getDoc(F.doc(o.db, "users", u.uid, "days", d)).then(function (x) { return x.exists() ? x.data().hw || {} : {}; }, function () { return {}; }); })).then(function (rows) {
            var secs = {}; (p.items || []).forEach(function (_, i) { ["", "h"].forEach(function (x) { secs[i + x] = rows.reduce(function (a, r) { return a + (+r[p.id + "_" + i + x] || 0); }, 0); }); });
            var now = {}; Object.keys(secs).forEach(function (i) { now[i] = +(rows[list.indexOf(day())] || {})[p.id + "_" + i] || 0; }); hwKeep(all, secs, { d: day(), secs: now }); return hwGet();
          });
        });
      });
    }).catch(function () { return hwGet(); });
  }
  // The service makes the plan in the account from the same rules (scan/app.py, /plan-first), once. -> true when it is there. An older service (404) or no connection: the plan stays on this device.
  function planMake(u, f) {
    if (planMake.off) return Promise.resolve(false); var r = {}; ["door", "who", "goal", "song", "inst", "level", "read", "weak", "style", "nps"].forEach(function (k) { r[k] = f[k]; });
    return u.getIdToken().then(function (tok) { var fd = new FormData(); fd.append("token", tok); fd.append("date", (f.plan || {}).date || day()); fd.append("result", JSON.stringify(r)); if (/[?&]beta(=|&|$)/.test(location.search)) fd.append("test", "1"); return fetch(SERVICE + "/plan-first", { method: "POST", body: fd, keepalive: true }); })
      .then(function (x) { return x.ok ? x.json() : null; }).then(function (j) { if (!j || !j.ok || !j.id) planMake.off = true; return !!(j && j.ok && j.id); }, function () { planMake.off = true; return false; });
  }
  function planMove(o, p, had, f) {                        // what was practiced before the email was confirmed goes along: the ticks on the lines, the minutes onto today
    var raw = (had && had.items) || [], items = (p.items || []).map(function (it, i) { var w = raw[i], n = {}; Object.keys(it).forEach(function (k) { n[k] = it[k]; }); if (w && w.t === it.t) { if ((w.days || []).length) n.done = true; ["how", "best", "bpm", "n", "clean", "from", "days", "nd", "pd", "tk", "pp", "pn", "kf", "kd"].forEach(function (k) { if (w[k]) n[k] = w[k]; }); } return n; });
    return o.F.updateDoc(o.F.doc(o.db, "planners", p.id), { items: items }).then(function () {
      var q = jget("aam-hw-q") || {}, d = q[day()] = q[day()] || {}; Object.keys((had && had.secs) || {}).forEach(function (i) { if (had.secs[i] > 0) d[p.id + "_" + i] = (d[p.id + "_" + i] || 0) + had.secs[i]; });
      Object.keys(q).forEach(function (k) { Object.keys(q[k]).forEach(function (x) { if (x.indexOf("sample-first_") === 0) { var y = p.id + x.slice(12); q[k][y] = (q[k][y] || 0) + q[k][x]; delete q[k][x]; } }); });
      jput("aam-hw-q", q); f.moved = p.id; jput("aam-first", f); });
  }
  function hwKeep(all, secs, now) {                             // all: the planners, newest first
    var p = all[0], slugs = [], h0 = jget("aam-hw"); if (!p) { try { localStorage.removeItem("aam-hw"); } catch (e) {} return; }
    all.slice(0, 12).forEach(function (x) { (x.items || []).forEach(function (it) { if (it.go && it.go.to === "tune" && slugs.indexOf(it.go.slug) < 0) slugs.push(it.go.slug); }); });
    jput("aam-hw", { id: p.id, date: p.date, title: p.title, items: (p.items || []).map(function (it) { var o = { t: it.t, done: !!it.done, go: it.go || null }; ["how", "best", "bpm", "n", "clean", "from", "carried", "days", "nd", "pd", "tk", "pp", "pn", "kf", "kd"].forEach(function (f) { if (it[f]) o[f] = it[f]; }); var was = hwGoal(it) && hwBefore(all, it); if (was) o.prev = was; return o; }), secs: secs || {}, today: now || (h0 && h0.id === p.id ? h0.today : null), slugs: slugs, seen: !!p.seen, at: Date.now() }); fire("aam-hw-kept");
  }
  function hwSet(slug, i) {                                // this tune or scan is that line (-1: none of them; -2: ask again)
    var h = hwGet(), m = jget("aam-hw-map") || {}; if (!h) return; m[slug] = i === -2 ? "?" : i < 0 ? h.id : hwKey(h, i);
    var ks = Object.keys(m); while (ks.length > 80) delete m[ks.shift()]; jput("aam-hw-map", m); hwNow(""); if (i >= 0) hwCollect(slug, i);
  }
  var plain = function (t) { return " " + String(t || "").toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").trim() + " "; };
  // The lines a piece can be, the likeliest first (30 Dec 2026, Alex: "if the homework pops up and looks like a mess like this that is not that inviting"). A scanned piece: the pieces first, long tones and scales after them; the theory, ear and sight-reading lines never.
  function hwMaybe(h, list, own) {
    var EX = /long tone|scales?\b|chromatic|arpeggio/i, APP = /theory|ear training|sight.?read|flash.?card/i, PC = /piece|audition|melody|song|solo|\bpart\b|concert|band|\bpage\b/i, w = function (k) { var it = h.items[k], x = it.t || ""; return ((it.go || {}).to === "scan" ? 4 : 0) + (PC.test(x) ? 2 : 0) + (it.done ? 0 : 1) - (EX.test(x) ? 9 : 0); };
    var l = list.filter(function (k) { return hwDaily(h.items[k]) && !APP.test(h.items[k].t || ""); }); return l.sort(function (a, b) { return own ? w(b) - w(a) || a - b : a - b; });
  }
  var hwChoosing = PAGE_TOOL === "player" && /[?&]hw=/.test(location.search) && !/[?&](t|tune)=/.test(location.search);
  function hwOpen(slug, title) {                           // a tune was opened in the player -> { i } the line it is, { ask: [lines] } when it may be one, or null
    var h = hwGet(), at = slug.indexOf("--"); if (!h) return null; if (at > 0) hwPlayed = { base: slug.slice(0, at), k: keyN(slug.slice(at + 2)) };      // a take or something heard says which key it was in
    var i = hwLine("player", slug); if (i >= 0) return { i: i, sure: !free(h.items[i]) && (jget("aam-hw-map") || {})[slug] !== hwKey(h, i) };      // sure: the teacher named this tune. Anything the student chose can be changed
    var m = (jget("aam-hw-map") || {})[slug], now = hwNow(), own = slug.charAt(0) === "~", lines = h.items.map(function (_, k) { return k; }), open = lines.filter(function (k) { return free(h.items[k]); });
    // the student's own page can be any line that is played, done today or not: the scan lines first, then the tunes
    if (own) open = open.concat(lines.filter(function (k) { var g = h.items[k].go; return g && g.to === "tune"; }));
    if (hwChoosing && !own) return null;                       // the page was opened to scan or to choose a piece: the tune behind the scanner is not it, and must not take the line (30 Dec 2026: the scan was then asked about, and its minutes waited)
    if (now) { var k = +now.slice(h.id.length + 1); if (now.indexOf(h.id + "_") === 0 && h.items[k] && (free(h.items[k]) || own)) { hwSet(slug, k); return { i: k }; } }
    open = hwMaybe(h, open, own);
    if (m === "?") return open.length ? { ask: open } : null;
    if (m === h.id) return null;                            // "None of these", said once for this planner
    var t = plain(String(title || "").replace(/^\d+ · /, "")), same = t.length > 7 ? open.filter(function (k) { return plain(h.items[k].t).indexOf(t) >= 0; }) : [];
    if (own && !same.length) {                             // "First Suite in Eb for Military Band 1. Chaconne" and "Audition piece (First Suite in E flat, Chaconne)": the words they share
      var words = function (x) { return plain(x).split(" ").filter(function (w, n, a) { return w.length >= 4 && a.indexOf(w) === n && !/^(scan|page|pages|piece|part|play|player|practice|your|band|line|lines|music|with|from|times|minutes|measures|bars|song|tune|book|every|each|week|days|scale|major|minor|lesson)$/.test(w); }); }, W = words(title), best = 0, rank = {};
      open.filter(function (k) { return free(h.items[k]); }).forEach(function (k) { var c = words(h.items[k].t).filter(function (w) { return W.indexOf(w) >= 0; }), n = c.length + (c.some(function (w) { return w.length >= 7; }) ? 1 : 0); rank[k] = n; if (n > best) best = n; });
      same = best >= 2 ? Object.keys(rank).filter(function (k) { return rank[k] === best; }).map(Number) : [];
    }
    if (same.length === 1) { hwSet(slug, same[0]); return { i: same[0] }; }
    if (!own) open = open.filter(function (k) { return !h.items[k].go; });      // a tune from a booklet: only the lines that say nothing about where they are practiced. Before, playing it counted for nothing and nobody said so
    return open.length ? { ask: open } : null;             // ask once
  }
  // How a line gets done (23 Dec 2026, Alex: "make sure students cant cheat the system"; "even if they fall off with the band that can still count as practicing"):
  //   passed     one take with enough of the notes right (80% unless the teacher set go.pass), at any speed; a finished round in theory, ear training or sight-reading
  //              AND go.min minutes (5) on the line today (27 Dec 2026, Alex: "they cant get the homework crossed off by just playing it once"; the minutes don't apply when the teacher set how many times).
  //              A line that names parts of a study ("arpeggios, then the lick chorus") needs every part: pn, their names; pp, today's takes by part; tk, the day the takes were all there and only minutes were missing.
  //              In a row: with go.times and a pass mark of 95 or more the takes must follow each other, and a take below the mark starts the row again (Alex: "3x back to back no mistakes").
  //   practiced  the microphone heard them play this page for go.min minutes (5); twice as long when the line has parts
  //   self       marked by the student: only after go.min minutes on the line (piano, a microphone that doesn't work). A line that opens nothing can always be ticked.
  // On the planner's items: how, best (score), bpm, n (rounds). Heard seconds are filed beside the practice seconds as "<planner>_<line>h".
  // "One daily question" (28 Dec 2026, Alex, in a lesson: the line opened the front page, and one answer earned nothing): the button opens today's question itself, and answering it, right or wrong, is the homework. No minutes, no pass mark.
  function hwOne(it) { return !!it && (it.go || {}).to === "app" && /\b(daily|one|1|a) question\b|question of the day|today.?s question|\bquestion (a|per|every|each) day\b/i.test(it.t || ""); }
  function hwAsked(tool, ok) {                             // the question was answered: from the theory and ear training cards
    var i = hwLine(tool), h = hwGet(), it = h && h.items[i]; if (!it || it.done || !hwOne(it)) return false;
    ga("aam_hw_done", { how: "question" }); hwPut(i, { done: true, how: "passed" }).catch(function () {}); return true;
  }
  var hwNeed = function (it) { var m = (it.go || {}).min; if (hwOne(it)) return 0; return 60 * (m === 0 ? 0 : m || 5); }, hwPass = function (it) { return (it.go || {}).pass || 80; };
  function hwHeard(i) { return hwTotal(i + "h"); }
  function hwRow(it) { return hwReps(it) > 1 && hwPass(it) >= 95; }                       // the takes must be back to back
  function hwLeft(i, it) { return (it.go || {}).to === "tune" || (it.go || {}).to === "app" || (it.go || {}).to === "scan" || !it.go ? hwReps(it) > 1 && !(it.go || {}).min ? 0 : Math.max(0, hwNeed(it) - hwDay(i)) : 0; }      // seconds still to practice today
  function hwWord(it) { return hwKeys(it).length ? " keys" : " parts"; }
  function hwPartsOk(it) { var pp = it.pp || {}; return (it.pn || []).filter(function (x) { return (pp[x.id] || {}).ok; }).length; }
  // The way through without a microphone (28 Dec 2026, Alex: "for those students whose computers are in child mode or the mic is not working for some reason we should have a separate failsafe"). Chosen once on the
  // card that says the microphone is blocked, or by itself the second time it fails. From then on the homework's button is "Practice": it starts the music, and the minutes check the line off (hwBand).
  // A microphone that opens again takes it back.
  function hwNoMic(v) { try { if (v === undefined) return localStorage.getItem("aam-nomic") === "1"; var was = localStorage.getItem("aam-nomic") === "1"; if (v) localStorage.setItem("aam-nomic", "1"); else { localStorage.removeItem("aam-nomic"); localStorage.removeItem("aam-nomic-n"); } if (was !== !!v) { ga("aam_nomic", { on: v ? 1 : 0 }); fire("aam-hw-change"); } } catch (e) {} return !!v; }
  function hwTime(i) {                                     // the minutes are full, and the takes were there already: now it is done
    var h = hwGet(), it = h && h.items[i]; if (!it || it.done || !it.tk || hwLeft(i, it) > 0) return;
    ga("aam_hw_done", { how: "passed" }); hwPut(i, { done: true, how: "passed", tk: null }).catch(function () {}); hwWell(i, { kind: "time" });
  }
  function hwMay(it, secs) { return !(hwKeys(it).length && hwPartsOk(it) < hwShareOf(it)) && (!it.go || it.go.to === "none" || secs >= hwNeed(it)); }
  function hwSay(it, heard, you, date) { return [hwSay0(it, heard, you), hwTally(it, date)].filter(Boolean).join(" · "); }      // it: today's view with the planner's date, or a past week's line as it is stored
  function hwSay0(it, heard, you) {                         // what the student (you) or the teacher reads about a line that is done or tried
    if ((it.go || {}).to === "app" && it.how !== "self" && it.how !== "band") return it.done ? "Finished" + (it.best ? ", " + it.best + "%" : "") : it.best ? "Best round " + it.best + "%" + (it.best < 60 ? ", needs 60%" : "") : "";
    if (it.done && it.how === "band") return "Practiced with the " + ((it.go || {}).app === "sight" ? "click" : "band") + " ✓" + (it.bpm && !it.best ? " up to " + it.bpm + " bpm" : "") + (you ? "" : " · Not heard by the app");
    if (hwGoal(it)) { var far = hwFar(it); return (it.done ? it.how === "passed" ? "Done ✓ " : it.how === "practiced" ? "Practiced ✓ " + Math.floor((heard || 0) / 60) + " min · " : "Marked by " + (you ? "you" : "student") + " · " : it.n && hwReps(it) > 1 ? it.n + " of " + hwReps(it) + " times · " : "") + far; }
    var score = it.best ? it.best + "%" + (it.bpm ? " at " + it.bpm + " bpm" : "") : "";
    if (it.done && it.how === "passed") return "Passed ★" + (score ? " " + score : "");
    if (!it.done && it.pp && (it.pn || []).length) return hwPartsOk(it) + " of " + (hwKeys(it).length ? hwShareOf(it) : it.pn.length) + hwWord(it) + " played well" + (score ? " · Best take " + score : "");
    if (it.done && it.how === "practiced") return "Practiced ✓ " + Math.floor((heard || 0) / 60) + " min" + (score ? ", best take " + score : "");
    if (it.done) return it.go && it.go.to !== "none" ? "Marked by " + (you ? "you" : "student") + (score ? ", best take " + score : "") : "";
    return [it.n && hwReps(it) > 1 ? it.n + " of " + hwReps(it) + " times" : "", score ? "Best take " + score : ""].filter(Boolean).join(" · ");
  }
  // Speed steps (24 Dec 2026, Alex: "I don't want it to just start at 100 for them. They should learn it and slowly speed it up"). go.bpm is the goal tempo, not the
  // starting tempo. A clean take (hwPass) at a speed earns that step and every one below it, for good. A clean take at any step finishes the week's homework;
  // the gold star is for a clean take at the goal. On the planner's item: clean (fastest clean speed), from (where they started). prev (this device): last planners' clean speed.
  function hwGoal(it) { var g = (it && it.go) || {}; return g.to === "tune" && +g.bpm > 0 ? +g.bpm : 0; }
  function hwBefore(all, it) { var b = 0, g = it.go; all.slice(1).forEach(function (p) { (p.items || []).forEach(function (x) { var y = x.go || {}; if (y.to === "tune" && y.slug === g.slug && (y.key || "") === (g.key || "") && (y.bars || "") === (g.bars || "") && x.clean > b) b = x.clean; }); }); return b; }
  function hwClean(it) { return Math.max(it.clean || 0, it.prev || 0); }
  function hwSteps(it) {                                   // [60, 70, 80, 90, 100]: about five, from the start to the goal
    var g = hwGoal(it), s = Math.max(40, Math.round(g * 0.12) * 5), out = [g]; if (!g) return []; if (it.from && it.from < s) s = it.from; if (s >= g) return out;
    var span = g - s, inc = span <= 25 ? 5 : span <= 50 ? 10 : span <= 75 ? 15 : 20;
    for (var v = Math.round((g - inc) / 5) * 5; v > s + inc / 2; v -= inc) out.unshift(v);
    out.unshift(s); return out;
  }
  var hwAt = -1;                                           // the line of the tune that is open
  function hwOpened(slug, title) { var r = hwOpen(slug, title), was = hwAt; hwAt = r && r.i !== undefined ? r.i : -1; if (hwAt !== was) setTimeout(function () { fire("aam-hw-at"); }, 0); return r; }
  function hwGot(it, step) { return hwClean(it) >= step * 0.97; }      // a recording's own speed is measured, so 98 is 100
  function hwAtGoal(it) { var g = hwGoal(it); return !!g && (it.clean || 0) >= g * 0.97; }
  function hwUp(it) { var s = hwSteps(it); for (var k = 0; k < s.length; k++) if (!hwGot(it, s[k])) return s[k]; return 0; }      // the step to work on; 0: the goal is reached
  function hwSpeed(it) { var g = hwGoal(it), c = hwClean(it); return !g ? 0 : c ? Math.min(c, g) : it.from ? Math.min(it.from, g) : hwSteps(it)[0]; }      // what Practice opens at: the last clean speed, or the start
  function hwFar(it) {                                     // "Started at 60, now 80, goal 100"
    var g = hwGoal(it), c = hwClean(it); if (!g) return ""; if (hwAtGoal(it)) return "Goal reached ★ " + g + " bpm"; if (!c) return "Goal " + g + " bpm";
    return (it.from && it.from < c ? "Started at " + it.from + ", now " + c : "Clean at " + c) + ", goal " + g;
  }
  function hwPut(i, change) {                              // one line of the planner: shows at once everywhere; taken back if the account can't be reached. One after the other: two at once would each write the whole list, and the second would undo the first (27 Dec 2026: the minutes and a take finishing together)
    var h = hwGet(); if (!h || !h.items[i]) return Promise.reject(new Error("none"));
    var was = JSON.stringify(jget("aam-hw").items[i]), put = function (make) { var n = jget("aam-hw"); if (n && n.id === h.id && n.items[i]) { n.items[i] = make(n.items[i]); jput("aam-hw", n); } fire("aam-hw-change"); };
    put(function (it) { return hwRaw(it, change); }); if (/^sample-/.test(h.id)) return Promise.resolve();
    var send = function () { return me().then(function (u) { if (!u) throw new Error("signed out"); return fb; }).then(function (o) {
      var ref = o.F.doc(o.db, "planners", h.id);
      return o.F.getDoc(ref).then(function (d) { var items = (d.data() || {}).items || [], it = items[i]; if (!it) throw new Error("gone");
        hwRaw(it, change); return o.F.updateDoc(ref, { items: items }); });
    }); };
    return (hwPut.q = (hwPut.q || Promise.resolve()).catch(function () {}).then(send)).catch(function (e) { put(function () { return JSON.parse(was); }); throw e; });
  }
  function hwPassed(it) { return hwDaily(it) ? it.pd === day() : (it.best || 0) >= hwPass(it); }      // a good take of today (a tick taken off by mistake can go back on); yesterday's doesn't count for today
  function hwTick(i, on) {                                 // the student's own tick
    var h = hwGet(), it = h && h.items[i]; if (!it) return Promise.reject(new Error("none"));
    if (!on) return hwPut(i, { done: false, how: null });
    var how = hwPassed(it) ? "passed" : it.go && hwDay(i + "h") >= hwNeed(it) ? "practiced" : "self";
    if (how === "self" && !hwMay(it, hwDay(i))) return Promise.reject(new Error("early"));
    return hwPut(i, { done: true, how: how });
  }
  // "3 times" in the teacher's words means three good takes (go.times says it outright). "3 times a day" or "this week" is not that.
  function hwReps(it) {
    var g = it.go || {}; if (g.times) return g.times; if (!g.to && !it.go || g.to === "none") return 1;
    var m = /\b(\d{1,2}|two|three|four|five|six)\s*(times|x|rounds|lines)\b(?!\s*(a|per|each|every|this)\b)(?!\s*(daily|weekly))/i.exec(it.t || ""); if (!m || (/rounds|lines/i.test(m[2]) && g.to !== "app")) return /\btwice\b(?!\s*(a|per|this)\b)/i.test(it.t || "") ? 2 : 1;
    var n = ({ two: 2, three: 3, four: 4, five: 5, six: 6 })[m[1].toLowerCase()] || +m[1]; return n >= 1 && n <= 10 ? n : 1;
  }
  function hwHear(i, secs) {                               // the microphone heard them playing this page
    var h = hwGet(), it = h && h.items[i]; if (secs > 0) hwEars(true); if (!it || !(secs > 0)) return;
    var q = jget("aam-hw-q") || {}, d = q[day()] = q[day()] || {}, k = hwKey(h, i) + "h"; d[k] = (d[k] || 0) + secs; jput("aam-hw-q", q); fire("aam-hw-tick");
    var kn = hwKeyOn(it); if (kn && hwKeySecs(i, kn.id, "h", secs).h >= hwShare(it)) hwKeyGot(i, kn.id, "heard");
    hwTime(i); it = hwGet().items[i]; if (!it.done && !hwKeys(it).length && it.go && hwNeed(it) && hwDay(i + "h") >= hwNeed(it) * ((it.pn || []).length > 1 ? 2 : 1)) { ga("aam_hw_done", { how: "practiced" }); hwPut(i, { done: true, how: "practiced" }).catch(function () {}); hwCheer(i, { kind: "practiced" }); }
  }
  function hwFaster(bpm, top) { if (!(bpm > 0)) return 0; var b = Math.round(bpm / 5) * 5, cap = Math.max(120, top || 0); return b + 10 <= cap ? b + 10 : b + 4 < cap ? cap : 0; }      // Alex's own rule: clean, then ten faster
  function hwTake(i, t) {                                  // a take was marked: t = { score, bpm, pass: it was the whole line, from its start; count: how many good times through; again: what Play it again does; part, parts: which part of the study it was, of which the line names; go(id): opens a part; top: the tune's own tempo }
    if (t.score >= 40) hwEars(true); var h = hwGet(), it = h && h.items[i]; if (!it) return "";
    var ok = t.pass && t.score >= hwPass(it), was = it.done, need = hwReps(it), row = hwRow(it), c = {}, goal = hwGoal(it), old = hwClean(it), star = hwAtGoal(it), up = 0, K = hwKeys(it), P = K.length ? K : t.parts && t.parts.length > 1 ? t.parts : null, n = 0, taken = false; if (t.pass && t.score > (it.best || 0)) { c.best = t.score; c.bpm = t.bpm || null; }
    if (K.length) { var kn = hwKeyOn(it); t.part = kn ? kn.id : ""; t.go = function (id) { var x = K.filter(function (y) { return y.id === id; })[0]; location.href = hwLinks(h, i, it)[0][1] + "&key=" + encodeURIComponent(x.name.replace("♭", "b").replace("♯", "#")); }; }
    if (!t.quiet && t.score >= 0) { var pn = (P || []).filter(function (x) { return x.id === t.part; })[0]; c.log1 = { d: day(), s: Math.min(100, Math.round(t.score)) }; if (t.bpm > 0) c.log1.b = Math.round(t.bpm); if (pn && pn.name) c.log1.k = String(pn.name).slice(0, 40); if (t.pass) c.log1.w = 1; }      // a Test, not what the app hears while they practice
    if (ok && goal && t.bpm > 0) {                         // a clean take at a speed: the step, and every one below it
      var v = Math.min(300, Math.round(t.bpm)); hwSteps(it).concat(goal).forEach(function (x) { if (Math.abs(t.bpm - x) <= x * 0.03) v = x; });
      if (K.length) { var kf = JSON.parse(JSON.stringify(it.kf || {})); if (t.part && v > (kf[t.part] || 0)) { kf[t.part] = v; c.kf = kf; } v = Math.min.apply(null, K.map(function (x) { return kf[x.id] || 0; })); }      // the line's speed is that of its slowest key: 120 in C says nothing about D flat
      if (v > (it.clean || 0)) { c.clean = v; if (!it.from) c.from = v; } if (v > old) up = v;
    }
    var more = ok ? Math.max(1, t.count || 1) : 0;
    if (P) {
      if (JSON.stringify(((jget("aam-hw") || {}).items[i] || {}).pn || []) !== JSON.stringify(P)) c.pn = P; if (t.pass && P.some(function (x) { return x.id === t.part; })) {
        var pp = JSON.parse(JSON.stringify(it.pp || {})), e = pp[t.part] = pp[t.part] || {}; pp.d = day(); if (!e.ok) e.n = ok ? Math.min(need, (e.n || 0) + more) : row ? 0 : e.n || 0; if (e.n >= need) { if (!e.ok && K.length) c.kd = hwKd(it, t.part); e.ok = true; } if (t.score > (e.b || 0)) e.b = t.score; if (ok && t.bpm > (e.f || 0)) e.f = Math.round(t.bpm);
        c.pp = pp; n = e.n; taken = P.filter(function (x) { return (pp[x.id] || {}).ok; }).length >= (K.length ? hwShareOf(it) : P.length); }
    } else if (ok && !was) { n = c.n = Math.min(need, (it.n || 0) + more); taken = n >= need; } else if (ok) { n = need; taken = true; } else if (row && t.pass && it.n && !was) c.n = null;
    var left = hwLeft(i, it), fin = taken && !was && left <= 0; if (taken && !was && !fin) c.tk = day();
    if (fin) { c.done = true; c.how = "passed"; c.tk = null; ga("aam_hw_done", { how: "passed", score: t.score }); }
    if (taken && was && it.how === "band") { c.done = true; c.how = "passed"; }      // practiced without a microphone earlier today, and now heard
    if (Object.keys(c).length) hwPut(i, c).catch(function () {}); if (!ok) return row && t.pass ? "row" : "";
    it = hwGet().items[i] || it; var won = goal && !star && hwAtGoal(it); if (goal) ga("aam_hw_step", { bpm: c.clean || 0, goal: goal, reached: won ? 1 : 0 });
    if (!t.quiet || fin) hwWell(i, { kind: "take", score: t.score, bpm: t.bpm, n: Math.min(n, need), need: need, row: row, again: t.again, goal: goal, at: goal ? up || Math.round(t.bpm || 0) : 0, won: won, first: fin, was: was, tempo: t.tempo, part: P ? t.part : "", go: t.go, taken: taken, top: t.top });
    return was ? up ? "step" : "again" : fin ? "passed" : n < need ? "more" : taken ? "time" : "part";
  }
  function hwRound(tool, score) {                          // theory, ear training, sight-reading: a round was finished
    var i = hwLine(tool), h = hwGet(), it = h && h.items[i], lg = { d: day(), s: Math.max(0, Math.min(100, Math.round(score))), w: 1 }; if (it && it.done && !hwOne(it)) hwPut(i, { log1: lg }).catch(function () {}); if (!it || it.done) return;
    var fair = score >= 60 || hwOne(it), need = hwOne(it) ? 1 : hwReps(it), n = (it.n || 0) + (fair ? 1 : 0), c = { n: n || null }; if (!hwOne(it)) c.log1 = lg; if (score > (it.best || 0)) c.best = Math.round(score);      // guessing through a round (under 60%) is not one
    var wait = fair && n >= need && hwLeft(i, it) > 0; if (wait) c.tk = day(); else if (fair && n >= need) { c.done = true; c.how = "passed"; ga("aam_hw_done", { how: "round" }); } hwPut(i, c).catch(function () {});
    if (fair) { if (wait) hwWell(i, { kind: "round", score: Math.round(score), n: need, need: 1, taken: true }); else hwCheer(i, { kind: "round", score: Math.round(score), n: n, need: need }); }
  }
  // ---- speed records (2 Jan 2027, Alex: "list a recent achievement. like getting a scale to 60 eighth notes or playing a tune at a certain speed or being able to run a series of theory questions at a certain speed ... speed is what we are looking for").
  // One record for each thing that can be played or answered: the fastest clean time. Clean is the homework rule: from the start to the end, without stopping, 80% of the notes. Theory: ten right in a row in under a minute.
  // A new one has to be worth having: 5 beats faster than the old one (theory: a second, and a twelfth of the time). Kept on the device ("aam-speed") and in the account (data/speed).
  // e = { k: what it is, t: its name, g: scale | tune | theory | reading, u: "bpm" | "s", v: the number, n: notes to a beat (scales: 1, 2, 4), at: when } -> r[k] = the same with was, wn (the one before) and h (the way there)
  var SPEED = (function () {
    var KEY = "aam-speed", NOTE = { 1: "quarter notes", 2: "eighth notes", 4: "sixteenth notes" }, pulled = false, put = 0;
    var all = function () { var o = jget(KEY); return o && o.r ? o.r : {}; }, rate = function (e) { return e.u === "s" ? -e.v : e.v * (e.n || 2); };      // eighths at 80 and sixteenths at 40 are the same fingers
    function step(r, e) {                                  // -> the record when this beats what is there
      var o = r[e.k]; if (!(e.v > 0) || e.u === "s" ? e.v > 60 : rate(e) < 120) return null; if (o && (e.u === "s" ? e.v > o.v - Math.max(1, o.v / 12) : rate(e) < rate(o) + 10)) return null;
      var x = { k: e.k, t: String(e.t).slice(0, 80), g: e.g, u: e.u, v: e.v, at: e.at || Date.now(), h: ((o || {}).h || []).concat(e.v).slice(-6) }; if (e.n) x.n = e.n; if (o) { x.was = o.v; if (o.n) x.wn = o.n; } return r[e.k] = x;
    }
    function join(a, b) { Object.keys(b || {}).forEach(function (k) { if (!a[k] || rate(b[k]) > rate(a[k])) a[k] = b[k]; }); return a; }
    function trim(r) { var ks = Object.keys(r).sort(function (a, b) { return r[b].at - r[a].at; }); ks.slice(150).forEach(function (k) { delete r[k]; }); return r; }
    function send() { clearTimeout(put); put = setTimeout(function () { if (!API || !signedHere()) return; (pulled ? Promise.resolve() : pull()).then(function () { API.dataPut("speed", { r: all() }); }); }, 1500); }
    function pull() { return API.dataGet("speed").then(function (v) { if (v === undefined) return; pulled = true; if (v && v.r) jput(KEY, { r: trim(join(all(), v.r)) }); }); }
    function add(e) { var r = all(), t1 = Date.now(); Object.keys(r).forEach(function (k) { t1 = Math.max(t1, r[k].at + 1); }); e.at = t1; var x = step(r, e); if (!x) return null; jput(KEY, { r: trim(r) }); send(); ga("aam_speed_record", { kind: e.g, unit: e.u, value: e.v }); tell(x); fire("aam-speed"); return x; }
    // what it is called. A page of scales is one exercise in every key, printed in two orders: both are the same scale
    function fam(slug) { return /-(chr|4ths|keys|chromatic)$/.test(slug || "") && !/lick/.test(slug); }
    function key(slug, k) { return fam(slug) ? slug.replace(/-(chr|4ths|keys)$/, "") + (/-chromatic$/.test(slug) ? "" : "--" + String(k || "").toLowerCase().replace("\u266d", "b").replace(/[\u266f#]/, "s").replace(/m$/, "")) : slug; }
    function name(slug, title, k) {
      var K = String(k || "").replace(/m$/, "").replace(/^([A-Ga-g])b$/, "$1\u266d").replace(/^([A-Ga-g])[s#]$/, "$1\u266f").replace(/^./, function (c) { return c.toUpperCase(); }), is = function (x) { return x.test(slug); };
      if (is(/-chromatic$/)) return "Chromatic scale"; if (fam(slug) && K) return K + (is(/arpeggio/) ? " arpeggios" : is(/thirds-minor/) ? " minor in thirds" : is(/thirds/) ? " major in thirds" : is(/fours/) ? " four-note pattern" : is(/minor/) ? " harmonic minor scale" : " major scale");
      return String(title || "A tune").replace(/^\d+ \u00b7 /, "").replace(/,? (?:at|goal|to) \d{2,3}(?: bpm)?$/i, "");
    }
    function how(x) { return x.u === "s" ? "10 right in a row" : x.g === "scale" && NOTE[x.n] ? NOTE[x.n] : x.g === "reading" ? "a new line, first try" : "start to end"; }
    function plate(x) { return '<i class="aam-spd"><b' + (String(x.v).length > 2 ? ' class="l"' : "") + ">" + x.v + "</b><u>" + (x.u === "s" ? "sec" : "bpm") + "</u></i>"; }
    // the trophy (Alex: "can we put a trophy or something that makes it look like something to celebrate?"): the speed on the cup, what it counts on the foot. Without a record: an empty one
    function cup(x, plain) {                               // plain: too small for words on it
      var n = x ? String(x.v) : "", g = x ? ["#fff3c4", "#f6c956", "#d6932a", "#a9681a", "#3a2705"] : ["#fff", "#fff", "#fff", "#fff", "#fff"], id = "aam-cg" + (cup.n = (cup.n || 0) + 1);
      return '<svg class="aam-cup' + (x ? "" : " none") + '" viewBox="0 0 112 112" aria-hidden="true">' + (x ? '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stop-color="#ffe493"/><stop offset=".3" stop-color="#fff6d3"/><stop offset=".52" stop-color="#f4c14b"/><stop offset="1" stop-color="#c77f1f"/></linearGradient></defs>' : "") +
        '<g fill="none" stroke="' + g[2] + '" stroke-width="6.5" stroke-linecap="round"><path d="M25 17H11c-1 20 7 33 22 36"/><path d="M87 17h14c1 20-7 33-22 36"/></g><path d="M50 68h12l3 15H47z" fill="' + g[3] + '"/><path d="M33 82h46a4 4 0 0 1 4 4v3H29v-3a4 4 0 0 1 4-4z" fill="' + g[2] + '"/><path d="M26 89h60a4 4 0 0 1 4 4v13a3 3 0 0 1-3 3H25a3 3 0 0 1-3-3V93a4 4 0 0 1 4-4z" fill="' + (x ? "#23282f" : g[3]) + '"/>' +
        '<path d="M22 7h68v25c0 24-14 40-34 40S22 56 22 32z" fill="' + (x ? "url(#" + id + ")" : g[1]) + '"/><path d="M19 3h74a3.500 3.500 0 0 1 0 7H19a3.500 3.500 0 0 1 0-7z" fill="' + g[1] + '"/>' + (x && plain ? '<path d="M56 20l4.700 9.600 10.600 1.500-7.700 7.400 1.900 10.500L56 44l-9.500 5 1.900-10.500-7.700-7.400 10.600-1.500z" fill="#fff8dc"/>' : x ? '<path d="M31 17c0 18 3 31 10 40" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".75"/><text x="57" y="48" text-anchor="middle" font-family="Poppins,Inter,sans-serif" font-weight="700" font-size="' + (n.length > 2 ? 27 : 34) + '" letter-spacing="-1" fill="' + g[4] + '">' + n + '</text><text x="56" y="104" text-anchor="middle" font-family="Poppins,Inter,sans-serif" font-weight="600" font-size="14" fill="#ffe9ad">' + (x.u === "s" ? "sec" : "bpm") + "</text>" : "") + "</svg>";
    }
    function from(x) { return x.was ? (x.wn && x.wn !== x.n ? "was " + x.was + " in " + NOTE[x.wn].replace(" notes", "s") : "was " + x.was) : ""; }
    function css() { if (document.getElementById("aam-spd-css")) return; var s = el("style"); s.id = "aam-spd-css"; s.textContent = ".aam-spd{flex:none;box-sizing:border-box;width:46px;height:46px;border-radius:12px;display:grid;place-content:center;justify-items:center;gap:1px;background:linear-gradient(145deg,#ffe9ad,#ecb94a 46%,#cf9029);color:#2b1f06;font-style:normal;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.42)}.aam-spd b{font:700 20px/1 Poppins,Inter,sans-serif!important;color:inherit!important;letter-spacing:-.02em}.aam-spd b.l{font-size:16.5px!important}.aam-spd u{font:600 10.5px/1 Inter,sans-serif;text-decoration:none}.aam-spt{position:fixed;z-index:2147483500;left:50%;top:max(14px,env(safe-area-inset-top));translate:-50% 0;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);display:flex;align-items:center;gap:13px;padding:10px 20px 10px 11px;border-radius:20px;background:#15181d;color:#fff;box-shadow:0 14px 34px -10px rgba(10,20,30,.6)}.aam-spt .aam-cup{flex:none;width:58px;height:58px}.aam-spt span{min-width:0}.aam-spt span b{display:block;font:700 16px/1.25 Poppins,Inter,sans-serif;color:#fff}.aam-spt small{display:block;font:400 14.5px/1.35 Inter,sans-serif;color:#dbe4ea}@media (prefers-reduced-motion:no-preference){.aam-spt{animation:aam-spt .45s cubic-bezier(.2,1.3,.4,1)}@keyframes aam-spt{from{opacity:0;transform:translateY(-22px)}}}"; document.head.appendChild(s); }
    function tell(x) {                                     // at the moment itself, in any app. It waits for the page to be quiet: no window open, no question, no playing
      var t0 = Date.now(), go = function () { if (document.querySelector("dialog[open]") || window.AAM_MID && window.AAM_MID() && Date.now() - t0 < 40000) { if (Date.now() - t0 < 90000) setTimeout(go, 500); return; }
        css(); var d = el("div", "aam-spt"); d.setAttribute("role", "status"); d.innerHTML = cup(x) + "<span><b></b><small></small></span>"; d.querySelector("span b").textContent = "New speed record"; d.querySelector("small").textContent = x.t + ", " + how(x) + (from(x) ? ", " + from(x) : ""); [].forEach.call(document.querySelectorAll(".aam-spt"), function (o) { o.remove(); }); document.body.appendChild(d); setTimeout(function () { d.remove(); }, 6500); };
      setTimeout(go, 700);
    }
    window.addEventListener("aam-take", function (e) {     // the player marked a take
      var d = e.detail || {}; if (!d.slug || !d.whole || !d.start || d.flow === false || d.stops > 0 || d.off || !(d.score >= 80) || !(d.raw > 0) || /long-tones/.test(d.slug) || d.n < 8) return;
      var f = fam(d.slug), at = d.npb ? d.npb : 0; add({ k: key(d.slug, d.key) + (d.part ? "/" + d.view : ""), t: name(d.slug, d.title, d.key) + (d.part ? ", " + d.part : ""), g: f ? "scale" : "tune", u: "bpm", v: Math.round(d.raw), n: at });
    });
    // every Test of a planner already has its day and its speed: the records of before, in order. plans: newest first
    function old(plans) {
      var L = [], r = {}; (plans || []).forEach(function (p) { (p.items || []).forEach(function (it) { var g = it.go || {}; if (g.to !== "tune" || !g.slug || /long-tones/.test(g.slug)) return; var f = fam(g.slug), n = f && !/arpeggio/.test(g.slug) ? /sixteenth|\b16ths?\b/i.test(it.t) ? 4 : /quarter[- ]?notes?\b|\bquarters\b/i.test(it.t) ? 1 : 2 : 0;
        var one = function (v, k, d) { k = k || g.key || ""; if (f && !k && !/-chromatic$/.test(g.slug)) return; L.push({ k: key(g.slug, k), t: name(g.slug, it.t, k), g: f ? "scale" : "tune", u: "bpm", v: v, n: n, at: new Date((d || p.date).slice(0, 10) + "T12:00:00").getTime() }); };
        var T = (it.log || []).filter(function (x) { return x.w && x.b && x.s >= 80; }); T.forEach(function (x) { one(x.b, x.k, x.d); }); if (!T.length && it.clean) one(it.clean, "", it.pd); }); });
      L.sort(function (a, b) { return a.at - b.at; }).forEach(function (e) { step(r, e); }); return r;
    }
    return { cup: function (x, plain) { css(); return cup(x, plain); }, add: add, all: all, step: step, join: join, old: old, plate: function (x) { css(); return plate(x); }, how: how, from: from, pull: function () { return pull().then(all, all); } };
  })();
  // The first Practice on a line with a goal tempo asks where to start. do: { tempo(bpm), learn() or null }
  function hwBegin(i, run) {
    var h = hwGet(), it = h && h.items[i], g = hwGoal(it); if (!g) return false; if (it.from || hwClean(it) || it.done || busy["player:band"] || document.querySelector(".aam-hwc, .aam-hwd")) return false; hwCss();
    var d = el("dialog", "aam-hwc pick start"), first = hwSteps(it)[0]; if (first >= g) return false;
    var go = function (v, how) { hwPut(i, { from: v }).catch(function () {}); run.tempo(v); ga("aam_hw_start", { how: how, bpm: v, goal: g }); d.close(); };
    var btn = function (cls, k, label, small, fn) { var b = el("button", cls); b.setAttribute("data-c", k); b.appendChild(el("span", "", label)); if (small) b.appendChild(el("small", "", small)); b.onclick = fn; return b; };
    var head = function (t, p) { d.innerHTML = ""; var e = el("h2", "", t); e.id = "aam-hwc-t"; d.setAttribute("aria-labelledby", "aam-hwc-t"); d.appendChild(e); d.appendChild(el("p", "how mid", p)); };
    var main = function () {
      head("Goal: " + g + ". Where can you play it clean?", "Start slow. The speed comes later."); var two = el("div", "two three"); d.appendChild(two);
      two.appendChild(btn("go", "slow", "Start at " + first, "", function () { go(first, "slow"); })); two.appendChild(btn("go alt", "own", "Pick my own speed", "", own));
      if (run.learn) two.appendChild(btn("go alt", "learn", "Learn the notes first", "", function () { go(first, "learn"); run.learn(); }));
    };
    var own = function () {
      head("Pick your speed", "Pick one where every note comes out clean."); var out = el("output", "num"), r = el("input"), row = el("div", "row"), ok = btn("go", "ok", "", "", function () { go(+r.value, "own"); });
      r.type = "range"; r.min = 40; r.max = g; r.step = 1; r.value = first; r.setAttribute("aria-label", "Beats per minute"); var show = function () { out.textContent = r.value; ok.firstChild.textContent = "Start at " + r.value; }; r.oninput = show; show();
      d.appendChild(out); d.appendChild(r); d.appendChild(ok); row.appendChild(btn("stay", "back", "Go back", "", main)); d.appendChild(row);
    };
    main(); d.addEventListener("cancel", function (e) { e.preventDefault(); }); d.addEventListener("close", function () { d.remove(); });
    document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true }); return true;
  }
  function hwLadder(it, at, tap) {                         // the steps as a row: earned, the one being played, the goal with its star
    var w = el("div", "aam-hwl"), g = hwGoal(it); w.setAttribute("role", "group"); w.setAttribute("aria-label", "Speed steps to " + g);
    hwSteps(it).forEach(function (v) {
      var got = v === g ? hwAtGoal(it) : hwGot(it, v), b = el(tap ? "button" : "span", "st" + (got ? " got" : "") + (v === g ? " goal" : "") + (v === at ? " at" : "")); b.appendChild(el("i", "", v === g ? "★" : got ? "✓" : "")); b.appendChild(document.createTextNode(v));
      if (tap) { b.setAttribute("aria-label", v + " bpm" + (v === g ? ", the goal" : "") + (got ? ", earned" : "")); b.setAttribute("aria-pressed", String(v === at)); b.onclick = function () { tap(v); }; } w.appendChild(b); }); return w;
  }
  // Check me (24 Dec 2026, Alex: "this info window is too big ... a popup that needs an answer in order to disappear because people shouldn't be able to
  // accidentally press away and get stuck"): over the page, closed only by one of its buttons. run: what "rec" and "band" do
  function hwPick(i, run) {
    var h = hwGet(), it = i < 0 ? {} : h && h.items[i]; if (!it) return; hwCss(); [].forEach.call(document.querySelectorAll(".aam-hwd, .aam-hwc"), function (x) { x.remove(); });      // -1: not homework, only the two ways to be checked
    var d = el("dialog", "aam-hwc pick"), need = hwNeed(it) / 60, min = need + (need === 1 ? " minute" : " minutes"), reps = hwReps(it);
    var btn = function (cls, k, label, small, fn) { var b = el("button", cls); b.setAttribute("data-c", k); b.appendChild(el("span", "", label)); if (small) b.appendChild(el("small", "", small)); b.onclick = fn; return b; };
    var fact = function (ul, bold, text) { var li = el("li"); li.appendChild(el("b", "", bold)); li.appendChild(document.createTextNode(text)); ul.appendChild(li); };
    var title = function (t) { d.innerHTML = ""; var e = el("h2", "", t); e.id = "aam-hwc-t"; d.setAttribute("aria-labelledby", "aam-hwc-t"); d.appendChild(e); };
    var start = function (k) { return function () { d.close(); ga("aam_hw_check", { how: k }); run[k](); }; };
    var main = function () {
      title("How do you want to play it?"); var two = el("div", "two"), ul = el("ul"), row = el("div", "row");
      two.appendChild(btn("go", "rec", "Record myself", "Your own speed", start("rec"))); two.appendChild(btn("go alt", "band", "With the band", "Two bars of count-in", start("band"))); d.appendChild(two);
      if (i < 0) { fact(ul, "You get: ", "every note marked, and a score."); fact(ul, "Private: ", "the recording stays on this device."); d.appendChild(ul); row.appendChild(btn("stay", "x", "Not now", "", function () { d.close(); })); d.appendChild(row); return; }
      if (hwGoal(it) && !hwAtGoal(it)) fact(ul, "Gold star: ", "clean at " + hwGoal(it) + ". Any speed counts for this week.");
      fact(ul, "To pass: ", hwPass(it) + "% of the notes right, in time" + (hwRow(it) ? ", " + reps + " times in a row" : reps > 1 ? ", " + reps + " times" + (it.n ? " (" + it.n + " done)" : "") + ". One recording can hold them all" : "") + ". Go for 100%.");
      if (hwNeed(it) && !(reps > 1 && !(it.go || {}).min)) fact(ul, "Done for today: ", ((it.pn || []).length > 1 ? hwKeys(it).length ? "every key played, and " : "every part passed, and " : "a pass, and ") + min + " of playing."); d.appendChild(ul);
      row.appendChild(btn("stay", "mic", "Microphone not working?", "", mic)); row.appendChild(btn("stay", "x", "Not now", "", function () { d.close(); })); d.appendChild(row);
    };
    var mic = function () {
      var row = el("div", "row"), so = Math.min(need, Math.floor(hwDay(i) / 60)), may = !it.done && !run.practice && hwMay(it, hwTotal(i)); title("Practice without a microphone");
      d.appendChild(el("p", "how", "Press Play and play along. When you have practiced for " + min + ", this homework is checked off for today." + (so ? " You have " + so + " already." : "")));
      var note = el("ul"); fact(note, "Your teacher sees: ", "practiced with the band, not heard by the app."); d.appendChild(note);
      if (run.practice) d.appendChild(btn("go", "nomic", "Start practicing", "", function () { d.close(); hwNoMic(true); ga("aam_hw_check", { how: "nomic" }); run.practice(); }));
      if (may) d.appendChild(btn("go", "self", "Mark it done", "", function () { d.close(); ga("aam_hw_check", { how: "self" }); hwTick(i, true).catch(function () {}); }));
      row.appendChild(btn("stay", "back", run.mic ? "Close" : "Go back", "", run.mic ? function () { d.close(); } : main)); d.appendChild(row);
    };
    (run.mic ? mic : main)(); d.addEventListener("cancel", function (e) { e.preventDefault(); }); d.addEventListener("close", function () { d.remove(); });
    document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true });
  }
  // After every good take (27 Dec 2026, Alex, watching a student: "its asking the student to move on to the next homework instead of asking if they want to speed it up ... we should make kids strive for 100%"). The first
  // button always asks for a little more: again until the times are there, then 100%, then ten faster (or the next step to the teacher's goal). The next part, or the next homework, is under it.
  // o.kind: take | round | time (the minutes just filled up)
  function hwWell(i, o) {
    hwCheer.t && clearTimeout(hwCheer.t);
    if ((o.kind === "round" && window.AAM_MID ? false : busyTool()) || (window.AAM_CHECK && window.AAM_CHECK.busy && window.AAM_CHECK.busy()) || (o.kind === "time" || o.kind === "round") && window.AAM_MID && window.AAM_MID(o.kind)) { hwCheer.t = setTimeout(function () { hwWell(i, o); }, 250); return; }      // the minutes can fill up in the middle of a question (1 Jan 2027, Alex: "i got this popup randomly ... why did it popup?"): it comes when the round is over
    hwCheer.t = null; var h = hwGet(), it = h && h.items[i]; if (!it) return; hwCss(); [].forEach.call(document.querySelectorAll(".aam-hwd, .aam-hwc"), function (x) { x.remove(); });
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3 6 20.6l1.3-6.7-5-4.7 6.8-.8z"/></svg>';
    var open = h.items.filter(function (x) { return !x.done; }).length, fin = o.kind === "time" || o.first, all = fin && !open, row = o.need > 1 && o.n < o.need, pn = it.pn || [], K1 = hwKeys(it).length > 0, pp = it.pp || {}, partsLeft = K1 && hwPartsOk(it) >= hwShareOf(it) ? [] : pn.length > 1 ? pn.filter(function (x) { return !(pp[x.id] || {}).ok; }) : [], wkK = K1 && pn.length > 4 ? hwWkKeys(it, h.date).map(function (x) { return x.id; }) : null, left = it.done ? 0 : hwLeft(i, it), mine = pn.filter(function (x) { return x.id === o.part; })[0];
    var fast = o.kind !== "take" || row ? 0 : o.goal ? (hwAtGoal(it) ? 0 : hwUp(it)) : hwFaster(o.bpm, o.top), clean = o.score >= 95;
    var title = all ? "All done for today!" : o.kind === "time" ? "Done for today!" : row ? "Clean! " + o.n + " of " + o.need + (o.row ? " in a row" : "") : o.need > 1 && o.row && !o.was ? o.need + " in a row!" : o.won ? "Goal speed reached!" : fin ? "Done for today!" : o.kind === "round" ? "Good round!" : o.score >= 100 ? "Perfect!" : clean ? "Clean!" : "You passed!"; if (o.goal && !o.won && !all && !row && o.at) title = (clean ? "Clean" : "Passed") + " at " + o.at + "!";
    var d = el("dialog", "aam-hwc well" + (fin ? "" : " part") + (all ? " all" : "")), top = el("div", "big" + (fin ? "" : " small")); if (o.need > 1 && o.kind === "take") for (var k = 0; k < o.need; k++) { var c = el("i", k < o.n ? "on" + (k === o.n - 1 ? " new" : "") : ""); c.innerHTML = k < o.n ? STAR : String(k + 1); top.appendChild(c); } else top.appendChild(hwBig(h, i));
    var tt = el("h2", "", title); tt.id = "aam-hwc-t"; d.setAttribute("aria-labelledby", "aam-hwc-t"); d.appendChild(top); d.appendChild(tt);
    d.appendChild(el("p", "what", mine ? mine.name : it.t)); var res = [o.score ? (o.kind === "round" ? o.score + "% right" : "Score " + o.score + "%") : "", o.bpm ? Math.round(o.bpm) + " bpm" : ""].filter(Boolean).join("  ·  "); if (res) d.appendChild(el("p", "res", res));
    if (o.goal) d.appendChild(hwLadder(it, o.at));
    if (pn.length > 1) { var ps = el("ul", "ps"); pn.forEach(function (x) { var y = wkK ? wkK.indexOf(x.id) >= 0 : (pp[x.id] || {}).ok, l = el("li", y ? "on" : ""); l.appendChild(el("i", "", y ? "\u2713" : "")); l.appendChild(document.createTextNode(x.name)); ps.appendChild(l); }); d.appendChild(ps); }
    if (!it.done && hwNeed(it) && !(hwReps(it) > 1 && !(it.go || {}).min)) { var need = hwNeed(it), got = Math.min(need, hwDay(i)), tm = el("div", "tm"), bar = el("div", "tb"), f = el("i"); f.style.width = Math.round(100 * got / need) + "%"; bar.appendChild(f); tm.appendChild(bar); tm.appendChild(el("span", "", left > 0 ? Math.floor(got / 60) + " of " + need / 60 + " minutes. " + (partsLeft.length ? (wkK ? "Four keys" : K1 ? "Every key" : "Every part") + " and the minutes, then it's done for today." : Math.ceil(left / 60) + (left > 60 ? " more minutes" : " more minute") + " and it's done for today.") : need / 60 + " minutes done. " + (wkK ? hwShareOf(it) - hwPartsOk(it) : partsLeft.length) + (K1 ? (wkK ? hwShareOf(it) - hwPartsOk(it) : partsLeft.length) === 1 ? " key to go." : " keys to go." : partsLeft.length === 1 ? " part to go." : " parts to go."))); d.appendChild(tm); }
    if (fin && hwDaily(it)) { d.appendChild(hwDots(it, h.date)); var nw = d.querySelector(".aam-days .now"); if (nw) nw.classList.add("new"); d.appendChild(el("p", "count", "Day " + hwInWeek(it, h.date) + " this week. " + (all ? "Every line finished today. See you tomorrow!" : (h.items.length - open) + " of " + h.items.length + " finished today"))); if (wkK) d.appendChild(el("p", "res", hwWk(it, h.date).s.replace(/^./, function (c) { return c.toUpperCase(); }))); }
    var btns = [], add = function (k, label, small, fn) { btns.push([k, label, small, fn]); };
    if (row) add("again", "Play it again (" + (o.need - o.n) + " to go)", "", function () { if (o.again) o.again(); });
    else if (o.kind === "take" && !clean && o.again) add("again", "Go for 100%", "Same speed, every note", o.again);
    else if (fast && o.tempo) add("up", "Try " + fast + " bpm", clean ? "You have it clean. A little faster?" : "", function () { ga("aam_hw_climb", { bpm: fast }); o.tempo(fast); });
    else if (o.kind === "round" && left > 0) add("more", "Another round", "", function () {});
    else if (o.kind === "take" && !it.done && left > 0 && o.again && !partsLeft.length) add("again", "Play it again", "", o.again);
    var nx = hwNext(i); if (!row && partsLeft.length && o.go) { var nxt = wkK ? hwNextKey(it, h.date) || partsLeft[0] : partsLeft[0]; add("part", nxt.name, K1 ? "Next key" : "Next part", function () { o.go(nxt.id); }); }
    else if (it.done) { if (nx >= 0) add("next", h.items[nx].t, "Next homework", function () { hwGo(i); }); else add("list", "See my homework", "", function () { hwSheet(i); }); }
    btns.slice(0, 2).forEach(function (x, k) { var b = el("button", "go" + (k ? " alt" : "")); b.setAttribute("data-c", x[0]); if (x[2] && /^Next/.test(x[2])) b.appendChild(el("small", "", x[2])); b.appendChild(el("span", "", x[1])); if (x[2] && !/^Next/.test(x[2])) b.appendChild(el("small", "", x[2])); b.onclick = function () { d.close(); x[3](); }; d.appendChild(b); });
    var stay = el("button", "stay", o.kind === "take" ? "Look at my notes" : "Close"); stay.onclick = function () { d.close(); if (o.goal && o.tempo && o.at) o.tempo(o.at); }; d.appendChild(stay);
    var calm = false; try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (!calm && (fin || o.won || o.score >= 100)) { var cf = el("div", "conf"), C = ["#e2b552", "#0c77ba", "#12805c", "#1da1f2", "#f0d48a"]; for (var q = 0; q < (all ? 70 : 38); q++) { var b = el("b"); b.style.cssText = "left:" + Math.random() * 100 + "%;background:" + C[q % 5] + ";--x:" + (Math.random() * 120 - 60) + "px;--r:" + Math.round(Math.random() * 900 - 450) + "deg;animation-delay:" + (Math.random() * 0.45).toFixed(2) + "s;animation-duration:" + (1.5 + Math.random() * 1.1).toFixed(2) + "s"; cf.appendChild(b); } d.appendChild(cf); setTimeout(function () { cf.remove(); }, 3400); }
    d.addEventListener("close", function () { d.remove(); }); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true }); ga("aam_hw_cheer", { kind: o.kind, all: all ? 1 : 0, part: fin ? 0 : 1 });
  }
  // Well done (23 Dec 2026, Alex: "we should show the student that they passed ... reward them with something or give them an animation ... than allow them to
  // click the next one"). It waits until they have stopped playing. A star for every line of the homework; Next says what comes next.
  function hwCheer(i, o) {
    hwCheer.t && clearTimeout(hwCheer.t);
    if ((o && o.kind === "round" && window.AAM_MID ? false : busyTool()) || (window.AAM_CHECK && window.AAM_CHECK.busy && window.AAM_CHECK.busy()) || o && o.kind === "round" && window.AAM_MID && window.AAM_MID("round")) { hwCheer.t = setTimeout(function () { hwCheer(i, o); }, 250); return; }
    hwCheer.t = null; var h = hwGet(), it = h && h.items[i]; if (!it) return; hwCss();
    [].forEach.call(document.querySelectorAll(".aam-hwd, .aam-hwc"), function (x) { x.remove(); });
    var part = o.need > 1 && o.n < o.need, left = h.items.filter(function (x) { return !x.done; }).length, all = !part && !left, nx = part ? -1 : hwNext(i), d = el("dialog", "aam-hwc" + (part ? " part" : "") + (all ? " all" : ""));
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3 6 20.6l1.3-6.7-5-4.7 6.8-.8z"/></svg>';
    var title = part ? "That's " + o.n + " of " + o.need + "!" : all ? hwDaily(it) ? "All done for today!" : "All your homework is done!" : o.kind === "practiced" || o.kind === "band" ? "Done for today!" : o.kind === "round" ? "Round finished!" : "You passed!";
    var top = el("div", "big"); if (!part) top.appendChild(hwBig(h, i)); if (part) for (var k = 0; k < o.need; k++) { var c = el("i", k < o.n ? "on" + (k === o.n - 1 ? " new" : "") : ""); c.innerHTML = k < o.n ? STAR : String(k + 1); top.appendChild(c); }
    var climb = o.goal && !part, nextUp = climb && !o.won && !hwAtGoal(it) ? hwUp(it) : 0; if (climb) title = o.won ? "Goal speed reached!" : "Clean at " + o.at + "!";
    var res = [o.score ? (o.kind === "round" ? o.score + "% right" : "Score " + o.score + "%") : "", o.kind === "practiced" ? Math.floor(hwDay(i + "h") / 60) + " minutes of playing" : o.kind === "band" ? Math.floor(hwDay(i) / 60) + (it.go && it.go.app === "sight" ? " minutes with the click" : " minutes with the band") : "", o.bpm ? o.bpm + " bpm" : ""].filter(Boolean).join("  ·  ");
    d.appendChild(top); var tt = el("h2", "", title); tt.id = "aam-hwc-t"; d.setAttribute("aria-labelledby", "aam-hwc-t"); d.appendChild(tt); d.appendChild(el("p", "what", it.t)); if (res) d.appendChild(el("p", "res", res));
    if (!part) { var row = el("div", "stars"); h.items.forEach(function (x, k) { var s = el("i", x.done ? "on" + (k === i ? " new" : "") : ""); s.innerHTML = STAR; row.appendChild(s); }); d.appendChild(row); d.appendChild(el("p", "count", all ? "Every line finished. Great week!" : (h.items.length - left) + " of " + h.items.length + " finished")); }
    var daily = !part && hwDaily(it), dn = daily ? hwInWeek(it, h.date) : 0, fin = (h.items.length - left) + " of " + h.items.length + " finished today", dw = all ? "Every line finished today. See you tomorrow!" : fin;
    if (daily) { d.querySelector(".stars").replaceWith(hwDots(it, h.date)); d.querySelector(".aam-days .now").classList.add("new"); d.querySelector(".count").textContent = "Day " + dn + " this week. " + dw; }      // the same reward every day, and the days add up
    if (climb) {                                           // the steps take the place of the homework stars; Try the next speed is the first button
      d.insertBefore(hwLadder(it, o.at), d.querySelector(".aam-days, .stars")); if (!daily || !o.first) (d.querySelector(".aam-days, .stars") || el("i")).remove(); d.querySelector(".count").textContent = o.won ? (it.from && it.from < o.goal ? "You started at " + it.from + ". " : "") + (o.goal === 120 ? "Next, go back to 60 with twice as many notes per beat." : all ? dw : "That's the gold star.") : o.first ? all ? "All done for today. Now go for the star." : "Day " + dn + " this week. Done for today, now go for the star." : it.from && it.from < o.at ? "You started at " + it.from + "." : "One step closer.";
      if (!o.won) top.classList.add("small"); }
    var go = el("button", "go"), stay = el("button", "stay", part ? "Look at my notes" : all ? "Close" : "Stay on this one");
    if (part) { go.textContent = o.kind === "round" ? "Do another round" : "Play it again (" + (o.need - o.n) + " to go)"; go.onclick = function () { d.close(); if (o.again) o.again(); }; if (o.kind === "round") stay.hidden = true; }
    else if (nx >= 0) { go.appendChild(el("small", "", "Next homework")); go.appendChild(el("span", "", h.items[nx].t)); go.onclick = function () { d.close(); hwGo(i); }; }
    else { go.textContent = "See my homework"; go.onclick = function () { d.close(); hwSheet(i); }; }
    stay.onclick = function () { d.close(); };
    if (nextUp && o.tempo) {                               // Try 90 first; the next homework under it
      go.className = "go alt"; go.setAttribute("data-c", "next"); var tr = el("button", "go", "Try " + nextUp); tr.setAttribute("data-c", "up"); tr.onclick = function () { d.close(); ga("aam_hw_climb", { bpm: nextUp }); o.tempo(nextUp); }; d.appendChild(tr); stay.textContent = "Stay at " + o.at; stay.onclick = function () { d.close(); o.tempo(o.at); }; if (nx < 0) go.hidden = true; }
    d.appendChild(go); d.appendChild(stay);
    var calm = false; try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    if (!calm && !part && !(climb && !o.won && !o.first)) { var cf = el("div", "conf"), C = ["#e2b552", "#0c77ba", "#12805c", "#1da1f2", "#f0d48a"]; for (var q = 0; q < (all ? 70 : 38); q++) { var b = el("b"); b.style.cssText = "left:" + Math.random() * 100 + "%;background:" + C[q % 5] + ";--x:" + (Math.random() * 120 - 60) + "px;--r:" + Math.round(Math.random() * 900 - 450) + "deg;animation-delay:" + (Math.random() * 0.45).toFixed(2) + "s;animation-duration:" + (1.5 + Math.random() * 1.1).toFixed(2) + "s"; cf.appendChild(b); } d.appendChild(cf); setTimeout(function () { cf.remove(); }, 3400); }
    d.addEventListener("close", function () { d.remove(); }); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true }); ga("aam_hw_cheer", { kind: o.kind, all: all ? 1 : 0, part: part ? 1 : 0 });
  }
  // The music behind a line, for its cover (2 Jan 2027) -> { slug, tune() } or null. A tune Alex named; else the scan or tune the student used for this line; else a scan of theirs whose title stands in the line, word for word.
  function hwMusic(p, i, it) {
    var g = it.go || {}; if (g.to === "tune" && g.slug) return Promise.resolve({ slug: g.slug }); if (g.to && g.to !== "scan") return Promise.resolve(null);
    var m = jget("aam-hw-map") || {}, was = Object.keys(m).filter(function (s) { return m[s] === p.id + "_" + i; }).pop(); if (was && was.charAt(0) !== "~") return Promise.resolve({ slug: was });
    return mineGet(MKEY).then(function (v) { if (!v) return null; var W = function (x) { return " " + String(x || "").toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, " ").trim() + " "; }, L = W(it.t), s = was && v.tunes[was] ? was : was ? "" : v.order.filter(function (k) { var x = W((v.tunes[k] || {}).title); return x.length > 7 && L.indexOf(x) >= 0; })[0]; return s ? { slug: s, title: v.tunes[s].title, tune: function () { return Promise.resolve(v.tunes[s]); } } : null; });
  }
  // What a line's Practice button opens -> [[label, address], ...]. One: it goes there. Two: it asks first. None: nothing to open. Used by My account, the list below and Next.
  function hwLinks(p, i, it) {
    var beta = /[?&]beta(=|&|$)/.test(location.search), A = "https://alexattardmusic.com", id = encodeURIComponent(p.id + "_" + i), t = beta ? "&player=test&beta" + (WK ? "&week=" + WK.n : "") : "", g = it.go || {}, kx = hwKeys(it).length > 4 ? hwNextKey(it, p.date) : null;
    if (g.to === "none") return [];
    if (g.to === "tune") return [["Practice", A + "/play/?t=" + encodeURIComponent(g.slug) + "&hw=" + id + (g.key ? "&key=" + encodeURIComponent(g.key) : kx ? "&key=" + encodeURIComponent(kx.name.replace("♭", "b").replace("♯", "#")) : "") + (g.bpm ? "&bpm=" + (+g.bpm) : "") + (g.bars ? "&bars=" + encodeURIComponent(g.bars) : "") + t]];
    if (g.to === "app") return [["Practice", A + (g.app === "ear" ? beta ? "/theory/?beta&ear" : "/ear-training/" : "/" + g.app + "/" + (beta ? "?beta" : "")) + (hwOne(it) && g.app !== "sight" ? (beta ? "&" : "?") + "today" : "")]];
    var m = jget("aam-hw-map") || {}, was = Object.keys(m).filter(function (s) { return m[s] === p.id + "_" + i; }).pop();
    if (was) return [["Practice", A + "/play/?t=" + encodeURIComponent(was) + "&hw=" + id + t]];                    // the scan or tune she used for this line last time
    var scan = ["Scan the page", A + "/play/?first=1&hw=" + id + t];
    var mine = 0; try { mine = +localStorage.getItem("aam-own-n") || 0; } catch (e) {}      // pages this device already has: no need to scan again
    return g.to === "scan" ? mine ? [["Pick a page I already added", A + "/play/?hw=" + id + "&own=1" + t], scan] : [scan] : [scan, ["Find it in my play-alongs", A + "/play/?hw=" + id + t]];
  }
  function hwNext(i) {                                     // the next line that is not done and has something to open, going round to the top; -1: none left
    var h = hwGet(); if (!h) return -1;
    for (var n = 1; n < h.items.length; n++) { var k = (i + n) % h.items.length; if (!h.items[k].done && hwLinks(h, k, h.items[k]).length) return k; }
    return -1;
  }
  // The homework list, over whatever app the student is in (23 Dec 2026, Alex: "easy to toggle back to the planner ... to finish more homework")
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; if (tag === "button") e.type = "button"; return e; };
  var mins = function (s) { return s < 60 ? "" : Math.floor(s / 60) + " min practiced"; };
  function hwCss() {
    if (document.getElementById("aam-hw-css")) return; var st = el("style"); st.id = "aam-hw-css"; document.head.appendChild(st);
    var F = "Inter,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif", B = "all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;";
    st.textContent = ".aam-hwd{position:fixed;inset:auto 0 0 0;margin:0 auto;width:100%;max-width:560px;max-height:86vh;max-height:86dvh;padding:0;border:0;border-radius:20px 20px 0 0;background:#fff;color:#15181d;font:500 15.5px/1.35 " + F + ";box-shadow:0 -10px 40px rgba(20,24,29,.3);overflow:hidden}.aam-hwd[open]{display:flex;flex-direction:column}.aam-hwd::backdrop{background:rgba(20,24,29,.45)}" +
      "@media(min-width:700px){.aam-hwd{inset:0;margin:auto;height:fit-content;border-radius:20px}}" +
      "@media(max-width:430px){.aam-hwd .hd.hd{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px}.aam-hwd .hd.hd span{grid-area:2/1}.aam-hwd .hd.hd .x{grid-area:1/2/3/3}}.aam-hwc.aam-hwc[open]{grid-template-columns:minmax(0,1fr)}@media(max-width:359px){.aam-hwc .aam-days.aam-days.aam-days{gap:5px}.aam-hwc .aam-days.aam-days b{width:29px;height:29px;font-size:14px}}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .rg.rg{overflow:visible}" +
      ".aam-hwd *{box-sizing:border-box}.aam-hwd .hd{display:flex;align-items:center;gap:10px;padding:14px 8px 10px 18px;border-bottom:1px solid #d6e6f2}.aam-hwd .hd b{font:700 19px/1.2 Poppins," + F + "}.aam-hwd .hd span{color:#12805c;font-weight:600;font-size:14px;flex:1}" +
      ".aam-x.aam-x.aam-x{" + B + "flex:none;position:relative;z-index:0;width:44px;height:44px;min-height:0;padding:0;display:grid;place-items:center;border-radius:50%;cursor:pointer;color:#22303c}.aam-x.aam-x.aam-x::before{content:'';position:absolute;z-index:-1;inset:4px;border-radius:50%;background:#edf2f6;transition:background .15s}.aam-x.aam-x.aam-x:hover::before{background:#dfe8ef}.aam-x.aam-x.aam-x:active::before{background:#d2dee7}.aam-x svg{display:block}" +
      ".aam-hwd ul{list-style:none;margin:0;padding:0 18px;overflow-y:auto;overscroll-behavior:contain}.aam-hwd li{margin:0;padding:6px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 10px;border-bottom:1px solid #d6e6f2}.aam-hwd li:last-child{border:0}" +
      ".aam-hwd label{display:flex;gap:12px;align-items:flex-start;min-height:44px;padding:10px 0;margin:0;cursor:pointer;font:inherit;color:inherit}.aam-hwd input{flex:none;width:22px;height:22px;margin:0;accent-color:#12805c}.aam-hwd li.done label>span>span{text-decoration:line-through;color:#5b7083}.aam-hwd small{display:block;margin-top:2px;color:#12805c;font:600 13px/1.3 " + F + "}" +
      ".aam-days{display:flex;gap:7px;justify-content:center}.aam-days i{font-style:normal;display:grid;justify-items:center;gap:7px;color:#5b7083;font:600 11.5px/1 " + F + "}.aam-days b{width:26px;height:26px;border-radius:50%;border:1.5px solid #cfdbe5;display:grid;place-items:center;font:700 14px/1 " + F + ";color:#fff;background:#fff}.aam-days .on b{background:#12805c;border-color:#12805c}.aam-days .now b{box-shadow:0 0 0 2px #fff,0 0 0 4px #e2b552}.aam-days .now{color:#15181d}.aam-days .later b{border-style:dashed}.aam-hwc .aam-days{margin-top:6px}.aam-hwc .aam-days b{width:32px;height:32px;font-size:16px}.aam-hwc .aam-days .new b{animation:aam-star .6s .15s cubic-bezier(.2,1.5,.4,1) both}" +
      ".aam-hwd .go{" + B + "min-height:44px;padding:0 16px;border-radius:999px;background:#e2b552;color:#15181d;font:700 14px/1 " + F + ";display:inline-flex;align-items:center}.aam-hwd .go.again{background:#fff;border:1px solid #d6e6f2;color:#0c6aa3}.aam-hwd .here{color:#5b7083;font:600 13.5px/1.2 " + F + ";padding:0 6px}" +
      ".aam-hwd .how{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:2px 0 8px}.aam-hwd .how[hidden]{display:none}.aam-hwd .how a{min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center;padding:6px 10px;border:1px solid #d6e6f2;border-radius:12px;background:#f7fbfe;color:#15181d;font:600 14px/1.25 " + F + ";text-decoration:none}" +
      ".aam-hwd .ft{" + B + "display:flex;align-items:center;justify-content:center;min-height:48px;border-top:1px solid #d6e6f2;color:#0c6aa3;font-weight:600;padding-bottom:env(safe-area-inset-bottom)}.aam-hwd .err{margin:0;padding:8px 18px;color:#b3261e;font-size:14px}.aam-hwd :focus-visible{outline:3px solid #1da1f2;outline-offset:2px}" +
      /* well done */
      ".aam-hwc{box-sizing:border-box;position:fixed;inset:auto;top:50%;left:50%;translate:-50% -50%;margin:0;align-content:start;grid-auto-rows:max-content;width:min(400px,calc(100vw - 32px));height:auto;max-height:94vh;max-height:94dvh;overflow:auto;padding:22px 20px 16px;border:0;border-radius:24px;background:#fff;color:#15181d;text-align:center;font:500 15.5px/1.4 " + F + ";box-shadow:0 20px 60px rgba(20,24,29,.4)}.aam-hwc[open]{display:grid;gap:8px;justify-items:center;animation:aam-pop .32s cubic-bezier(.2,1.3,.4,1)}.aam-hwc::backdrop{background:rgba(20,24,29,.55)}" +
      ".aam-hwc *{box-sizing:border-box}.aam-hwc h2{margin:0;font:700 25px/1.2 Poppins," + F + ";color:#15181d;letter-spacing:0;text-transform:none}.aam-hwc p{margin:0;color:#15181d}.aam-hwc .what{font-weight:600}.aam-hwc .res{color:#12805c;font-weight:600}.aam-hwc .count{color:#5b7083;font-size:14px}" +
      ".aam-hwc svg{display:block;width:100%;height:100%;fill:currentColor;stroke:currentColor;stroke-width:1.2;stroke-linejoin:round}.aam-hwc .big{display:flex;gap:10px;color:#e2b552}.aam-hwc .big>svg{width:92px;height:92px;animation:aam-star .7s cubic-bezier(.2,1.5,.4,1) both}.aam-hwc.all .big>svg{width:116px;height:116px}" +
      ".aam-hwc .big i{width:52px;height:52px;border-radius:50%;border:2px dashed #cfdbe5;color:#8a9aa8;display:grid;place-items:center;font:700 19px/1 " + F + "}.aam-hwc .big i.on{border:0;color:#e2b552}.aam-hwc i.new svg{animation:aam-star .6s .15s cubic-bezier(.2,1.5,.4,1) both}" +
      ".aam-hwc .stars{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin-top:4px}.aam-hwc .stars i{width:26px;height:26px;color:#e3e9ee}.aam-hwc .stars i.on{color:#e2b552}" +
      ".aam-hwc .go{" + B + "width:100%;min-height:56px;margin-top:8px;padding:8px 16px;border-radius:14px;background:#e2b552;color:#15181d;font:700 17px/1.25 " + F + ";display:grid;place-content:center;text-align:center;position:relative;z-index:2}.aam-hwc .go small{font:600 12.5px/1.3 " + F + "}.aam-hwc .go span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.aam-hwc .stay{" + B + "min-height:44px;padding:0 16px;color:#0c6aa3;font-weight:600;position:relative;z-index:2}.aam-hwc .stay[hidden]{display:none}.aam-hwc:focus{outline:0}.aam-hwc :focus-visible{outline:3px solid #1da1f2;outline-offset:2px}" +
      ".aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) i.rd{border:0;width:100%;height:100%}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x){width:112px;height:112px;margin:12px 0 16px;color:#1d2128;animation:aam-star .6s cubic-bezier(.2,1.3,.4,1) both}.aam-hwc.all :is(.big1,#aam-hw-x#aam-hw-x){width:124px;height:124px}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) svg{stroke:none}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) svg.rg{width:126%;height:126%}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) svg.sy{width:40%;height:40%}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) svg.ck{width:32%;height:32%;right:-8%;bottom:-8%}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) .rg circle{stroke:#dbe5ec}.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x) .rg circle.r1{stroke:#e0a12c}.aam-hwc.part :is(.big1,#aam-hw-x#aam-hw-x){width:92px;height:92px;margin:10px 0 12px}" +
      "@media(max-height:640px){.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x){width:84px;height:84px;margin:10px 0 12px}.aam-hwc.part :is(.big1,#aam-hw-x#aam-hw-x){width:48px;height:48px;margin:7px 0 7px}}" +
      ".aam-hwc:not(.pick) .go{border-radius:999px;min-height:54px;background:#0c77ba;color:#fff}.aam-hwc.aam-hwc:not(.pick) .go.alt{background:#fff;color:#15181d;border:1.5px solid #cfe4f3}.aam-hwc:not(.pick) .go.alt small{color:#5b7083;font-weight:500}.aam-hwc:not(.pick) .aam-days i{position:relative}.aam-hwc:not(.pick) .aam-days b{border:0;background:#eaf0f4;font-size:0}.aam-hwc:not(.pick) .aam-days .on b{background:#f5c04e}.aam-hwc:not(.pick) .aam-days .now b{box-shadow:0 0 0 2px #fff,0 0 0 4px #15181d}.aam-hwc:not(.pick) .aam-days span{position:absolute;left:0;right:0;top:0;height:32px;display:grid;place-items:center;font-size:13px;color:#5b7083}.aam-hwc:not(.pick) .aam-days .on span{color:#1d2128;font-weight:700}" +
      ":is(.aam-hwc:not(.pick),.aam-hwp,#aam-hw-x) .aam-hwl{justify-content:center;gap:8px;margin-top:6px}:is(.aam-hwc:not(.pick),.aam-hwp,#aam-hw-x) .aam-hwl .st{flex:0 1 66px;border:0;border-radius:999px;background:#eaf0f4;color:#4d6172;font-weight:700;font-size:15px;min-height:34px;box-shadow:none}:is(.aam-hwc:not(.pick),.aam-hwp,#aam-hw-x) .aam-hwl .st.got{background:#f5c04e;color:#1d2128}:is(.aam-hwc:not(.pick),.aam-hwp,#aam-hw-x) .aam-hwl .st.goal:not(.got){background:#fff;color:#15181d;box-shadow:inset 0 0 0 2px #d9992a}.aam-hwc:not(.pick) .aam-hwl .got:not(.goal) i{display:none}.aam-hwc:not(.pick) .aam-hwl .st i{font-style:normal;font-size:13px}" +
      ".aam-hwc.pick{padding:20px 18px 10px}.aam-hwc.pick h2{font-size:21px}.aam-hwc.pick .two{display:grid;gap:10px;width:100%}.aam-hwc.pick .go{margin-top:0;background:#0c77ba;color:#fff}.aam-hwc.pick .go.alt{background:#fff;color:#0c6aa3;border:2px solid #0c77ba}.aam-hwc.pick .go small{font-weight:500}.aam-hwc.pick ul{list-style:none;margin:4px 0 0;padding:0;width:100%;display:grid;gap:4px;text-align:left;font-size:14.5px}.aam-hwc.pick li{margin:0}.aam-hwc.pick .how{text-align:left}" +
      ".aam-hwl{display:flex;gap:5px;width:100%}:is(.aam-hwl,#aam-hw-x) .st{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;min-height:36px;display:flex;align-items:center;justify-content:center;gap:2px;white-space:nowrap;border:1px solid #d9bf7c;border-radius:9px;background:#fff;color:#15181d;font:600 13.5px/1 " + F + ";-webkit-tap-highlight-color:transparent}:is(.aam-hwl,#aam-hw-x)>button{cursor:pointer}:is(.aam-hwl,#aam-hw-x) i{font-style:normal;font-size:11px}:is(.aam-hwl,#aam-hw-x) i:empty{display:none}:is(.aam-hwl,#aam-hw-x) .got{background:#e4f4ec;border-color:#9fd3b9;color:#0b5c41}:is(.aam-hwl,#aam-hw-x) .goal{background:#fbefcf;color:#6b5310}:is(.aam-hwl,#aam-hw-x) .goal.got{background:#e2b552;border-color:#e2b552;color:#15181d}:is(.aam-hwl,#aam-hw-x) .at{box-shadow:0 0 0 2px #0c77ba;border-color:#0c77ba}:is(.aam-hwl,#aam-hw-x) button:focus-visible{outline:3px solid #1da1f2;outline-offset:2px}" +
      ".aam-hwc .aam-hwl{margin-top:4px}.aam-hwc .big.small>svg{width:60px;height:60px}.aam-hwc .go.alt{background:#fff;border:2px solid #e2b552;margin-top:0}.aam-hwc .go[hidden]{display:none}.aam-hwc.pick .how.mid{text-align:center}.aam-hwc.start .num{font:700 44px/1 Poppins," + F + "}.aam-hwc.start input{width:100%;height:44px;margin:0;accent-color:#0c77ba}.aam-hwb.steps{flex-wrap:wrap}:is(.aam-hwb.steps,#aam-hw-x) .t.t{flex:1 1 0;width:0}.aam-hwb.steps .aam-hwl{flex:0 0 100%;padding:0 0 2px 4px}@media(min-width:640px){.aam-hwb.steps{flex-wrap:nowrap;max-width:680px}.aam-hwb.steps .aam-hwl{flex:0 1 290px;min-width:205px;order:1;padding:0}:is(.aam-hwb.steps,#aam-hw-x) .t.t{flex:1 0 145px}:is(.aam-hwb.steps,#aam-hw-x) .d.d{order:2;padding:0 12px}}@media(max-width:350px){:is(.aam-hwb.steps,#aam-hw-x) .d.d{padding:0 10px}:is(.aam-hwb.steps,#aam-hw-x) .s.s{font-size:11.5px;gap:3px}:is(.aam-hwb.steps,#aam-hw-x) .s svg{display:none}}" +
      "@media(max-width:480px){.aam-hwb.tight .s svg,.aam-hwb.tight .s>span:first-of-type{display:none}.aam-hwb.tight .s>span:last-child:not(.nt){text-indent:-8px}.aam-hwb.tight .d.d{padding:0 12px}.aam-hwb:not(.tight):has(.no){gap:6px;padding-left:10px}.aam-hwb:not(.tight):has(.no) .s svg{display:none}.aam-hwb:not(.tight):has(.no) .s{font-size:11px;letter-spacing:-.1px;gap:3px}.aam-hwb:not(.tight):has(.no) .no{padding-left:2px;padding-right:2px}.aam-hwb:not(.tight):has(.no) .d.d{padding:0 13px}}@media(max-width:380px){.aam-hwb.aam-hwb:not(.tight):has(.no) .s{font-size:10.5px!important}}@media(max-width:400px){.aam-hwb.aam-hwb:not(.tight):has(.no) .d{padding:0 9px!important;font-size:13px!important}.aam-hwb.aam-hwb:not(.tight):has(.no) .no{font-size:12px}}@media(max-width:350px),(max-height:620px){.aam-hwc.well{padding:14px 16px 8px;gap:6px}.aam-hwc.well .big.small>svg{width:38px;height:38px}.aam-hwc.well .big i{width:42px;height:42px}.aam-hwc.well h2{font-size:22px}.aam-hwc.well .go{min-height:50px;margin-top:2px}}.aam-hwc.well .ps{list-style:none;margin:2px 0 0;padding:0;display:flex;flex-wrap:wrap;justify-content:center;gap:6px}.aam-hwc.well .ps li{margin:0;display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 11px 0 7px;border-radius:999px;border:1px solid #d6e6f2;color:#5b7083;font:600 13.5px/1 " + F + "}.aam-hwc.well .ps i{font-style:normal;width:17px;height:17px;border-radius:50%;border:1.5px solid #a9c3d6;display:grid;place-items:center;color:#fff;font:700 11px/1 " + F + "}.aam-hwc.well .ps .on{color:#0b5c41;background:#e4f4ec;border-color:#9fd3b9}.aam-hwc.well .ps .on i{background:#12805c;border-color:#12805c}.aam-hwc.well .tm{width:100%;display:grid;gap:6px;margin-top:4px;color:#5b7083;font-size:14px}.aam-hwc.well .tb{height:8px;border-radius:99px;background:#e3e9ee;overflow:hidden}.aam-hwc.well .tb i{display:block;height:100%;border-radius:99px;background:#12805c}.aam-hwc.well .go.alt{background:#fff;border:2px solid #e2b552}" +
      ".aam-hwc.pick .row{display:flex;flex-wrap:wrap;justify-content:space-between;width:100%}.aam-hwc.pick .row .stay{padding:0 2px;display:flex;align-items:center}.aam-hwc.pick .row .go{margin-top:6px}.aam-hwc.pick .row .go+.stay{margin:0 auto}@media(max-height:430px){.aam-hwc.pick .two{grid-template-columns:1fr 1fr}.aam-hwc.pick .two.three{grid-template-columns:1fr 1fr 1fr}}" +
      ".aam-hwp{position:fixed;z-index:99992;box-sizing:border-box;padding:16px 18px 6px;border-radius:20px;background:#fff;color:#15181d;font:500 15px/1.4 " + F + ";box-shadow:0 0 0 1px #dbe7f0,0 18px 44px -10px rgba(16,40,64,.42);display:grid;gap:10px;overflow:visible;animation:aam-pk .18s ease-out;transform-origin:var(--ax) 0}@keyframes aam-pk{from{opacity:0;transform:scale(.94)}}@media(prefers-reduced-motion:reduce){.aam-hwp{animation:none}}.aam-hwp:before{content:'';position:absolute;top:-7px;left:var(--ax);width:14px;height:14px;margin-left:-7px;background:#fff;box-shadow:-1px -1px 0 #dbe7f0;rotate:45deg}.aam-hwp *{box-sizing:border-box}.aam-hwp .tt{font:700 18px/1.3 Poppins," + F + ";text-wrap:balance;padding-right:34px}.aam-hwp .aam-x.aam-x.aam-x{position:absolute;top:8px;right:8px}" +
      ".aam-hwp dl{margin:0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px}.aam-hwp dl dt{all:unset;color:#5b7083;font-weight:500}.aam-hwp dl dd{margin:0;font-weight:600}.aam-hwp .do{display:grid;gap:12px}.aam-hwp .do p{margin:0;color:#33475a;font-size:14.5px}.aam-hwp .do>p:has(+.aam-hwl){display:none}:is(.aam-hwp,#aam-hw-x) .aam-hwl{margin:2px 0 0;padding:0;gap:8px}:is(.aam-hwp,#aam-hw-x#aam-hw-x) .aam-hwl .st{flex:1 1 0;min-width:0;min-height:44px;padding:0}:is(.aam-hwp,#aam-hw-x#aam-hw-x) .aam-hwl .st.goal{flex-grow:1.45}:is(.aam-hwp,#aam-hw-x#aam-hw-x) .aam-hwl .st.at{outline:2.5px solid #15181d;outline-offset:2px;border-color:transparent}.aam-hwp .aam-hwl .got:not(.goal) i{display:none}.aam-hwp :is(.b,.all,.l){" + B + "cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none}.aam-hwp .b{border-radius:99px;background:linear-gradient(180deg,#1c8bd2,#0c77ba 40%,#0a669f);color:#fff;font:700 17px/1.2 " + F + "}.aam-hwp .b.l2{background:#fff;color:#0c6aa3;box-shadow:inset 0 0 0 1.5px #bcd6e8}.aam-hwp .l{min-height:44px;color:#0c6aa3;font:600 14.5px/1.2 " + F + "}.aam-hwp .all{min-height:44px;margin-top:-4px;color:#0c6aa3;font:600 14.5px/1.2 " + F + "}.aam-hwp :focus-visible{outline:3px solid #1da1f2;outline-offset:2px}.aam-hwb.slim .dt[aria-expanded=true] .rd{outline:2.5px solid #15181d;outline-offset:1.5px;border-radius:50%}" +
      ".aam-hwc .conf{position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:1}.aam-hwc .conf b{position:absolute;top:-20px;width:9px;height:14px;border-radius:2px;animation:aam-fall 2s ease-in both}@keyframes aam-fall{to{transform:translate(var(--x),105vh) rotate(var(--r));opacity:.9}}@keyframes aam-star{from{transform:scale(0) rotate(-50deg)}to{transform:none}}@keyframes aam-pop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}" +
      "@media(max-height:430px){.aam-hwc{width:min(620px,calc(100vw - 32px));padding:12px 18px;gap:4px}.aam-hwc.aam-hwc :is(.big1,#aam-hw-x#aam-hw-x){width:52px;height:52px;margin:6px 0 8px}.aam-hwc h2{font-size:20px}}@media(prefers-reduced-motion:reduce){.aam-hwc,.aam-hwc *{animation:none!important}}" +
      ":is(.aam-hwb,#aam-hw-x).slim{padding:5px 6px 5px 8px;border:0;border-radius:16px;background:#fbf5e4;gap:6px;min-height:52px}:is(.aam-hwb,#aam-hw-x).slim .t{display:flex;align-items:center;gap:11px;padding:0;min-height:42px;flex:1 1 0;width:0}:is(.aam-hwb,#aam-hw-x).slim .ring{position:relative;flex:none;width:36px;height:36px;display:grid;place-items:center}:is(.aam-hwb,#aam-hw-x).slim .ring svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-width:3.4;stroke-linecap:round}:is(.aam-hwb,#aam-hw-x).slim .r0{stroke:#ecdfb9}:is(.aam-hwb,#aam-hw-x).slim .r1{stroke:#c99a2e;transition:stroke-dasharray .5s}:is(.aam-hwb,#aam-hw-x).slim .ring b{position:relative;font:700 14px/1 " + F + ";color:#6b5310;font-variant-numeric:tabular-nums}:is(.aam-hwb,#aam-hw-x).slim .full .r0,:is(.aam-hwb,#aam-hw-x).slim .full .r1{stroke:#12805c;fill:#12805c}:is(.aam-hwb,#aam-hw-x).slim .full b{color:#fff;font-size:16px}" +
      ":is(.aam-hwb,#aam-hw-x).slim .w{display:grid;gap:1px;min-width:0;flex:1 1 0}:is(.aam-hwb,#aam-hw-x).slim .p{display:block;font:600 15px/1.3 " + F + ";color:#15181d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}:is(.aam-hwb,#aam-hw-x).slim .s{display:block;font:500 13px/1.35 " + F + ";color:#6b5310;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}:is(.aam-hwb,#aam-hw-x).slim.lis .s::before{display:inline-block;margin-right:6px}:is(.aam-hwb,#aam-hw-x).slim.two .p{white-space:normal;font-size:14px;line-height:1.28;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}:is(.aam-hwb,#aam-hw-x).slim.two .s{display:none}:is(.aam-hwb,#aam-hw-x).slim .ch{flex:none;width:8px;height:8px;margin:0 10px 0 2px;border-right:2px solid #a08a4a;border-bottom:2px solid #a08a4a;border-radius:1px;transform:rotate(-45deg)}:is(.aam-hwb,#aam-hw-x).slim .d.d{min-height:40px;padding:0 18px;line-height:40px;border:0}" +
      "@media(max-width:699px){.aam-hwd{border-radius:22px 22px 0 0}.aam-hwd::before{content:\"\";flex:none;width:38px;height:5px;border-radius:3px;background:#d5dde5;margin:8px auto 0}.aam-hwd .hd{border:0;padding-top:8px}.aam-hwd .hd b{font-weight:600;font-size:20px;white-space:nowrap}.aam-hwd .hd span{white-space:nowrap;font-size:13.5px}}" +
      ".aam-hwd li.cur{padding:8px 0 16px;gap:0}.aam-hwd li.cur label>span>span{font-weight:600;font-size:16.5px}.aam-hwd li.cur label{padding-bottom:4px}.aam-hwd li.cur label{grid-column:1/-1}.aam-hwd .do{grid-column:1/-1;display:grid;gap:8px;padding-top:4px}.aam-hwd .do p{margin:4px 0 0;color:#5b7083;font:500 14px/1.4 " + F + "}:is(.aam-hwd,#aam-hw-x) .do .st{min-height:46px;border:0;border-radius:12px;background:#f0f4f8;font-size:15px}:is(.aam-hwd,#aam-hw-x) .do .st.got{background:#e4f4ec}:is(.aam-hwd,#aam-hw-x) .do .st.goal{background:#fbefcf}:is(.aam-hwd,#aam-hw-x) .do .st.at{background:#0c77ba;color:#fff;box-shadow:none}.aam-hwd .do .b{" + B + "min-height:52px;margin-top:6px;border-radius:999px;background:#0c77ba;color:#fff;font:700 16px/52px " + F + ";text-align:center}.aam-hwd .do .l{" + B + "min-height:44px;text-align:center;color:#0c6aa3;font:600 14.5px/44px " + F + "}" +
      ".aam-hwd.mined{display:none}.aam-hwd.mined[open]{display:flex}.aam-hwd.mined p{margin:10px 18px 0;color:#5b6470;font:400 14px/1.45 " + F + "}.aam-hwd.mined .row{display:flex;align-items:center;gap:12px;box-sizing:border-box}.aam-hwd.mined .row input{width:20px;height:20px;margin:0;flex:none;accent-color:#0c77ba}.aam-hwd.mined .go{min-height:50px;margin:0 16px calc(16px + env(safe-area-inset-bottom,0px));border:0;border-radius:999px;background:#0c77ba;color:#fff;font:600 16px/1 " + F + ";cursor:pointer;flex:none;text-align:center;justify-content:center}.aam-hwd:focus{outline:none}" +
      /* the circles */
      ":is(.aam-hwb,#aam-hw-x).dots.dots.dots{display:flex;flex-wrap:nowrap;align-items:center;justify-content:flex-end;gap:8px;min-height:54px;padding:0;border:0;border-radius:0;background:none;overflow:visible;max-width:none;width:auto}:is(.aam-hwb,#aam-hw-x).dots [hidden]{display:none!important}" +
      ":is(.dots .dt,.big1,#aam-hw-x#aam-hw-x){" + B + "position:relative;flex:none;width:30px;height:30px;margin:0 5px;padding:0;border-radius:50%;display:grid;place-items:center;background:none;text-decoration:none;color:#4f6476}:is(.dots .dt,#aam-hw-x#aam-hw-x)::before{content:'';position:absolute;inset:-8px -5px}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x)>*{grid-area:1/1}" +
      ":is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .rd{position:relative;width:100%;height:100%;border-radius:50%;background:conic-gradient(from 20deg,transparent 0 6%,rgba(255,255,255,.36) 6% 14%,transparent 14% 56%,rgba(255,255,255,.24) 56% 64%,transparent 64%),var(--lb)}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .rd::after{content:'';position:absolute;inset:20%;border-radius:50%;background:linear-gradient(to top,#f6d27c var(--td,0%),#fff8ea var(--td,0%))}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .sy{position:relative;width:40%;height:40%;fill:#1d2128;stroke:none}" +
      ":is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .rg{position:absolute;inset:-13%;width:126%;height:126%;fill:none;stroke-width:2.8;stroke-linecap:round}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .r0{stroke:#d3e0ea}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .r1{stroke:#e0a12c;stroke-width:3.4;transition:stroke-dasharray .8s}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .ck{display:none;position:absolute;right:-16%;bottom:-16%;width:48%;height:48%;stroke:none}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x).ok .ck{display:block}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .ck circle{fill:#f5c04e;stroke:#fff;stroke-width:2}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x) .ck path{fill:none;stroke:#1d2128;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}" +
      ":is(.dots .dt,.big1,#aam-hw-x#aam-hw-x).wkd .rg{display:none}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x).wkd .rd{background:conic-gradient(from 20deg,transparent 0 6%,rgba(255,255,255,.6) 6% 14%,transparent 14% 56%,rgba(255,255,255,.42) 56% 64%,transparent 64%),linear-gradient(140deg,#ffe49a,#e6b23f 45%,#c98a22)}:is(.dots .dt,.big1,#aam-hw-x#aam-hw-x).wkd::after{content:'';position:absolute;right:7%;top:7%;width:28%;height:28%;background:#fff;clip-path:polygon(50% 0,61% 39%,100% 50%,61% 61%,50% 100%,39% 61%,0 50%,39% 39%)}" +
      ".aam-hwb.dots.dots.many:not(.slim){gap:4px!important}.dots.many:not(.slim) .dt:not(.at){margin:0 4px!important}:is(.dots.dots .dt.at,#aam-hw-x#aam-hw-x){width:40px;height:40px;margin:0 7px}:is(.aam-hwb,#aam-hw-x).dots .mr{width:32px;height:32px;box-shadow:inset 0 0 0 1.5px #b9cbd9;font:600 12.5px/1 Poppins," + F + "}:is(.aam-hwb.dots.lis .dt.at,#aam-hw-x#aam-hw-x)::after{content:'';position:absolute;left:-2px;top:-2px;right:auto;width:11px;height:11px;border-radius:50%;background:#16a06f;clip-path:none;box-shadow:0 0 0 2px #fff}" +
      ":is(.aam-hwb,#aam-hw-x).dots .dop{display:flex;align-items:center;flex:none;min-width:0;border-radius:27px}:is(.aam-hwb,#aam-hw-x).dots .dop.on{gap:8px;height:54px;padding:0 7px 0 8px;background:#fff;box-shadow:0 0 0 1px #d3e3ee,0 8px 20px -14px rgba(15,50,80,.55);flex:0 1 auto}:is(.aam-hwb,#aam-hw-x).dots .dmd{display:flex;align-items:center;gap:8px;min-width:0;flex:0 1 auto}" +
      ":is(.aam-hwb,#aam-hw-x).dots .dmd .t.t.t{flex:0 1 auto;width:auto;min-width:90px;max-width:330px;padding:0 6px}:is(.aam-hwb,#aam-hw-x).dots .dmd .t.off,:is(.aam-hwb,#aam-hw-x).dots .dmd .t.two .s{display:none}:is(.aam-hwb,#aam-hw-x).dots .dmd .s svg,:is(.aam-hwb,#aam-hw-x).dots .dmd .s>span:first-of-type{display:none}:is(.aam-hwb,#aam-hw-x).dots .dmd .s{color:#5b7083;font-weight:500}:is(.aam-hwb,#aam-hw-x).dots.lis .s::before{display:none}:is(.aam-hwb,#aam-hw-x).dots .dmd .s:has(>span:last-child:empty){display:none}:is(.aam-hwb,#aam-hw-x).dots .dmd .p{font:600 14px/1.22 " + F + ";white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}" +
      ":is(.aam-hwb,#aam-hw-x).dots .aam-hwl.aam-hwl.aam-hwl{display:flex;flex:none;width:auto;min-width:0;gap:4px;padding:0;order:0}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .st.st.st{position:relative;flex:none;width:50px;min-height:44px;border:0;border-radius:12px;background:none;box-shadow:none;color:#627484;font:600 16px/1 Poppins," + F + ";padding-bottom:4px}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .st::after{content:'';position:absolute;left:7px;right:7px;bottom:5px;height:3px;border-radius:2px;background:#dbe6ee;transition:background .4s}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .got::after{background:#dba63a}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .at.at.at{margin:0;color:#15181d;font-weight:700}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .st i{display:none}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl .goal i{display:block;color:#d9a53c;font-size:12px}" +
      ":is(.aam-hwb,#aam-hw-x).dots:not(.slim) .d.d.d{order:0;flex:none;min-height:44px;padding:0 20px;border:0;border-radius:22px;font:600 15px/1 Poppins," + F + "}:is(.aam-hwb,#aam-hw-x).dots .dtl{display:flex;align-items:center;gap:8px;margin-left:8px}:is(.aam-hwb,#aam-hw-x).dots .wd.wd{" + B + "flex:none;font:600 15px/1 Poppins," + F + ";color:#33414f;margin-right:5px;padding:12px 2px}:is(.aam-hwb,#aam-hw-x).dots .nm small{display:block;font:500 12.5px/1.35 " + F + ";color:#5b7083;white-space:nowrap}:is(.aam-hwb,#aam-hw-x).dots .nm>span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}:is(.aam-hwb,#aam-hw-x).dots .nm small+span{-webkit-line-clamp:1}:is(.aam-hwb,#aam-hw-x).dots .nm{max-width:270px;padding:0 6px;font:600 14px/1.22 " + F + ";color:#15181d}:is(.aam-hwb,#aam-hw-x).dots .d.oth.oth.oth{display:inline-flex;align-items:center;justify-content:center;text-decoration:none;background:#0c77ba;color:#fff}:is(.aam-hwb,#aam-hw-x).dots .nt2{flex:0 1 auto;min-width:0;margin-right:6px;color:#0f5c42;font:600 14px/1.3 " + F + ";white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      "@media(hover:hover){:is(.aam-hwb,#aam-hw-x).dots button.wd:hover{color:#0c6aa3}:is(.dots .dt:not(.at):hover,#aam-hw-x#aam-hw-x) .rd{transform:scale(1.1)}:is(.aam-hwb,#aam-hw-x).dots .aam-hwl button.st:hover{background:#eef6fc}}:is(.aam-hwb,#aam-hw-x).dots :is(.dt,.st,.d,.t,.wd):focus-visible{outline:3px solid #1da1f2;outline-offset:2px}@media(prefers-reduced-motion:no-preference){.aam-hwb.dots .dop.on.mv{animation:aam-opn .24s cubic-bezier(.2,.8,.2,1)}@keyframes aam-opn{from{transform:scaleX(.82);opacity:.35}to{transform:none;opacity:1}}}" +
      /* the circles on a phone: the list is behind the dark one, and behind the arrow */
      ":is(.aam-hwb,#aam-hw-x).dots.slim.slim.slim{justify-content:flex-start;gap:5px;min-height:46px;padding:0 2px}:is(.dots.slim.slim .dt,#aam-hw-x#aam-hw-x){width:25px;height:25px;margin:0 4px}:is(.dots.slim.slim .dt.at,#aam-hw-x#aam-hw-x){width:33px;height:33px;margin:0 5px}:is(.dots.slim.slim .dt.mr,#aam-hw-x#aam-hw-x){width:28px;height:28px}:is(.dots.full.slim,#aam-hw-x#aam-hw-x){justify-content:space-between;gap:0;padding:0 5px}:is(.dots.full.slim .t.t.t.t,#aam-hw-x#aam-hw-x){position:absolute;width:1px;min-width:0;height:1px;min-height:0;overflow:hidden;clip-path:inset(50%)}:is(.dots.full.slim .dt,#aam-hw-x#aam-hw-x){margin:0!important}:is(.dots.full.slim:not(.few) .dt:not(.at),#aam-hw-x#aam-hw-x){width:21px;height:21px}:is(.dots.full.slim:not(.few),#aam-hw-x#aam-hw-x){padding:0}:is(.dots.full.slim:has(.nt2:not([hidden])) .dt:not(.at),#aam-hw-x#aam-hw-x){display:none}:is(.dots.full.slim:has(.nt2:not([hidden])),#aam-hw-x#aam-hw-x){justify-content:flex-start;gap:10px}:is(.dots.full.few.slim .dt,#aam-hw-x#aam-hw-x){width:32px;height:32px}:is(.dots.full.few.slim .dt.at,#aam-hw-x#aam-hw-x){width:42px;height:42px}:is(.dots.full.few.slim,#aam-hw-x#aam-hw-x){justify-content:space-evenly}:is(.dots.full.nxt.slim .d.d,#aam-hw-x#aam-hw-x){margin-left:12px;flex:none}:is(.aam-hwb,#aam-hw-x).dots.slim .t.t.t{flex:1 1 0;width:auto;min-width:34px;justify-content:flex-end}:is(.aam-hwb,#aam-hw-x).dots.slim .t .ring,:is(.aam-hwb,#aam-hw-x).dots.slim .t .w{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}:is(.aam-hwb,#aam-hw-x).dots.slim .nt2{margin:0 0 0 2px;font-size:13px;flex:1 1 auto}:is(.aam-hwb,#aam-hw-x).dots.slim .nt2:not([hidden])~.t.t.t{flex:none}:is(.aam-hwb,#aam-hw-x).dots.slim .t .wd.wd{padding:0;margin:0 2px 0 0;font-size:14px}:is(.aam-hwb,#aam-hw-x).dots.slim .nt2:not([hidden])~.t .wd{display:none}:is(.aam-hwb,#aam-hw-x).dots.slim .t.t.t{gap:6px}" +
      ".aam-hwu[hidden]{display:none}.aam-hwu .aam-hwl .st::before{content:'';position:absolute;inset:-6px -3px -4px}.aam-hwu p{margin:0;padding:2px 0;text-align:center;font:500 14.5px/1.4 " + F + ";color:#4d6172}.aam-hwu p b{color:#15181d;font-weight:700}.aam-hwu .aam-hwl{justify-content:center;gap:6px}:is(.aam-hwu,#aam-hw-x) .aam-hwl .st{position:relative;flex:0 1 64px;min-height:34px;border:0;border-radius:12px;background:none;box-shadow:none;margin:0;color:#627484;font:600 16.5px/1 Poppins," + F + ";padding-bottom:4px}.aam-hwu .aam-hwl .st::after{content:'';position:absolute;left:8px;right:8px;bottom:4px;height:3px;border-radius:2px;background:#dbe6ee}.aam-hwu .aam-hwl .got::after{background:#dba63a}:is(.aam-hwu,#aam-hw-x) .aam-hwl .st.at{color:#15181d;font-weight:700}.aam-hwu .st i{display:none}.aam-hwu .st.goal i{display:block;color:#d9a53c;font-size:12px;font-style:normal}" +
      ".aam-hwb.askb.askb{padding:8px 8px 8px 16px;gap:6px;min-height:60px;box-sizing:border-box}.aam-hwb.askb .q{font:500 13px/1.35 " + F + ";color:#6b5310}.aam-hwb.askb .no.no{min-height:44px;padding:0 10px;border:0;background:none;color:#6b5310;font:600 14px/1 " + F + ";cursor:pointer;white-space:nowrap;flex:none}.aam-hwb.askb.askb .d.d.d{border:0;min-height:44px;padding:0 20px;flex:none;background:#0c77ba!important;color:#fff!important}.aam-hwb.askb.askb.askb.askb .p{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:14.5px;line-height:1.28}.aam-hwd.askd ul{display:grid;gap:8px;padding:12px 16px calc(14px + env(safe-area-inset-bottom,0px));overflow:auto;margin:0;list-style:none}.aam-hwd.askd li{padding:0;border:0;margin:0;display:block}.aam-hwd.askd .row{width:100%;min-height:52px;padding:10px 14px;border:1px solid #ecd9a6;border-radius:12px;background:#fff;color:#15181d;font:600 15px/1.35 " + F + ";text-align:left;cursor:pointer}.aam-hwd.askd .row.none{background:none;border-color:transparent;color:#5b6470;text-align:center}@media(hover:hover){.aam-hwd.askd .row:hover{background:#fdf6e3}}" +
      ".aam-hwb:not(.slim){position:relative;overflow:hidden;padding-bottom:8px}.aam-hwb .pg{position:absolute;left:0;right:0;bottom:0;height:4px;background:#f0e2ba}.aam-hwb .pg b{display:block;height:100%;width:0;background:#c9972e;transition:width .6s linear}.aam-hwb.idle .pg b,.aam-hwb.idle .r1{opacity:.4}@media(prefers-reduced-motion:reduce){.aam-hwb .pg b{transition:none}}" +
      ".aam-hwb{box-sizing:border-box;display:flex;align-items:center;gap:8px;max-width:560px;margin:8px auto;padding:4px 6px 4px 4px;border-radius:12px;background:#fdf6e3;border:1px solid #ecd9a6;color:#15181d;font:500 14px/1.3 " + F + "}@media(max-width:600px){.aam-hwb{margin:8px 12px}}" +
      /* the never-used id makes these win over an app's own "#app button" rules */
      ":is(.aam-hwb,#aam-hw-x) .t{" + B + "flex:1 1 auto;min-width:0;min-height:44px;padding:2px 8px;border-radius:9px}:is(.aam-hwb,#aam-hw-x) .s{display:flex;align-items:center;gap:0 6px;color:#6b5310;font:600 12.5px/1.35 " + F + ";white-space:nowrap;overflow:hidden}:is(.aam-hwb,#aam-hw-x) .s svg{flex:none}:is(.aam-hwb,#aam-hw-x) .s .nt{color:#0f5c42}.aam-hwb.lis .s::before{content:\"\";flex:none;width:8px;height:8px;border-radius:50%;background:#12805c;animation:aamLis 2.4s ease-in-out infinite}@keyframes aamLis{50%{opacity:.35}}@media(prefers-reduced-motion:reduce){.aam-hwb.lis .s::before{animation:none}}:is(.aam-hwb,#aam-hw-x) .p{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ":is(.aam-hwb,#aam-hw-x) .d{" + B + "flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #d9bf7c;background:#fff;color:#15181d;font:600 14px/42px " + F + "}:is(.aam-hwb,#aam-hw-x) .d.nx{background:#12805c;border-color:#12805c;color:#fff}:is(.aam-hwb,#aam-hw-x) .d.ck{min-width:88px;text-align:center;background:#0c77ba;border-color:#0c77ba;color:#fff}:is(.aam-hwb,#aam-hw-x) .d.off{color:#8a8f98;border-color:#e2e5ea;background:#f6f7f9}:is(.aam-hwb,#aam-hw-x) :focus-visible{outline:3px solid #1da1f2;outline-offset:1px}";
  }
  var ga = function (n, x) { try { if (window.gtag) window.gtag("event", n, x || {}); } catch (e) {} };
  function hwX(fn) {                                       // the one way to close a homework window (2 Jan 2027, Alex: "Instead of close can we make it a little X that looks more premium")
    var x = el("button", "x aam-x"); x.type = "button"; x.setAttribute("aria-label", "Close"); x.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5.5 5.500l13 13M18.500 5.500l-13 13"/></svg>'; x.onclick = fn; return x;
  }
  function hwSheet(here, ask, o) {                            // here: the line the student is on (-1: none). ask: a line whose two choices are open
    var h = hwGet(); if (!h) return; hwCss(); if (here === undefined) here = -1;
    var old = document.querySelector(".aam-hwd"); if (old) old.remove();
    var d = el("dialog", "aam-hwd"), hd = el("div", "hd"), n = el("span"), x = hwX(function () { d.close(); }), ul = el("ul"), err = el("p", "err"), beta = /[?&]beta(=|&|$)/.test(location.search);
    d.setAttribute("aria-label", "Your homework"); hd.appendChild(el("b", "", "Your homework")); hd.appendChild(n); hd.appendChild(x); err.hidden = true;
    var count = function () { var k = h.items.filter(function (it) { return it.done; }).length; n.textContent = k === h.items.length ? "All done today" : k + " of " + h.items.length + " done today"; };
    h.items.forEach(function (it, i) {
      var dl = hwDaily(it), li = el("li", it.done ? dl ? "today" : "done" : ""), lab = el("label"), cb = el("input"), w = el("span"); cb.type = "checkbox"; cb.checked = it.done; w.appendChild(el("span", "", it.t)); var m = mins(hwTotal(i)), sm = el("small"), say = function () { sm.textContent = [it.carried && !it.done ? "From last week" : "", hwSay(it, dl ? hwDay(i + "h") : hwHeard(i), true, h.date), m && it.how !== "practiced" ? m : ""].filter(Boolean).join(" · "); sm.hidden = !sm.textContent; }; say(); w.appendChild(sm);
      lab.appendChild(cb); lab.appendChild(w); li.appendChild(lab);
      cb.onchange = function () { var on = cb.checked, set = function (v) { it.done = cb.checked = v; li.className = v ? dl ? "today" : "done" : ""; count(); }; set(on); err.hidden = true; if (on && !hwMay(it, dl ? hwDay(i) : hwTotal(i)) && !hwPassed(it)) { set(false); err.textContent = "Tap Practice first. This one is done " + (dl ? "for today " : "") + "when you " + ((it.go || {}).to === "app" ? "finish a round" : "pass a take, or practice it for " + hwNeed(it) / 60 + (hwNeed(it) === 60 ? " minute" : " minutes")) + "."; err.hidden = false; return; }
        hwTick(i, on).then(function () { it = (hwGet() || h).items[i] || it; h.items[i] = it; say(); }, function () { set(!on); err.textContent = "That tick didn't save. Check your connection."; err.hidden = false; }); };
      var ls = hwLinks(h, i, it);
      if (i === here && o) { li.classList.add("cur"); li.appendChild(hwCur(i, o, d)); }      // a phone: this line comes first, with its speeds and its button
      else if (i === here) li.appendChild(el("span", "here", "You're here"));
      else if (ls.length) {
        var b = el(ls.length > 1 ? "button" : "a", "go" + (m || it.done ? " again" : ""), "Practice"); b.setAttribute("aria-label", "Practice: " + it.t); li.appendChild(b);
        if (ls.length === 1) { b.href = ls[0][1]; b.onclick = function () { ga("aam_hw_practice", { how: "list" }); }; }
        else { var how = el("div", "how"); how.hidden = i !== ask; ls.forEach(function (l) { var a = el("a", "", l[0]); a.href = l[1]; how.appendChild(a); }); b.setAttribute("aria-expanded", String(i === ask)); b.onclick = function () { how.hidden = !how.hidden; b.setAttribute("aria-expanded", String(!how.hidden)); }; li.appendChild(how); }
      }
      if (i === here && o) ul.insertBefore(li, ul.firstChild); else ul.appendChild(li);
    });
    var ft = el("a", "ft", "My account"); ft.href = "https://alexattardmusic.com/account/" + (beta ? "?beta" + (/^sample-/.test(h.id) ? "&sample=1" : "") : "");
    [hd, err, ul, ft].forEach(function (e) { d.appendChild(e); }); count();
    d.addEventListener("close", function () { d.remove(); });
    d.addEventListener("click", function (e) { if (e.target !== d) return; var r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(); });
    document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true });      // the window itself, so no blue box stands around the X
    var at = o ? null : ul.children[ask >= 0 ? ask : here]; if (at) ul.scrollTop = Math.max(0, at.offsetTop - ul.offsetTop - 60);
    ga("aam_hw_list", {});
  }
  function hwGo(i) {                                       // Next: straight to the next line; a line with two choices opens the list on it; none left opens the list
    var k = hwNext(i), h = hwGet(), ls = k < 0 ? [] : hwLinks(h, k, h.items[k]); ga("aam_hw_next", { left: k < 0 ? 0 : 1 });
    if (ls.length === 1) location.href = ls[0][1]; else hwSheet(i, k);
  }
  // The homework bar: the line, how far it is, a tap for the whole list; then Check me (or Done), which becomes Next.
  // o.extra: a button the player adds ("Change"). o.check: the app can listen to this line: what Check me does
  // Listening while they practice (27 Dec 2026): what was heard shows in the bar for a few seconds, a green dot says the page listens, and the first time it is explained and asked
  var hwNoted = { s: "", t: 0 }, hwLis = false;
  function hwNote(s) { hwNoted = { s: s, t: Date.now() + 9000 }; fire("aam-hw-tick"); setTimeout(function () { fire("aam-hw-tick"); }, 9100); }
  function hwListening(on) { hwLis = !!on; [].forEach.call(document.querySelectorAll(".aam-hwb"), function (b) { b.classList.toggle("lis", hwLis); }); }
  function hwListen(o) {                                   // o: pref(), set(on). Asked once; "Not now" asks again on another day, three times at most
    var p = o.pref(), m = /^later:(\d):(.*)$/.exec(p); if (p && !m || m && (+m[1] >= 3 || m[2] === day())) return;
    var n = m ? +m[1] : 0, open = function () {
      if (document.querySelector("dialog[open]") || (window.AAM_CHECK && window.AAM_CHECK.busy && window.AAM_CHECK.busy()) || busyTool()) { setTimeout(open, 700); return; } if (o.pref() !== p) return; hwCss();
      var d = el("dialog", "aam-hwc pick listen"), h2 = el("h2", "", "Fill in my homework while I play?"), yes = el("button", "go", "Yes, listen while I practice"), no = el("button", "stay", "Not now"), end = function (on) { ga("aam_auto_ask", { yes: on ? 1 : 0 }); d.close(); if (on) o.set(true); else o.pref("later:" + (n + 1) + ":" + day()); };
      h2.id = "aam-hwl-t"; d.setAttribute("aria-labelledby", "aam-hwl-t"); d.appendChild(h2); d.appendChild(el("p", "what", "The app listens while this page is open. Your minutes and your good takes count by themselves, without pressing Test.")); d.appendChild(el("p", "res", "Nothing is recorded or sent. You can turn it off in the settings."));
      yes.setAttribute("data-c", "listen"); no.setAttribute("data-c", "later"); yes.onclick = function () { end(true); }; no.onclick = function () { end(false); }; d.appendChild(yes); d.appendChild(no); d.addEventListener("cancel", function (e) { e.preventDefault(); end(false); }); d.addEventListener("close", function () { d.remove(); });
      document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true });
    }; setTimeout(open, 900);
  }
  // On a phone (28 Dec 2026, Alex: "I still think the top half of the phone version needs work"): the homework is one line with a ring that fills with today's minutes. A tap opens the list with this line on top: its words in
  // full, its speeds, and its one button. Next stands in the line once it is done.
  function hwCur(i, o, d) {
    var w = el("div", "do"), again = function () { var n = hwCur(i, o, d); w.replaceWith(n); }, h = hwGet(), it = h.items[i], nm = hwNoMic() && !!o.practice, go = function (label, cls, fn) { var b = el("button", "b" + (cls ? " " + cls : ""), label); b.onclick = function () { d.close(); fn(); }; w.appendChild(b); return b; };
    if (hwGoal(it) && o.tempo) { w.appendChild(el("p", "", "Speed")); w.appendChild(hwLadder(it, o.now(), function (v) { o.tempo(v); ga("aam_hw_step_tap", { bpm: v }); again(); fire("aam-hw-tick"); })); }
    if (o.check) go(nm ? "Practice" : "Test", "", nm ? o.practice : o.check);
    else if (!it.done && (it.go || {}).to !== "app") { var may = hwMay(it, hwDaily(it) ? hwDay(i) : hwTotal(i)); if (may) go("Mark it done", "", function () { hwTick(i, true).then(function () { ga("aam_hw_done", { how: "self", minutes: Math.round(hwTotal(i) / 60) }); }, function () {}); }); else w.appendChild(el("p", "", "Press Play and play along. After " + hwNeed(it) / 60 + " minutes it checks itself off.")); }
    if (o.extra) { var no = el("button", "l", "This is not that homework"); no.onclick = function () { d.close(); o.extra.click(); }; w.appendChild(no); }
    return w;
  }
  // How far today's practice on a line is: { f: 0 to 1, s: the words }. Counted in seconds, so that something moves every five seconds (30 Dec 2026, Alex: "The most frustrating thing is to be staring at a
  // progress bar and have it not move when you are working on that task"). A line in several keys shows the key that is being played. When nothing is being counted the bar says so.
  function hwFar2(i, it) {
    var dl = hwDaily(it), secs = dl ? hwDay(i) : hwTotal(i), need = hwNeed(it), K = hwKeys(it), kn = hwKeyOn(it), clk = function (s) { return Math.floor(s / 60) + ":" + ("0" + Math.floor(s % 60)).slice(-2); }, out;
    if (it.done) return { f: 1, s: "" };
    if (K.length) { var big = K.length > 4, H = hwShareOf(it), ok = hwPartsOk(it), of = big ? ok + " of " + H + " today  \u00b7  " + hwWkKeys(it, (hwGet() || {}).date).length + " of " + K.length + " this week" : ok + " of " + K.length + " keys", ks = kn ? hwKeySecs(i, kn.id).t || 0 : 0, sh = hwShare(it), kok = kn && ((it.pp || {})[kn.id] || {}).ok, nk = big ? hwNextKey(it, (hwGet() || {}).date) : K.filter(function (x) { return !((it.pp || {})[x.id] || {}).ok; })[0];
      out = !kn ? { f: Math.min(1, ok / H), s: of } : kok ? { f: 1, s: kn.name + " \u2713  \u00b7  " + of + (nk ? "  \u00b7  next " + nk.name : "") } : { f: Math.min(1, ks / sh), s: kn.name + " " + clk(Math.min(ks, sh)) + " of " + clk(sh) + "  \u00b7  " + of, full: ks >= sh }; }
    else if (hwReps(it) > 1 && !(it.go || {}).min) out = { f: (it.n || 0) / hwReps(it), s: secs ? "played " + clk(secs) : "" };      // "3 times": the good takes finish it, not the minutes
    else out = need ? { f: Math.min(1, secs / need), s: secs >= need ? need / 60 + " min \u2713" : clk(secs) + " of " + need / 60 + " min", full: secs >= need } : { f: 0, s: secs >= 60 ? Math.floor(secs / 60) + " min" : "" };
    if (hwIdle() && !(out.full && !K.length)) { out.idle = true; out.s = K.length > 4 && !secs ? out.s : PAGE_TOOL !== "player" || secs ? "Paused" + (out.s ? "  \u00b7  " + out.s : "") : "Press Play to start" + (K.length ? "  \u00b7  " + out.s : ""); } return out;
  }
  function hwIdle() { return PAGE_TOOL === "player" ? !busyTool() : !!PAGE_TOOL && !!lastInput && !busyTool() && Date.now() - lastInput > 60000; }      // in the player a line counts while the band plays or the microphone hears them, and at no other time
  function hwSlim(box, i, o) {
    var h = hwGet(), it = h.items[i], app = (it.go || {}).to === "app", need = hwNeed(it), dl = hwDaily(it), nx = hwNext(i), t = el("button", "t"), w = el("span", "w"), p = el("span", "p", it.t), s = el("span", "s"), m = el("span"), ring = el("span", "ring"), C = 2 * Math.PI * 15.5;
    box.hidden = false; box.className = "aam-hwb slim" + (hwLis ? " lis" : ""); box.innerHTML = ""; ring.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="r0" cx="18" cy="18" r="15.5"/><circle class="r1" cx="18" cy="18" r="15.5" transform="rotate(-90 18 18)"/></svg><b></b>'; s.appendChild(m); w.appendChild(p); w.appendChild(s); t.appendChild(ring); t.appendChild(w);
    if (!(it.done && nx >= 0)) { var ch = el("span", "ch"); ch.setAttribute("aria-hidden", "true"); t.appendChild(ch); } t.setAttribute("aria-haspopup", "dialog"); t.onclick = function () { hwSheet(i, undefined, o); }; box.appendChild(t);
    if (it.done && nx >= 0) { var b = el("button", "d nx", "Next"); b.setAttribute("aria-label", "Next homework: " + h.items[nx].t); b.onclick = function () { hwGo(i); }; box.appendChild(b); }
    var show = function () {
      var secs = dl ? hwDay(i) : hwTotal(i), n = Math.floor(secs / 60), k = need / 60, FF = hwFar2(i, it), mins = FF.s, g = hwGoal(it), noted = hwNoted.t > Date.now(), at = g && o.now ? o.now() : 0, f = FF.f;
      ring.querySelector(".r1").style.strokeDasharray = (f * C).toFixed(1) + " " + C.toFixed(1); ring.classList.toggle("full", !!it.done); ring.querySelector("b").textContent = it.done || FF.f >= 1 ? "✓" : hwKeys(it).length ? hwPartsOk(it) : need ? n : ""; box.classList.toggle("idle", !!FF.idle);
      var part = hwKeys(it).length ? "" : (it.pn || []).length > 1 ? hwPartsOk(it) + " of " + it.pn.length + hwWord(it) : it.tk || it.pp && hwPartsOk(it) ? "Passed ✓" : hwReps(it) > 1 ? (it.n || 0) + " of " + hwReps(it) + " times" : "";
      m.textContent = noted ? hwNoted.s : [it.done ? g && hwAtGoal(it) ? "Goal reached ★" : dl ? "Done today ✓" : "Done ✓" : part, it.done ? "" : mins + (!part && FF.full && o.check && !hwNoMic() ? ". Now Test" : ""), g && !(it.done && hwAtGoal(it)) && at ? (o.printed && !o.printed() ? "counts as " + at + " of " + g : at + " of " + g + " bpm") : ""].filter(Boolean).join("  ·  ") || "Homework " + (i + 1) + " of " + h.items.length;
      t.setAttribute("aria-label", "Homework: " + it.t + ". " + m.textContent); m.className = noted ? "nt" : ""; box.classList.toggle("lis", hwLis); box.classList.remove("two"); if (!noted && !g && !part && !it.done && p.scrollWidth > p.clientWidth + 1) box.classList.add("two");      // a long line takes both rows: the ring still tells the minutes
    }; show(); box.__show = show;
    if (o.dots) {                                          // a phone: the circles, and the list behind the dark one and the arrow at the end
      var nb = it.done && nx >= 0, w0 = Math.min(innerWidth, 760) - (nb ? 96 : 0), room = o.tight ? Math.floor((w0 - o.tight - 16) / 27) : Math.floor((w0 - 56) / 31), all = h.items.length <= room, c = hwCirc(h, i, o, all ? h.items.length : Math.max(3, room - 1)), nt = el("span", "nt2"); box.classList.add("dots", "full"); box.classList.toggle("few", h.items.length < 6); box.classList.toggle("nxt", nb); nt.setAttribute("role", "status"); c.all.forEach(function (x) { x.e.onclick = function () { hwPeek(i, x.k, o, box); }; x.e.setAttribute("data-k", x.k); x.e.setAttribute("aria-haspopup", "dialog"); x.e.setAttribute("aria-expanded", String(!!hwPk && hwPk.k === x.k)); box.insertBefore(x.e, t); }); if (c.more) box.insertBefore(c.more, t); box.insertBefore(nt, t);
      box.__show = function () { show(); hwRing(c); hwUnder(o.under, i, o); var said = hwNoted.t > Date.now(); nt.textContent = said ? hwNoted.s : ""; nt.hidden = !said; }; box.__show();
    }
  }
  // One homework, opened under its record on a phone (31 Dec 2026, Alex: "when I click a homework disc it also does the same thing as clicking the planner button. Is there enough room to open up the discs to see goals"):
  // its name, its speeds or its keys, today and the week, and one button. It lies over the music, so nothing on the page moves; the record again, or anywhere beside it, closes it.
  var hwPk = null;
  function hwPeekEnd() { var P = hwPk; if (!P) return; hwPk = null; document.removeEventListener("pointerdown", P.off, true); document.removeEventListener("keydown", P.esc, true); P.e.remove(); [].forEach.call(document.querySelectorAll(".aam-hwb.slim .dt[aria-expanded=true]"), function (x) { x.setAttribute("aria-expanded", "false"); }); }
  function hwPeek(i, k, o, box) {                          // i: the line on the page. k: the one that was pressed
    var was = hwPk && hwPk.k; hwPeekEnd(); if (was === k) return; var h = hwGet(), it = h && h.items[k], at = box.querySelector('.dt[data-k="' + k + '"]'); if (!it || !at) return;
    var e = el("div", "aam-hwp"), end = { close: hwPeekEnd }, r = box.getBoundingClientRect(), a = at.getBoundingClientRect(), left = Math.max(10, r.left), w = Math.min(420, innerWidth - 2 * left), x0 = Math.max(left, Math.min(innerWidth - left - w, a.left + a.width / 2 - w / 2)); e.setAttribute("role", "dialog"); e.setAttribute("aria-label", it.t); e.style.cssText = "left:" + x0 + "px;width:" + w + "px;top:" + (r.bottom + 7) + "px;max-height:" + Math.max(150, innerHeight - r.bottom - 20) + "px;--ax:" + Math.max(26, Math.min(w - 26, a.left + a.width / 2 - x0)) + "px";
    var P = hwPk = { k: k, e: e, off: function (v) { if (!e.contains(v.target) && !(v.target.closest && v.target.closest(".aam-hwb .dt[data-k]"))) hwPeekEnd(); }, esc: function (v) { if (v.key === "Escape") { hwPeekEnd(); at.focus({ preventScroll: true }); } } };
    P.show = function () {
      var h = hwGet(), it = h && h.items[k]; if (!it) return hwPeekEnd(); var dl = hwDaily(it), W = hwWk(it, h.date), F = hwFar2(k, it), g = hwGoal(it), one = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); }, rows = []; e.innerHTML = ""; e.appendChild(el("b", "tt", it.t));
      var x = hwX(function () { hwPeekEnd(); at.focus({ preventScroll: true }); }); e.appendChild(x);      // 2 Jan 2027, Alex: "I don't see a little X button to close the window"
      var td = it.done ? (dl ? "Done today \u2713" : "Done \u2713") : k === i || hwKeys(it).length ? F.s.replace(/^Paused\s*\u00b7\s*|^Press Play to start\s*\u00b7?\s*/, "").replace(/\s*\u00b7\s*[^\u00b7]*this week/, "").replace(/^(\d+ of \d+) today$/, "$1 keys") : (it.go || {}).to === "none" ? "" : F.f > 0 ? F.s.replace(/^Paused\s*\u00b7\s*/, "") : dl ? "Not yet" : "";
      if (td) rows.push([dl ? "Today" : "So far", one(td.replace(/^Done today /, "Done "))]); if (g) rows.push(["Goal", W.f >= 1 ? g + " bpm, reached \u2605" : g + " bpm" + (hwClean(it) ? ", clean at " + hwClean(it) + " so far" : "")]); else if (W.s) rows.push(["Week", one(W.s.replace(/ this week/, ""))]);
      if (rows.length) { var l = el("dl"); rows.forEach(function (x) { l.appendChild(el("dt", "", x[0])); l.appendChild(el("dd", "", x[1])); }); e.appendChild(l); }
      if (k === i) e.appendChild(hwCur(i, o, end)); else {
        var c = el("div", "do"), ls = hwLinks(h, k, it); if (g) c.appendChild(hwLadder(it, 0)); ls.forEach(function (x, n) { var b = el("a", "b" + (n ? " l2" : ""), ls.length < 2 && it.done ? "Practice again" : x[0]); b.href = x[1]; b.onclick = function () { ga("aam_hw_practice", { how: "disc" }); }; c.appendChild(b); });
        if (!ls.length && !it.done) { var b = el("button", "b", "Mark it done"); b.onclick = function () { hwTick(k, true).then(function () { hwPeekEnd(); }, function () { b.textContent = "Not saved. Try again."; }); }; c.appendChild(b); } if (c.firstChild) e.appendChild(c);
      }
      var all = el("button", "all", "See all homework"); all.onclick = function () { hwPeekEnd(); hwSheet(i, undefined, o); }; e.appendChild(all);
    };
    P.show(); document.body.appendChild(e); at.setAttribute("aria-expanded", "true"); setTimeout(function () { if (hwPk === P) { document.addEventListener("pointerdown", P.off, true); document.addEventListener("keydown", P.esc, true); } }, 0); ga("aam_hw_bubble", { open: 1, own: k === i ? 1 : 0 });
  }
  window.addEventListener("aam-hw-change", function () { if (hwPk) hwPk.show(); }); window.addEventListener("resize", function () { hwPeekEnd(); });
  function hwUnder(e, i, o) {                              // on a phone, right above Play, Learn and Test: the speeds of this line with the goal, or its keys of today and of the week
    if (!e) return; var h = hwGet(), it = h && h.items[i], g = it && hwGoal(it) && o.tempo, K = it ? hwKeys(it) : [], big = K.length > 4, was = e.getAttribute("data-s") || "", say = g ? "g" + o.now() + JSON.stringify([it.clean, it.prev, it.from]) : K.length ? big ? hwPartsOk(it) + " of " + hwShareOf(it) + " today|" + hwWkKeys(it, h.date).length + " of " + K.length + " keys this week" : hwPartsOk(it) + " of " + K.length + " keys today|" : ""; e.hidden = !say; if (say === was && e.firstChild) return; e.setAttribute("data-s", say); e.innerHTML = ""; hwCss(); if (!say) return; e.className = "aam-hwu";
    setTimeout(function () { fire("aam-hw-under"); }, 0); if (g) e.appendChild(hwLadder(it, o.now(), function (v) { o.tempo(v); ga("aam_hw_step_tap", { bpm: v }); fire("aam-hw-tick"); })); else { var p = el("p"), a = say.split("|"); p.appendChild(el("b", "", a[0])); if (a[1]) p.appendChild(document.createTextNode(", " + a[1])); e.appendChild(p); }
  }
  // The homework as a row of circles (30 Dec 2026, Alex: "maybe we can subtly use the circles and checkmarks but have one bubble expand to this tempo helper with the goal and the practice button"): a gold tick is done,
  // the dark one is the line on the page, its ring fills with the speeds earned (or the minutes). On a computer it opens, where it stands, into the speeds and the button; on a phone it opens the list, which has both.
  // A record for every line (31 Dec 2026, Alex, from the new design): the symbol says what it is. The gold ring is the week, the middle fills with gold while they play and the small tick is today; a record whose ring
  // is closed is gold all over. The numbers are still hwWk (the week) and hwTd (today): only the drawing is new.
  var HWSY = {"song": "M6.24 23.36a4.7 3.6 -22 1 1 8.72 -3.52a4.7 3.6 -22 1 1 -8.72 3.52zM13 3.4h2.5c0.3 3.6 6.5 4.9 6.5 10.2 0 1.9-0.6 3.4-1.5 4.80.4-4.2-1.9-6.6-5-7.3v10.4H13z", "etude": "M3.51 23.37a4.2 3.2 -22 1 1 7.79 -3.15a4.2 3.2 -22 1 1 -7.79 3.15zM15.71 21.17a4.2 3.2 -22 1 1 7.79 -3.15a4.2 3.2 -22 1 1 -7.79 3.15zM9.4 6.9 23.7 4.3v15.2h-2.2v-7.8L11.6 13.5v8.2H9.4z", "long": "M1.8 20.6C1.8 11.6 7 5.4 14 5.4s12.2 6.2 12.2 15.2h-2C23.5 14 19.8 10 14 10S4.5 14 3.8 20.6zM10.8 19.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0z", "scale": "M1.63 23.49a4.5 3.5 -22 1 1 8.34 -3.37a4.5 3.5 -22 1 1 -8.34 3.37zM9.83 15.69a4.5 3.5 -22 1 1 8.34 -3.37a4.5 3.5 -22 1 1 -8.34 3.37zM18.03 7.89a4.5 3.5 -22 1 1 8.34 -3.37a4.5 3.5 -22 1 1 -8.34 3.37z", "chord": "M6.04 25.76a4.7 3 -22 1 1 8.72 -3.52a4.7 3 -22 1 1 -8.72 3.52zM6.04 18.06a4.7 3 -22 1 1 8.72 -3.52a4.7 3 -22 1 1 -8.72 3.52zM6.04 10.36a4.7 3 -22 1 1 8.72 -3.52a4.7 3 -22 1 1 -8.72 3.52zM14.3 0.6h2.5v22.6h-2.5z", "piece": "M6.500 2.200h9.700l6.800 6.800v14.300a2.700 2.700 0 0 1-2.700 2.700H6.500a2.700 2.700 0 0 1-2.700-2.700V4.900a2.700 2.700 0 0 1 2.700-2.700zM15 3.900v6.300h6.300zM10.300 13.700v6c-1.700-.600-3.400.500-3.400 2s1.700 2.200 3.300 1.600c1.100-.400 1.700-1.200 1.700-2.300v-4.600l4.800-1v3.300c-1.700-.600-3.400.500-3.400 2s1.700 2.200 3.300 1.600c1.100-.400 1.700-1.200 1.700-2.300v-7.800z", "theory": "M10.08 5.52Q13.04 5.52 15.15 7.09Q17.26 8.65 17.97 11.36H13.52Q13.01 10.31 12.1 9.77Q11.19 9.22 10.03 9.22Q8.15 9.22 6.99 10.52Q5.83 11.83 5.83 14.01Q5.83 16.19 6.99 17.5Q8.15 18.8 10.03 18.8Q11.19 18.8 12.1 18.26Q13.01 17.71 13.52 16.67H17.97Q17.26 19.38 15.15 20.93Q13.04 22.48 10.08 22.48Q7.66 22.48 5.74 21.4Q3.84 20.32 2.77 18.4Q1.71 16.47 1.71 14.01Q1.71 11.54 2.77 9.61Q3.84 7.68 5.74 6.6Q7.66 5.52 10.08 5.52ZM26.29 7.47 22.21 17.27H19.37L23.5 7.78H18.44V5.41H26.29Z", "ear": "M18.2 5.2c3 0 5.200 2 5.700 4.700L27.300 9l-2.600 2.700 2.700 1.700-3.700.300c-.300 6.300-4.600 10.600-10.700 10.600-4 0-7-1.700-8.600-4.500L.8 21.600l2-5.200-2-3.400 6.300 1.500c2.300-.200 3.800-1.500 4.700-3.800 1.200-3.300 3.200-5.500 6.400-5.500zM18.600 8.300a1.350 1.350 0 1 0 0 2.700a1.350 1.350 0 1 0 0-2.700zM8.600 17.300c3.200.700 6.300-.300 8.300-2.800.300 4-2.200 6.300-5 6.200-1.600-.100-2.700-1.300-3.300-3.400z", "reading": "M11.1 11.4L10.4 12.3L9.8 13.2L9.3 14.2L9.1 14.8L8.9 15.8L8.9 16.5L9 17.7L9.2 18.4L9.6 19.5L10 20.1L10.8 21L11.3 21.4L12.3 22L12.9 22.2L13.5 22.3L14.1 22.3L15.1 22.3L15.1 23.9L14.9 24.7L14.7 25.2L14.5 25.6L14 26.1L13.4 26.3L12.9 26.3L12.5 26.2L13 25.9L13.4 25.5L13.6 25.1L13.7 24.5L13.6 24.1L13.4 23.5L13 23L12.5 22.7L12.1 22.6L11.4 22.6L11 22.8L10.5 23.1L10.1 23.5L9.9 23.9L9.8 24.3L9.8 24.9L10 25.6L10.3 26.2L10.5 26.6L11 27.1L11.7 27.5L12.3 27.7L13 27.8L13.5 27.8L14.3 27.6L15 27.2L15.5 26.6L16 26L16.3 25.2L16.5 24.5L16.6 23.3L16.5 21.9L16.9 21.8L17.5 21.4L17.8 21.1L18.3 20.5L18.7 19.9L19 19.2L19 18.8L19.1 18.1L19 17.2L18.7 16.3L18.3 15.5L18 15.1L17.3 14.5L16.5 14.1L16 13.9L15.1 13.8L14.4 11.3L15.7 9.7L16.4 8.6L16.8 7.3L17 6.4L17 5.9L16.9 5.1L16.8 4.3L16.5 3.4L16.2 2.6L15.8 1.7L15.4 1L14.9 0.4L14.7 0.2L14.4 0.2L14.2 0.3L13.2 1.1L12.6 2L12.1 3.1L11.9 3.8L11.8 4.5L11.8 6.4L12 8L12.5 9.9zM15.7 16.4L16.3 16.8L16.7 17.1L16.9 17.5L17.2 18.2L17.2 18.9L17.1 19.4L16.8 20L16.4 20.4zM13.6 8.5L13.4 7.6L13.3 6.9L13.3 6.3L13.4 5.7L13.6 5.1L14 4.3L14.4 3.9L15 3.4L15.1 4.1L15.1 4.7L15.1 5.4L14.9 6.1L14.7 6.7L14.4 7.3zM11.1 15.9L11.5 15.1L11.9 14.4L13.3 12.6L13.6 14.1L13 14.3L12.5 14.7L12.1 15.2L11.8 15.7L11.5 16.3L11.4 16.9L11.4 17.6L11.5 18L11.6 18.5L11.9 19L12.6 19.8L13 20.1L13.5 20.4L13.8 20.4L14 20.3L14.2 20.1L14.3 19.9L14.4 19.7L14.3 19.4L14.1 19.1L13.7 18.8L13.4 18.5L13.2 18.1L13.1 17.6L13.2 17.2L13.4 16.9L13.7 16.6L14.2 16.4L14.6 18.7L14.9 20.8L13.9 20.9L13.2 20.7L12.8 20.6L12.2 20.2L11.9 20L11.4 19.4L11 18.8L10.8 18.1L10.8 17.2L10.9 16.8z", "list": "M5 5.5h3v3H5zM11 6h12v2H11zM5 12.5h3v3H5zM11 13h12v2H11zM5 19.5h3v3H5zM11 20h12v2H11z"};
  var HWCO = { long: "#e8743b", scale: "#c77db0", chord: "#b23a48", etude: "#7d80c9", piece: "#7fa894", theory: "#8a78db", ear: "#d65f8c", reading: "#3f9bc8", list: "#8fa3b3" }, HWSO = ["#4e9a8b", "#5c8fc4", "#c25a77", "#3b5a8c", "#9a5f8f"];
  function hwKind(it) {
    var g = (it && it.go) || {}, x = String((g.to === "tune" && g.slug) || (it && it.t) || ""); if (g.to === "app") return g.app === "sight" ? "reading" : g.app === "ear" ? "ear" : "theory"; if (g.to === "none") return "list"; if (g.to === "scan") return "piece";
    return /long[ -]?tone/i.test(x) ? "long" : /arpeggio|triad|chord/i.test(x) ? "chord" : /etude|\u00e9tude|exercise|pattern|thirds|\bfours\b|\blicks?\b|\bdrill/i.test(x) ? "etude" : /scale|chromatic|\bmajor-|\bminor-/i.test(x) ? "scale" : g.to === "tune" ? "song" : "piece";
  }
  function hwColor(it, k) { var d = hwKind(it); return d === "song" ? HWSO[k % HWSO.length] : HWCO[d]; }
  function hwDisc(it, k) { var d = hwKind(it); return '<svg class="rg" viewBox="0 0 42 42" aria-hidden="true"><circle class="r0" cx="21" cy="21" r="19.5"/><circle class="r1" cx="21" cy="21" r="19.5" transform="rotate(-90 21 21)"/></svg><i class="rd" style="--lb:' + hwColor(it, k) + '"></i><svg class="sy" viewBox="0 0 28 28" aria-hidden="true"><path' + (/^(theory|ear|reading|piece)$/.test(d) ? ' fill-rule="evenodd"' : "") + ' d="' + HWSY[d] + '"/></svg><svg class="ck" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9"/><path d="M5.8 10.3l2.900 2.900 5.600-6.100"/></svg>'; }
  function hwRec(it, k, date, now) { var d = hwKind(it), W = hwWk(it, date); return { kind: d, path: HWSY[d], eo: /^(theory|ear|reading|piece)$/.test(d), c: hwColor(it, k), ring: W.f, s: W.s, gold: W.f >= 1, ok: !!(now || it).done }; }      // for My account: the same record as in the player
  function hwBig(h, i) {                                   // the record in the "well done" card: the ring runs up to where the week is now
    var it = h.items[i], W = hwWk(it, h.date), e = el("span", "dt big1" + (it.done ? " ok" : "") + (W.f >= 1 ? " wkd" : "")), C = 2 * Math.PI * 19.5; e.innerHTML = hwDisc(it, i); e.setAttribute("aria-hidden", "true"); e.style.setProperty("--td", (100 * hwTd(i, it)).toFixed(1) + "%");
    var r = e.querySelector(".r1"), put = function (f) { r.style.strokeDasharray = (f * C).toFixed(1) + " " + C.toFixed(1); r.style.opacity = f ? 1 : 0; }; put(0); setTimeout(function () { put(W.f); }, 160); return e;
  }
  var hwOp = { key: "", on: false, n: -1, t: 0 };
  function hwCirc(h, i, o, max) {                          // -> the circles: { k, e }; at: the one on the page; more: the button for the rest of a long list
    var n = h.items.length, from = n > max ? Math.max(0, Math.min(n - max, i - (max >> 1))) : 0, to = Math.min(n, from + max), out = { all: [], at: null, more: null };
    for (var k = from; k < to; k++) { var x = h.items[k], e = el("button", "dt" + (x.done ? " ok" : "") + (k === i ? " at" : ""));
      e.innerHTML = hwDisc(x, k); e.title = x.t; e.setAttribute("aria-label", "Homework " + (k + 1) + (x.done ? ", done: " : ": ") + x.t);
      if (k === i) out.at = e; out.all.push({ k: k, e: e }); }
    if (n > max) { out.more = el("button", "dt mr", "+" + (n - max)); out.more.setAttribute("aria-label", "All " + n + " lines"); out.more.onclick = function () { hwSheet(i, undefined, o); }; } return out;
  }
  // The middle of a circle is today and starts open every morning; the ring around it is the week and stays (30 Dec 2026, Alex: "i know the homework resets each day but we need to still make the students feel acomplished and see that progress").
  // While they play, the middle fills from the bottom: today's part of the line, in seconds, so it moves every five of them.
  function hwTd(i, it) { if (it.done) return 1; var K = hwKeys(it); if (!K.length) return hwFar2(i, it).f; var kn = hwKeyOn(it), on = kn && !((it.pp || {})[kn.id] || {}).ok ? Math.min(1, (hwKeySecs(i, kn.id).t || 0) / hwShare(it)) : 0; return Math.min(1, (hwPartsOk(it) + on) / hwShareOf(it)); }
  function hwRing(c) { var h = hwGet(); if (h) c.all.forEach(function (x) { x.e.style.setProperty("--td", (100 * hwTd(x.k, h.items[x.k])).toFixed(1) + "%"); var y = h.items[x.k], W = hwWk(y, h.date), r = x.e.querySelector(".r1"), C = 2 * Math.PI * 19.5; r.style.strokeDasharray = (W.f * C).toFixed(1) + " " + C.toFixed(1); r.style.opacity = W.f ? 1 : 0; x.e.classList.toggle("wkd", W.f >= 1); x.e.title = y.t + (y.done ? ". Done today" : "") + (W.s ? ". " + W.s.charAt(0).toUpperCase() + W.s.slice(1) : ""); }); }
  function hwBubble(box, i, o, p) {                        // p: the parts of the bar, already working (hwBar). Every circle opens where it stands; the one being played is open from the start, unless this student closed it
    var h = hwGet(), it = h.items[i], c = hwCirc(h, i, o, innerWidth < 1160 ? 6 : innerWidth < 1240 ? 8 : 10), tail = el("span", "dtl"), nt = el("span", "nt2"), word = el("button", "wd", "Planner"), btns = [p.extra, p.b].filter(Boolean), steps = box.classList.contains("steps"), g = it.go || {}, key = h.id + "_" + i, earned = hwGoal(it) ? hwSteps(it).filter(function (v) { return hwGot(it, v); }).length : 0, shut = lsg("aam-hw-shut") === "1", cells = [];
    if (hwOp.key !== key) hwOp = { key: key, on: p.extra || !shut ? i : -1, n: earned, t: 0 }; else if (earned > hwOp.n) { hwOp.n = earned; if (hwOp.on !== i) { hwOp.on = i; hwOp.t = Date.now() + 7000; setTimeout(function () { if (hwOp.key === key && hwOp.t && Date.now() >= hwOp.t - 50) { hwOp.on = -1; hwOp.t = 0; fire("aam-hw-change"); } }, 7050); } }      // a new speed: it opens by itself to show it, and closes again
    box.classList.add("dots"); box.classList.toggle("many", c.all.length > 7); if (steps && !g.bars && !(+g.times > 1) && !hwKeys(it).length) p.t.classList.add("off"); var lad = box.querySelector(".aam-hwl"); box.innerHTML = ""; nt.setAttribute("role", "status"); box.appendChild(nt); word.setAttribute("aria-label", "Planner: all your homework"); word.setAttribute("aria-haspopup", "dialog"); word.onclick = function () { hwSheet(i, undefined, o); }; box.appendChild(word);
    c.all.forEach(function (x) {
      var op = el("span", "dop"), mid = el("span", "dmd"), k = x.k, y = h.items[k], act = []; op.appendChild(x.e);
      if (k === i) { mid.appendChild(p.t); if (lad) mid.appendChild(lad); act = btns; }
      else { var tx = el("span", "nm"), W = hwWk(y, h.date).s, sy = [y.done && hwDaily(y) ? "done today \u2713" : "", W].filter(Boolean).join("  \u00b7  "); if (sy) tx.appendChild(el("small", "", sy.charAt(0).toUpperCase() + sy.slice(1))); tx.appendChild(el("span", "", y.t)); mid.appendChild(tx); var l = hwLinks(h, k, y), a = null; if (l.length === 1) { a = el("a", "d", y.done ? "Again" : "Practice"); a.href = l[0][1]; } else if (l.length) { a = el("button", "d", "Practice"); a.onclick = function () { hwSheet(i, k, o); }; } else if (!y.done) { a = el("button", "d", "Done"); a.onclick = function () { hwTick(k, true).catch(function () { hwSheet(i, undefined, o); }); }; } if (a) { a.classList.add("oth"); act = [a]; } }
      op.appendChild(mid); act.forEach(function (b) { op.appendChild(b); }); box.appendChild(op); cells.push({ k: k, op: op, mid: mid, act: act, e: x.e });
      x.e.onclick = function () { hwOp.t = 0; var on = hwOp.on === k ? -1 : k; if (k === i) lss("aam-hw-shut", on < 0 ? "1" : null); set(on, true); box.__show(); ga("aam_hw_bubble", { open: on < 0 ? 0 : 1, own: k === i ? 1 : 0 }); };
      op.onkeydown = function (e) { if (e.key === "Escape" && hwOp.on === k) { set(-1, true); x.e.focus({ preventScroll: true }); } };
    });
    if (c.more) box.appendChild(c.more); box.appendChild(tail);
    var set = function (n, moved) { hwOp.on = n; cells.forEach(function (x) { var on = x.k === n; x.op.classList.toggle("on", on); x.op.classList.toggle("mv", on && !!moved); x.mid.hidden = !on; x.e.setAttribute("aria-expanded", String(on)); x.act.forEach(function (b) { b.hidden = !on; }); if (x.k === i && p.b) { (on ? x.op : tail).appendChild(p.b); p.b.hidden = false; } }); tail.hidden = n >= 0 || !p.b; };
    var was = box.__show; box.__show = function () { was(); var st = p.t.querySelector(".s>span:last-child"); st.textContent = st.textContent.replace(/^\s*·\s*/, "").replace(/^[a-z]/, function (c) { return c.toUpperCase(); }); hwRing(c); var said = hwNoted.t > Date.now(); nt.textContent = said ? hwNoted.s : ""; nt.hidden = !said; word.hidden = said; var P = p.t.querySelector(".p"); p.t.classList.toggle("two", P.clientHeight > 24); }; set(hwOp.on); box.__show();
  }
  // "Is this your homework?": one row, with the likeliest line and Yes. Every other line is behind one button. (It was a wall of boxes with a list inside that had to be scrolled.)
  function hwAskBar(box, ask, pick) {                      // pick(i): the line, or -1: not homework
    var h = hwGet(); if (!h || !ask.length) { box.hidden = true; return; } hwCss(); var one = h.items[ask[0]], w = el("span", "w"), yes = el("button", "d", "Yes"), oth = el("button", "no", ask.length > 1 ? "Another line" : "No"); box.hidden = false; box.className = "aam-hwb slim askb"; box.innerHTML = "";
    w.appendChild(el("span", "q", "Is this your homework?")); w.appendChild(el("span", "p", one.t)); box.appendChild(w); yes.setAttribute("aria-label", "Yes: " + one.t); yes.onclick = function () { pick(ask[0]); }; box.appendChild(oth); box.appendChild(yes);
    oth.onclick = function () { if (ask.length < 2) return pick(-1);
      var d = el("dialog", "aam-hwd askd"), hd = el("div", "hd"), x = hwX(function () { d.close(); }), ul = el("ul"); d.setAttribute("aria-label", "Which homework is this?"); hd.appendChild(el("b", "", "Which homework is this?")); hd.appendChild(el("span")); hd.appendChild(x); d.appendChild(hd);
      ask.concat(-1).forEach(function (k) { var li = el("li"), b = el("button", "row" + (k < 0 ? " none" : ""), k < 0 ? "It isn\u2019t homework" : h.items[k].t); b.onclick = function () { d.close(); pick(k); }; li.appendChild(b); ul.appendChild(li); }); d.appendChild(ul);
      d.addEventListener("close", function () { d.remove(); }); d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", ""); d.tabIndex = -1; d.focus({ preventScroll: true }); };
  }
  function hwBar(box, i, o) {
    var h = hwGet(), it = h && h.items[i]; o = o || {}; if (!it) { box.hidden = true; return; } hwCss(); if (o.slim) return hwSlim(box, i, o);
    box.hidden = false; box.className = "aam-hwb" + (hwLis ? " lis" : ""); box.innerHTML = "";
    var t = el("button", "t"), s = el("span", "s"), m = el("span"), app = (it.go || {}).to === "app", b = el("button", "d" + (it.done ? " nx" : o.check ? " ck" : "")), nx = hwNext(i), need = hwNeed(it) / 60, gate = !!it.go && it.go.to !== "none";
    s.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>'; s.appendChild(el("span", "", "Homework " + (i + 1) + " of " + h.items.length)); s.appendChild(m);
    var show = function () {
      box.classList.toggle("tight", !app && (!!(it.pp || it.tk) || it.done && !!o.check)); box.classList.toggle("lis", hwLis);
      if (hwNoted.t > Date.now()) { m.textContent = (box.classList.contains("tight") && innerWidth <= 480 ? "" : "· ") + hwNoted.s; m.className = "nt"; return; } m.className = "";
      var dl = hwDaily(it), n = Math.floor((dl ? hwDay(i) : hwTotal(i)) / 60), FF = hwFar2(i, it), mins = FF.s, said = hwSay0(it, dl ? hwDay(i + "h") : hwHeard(i), true); if (dl && it.done && !(hwGoal(it) && hwAtGoal(it))) { var W = hwWk(it, h.date).s; m.textContent = "· done today ✓" + (W ? "  ·  " + W : ""); return; }
      if (hwGoal(it)) { m.textContent = "· " + (hwAtGoal(it) ? "goal reached ★" : it.done ? "done ✓" : hwReps(it) > 1 ? (it.n || 0) + " of " + hwReps(it) + " times" + (mins ? "  \u00b7  " + mins : "") : mins + (FF.full && o.check && !hwNoMic() ? ". Now Test" : "")); return; }
      if (hwKeys(it).length && !it.done) { m.textContent = "\u00b7 " + mins + (FF.full && o.check && !hwNoMic() ? ". Now Test" : ""); return; }      // the minutes on this line today: the same ones that finish it
      if (!it.done && (it.pp || it.tk) && !app) { m.textContent = "· " + ((it.pn || []).length > 1 ? hwPartsOk(it) + " of " + it.pn.length + hwWord(it) + " · " : "passed ✓ ") + mins; return; }
      m.textContent = it.done ? (said ? "· " + said.replace(/( at \d+ bpm|, best take.*)$/, "") : "") : app ? "· " + [hwReps(it) > 1 ? (it.n || 0) + " of " + hwReps(it) + " rounds" : it.tk ? "round finished \u2713" : "", hwOne(it) ? "answer today\u2019s question" : mins + (FF.full && !it.tk ? ". Now finish a round" : "")].filter(Boolean).join("  \u00b7  ") : gate && o.check && hwReps(it) > 1 ? "· " + (it.n || 0) + " of " + hwReps(it) + " times" + (mins ? "  \u00b7  " + mins : "") : gate ? "· " + mins + (FF.full && o.check && !hwNoMic() && !it.tk ? ". Now Test" : it.best ? " · " + it.best + "%" : "") : n ? "· " + n + " min" : "";
      if (!it.done && !o.check && !app) b.classList.toggle("off", !hwMay(it, dl ? hwDay(i) : hwTotal(i)));
    };
    t.appendChild(s); t.appendChild(el("span", "p", it.t)); t.setAttribute("aria-label", "Homework list. Now: " + it.t); t.setAttribute("aria-haspopup", "dialog"); t.onclick = function () { hwSheet(i); };
    var nm = hwNoMic() && !!o.practice, CK = nm ? "Practice" : "Test", ck0 = nm ? o.practice : o.check;
    b.textContent = it.done ? (nx >= 0 ? "Next ›" : "See all") : o.check ? CK : "Done"; if (it.done && nx >= 0) b.setAttribute("aria-label", "Next homework: " + h.items[nx].t); show();
    b.onclick = function () {
      if (it.done) return hwGo(i); if (o.check) return ck0();
      hwTick(i, true).then(function () { ga("aam_hw_done", { how: "self", minutes: Math.round(hwTotal(i) / 60) }); }, function (e) { m.textContent = e && e.message === "early" ? "· Practice it " + need + " min first" : "· Not saved. Try again."; });
    };
    if (hwGoal(it) && o.tempo) {                           // the steps under the line: a tap sets the speed. Above the clean speed the button is Check me again, also when the week is done
      var climbing = function () { return o.check && !nm && !hwAtGoal(it) && o.now() > hwClean(it); }, put = function () {
        var ck = o.check && (!it.done || climbing()); b.className = "d" + (ck ? " ck" : it.done ? " nx" : ""); b.textContent = ck ? CK : it.done ? (nx >= 0 ? "Next ›" : "See all") : "Done"; if (it.done && !ck && nx >= 0) b.setAttribute("aria-label", "Next homework: " + h.items[nx].t); else b.removeAttribute("aria-label");
        var was = box.querySelector(".aam-hwl"), l = hwLadder(it, o.now(), function (v) { o.tempo(v); ga("aam_hw_step_tap", { bpm: v }); }); var foc = was ? [].indexOf.call(was.children, document.activeElement) : -1; if (was) was.replaceWith(l); else box.appendChild(l); if (foc >= 0) l.children[foc].focus({ preventScroll: true }); };
      var plain1 = b.onclick, show1 = show; b.onclick = function () { if (it.done && climbing()) return o.check(); plain1(); }; show = function () { show1(); put(); }; box.classList.add("steps");
    }
    if (it.done && o.check && !nm && !hwGoal(it) && nx >= 0) { var ck2 = el("button", "d", "Test"); ck2.setAttribute("data-a", "more"); ck2.onclick = function () { o.check(); }; }      // done is no reason to stop: play it again, faster
    var pg = el("i", "pg"), pg1 = el("b"), show2 = show; pg.setAttribute("aria-hidden", "true"); pg.appendChild(pg1); show = function () { show2(); var x = hwFar2(i, it); pg1.style.width = (100 * x.f).toFixed(1) + "%"; pg.hidden = hwOne(it) || !hwNeed(it); box.classList.toggle("idle", !!x.idle); }; box.appendChild(pg); show();
    box.appendChild(t); if (o.extra) box.appendChild(o.extra); if (ck2) box.appendChild(ck2); if (!app || it.done) box.appendChild(b); if (box.classList.contains("steps")) show(); box.__show = show;      // an app marks its own line when a round is finished
    if (o.dots) hwBubble(box, i, o, { t: t, extra: o.extra, more: ck2, b: !app || it.done ? b : null });
  }
  window.addEventListener("aam-hw-tick", function () { [].forEach.call(document.querySelectorAll(".aam-hwb"), function (b) { if (b.__show) b.__show(); }); });
  var hwOn = day(); function hwMidnight() { if (day() === hwOn) return; hwOn = day(); fire("aam-hw-change"); }      // a page left open overnight: yesterday's ticks come off
  document.addEventListener("visibilitychange", function () { if (!document.hidden) hwMidnight(); }); window.addEventListener("aam-hw-tick", hwMidnight);
  // theory, ear training and sight-reading: the same bar above the app, when the newest planner has a line for it
  function hwAppBar() {
    if (!PAGE_TOOL || PAGE_TOOL === "player" || !signedHere() && !planHere()) return;
    var tries = 0, wait = setInterval(function () {
      var root = document.getElementById(PAGE_TOOL === "sight" ? "aam-sight" : "aam-cards"); if (!root && ++tries < 60) return; clearInterval(wait); if (!root) return;
      var box = document.getElementById("aam-hw-app") || el("div"), at = -1; box.id = "aam-hw-app"; box.hidden = true; root.parentNode.insertBefore(box, root);
      var put = function () { var h = hwGet(), k = at >= 0 && h && h.items[at] && (h.items[at].go || {}).app === PAGE_TOOL ? at : hwLine(PAGE_TOOL); at = k; var sl = root.__slot, fr = sl && root.classList.contains("fx"); if (fr) { box.hidden = true; hwBar(sl, k, { dots: true, slim: innerWidth < 760, tight: 98 }); } else { if (sl) { sl.hidden = true; sl.innerHTML = ""; } hwBar(box, k); } };
      window.addEventListener("aam-hw-slot", put); window.addEventListener("resize", function () { var n = innerWidth < 760; if (n !== was) { was = n; put(); } }); var was = innerWidth < 760; put(); window.addEventListener("aam-hw-change", put); hwList().then(put);
    }, 250);
  }

  // ---- the made-up week (test copy): nine moments of it, to see what a student sees from day to day
  if (WK) (function () {
    var D0 = (function () { var x = new Date(); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; })(), at = function (n) { var x = new Date(D0); x.setDate(x.getDate() + n); return day(x.getTime()); };
    var S = [["Monday, after the lesson", 0, 0, "A new planner. Everything is open."], ["Monday, halfway", 0, .5, "Two scales played, theory finished. The first circle is half full."], ["Monday evening", 0, 1, "Four of the twelve scales and theory are done for today."], ["Tuesday morning", 1, 0, "The ticks are gone, the rings stayed."], ["Tuesday evening", 1, 1, "Everything daily is done. Eight of twelve scales."],
      ["Wednesday evening", 2, 1, "All twelve scales this week: that ring is closed."], ["Friday evening", 4, 1, "London Bridge is clean at 80. Next is the goal."], ["Sunday evening", 6, 1, "Every ring is closed."], ["Monday, the next lesson", 7, 0, "A new planner, new rings. What was finished is off the list."]];
    var KS = [["k0", "k5", "k7", "k10"], ["k2", "k3", "k9", "k8"], ["k4", "k1", "k11", "k6"], ["k0", "k5", "k7", "k10"], ["k2", "k3", "k9", "k8"], [], ["k4", "k1", "k11", "k6"]], TH = [0, 1, 2, 4, 6], SI = [0, 1, 3, 4, 6].slice(1).concat(2), BR = { 1: 70, 2: 70, 3: 80, 4: 80, 6: 90 };
    function make(n) {
      var s = S[n - 1], last = s[2] ? s[1] : s[1] - 1, had = function (l) { return l.filter(function (d) { return d <= last; }).sort().map(at); }, it = [], kd = {}, clean = 0, bd = []; WK.n = n; WK.date = at(s[1]);
      if (n === 9) it = [{ t: "Major scales, all 12 keys, from memory", go: { to: "tune", slug: "sax-welcome-alto-major-chr" } }, { t: "Jingle Bells at 100", go: { to: "tune", slug: "sax-beginner-alto-jingle-bells", bpm: 100 } }, { t: "Theory: one round", go: { to: "app", app: "theory" } }, { t: "Sight-reading: one line", go: { to: "app", app: "sight" } }];
      else {
        for (var d = 0; d <= last; d++) { KS[d].forEach(function (k) { (kd[k] = kd[k] || []).push(at(d)); }); if (BR[d]) { clean = BR[d]; bd.push(at(d)); } } var pp = { d: WK.date }; if (s[2] === .5) { kd = { k0: [at(0)], k5: [at(0)] }; pp.k0 = pp.k5 = { ok: true, n: 1 }; clean = 0; } else if (s[2]) KS[s[1]].forEach(function (k) { pp[k] = { ok: true, n: 1 }; });
        it = [{ t: "Major scales, all 12 keys", go: { to: "tune", slug: "sax-welcome-alto-major-chr" }, kd: kd, pp: pp, days: s[2] === .5 ? [] : had([0, 1, 2, 3, 4, 6]), how: "passed" }, { t: "London Bridge at 90", go: { to: "tune", slug: "sax-beginner-alto-london-bridge", bpm: 90 }, from: 55, clean: clean || (last >= 0 && s[2] !== .5 ? 55 : 0), days: bd, how: "passed" }, { t: "Theory: one round", go: { to: "app", app: "theory" }, days: had(TH), how: "passed" }, { t: "Sight-reading: one line", go: { to: "app", app: "sight" }, days: had(SI), how: "passed" }, { t: "Bring your band folder", go: { to: "none" }, done: last >= 6 }];
        it.forEach(function (x) { if (x.days && x.days.length) x.done = true; ["clean", "days"].forEach(function (f) { if (!x[f] || !x[f].length && f === "days") delete x[f]; }); });
      }
      WK.mem = {}; jput("aam-hw", { id: "sample-week", date: n === 9 ? at(7) : at(0), title: "A made-up week", at: Date.now(), seen: true, items: it });
    }
    make(WK.n);
    var box = el("div"), put = function (n, first) {
      if (!first) make(n); box.innerHTML = ""; var s = S[n - 1], b1 = el("button", "", "\u2039"), b2 = el("button", "", "\u203a"), w = el("div"); b1.setAttribute("aria-label", "The moment before"); b2.setAttribute("aria-label", "The next moment"); b1.disabled = n < 2; b2.disabled = n > 8; b1.onclick = function () { put(n - 1); }; b2.onclick = function () { put(n + 1); };
      w.appendChild(el("b", "", s[0])); w.appendChild(el("span", "", s[3])); box.appendChild(b1); box.appendChild(w); box.appendChild(b2); if (!first) { try { history.replaceState(null, "", location.href.replace(/([?&]week=)\d/, "$1" + n)); } catch (e) {} fire("aam-hw-change"); }
    };
    var st = document.createElement("style"); st.textContent = "#aam-week{position:fixed;z-index:99990;left:12px;bottom:calc(96px + env(safe-area-inset-bottom,0px));display:grid;grid-template-columns:44px minmax(0,1fr) 44px;align-items:center;width:min(400px,calc(100vw - 24px));box-sizing:border-box;padding:6px;border-radius:18px;background:#15181d;color:#fff;box-shadow:0 14px 34px -10px rgba(10,20,30,.6);font:500 13.5px/1.35 Inter,system-ui,sans-serif;text-align:center}#aam-week b{display:block;font:600 15px/1.3 Poppins,Inter,sans-serif;color:#ecc871}#aam-week span{color:#dfe6ec}#aam-week button{all:unset;box-sizing:border-box;width:44px;height:44px;border-radius:12px;font:600 24px/42px Poppins,sans-serif;text-align:center;cursor:pointer;color:#fff}#aam-week button:hover{background:#2a313a}#aam-week button:disabled{opacity:.25;cursor:default}#aam-week button:focus-visible{outline:3px solid #1da1f2}";
    box.id = "aam-week"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "A made-up week"); var go = function () { document.head.appendChild(st); document.body.appendChild(box); put(WK.n, true); }; if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  })();

  // ---- Firebase, shared with the account code on the sight-reading and My account pages (same app name, so the same sign-in)
  var fb = null, user = null, ready = null, readyGo = null;
  ready = new Promise(function (r) { readyGo = r; });
  // Google's sign-in code, from Google; if this connection can't reach it (22 Dec 2026: a phone on 5G), the copy in the repository, which comes
  // from the same place as this page. One load for the whole page: the same function is in sight/sight.html and account/header.js, keep them alike.
  function fbFiles() {
    if (window.__aamFb) return window.__aamFb;
    var G = "https://www.gstatic.com/firebasejs/12.0.0/", C = ["https://raw.githubusercontent.com/Alien136/aam-tunes/main/account/firebase-12.0.0.js", "https://cdn.jsdelivr.net/gh/Alien136/aam-tunes@main/account/firebase-12.0.0.js"];
    var soon = function (p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error("timeout")); }, ms); })]); };
    var copy = function (i) {
      return soon(fetch(C[i]).then(function (r) { if (!r.ok) throw new Error("copy " + r.status); return r.text(); }), 15000)
        .then(function (t) { return import(URL.createObjectURL(new Blob([t], { type: "text/javascript" }))); })
        .then(function (m) { return { App: m, A: m, F: m, from: "copy", storage: function () { return Promise.resolve(m); } }; })
        .catch(function (e) { if (i + 1 < C.length) return copy(i + 1); throw e; });
    };
    var p = window.__aamFb = soon(Promise.all([import(G + "firebase-app.js"), import(G + "firebase-auth.js"), import(G + "firebase-firestore.js")]), 6000)
      .then(function (m) { return { App: m[0], A: m[1], F: m[2], from: "google", storage: function () { return import(G + "firebase-storage.js"); } }; })
      .catch(function (e) {
        try { if (window.gtag) window.gtag("event", "aam_acct_backup", { why: String(e && e.message || e).slice(0, 80) }); } catch (x) {}
        return copy(0);
      });
    p.catch(function () { if (window.__aamFb === p) window.__aamFb = null; });      // the next try starts again
    return p;
  }
  function load() {
    if (fb) return fb;
    fb = fbFiles().then(function (m) {
      var app = (m.App.getApps ? m.App.getApps() : []).filter(function (a) { return a.name === "aam-sight"; })[0] || m.App.initializeApp(CFG, "aam-sight");
      var o = { A: m.A, F: m.F, auth: m.A.getAuth(app), db: m.F.getFirestore(app) };
      m.A.onAuthStateChanged(o.auth, function (u) { if (u && u.emailVerified && !claim(u.uid)) return; user = u && u.emailVerified ? u : null; readyGo(user); if (user) { flush(); hwFlush(); } fire("aam-acct-user"); });
      return o;
    });
    fb.catch(function () { fb = null; readyGo(null); });
    return fb;
  }
  // One computer, more than one student. "aam-owner" is the account whose progress is on this device; someone else signing in starts clean (22 Dec 2026; the same rule as acctClaim / acctWipe in
  // sight/sight.html). Since 30 Dec 2026 (Alex, with two sisters on one computer: "we need to make sure ... they dont leak across different accounts on the same computer") the scanned pieces and
  // what belongs to them are put aside with their owner instead of staying in view, and come back when that student signs in. Nothing is deleted.
  //   "aam-mine-of"            whose scans are in the player now ("" or missing: nobody's yet; the first one to sign in has them)
  //   "aam-mymusic@<uid>"      a student's scans while someone else is here, in the browser's large store
  //   "aam-own@<uid>"          their small things: which scan is which homework, minutes not yet sent, the key each exercise was left in
  //   "aam-mine-old"           the scans that were here before the rule: nobody knows whose they are, so the next student is asked once, and can take theirs
  var MKEY = "aam-mymusic", OWN = ["aam-hw-map", "aam-hw-loose", "aam-hw-band", "aam-hw-q", "aam-usage-q", "aam-keys", "aam-play-as", "aam-hw-seen", "aam-speed"], mineRun = Promise.resolve(false);
  var lsg = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, lss = function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  function kv(fn) { return new Promise(function (res, rej) { try { var o = indexedDB.open("aam-player", 1); o.onupgradeneeded = function () { o.result.createObjectStore("kv"); }; o.onerror = function () { rej(o.error); };
    o.onsuccess = function () { try { var tx = o.result.transaction("kv", "readwrite"), rq = fn(tx.objectStore("kv")); tx.oncomplete = function () { o.result.close(); res(rq && rq.result); }; tx.onerror = tx.onabort = function () { o.result.close(); rej(tx.error); }; } catch (e) { rej(e); } }; } catch (e) { rej(e); } }); }
  var mineObj = function (s) { try { var v = JSON.parse(s || "null"); return v && v.order && v.tunes ? v : null; } catch (e) { return null; } };
  function mineGet(k) { return kv(function (st) { return st.get(k); }).catch(function () { return null; }).then(function (s) { return mineObj(typeof s === "string" && s ? s : lsg(k)); }); }
  function minePut(k, v) {                                 // -> true once it is really kept
    var none = !v || !v.order.length, s = none ? null : JSON.stringify(v);
    if (none) { lss(k, null); return kv(function (st) { return st.delete(k); }).then(function () { return true; }, function () { return true; }); }
    return kv(function (st) { return st.put(s, k); }).then(function () { lss(k, null); return true; }, function () { return lss(k, s); });
  }
  function mineJoin(a, b) { if (!a || !b) return a || b; b.order.forEach(function (s) { if (!a.tunes[s]) { a.tunes[s] = b.tunes[s]; a.order.push(s); } }); if (b.scans) { a.scans = a.scans || {}; Object.keys(b.scans).forEach(function (s) { if (!a.scans[s]) a.scans[s] = b.scans[s]; }); } return a; }
  var plus = function (a, b) { if (typeof a === "number" && typeof b === "number") return a + b; if (a && b && typeof a === "object" && typeof b === "object") { Object.keys(b).forEach(function (k) { a[k] = k in a ? plus(a[k], b[k]) : b[k]; }); return a; } return a; };
  function ownOut(uid) { var o = {}; OWN.forEach(function (k) { var v = lsg(k); if (v !== null) o[k] = v; lss(k, null); }); if (uid) lss("aam-own@" + uid, JSON.stringify(o)); }
  function ownIn(uid) {
    var o = jget("aam-own@" + uid) || {}; OWN.forEach(function (k) { if (!(k in o)) return; var now = lsg(k); if (now === null) return lss(k, o[k]);
      if (/-q$|-loose$/.test(k)) try { lss(k, JSON.stringify(plus(JSON.parse(now), JSON.parse(o[k])))); } catch (e) {} }); lss("aam-own@" + uid, null);      // minutes practiced before signing in are added, not swapped
  }
  function mineSync() {                                    // what is in view belongs to whoever is signed in -> true when the scans in view changed
    var who = signedHere() ? lsg("aam-owner") || "" : "", of = lsg("aam-mine-of") || "";
    var first = lsg("aam-mine-old") === null ? mineGet(MKEY).then(function (v) { var s = {}; ((v && v.order) || []).forEach(function (x) { s[x] = ((v.tunes[x] || {}).title || "A piece").slice(0, 80); }); lss("aam-mine-old", JSON.stringify({ s: s, asked: {} })); }) : null;
    if (who === of || !who && !of) return mineRun = mineRun.then(function () { return first; }).then(function () { return false; });
    if (of) ownOut(of); if (who) ownIn(who); lss("aam-mine-of", who || null);
    return mineRun = mineRun.then(function () { return first; }).then(function () { return Promise.all([mineGet(MKEY), of ? mineGet(MKEY + "@" + of) : null, who ? mineGet(MKEY + "@" + who) : null]); }).then(function (a) {
      var now = a[0], next = of ? a[2] : mineJoin(now, a[2]), had = !!(now && now.order.length), will = !!(next && next.order.length);
      if (!of) return !a[2] ? false : minePut(MKEY, next).then(function (ok) { return ok ? minePut(MKEY + "@" + who, null).then(function () { return true; }) : false; });      // nobody's until now: they stay, with what this student had put aside
      if (!had && !will) return false;
      return (had ? minePut(MKEY + "@" + of, mineJoin(now, a[1])) : Promise.resolve(true)).then(function (ok) {      // put aside first, and only then taken out of view
        if (!ok) { lss("aam-mine-of", of); return false; } lss("aam-mine-away", !who && had ? "1" : null); return minePut(MKEY, next).then(function () { return who ? minePut(MKEY + "@" + who, null) : null; }).then(function () { return had || will; }); });
    }).catch(function () { return false; });
  }
  // The scans from before: the other student here is asked which are theirs. Asked by itself once; after that "Missing a scan?" under their list, or /play/?missing=1, asks again (31 Dec 2026: one tap on
  // "None are mine" used to be the last word, and a piece could stay out of reach in another student's list)
  function mineSay(t, sub) {
    hwCss(); var d = el("dialog", "aam-hwd askd mined"), hd = el("div", "hd"), ok = el("button", "go", "OK"); d.setAttribute("aria-label", t); hd.appendChild(el("b", "", t)); d.appendChild(hd); sub.forEach(function (x) { d.appendChild(el("p", "", x)); }); var gap = el("p", "", ""); d.appendChild(gap);
    ok.onclick = function () { d.close(); }; d.addEventListener("close", function () { d.remove(); }); d.appendChild(ok); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  function mineLink() {                                    // only where there is something to look through
    var n = 0, w = setInterval(function () { var l = document.querySelector('#aam-play [data-r="lib-list"]'); if (!l && ++n < 60) return; clearInterval(w); if (!l || document.querySelector(".aam-missing")) return;
      var b = el("button", "aam-missing", "Missing a scan?"); b.type = "button"; b.style.cssText = "display:block;margin:10px 0 4px;padding:10px 0;border:0;background:none;color:inherit;font:600 14px/1.3 inherit;text-decoration:underline;text-align:left;cursor:pointer"; b.onclick = function () { mineAsk(true); }; l.parentNode.insertBefore(b, l.nextSibling); }, 250);
  }
  function mineAsk(again) {
    var u = lsg("aam-mine-of"), old = jget("aam-mine-old"); if (PAGE_TOOL !== "player") return;
    if (!u) { if (again) mineSay("Sign in first", ["Sign in to your own account on this computer, then open this page again."]); return; } old = old || { s: {} }; if (!again && !Object.keys(old.s || {}).length) return; var all = [];
    try { for (var k = 0; k < localStorage.length; k++) all.push(localStorage.key(k)); } catch (e) {}
    Promise.all([mineGet(MKEY), kv(function (st) { return st.getAllKeys(); }).catch(function () { return []; })]).then(function (a) {
      var here = a[0] || { order: [], tunes: {} }, ks = all.concat(a[1]).filter(function (x, i, l) { return typeof x === "string" && x.indexOf(MKEY + "@") === 0 && x !== MKEY + "@" + u && l.indexOf(x) === i; });
      return Promise.all(ks.map(mineGet)).then(function (vs) {
        var rows = []; vs.forEach(function (v, i) { ((v && v.order) || []).forEach(function (s) { if ((old.s || {})[s] && !here.tunes[s]) rows.push({ s: s, k: ks[i], v: v, t: (v.tunes[s] || {}).title || old.s[s] }); }); });
        if (!rows.length) { if (again) mineSay("No other scans to choose from", [here.order.length ? "In your list on this device: " + here.order.map(function (s) { return (here.tunes[s] || {}).title || "A piece"; }).join(", ") + "." : "Your list on this device is empty.", "Scans stay on the computer, tablet or phone they were made on. Look there too, or scan the page again."]); return; }
        mineLink(); if (!again && (old.asked || {})[u] || document.querySelector("dialog.mined")) return;
        hwCss(); var d = el("dialog", "aam-hwd askd mined"), hd = el("div", "hd"), ul = el("ul"), ok = el("button", "go"), said = function () { var n = ul.querySelectorAll("input:checked").length; ok.textContent = n ? n === 1 ? "This one is mine" : "These " + n + " are mine" : "None are mine"; }; d.setAttribute("aria-label", "Are any of these yours?");
        hd.appendChild(el("b", "", "Are any of these yours?")); d.appendChild(hd); d.appendChild(el("p", "", "They were scanned on this computer before each student had their own list. The rest stay with whoever else uses it."));
        rows.forEach(function (x) { var li = el("li"), l = el("label", "row"), c = el("input"); c.type = "checkbox"; c.onchange = said; x.c = c; l.appendChild(c); l.appendChild(el("span", "", x.t)); li.appendChild(l); ul.appendChild(li); }); d.appendChild(ul); d.appendChild(ok); said();
        ok.onclick = function () { ok.disabled = true; var mine = rows.filter(function (x) { return x.c.checked; }), vsNow = {}; old.got = old.got || {}; mine.forEach(function (x) { var both = !!old.got[x.s], t1 = x.v.tunes[x.s], sc = t1 && t1.scanId; here.tunes[x.s] = t1; here.order.push(x.s); if (sc && x.v.scans && x.v.scans[sc]) { here.scans = here.scans || {}; here.scans[sc] = x.v.scans[sc]; if (!both) delete x.v.scans[sc]; } old.got[x.s] = 1; if (both) return; delete x.v.tunes[x.s]; x.v.order = x.v.order.filter(function (y) { return y !== x.s; }); vsNow[x.k] = x.v; });
          old.asked = old.asked || {}; old.asked[u] = 1; var end = function () { lss("aam-mine-old", JSON.stringify(old)); d.close(); }; if (!mine.length) return end();
          minePut(MKEY, here).then(function (kept) { if (!kept) { ok.disabled = false; return; } return Promise.all(Object.keys(vsNow).map(function (k) { return minePut(k, vsNow[k]); })).then(function () { end(); if (!again) return location.reload(); var q = new URLSearchParams(location.search); q.delete("missing"); q.delete("t"); q.set("tune", mine[0].s); location.href = location.pathname + "?" + q; }); }); };      // looked for on purpose: the page opens on it
        d.addEventListener("cancel", function (e) { e.preventDefault(); }); d.addEventListener("close", function () { d.remove(); }); document.body.appendChild(d); if (d.showModal) d.showModal(); else d.setAttribute("open", "");
      });
    }).catch(function () {});
  }
  function claim(uid) {
    if (window.__aamSwap) return false;
    var o = lsg("aam-owner"); lss("aam-acct", "1");
    if (o && o !== uid) {
      window.__aamSwap = true; lss("aam-owner", uid); if (!lsg("aam-mine-of")) lss("aam-mine-of", o); var run = mineSync();      // what waits to be sent goes aside with its owner before anything is cleared
      try {
        ["aam-sight", "aam-cards", "aam-ear", "aam-scan-pass", "aam-hw", "aam-met-songs", "aam-met-log", "aam-met-pending", "aam-q", "aam-today-cheer", "aam-lv-later", "aam-inst"].forEach(function (k) { localStorage.removeItem(k); });
        var l = JSON.parse(localStorage.getItem("aam-library") || "null");
        if (l && l.all) localStorage.setItem("aam-library", JSON.stringify({ pdfs: [], all: true, last: null, keys: l.keys && l.keys.all ? { all: l.keys.all } : {} })); else localStorage.removeItem("aam-library");
      } catch (e) {}
      run.then(function () { location.reload(); }); return false;
    }
    if (!o) lss("aam-owner", uid);
    mineSync().then(function (ch) { if (ch && PAGE_TOOL === "player") location.reload(); else mineAsk(/[?&]missing=1(&|$)/.test(location.search)); });
    return true;
  }
  window.addEventListener("storage", function (e) { if (e.key === "aam-owner" && e.oldValue && e.newValue !== e.oldValue && (PAGE_TOOL || /^\/account(\/|$)/.test(P))) location.reload(); });   // signed out in another tab: this one lets go too
  if (!signedHere() && PAGE_TOOL === "player" && /[?&]missing=1(&|$)/.test(location.search)) mineRun.then(function () { mineSay("Sign in first", ["Sign in to your own account on this computer, then open this page again."]); });
  if (!signedHere() || lsg("aam-owner") && lsg("aam-mine-of") && lsg("aam-owner") !== lsg("aam-mine-of")) mineSync().then(function (ch) { if (ch && PAGE_TOOL === "player") location.reload(); });
  function leave() {                                       // before signing out: minutes, booklets and theory scores into the account -> true once all of it is there
    return me().then(function (u) {
      if (!u) return false;
      var get = function (k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
      return fb.then(function (o) {
        var lib = get("aam-library"), F = o.F, sets = [["theory", get("aam-cards")], ["ear", get("aam-ear")]].filter(function (x) { return !!x[1]; });
        return hwFlush().then(flush).then(function () { if (Object.keys(getQ()).length) return flush(); }).then(function () {
          if (Object.keys(getQ()).length) return false;
          return API.libPut(lib || {}, {}).then(function () { return API.libGet(); }).then(function (have) {
            return !!have && ((lib && lib.pdfs) || []).every(function (id) { return !id || id === "all" || (have.pdfs || {})[id]; });
          });
        }).then(function (ok) {
          if (!ok || !sets.length) return ok;
          return Promise.all(sets.map(function (x) { var th = F.doc(o.db, "users", u.uid, "data", x[0]); return F.getDoc(th).then(function (d) {
            var r = d.exists() ? (d.data() || {}).v || {} : {}, v = JSON.parse(JSON.stringify(x[1]));
            ["best", "miss", "clr", "th", "now"].forEach(function (f) { v[f] = v[f] || {}; Object.keys(r[f] || {}).forEach(function (k) { v[f][k] = Math.max(v[f][k] || 0, r[f][k] || 0); }); });
            return F.setDoc(th, { v: v, t: F.serverTimestamp() });
          }); })).then(function () { return true; });
        });
      });
    }).catch(function () { return false; });
  }
  function me() { if (user) return Promise.resolve(user); if (!signedHere()) return Promise.resolve(null); load(); return Promise.race([ready, new Promise(function (r) { setTimeout(function () { r(user); }, 6000); })]); }
  function fire(name) { try { window.dispatchEvent(new Event(name)); } catch (e) {} }

  // ---- sending the pile: increments, so two devices never overwrite each other
  var sending = false, sent = Promise.resolve();
  function flush() {
    if (sending) return sent;
    if (!user || !fb || navigator.onLine === false) return Promise.resolve();       // offline: the minutes stay on the device
    var q = getQ(), days = Object.keys(q); if (!days.length) return Promise.resolve();
    sending = true; putQ({});                              // taken off the pile now; put back if the account can't be reached
    return sent = fb.then(function (o) {
      var F = o.F, uid = user.uid;
      return Promise.all(days.map(function (d) {
        var e = q[d], out = { t: F.serverTimestamp() };
        Object.keys(e).forEach(function (k) {
          if (k === "tunes") { out.tunes = {}; Object.keys(e.tunes).forEach(function (s) { out.tunes[s] = F.increment(Math.round(e.tunes[s])); }); }
          else if (TOOLS.indexOf(k) >= 0 || k === "scans") out[k] = F.increment(Math.round(e[k]));
        });
        return F.setDoc(F.doc(o.db, "users", uid, "days", d), out, { merge: true }).then(function () { days = days.filter(function (x) { return x !== d; }); }, function () {});
      })).then(function () { if (days.length) throw new Error("not saved"); });      // the days that are in stay in: only the others go back on the pile
    }).catch(function () { var now = getQ(); days.forEach(function (d) { var a = now[d] = now[d] || {}, b = q[d]; Object.keys(b).forEach(function (k) {
        if (k === "tunes") { a.tunes = a.tunes || {}; Object.keys(b.tunes).forEach(function (s) { a.tunes[s] = (a.tunes[s] || 0) + b.tunes[s]; }); } else a[k] = (a[k] || 0) + b[k]; }); });
      putQ(now); }).then(function () { sending = false; });
  }

  // ---- the practice meter: every 5 seconds, on a tool page, while the student is practicing
  var busy = {}, lastInput = 0, STEP = 5, idleSaid = false;
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (ev) { window.addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true }); });
  // Keep the screen on (24 Dec 2026, Alex, practicing his homework: "my screen almost went to sleep"). In every app and on My account, from the first touch, for as
  // long as the band plays, the microphone listens or they touch the page; ten quiet minutes later the phone may sleep again. A phone can still say no (low battery).
  var wake = { lock: null, asking: false, at: 0 }, WAKE_PAGE = !!PAGE_TOOL || /^\/account(\/|$)/.test(location.pathname);
  function wakeOn() {
    if (!WAKE_PAGE || document.hidden || wake.lock || wake.asking || !navigator.wakeLock) return; wake.asking = true;
    navigator.wakeLock.request("screen").then(function (l) { wake.asking = false; wake.lock = l; l.addEventListener("release", function () { if (wake.lock === l) wake.lock = null; }); }, function () { wake.asking = false; });
  }
  function wakeTouch() { wake.at = Date.now(); wakeOn(); }
  ["pointerdown", "touchend", "click", "keydown"].forEach(function (e) { window.addEventListener(e, wakeTouch, { passive: true, capture: true }); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - wake.at < 600000) wakeOn(); });
  setInterval(function () { if (busyTool()) wake.at = Date.now(); if (Date.now() - wake.at < 600000) wakeOn(); else if (wake.lock) { var l = wake.lock; wake.lock = null; l.release().catch(function () {}); } }, 15000);
  function busyTool() { var k = Object.keys(busy); return k.length ? busy[k[0]] : null; }
  setInterval(function () {
    if (document.hidden) return;
    var b = busyTool(), tool = b ? b.tool : PAGE_TOOL; if (!tool) return;
    if (!b && Date.now() - lastInput > 60000) { if (!idleSaid) { idleSaid = true; fire("aam-hw-tick"); } return; }        // a page left open is not practice, and the bar says that it is not counting
    idleSaid = false;
    add(tool, STEP, b && b.label);
  }, STEP * 1000);
  setInterval(function () { if (user) { flush(); hwFlush(); } }, 60000);
  document.addEventListener("visibilitychange", function () { if (document.hidden && user) { flush(); hwFlush(); } });

  // ---- The level path (27 Dec 2026, Alex, after a new student finished one level test and was left on that page: "we need to have new students be prompted to keep testing on every skill"). Three tests: theory (it asks the
  // instrument and needs no microphone, so it is first), ear training, sight-reading. levels(): what is found so far, from this device and the account. path(here, first): the card a test ends with, one button to the
  // next one; after the last, the three levels and the way to today's practice. Sight-reading is left out for an instrument it does not have.
  var LVT = /[?&]beta(=|&|$)/.test(location.search), LVW = "https://alexattardmusic.com", LVS = { alto: "sax", tenor: "sax", flute: "flute", clarinet: "clarinet" }, lvAcct = {}, lvAsked = null;
  var LV = [{ k: "theory", key: "aam-cards", name: "Theory", say: "theory", how: "About 3 minutes.", href: LVW + "/theory/" + (LVT ? "?beta" : "") }, { k: "ear", key: "aam-ear", name: "Ear training", say: "ear training", how: "Turn your sound on. About 3 minutes.", href: LVW + (LVT ? "/theory/?beta&ear" : "/ear-training/") },
    { k: "sight", key: "aam-sight", name: "Sight-reading", say: "sight-reading", how: "Get your instrument ready. About 1 minute.", href: LVW + "/sight/" + (LVT ? "?beta" : "") }];
  function lvOf(k, v) {
    if (!v) return 0; if (k === "sight") return v.placed || v.total ? (+(v.level || {})[LVS[v.inst] || "sax"] || 0) + 1 : 0;
    var n = 0; ["th", "now"].forEach(function (f) { Object.keys(v[f] || {}).forEach(function (i) { n = Math.max(n, +v[f][i] || 0); }); }); return n;
  }
  function levels() {
    var got = LV.map(function (x) { return { k: x.k, name: x.name, say: x.say, how: x.how, href: x.href, level: Math.max(lvOf(x.k, jget(x.key)), signedHere() ? lvAcct[x.k] || 0 : 0) }; }), inst = "";
    ["aam-cards", "aam-ear"].forEach(function (k) { var m = jget(k); if (!inst && m && Object.keys(m.th || {}).length) inst = (m.set || {}).inst || ""; });
    return got.filter(function (x) { return x.k !== "sight" || x.level || !inst || LVS[inst]; });
  }
  function levelsLoad() {                                  // levels found on another device: asked once, before the student gets to the end of a test
    if (lvAsked) return lvAsked; if (!signedHere() || !levels().some(function (x) { return !x.level; })) return Promise.resolve(levels());
    return lvAsked = me().then(function (u) { return !u ? null : Promise.all([API.dataGet("theory"), API.dataGet("ear"), fb.then(function (o) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid)); }).then(function (d) { return d.exists() ? (d.data() || {}).sight : null; })]).then(function (r) { LV.forEach(function (x, i) { lvAcct[x.k] = Math.max(lvAcct[x.k] || 0, lvOf(x.k, r[i])); }); }); }).catch(function () { lvAsked = null; }).then(levels);
  }
  function path(here, first) {
    var L = levels(), left = L.filter(function (x) { return !x.level && x.k !== here; }), n = L.length - left.length, next = left[0]; if (!next && !first) return null;
    if (!document.getElementById("aam-lvp-css")) { var c = el("style"); c.id = "aam-lvp-css"; c.textContent = ".aam-lvp{display:grid;gap:12px;width:100%;box-sizing:border-box;padding:14px;border-radius:14px;background:#f1f8fd;border:1px solid #d6e6f2;text-align:center;font:400 15px/1.4 Inter,system-ui,sans-serif;color:#14171a}.aam-lvp b{display:block;font:700 17px/1.3 Poppins,Inter,sans-serif}.aam-lvp .s{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px}.aam-lvp .s span{display:grid;justify-items:center;align-content:start;gap:5px;font:600 13.5px/1.2 Inter,system-ui,sans-serif;color:#5b7083}.aam-lvp .s i{box-sizing:border-box;width:38px;height:38px;border-radius:50%;border:2px dashed #a9c3d6;display:grid;place-items:center;font:700 16px/1 Poppins,sans-serif;font-style:normal;background:#fff}.aam-lvp .s .ok{color:#14171a}.aam-lvp .s .ok i{border:0;background:#12805c;color:#fff}.aam-lvp .s .nx{color:#0c77ba}.aam-lvp .s .nx i{border:2px solid #0c77ba}.aam-lvp a{box-sizing:border-box;min-height:54px;padding:6px 16px;border-radius:12px;background:#0c77ba;color:#fff!important;font:700 17px/1.2 Inter,system-ui,sans-serif;text-decoration:none!important;display:grid;place-items:center}.aam-lvp a:focus-visible{outline:3px solid #1da1f2;outline-offset:2px}"; document.head.appendChild(c); }
    var b = el("div", "aam-lvp"), s = el("div", "s"), h = el("div"), inn = signedHere(), a = el("a", "", next ? "Find my " + next.say + " level" : inn ? "See what to do today" : "Save my levels");
    L.forEach(function (x) { var ok = x.level || x.k === here, e = el("span", ok ? "ok" : x === next ? "nx" : ""); e.appendChild(el("i", "", ok ? String(x.level || "\u2713") : "?")); e.appendChild(document.createTextNode(x.name)); e.setAttribute("aria-label", x.name + (ok ? ", level " + (x.level || "found") : ", not found yet")); s.appendChild(e); });
    h.appendChild(el("b", "", next ? n + " of " + L.length + " levels found" : "All your levels are found")); h.appendChild(document.createTextNode(next ? "Next is " + next.say + ". " + next.how : inn ? "Your daily questions and practice now fit you." : "A free account keeps them on every device."));
    a.href = next ? next.href : LVW + "/account/" + (LVT ? "?beta" : ""); a.setAttribute("data-lv", next ? next.k : "done"); a.addEventListener("click", function () { try { if (window.gtag) window.gtag("event", "aam_level_path", { from: here, to: next ? next.k : "done", found: n }); } catch (e) {} });
    b.appendChild(s); b.appendChild(h); b.appendChild(a); return b;
  }

  // An account from an email address alone (28 Dec 2026, Alex: "when they press practice they need an email"). The password is made here, long and random, and nobody keeps it: "Forgot password" sets one later.
  // -> { state: "new" } or { state: "has" } (that address has an account). The email that goes out confirms the address and opens the plan.
  function join(email, f) {
    var b = new Uint8Array(24); crypto.getRandomValues(b); var pass = "aA1-" + [].map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    return load().then(function (o) { return o.A.createUserWithEmailAndPassword(o.auth, email, pass).then(function (c) {
      return o.A.updateProfile(c.user, { displayName: "there" }).catch(function () {}).then(function () { return planMake(c.user, f); }).then(function (ok) { if (ok) return; planMake.off = false;      // the plan's own email went with it; from an older service, the plain confirmation goes out
        return c.user.getIdToken(true).then(function (tok) { var fd = new FormData(); fd.append("kind", "verify"); fd.append("token", tok); if (/[?&]beta(=|&|$)/.test(location.search)) fd.append("test", "1"); return fetch(SERVICE + "/account-mail", { method: "POST", body: fd, keepalive: true }); }).then(function (r) { if (!r.ok) throw new Error("mail"); }).catch(function () { return o.A.sendEmailVerification(c.user).catch(function () {}); }); })
        .then(function () { return { state: "new" }; });
    }, function (e) { if (e && e.code === "auth/email-already-in-use") return { state: "has" }; throw e; }); });
  }
  function joined() {                                      // has the address been confirmed since? -> true: this device is signed in from now on
    if (signedHere()) return Promise.resolve(true);
    return load().then(function (o) { var u = o.auth.currentUser; return new Promise(function (r) { if (u) return r(u); var off = o.A.onAuthStateChanged(o.auth, function (x) { r(x); if (off) off(); }); }); })
      .then(function (u) { return !u ? false : u.reload().then(function () { if (!u.emailVerified) return false; return u.getIdToken(true).then(function () { if (!claim(u.uid)) return false; user = u; try { localStorage.setItem("aam-acct", "1"); } catch (e) {} fire("aam-acct-user"); if (window.__aamHeader) window.__aamHeader(); return true; }); }); }).catch(function () { return false; });
  }

  var API = {
    v: 1, join: join, joined: joined, wake: function () { try { fetch(SERVICE + "/").catch(function () {}); } catch (e) {} },
    levels: levels, levelsLoad: levelsLoad, path: path, levelSeen: function (k, v) { lvAcct[k] = Math.max(lvAcct[k] || 0, +v || 0); },
    busy: function (tool, what, on, label) { var k = tool + ":" + what; var was = !!busyTool(); if (on) { busy[k] = { tool: tool, label: label || "" }; if (tool === "player") hwPlays(label); } else delete busy[k]; if (was !== !!busyTool()) fire("aam-hw-tick"); },
    count: function (what) { add(what, 1); if (user) flush(); },
    user: me,
    libGet: function () { return me().then(function (u) { if (!u) return null; return fb.then(function (o) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "data", "library")); }).then(function (d) { return d.exists() ? d.data() : {}; }); }).catch(function () { return null; }); },
    libPut: function (lib, titles) {                         // the booklets this device has unlocked, joined to the account's (never "all": the teacher code stays on its device)
      return me().then(function (u) {
        if (!u || !lib) return;
        var ids = (lib.pdfs || []).filter(function (x) { return x && x !== "all"; }), keys = {}; Object.keys(lib.keys || {}).forEach(function (k) { if (k !== "all") keys[k] = lib.keys[k]; });
        return API.libGet().then(function (have) {
          if (!have) return;                                   // the account couldn't be read: writing now would replace what is in it
          var pdfs = have.pdfs || {}, changed = false;
          ids.forEach(function (id) {                          // titles[id] = { title, first }: what My account shows, and the tune its Open button starts on
            var t = (titles || {})[id] || {}, was = pdfs[id];
            if (!was) { pdfs[id] = { title: t.title || id, first: t.first || "", at: Date.now() }; changed = true; }
            else if ((t.title && was.title !== t.title) || (t.first && was.first !== t.first)) { was.title = t.title || was.title; was.first = t.first || was.first || ""; changed = true; }
          });
          var kk = have.keys || {}; Object.keys(keys).forEach(function (k) { if (kk[k] !== keys[k]) { kk[k] = keys[k]; changed = true; } });
          if (!changed) return;
          return fb.then(function (o) { return o.F.setDoc(o.F.doc(o.db, "users", u.uid, "data", "library"), { pdfs: pdfs, keys: kk, t: o.F.serverTimestamp() }); });
        });
      }).catch(function () {});
    },
    // -> what is saved; null = nothing saved yet; undefined = the account couldn't be read (then nothing may be written over it)
    dataGet: function (name) { return me().then(function (u) { if (!u) return undefined; return fb.then(function (o) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "data", name)); }).then(function (d) { return d.exists() ? (d.data() || {}).v || null : null; }); }).catch(function () { return undefined; }); },
    dataPut: function (name, obj) { return me().then(function (u) { if (!u) return; return fb.then(function (o) { return o.F.setDoc(o.F.doc(o.db, "users", u.uid, "data", name), { v: JSON.parse(JSON.stringify(obj)), t: o.F.serverTimestamp() }); }); }).catch(function () {}); },
    scanPass: function () {                                  // the free scanner for a signed-in, confirmed student: the service checks the sign-in and answers with a pass
      return me().then(function (u) {
        if (!u) return null;
        return u.getIdToken().then(function (tok) {
          var fd = new FormData(); fd.append("token", tok);
          return fetch(SERVICE + "/account-pass", { method: "POST", body: fd }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.ok && j.pass ? j.pass : null; });
        });
      }).catch(function () { return null; });
    },
    usage: function (n) {                                    // the last n days from the account, newest first: [{ day, player, theory, ear, sight, scans, tunes }]
      return me().then(function (u) {
        if (!u) return null;
        var list = []; for (var i = 0; i < (n || 7); i++) list.push(day(Date.now() - i * 86400000));
        return fb.then(function (o) { return Promise.all(list.map(function (d) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "days", d)).then(function (x) { var v = x.exists() ? x.data() : {}; v.day = d; return v; }, function () { return { day: d }; }); })); });
      }).catch(function () { return null; });
    },
    pending: function () { return getQ(); },
    mine: mineSync, speed: SPEED, scans: function () { return mineGet(MKEY).then(function (v) { return v ? v.order.map(function (s) { return { slug: s, title: (v.tunes[s] || {}).title || "A piece" }; }) : []; }); }, hw: { music: hwMusic, rec: hwRec, markKeys: hwMarkKeys, wkKeys: hwWkKeys, wk: hwWk, quota: hwShareOf, nextKey: hwNextKey, free: true, loose: hwLoose, daily: hwDaily, view: hwView, today: hwDay, days: hwDays, tally: hwTally, week: hwWeek, dots: hwDots, passed: hwPassed, stored: function (i) { var n = jget("aam-hw"); return n && n.items && n.items[i]; }, get: hwGet, list: hwList, keep: hwKeep, open: hwOpened, at: function () { return hwAt; }, sheet: hwSheet, askBar: hwAskBar, set: function (s, i) { hwSet(s, i); hwAt = i >= 0 ? i : -1; setTimeout(function () { fire("aam-hw-at"); }, 0); }, now: hwNow, total: hwTotal, tick: hwTick, heard: hwHeard, hear: hwHear, note: hwNote, lis: hwListening, rhythm: function (t) { t = String(t || ""); return /sixteenth|\b16ths?\b/i.test(t) ? 4 : /quarter[- ]?notes?\b|\bquarters\b/i.test(t) ? 1 : 2; }, noMic: hwNoMic, listen: hwListen, take: hwTake, partsOk: hwPartsOk, left: hwLeft, row: hwRow, pick: hwPick, reps: hwReps, round: hwRound, asked: hwAsked, one: hwOne, may: hwMay, say: hwSay, need: hwNeed, pass: hwPass, goal: hwGoal, steps: hwSteps, speed: hwSpeed, begin: hwBegin, up: hwUp, far: hwFar, links: hwLinks, next: hwNext, sheet: hwSheet, css: hwCss, bar: hwBar, sync: function () { return me().then(function (u) { return u ? Promise.all([flush(), hwFlush()]) : null; }); }, key: function (i) { var h = hwGet(); return h ? hwKey(h, i) : ""; } },
    flush: flush,
    leave: leave,
    signOut: function () { user = null; }
  };
  window.AAM_ACCT = API;
  if (PAGE_TOOL && signedHere()) { load(); if (PAGE_TOOL !== "player") levelsLoad(); }                     // tool pages: sign-in state and the pile, as early as possible
  hwAppBar();
  fire("aam-acct-ready");
})();

// ---- the reward (27 Dec 2026, Alex: "shouldn't we get rewarded with a sound bite or an explosion of confetti when I get the questions correct"). AAM_CHEER(1, button): a right answer, a few pieces from the
// button and two soft notes that climb a step with every right answer in a row. 2: five in a row. 3: the day's question, a finished round, today all done: the whole screen. Every piece is drawn here: gold, blue and
// white paper and small notes. { soft: true } (ear training): no pitch, so it can't disturb what they are listening for. Off: localStorage "aam-mute" = "1" (the sound, the small speaker beside the cards), "aam-cheer" = "0" (the confetti). Less motion asked for: sound only.
(function () {
  "use strict"; if (window.AAM_CHEER) return; var AC = null, cv = null, ctx, bits = [], raf = 0, lastT = 0, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)"), COL = ["#e2b552", "#f3d486", "#1677bd", "#7cc6f4", "#15181d", "#ffffff"], STEP = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  function on() { try { return localStorage.getItem("aam-cheer") !== "0"; } catch (e) { return true; } }
  function note(t, hz, v, len) { [[1, 1], [2, .28], [3.01, .1]].forEach(function (h) { var o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = hz * h[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * h[1], t + .006); g.gain.exponentialRampToValueAtTime(.0004, t + len / h[0]); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + len + .02); }); }
  function shimmer(t, v, len) { var n = Math.floor(AC.sampleRate * len), b = AC.createBuffer(1, n, AC.sampleRate), c = b.getChannelData(0), i, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); for (i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); s.buffer = b; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(8200, t + len); g.gain.value = v; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); }
  function sound(k, run, soft) {
    try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== "running") AC.resume(); var t = AC.currentTime + .01, hz = function (n) { return 523.25 * Math.pow(2, n / 12); };
      if (soft && k < 3) { shimmer(t, k === 2 ? .5 : .3, k === 2 ? .4 : .22); return; }
      if (k === 1) { var a = STEP[Math.min(run || 0, 7)]; note(t, hz(a), .1, .22); note(t + .075, hz(a + 7), .12, .4); }
      else if (k === 2) [0, 4, 7, 12].forEach(function (n, i) { note(t + i * .065, hz(n), .12, .5); }); else { [0, 4, 7, 12, 16].forEach(function (n, i) { note(t + i * .08, hz(n), .12, .9); }); note(t + .44, hz(19), .1, 1.2); shimmer(t + .3, .16, .7); } } catch (e) {}
  }
  function size() { var d = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function piece(x, y, vx, vy, big) { bits.push({ x: x, y: y, vx: vx, vy: vy, w: 5 + Math.random() * (big ? 6 : 4), h: 8 + Math.random() * (big ? 8 : 5), a: Math.random() * 6.3, va: (Math.random() - .5) * 11, tilt: Math.random() * 6.3, c: COL[Math.random() * COL.length | 0], k: Math.random() < .2 ? 1 : 0, life: 0, max: big ? 2.6 : 1.05, big: big }); }
  function frame(now) {
    var dt = Math.min(.033, (now - lastT) / 1000 || .016); lastT = now; ctx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter(function (b) { b.life += dt; b.vx *= 1 - 1.9 * dt; b.vy = Math.min(b.vy + 1150 * dt, b.big ? 330 : 420); b.x += (b.vx + Math.sin(b.life * 5 + b.tilt) * 26) * dt; b.y += b.vy * dt; b.a += b.va * dt; if (b.life > b.max || b.y > innerHeight + 30) return false;
      ctx.save(); ctx.globalAlpha = Math.min(1, (b.max - b.life) / .35); ctx.translate(b.x, b.y); ctx.fillStyle = b.c; ctx.strokeStyle = b.c;
      if (b.k) { ctx.rotate(Math.sin(b.a) * .5); ctx.beginPath(); ctx.ellipse(0, 5, 4.4, 3.2, -.35, 0, 7); ctx.fill(); ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(3.7, 4); ctx.lineTo(3.7, -9); ctx.quadraticCurveTo(8, -6, 7, -1); ctx.stroke(); } else { ctx.rotate(b.a); ctx.scale(1, Math.max(.15, Math.abs(Math.cos(b.life * 7 + b.tilt)))); ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); if (b.c === "#ffffff") { ctx.lineWidth = .7; ctx.strokeStyle = "#c5d6e3"; ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); } }
      ctx.restore(); return true; });
    if (bits.length) raf = requestAnimationFrame(frame); else { raf = 0; cv.remove(); cv = null; }
  }
  window.AAM_CHEER = function (k, el, o) {
    o = o || {}; var mute = false; try { mute = localStorage.getItem("aam-mute") === "1"; } catch (e) {} if (!o.mute && !mute) sound(k, o.run, o.soft); if (o.still || !on()) return; try { if (navigator.vibrate) navigator.vibrate(k === 1 ? 8 : k === 2 ? [8, 40, 12] : [10, 50, 10, 50, 24]); } catch (e) {} if (still && still.matches) return;
    if (!cv) { cv = document.createElement("canvas"); cv.setAttribute("aria-hidden", "true"); cv.id = "aam-cheer"; cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:2147483600;pointer-events:none"; document.body.appendChild(cv); ctx = cv.getContext("2d"); size(); }
    var i, b = el && el.getBoundingClientRect ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight * .4, width: 0, height: 0 }, x = b.left + b.width / 2, y = b.top + b.height / 2, n = o.n || (k === 1 ? 16 : k === 2 ? 46 : 70);      /* n: a bigger moment asks for more */
    for (i = 0; i < n; i++) { var a = -Math.PI / 2 + (Math.random() - .5) * (k === 1 ? 2.5 : 2.9), v = (k === 1 ? 230 : 330) + Math.random() * (k === 1 ? 210 : 420); piece(x + (Math.random() - .5) * b.width * .7, y, Math.cos(a) * v, Math.sin(a) * v, k > 1); }
    if (k === 3) for (i = 0; i < 80; i++) piece(Math.random() * innerWidth, -20 - Math.random() * innerHeight * .5, (Math.random() - .5) * 90, 60 + Math.random() * 120, true);
    if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
  };
})();

// ---- the bottom bar on phones (24 Dec 2026, Alex sent a recording of X: "when I start scrolling the menus hide - produces a home button on the left and a
// new tweet button on the right"). At rest: five places to go. Scrolling down it folds into Home on the left and the one gold thing to do on the right; scrolling up, or
// the top or the end of the page, brings it back. Only for a signed-in student, only on a phone, and never while they play: a round, a line, a take or homework in progress
// has the whole screen. The play-along keeps its own play bar.
(function () {
  "use strict";
  if (window.__aamDock) return; window.__aamDock = true;
  var BT = /[?&]beta(=|&|$)/.test(location.search), Q = BT ? "?beta" : "", W = "https://alexattardmusic.com", path = location.pathname, ear = /[?&]ear(=|&|$)/.test(location.search), here = /^\/account/.test(path) ? "home" : /^\/theory/.test(path) ? (ear ? "ear" : "theory") : /^\/ear-training/.test(path) ? "ear" : /^\/sight/.test(path) ? "sight" : "";
  // The rest of the website (test copy first): the menu bar slides away going down and comes back going up; in its place Menu and the one thing to do on that page. Not on the
  // play-along and the scanner's form pages, which fill the screen themselves, and never in the page editor.
  var OWN = /^\/(play|thank-you)(\/|$)/.test(path) || /elementor-preview|preview=true/.test(location.search), QUIET = /^\/(contact|events|starter-pack|student-login|scan|privacy-policy|gig)/.test(path), site = !here && BT && !OWN; if (!here && !site) return;
  var I = function (d) { return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + "</svg>"; };
  function initial() { var n = ""; try { n = localStorage.getItem("aam-acct-name") || ""; } catch (e) {} return n ? n.charAt(0).toUpperCase().replace(/[&<>"']/g, "") : I('<circle cx="12" cy="8" r="4"/><path d="M4 20c1.500-4 4.500-6 8-6s6.500 2 8 6"/>'); }
  // The icons (27 Dec 2026, Alex: "make the icons feel premium and expensive"): solid shapes cut like the applied markers on a watch, satin silver on the bar, polished gold for the page you are on. "k" is what is cut out of
  // the metal, "b" the part that lies behind. The same four drawings stand on the cards of My account (account/page.html).
  var G = function (d) { return '<svg class="gi" viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">' + d + "</svg>"; };
  var GG = function (s) { return '<b class="ic">' + s + s.replace('class="gi"', 'class="gi au"') + "</b>"; };      // silver, and the same drawing in gold over it: the gold rises when the place is pressed
  var ITEMS = [["home", "Home", W + "/account/" + Q, ""], ["play", "Play", W + "/play/" + (BT ? "?player=test&beta" : ""), G('<path d="M10.400 7.700c0-.9.6-1.700 1.500-1.900l9.300-2.200c1.200-.3 2.400.6 2.400 1.900v14.200c0 2.300-1.900 4-4.100 4s-3.700-1.300-3.700-3.100 1.700-3.400 3.900-3.400c.6 0 1.200.1 1.700.3v-7.300l-8.800 2.100v9.300c0 2.300-1.900 4-4.100 4s-3.700-1.300-3.700-3.100 1.700-3.400 3.900-3.400c.6 0 1.200.1 1.700.3z"/>')],
    ["theory", "Theory", W + "/theory/" + Q, G('<path class="b" d="M10.600 3.200l9.900 1.500c1.600.2 2.700 1.700 2.500 3.300l-1.700 11.200"/><rect x="5" y="6.200" width="13.600" height="18.600" rx="3"/><g class="k"><ellipse cx="10.700" cy="18.400" rx="2.500" ry="1.850" transform="rotate(-20 10.700 18.400)"/><path d="M12 10.300h1.300v8H12z"/></g>')],
    ["ear", "Ear", W + (BT ? "/theory/?beta&ear" : "/ear-training/"), G('<path d="M14.200 2.800c5.200 0 8.800 3.600 8.800 8.500 0 3.600-1.800 5.500-3.500 7.200-1.300 1.300-1.900 2.200-2.300 3.700-.6 2.200-2.300 3.500-4.600 3.500-3 0-5-2.200-5-5.100 0-1.300.4-2 .4-3.300 0-1.900-2.100-3.100-2.100-6.200 0-4.900 3.400-8.300 8.300-8.300z"/><path class="ks" d="M9.900 11.400c0-2.600 1.800-4.400 4.300-4.400s4.400 1.700 4.400 4.200c0 3-3.300 3.200-3.300 5.900 0 1.600-1 2.500-2.400 2.500"/>')],
    ["sight", "Reading", W + "/sight/" + Q, G('<path d="M14 6.300c6 0 10 4.500 11.300 6.300.6.9.6 1.900 0 2.800C24 17.200 20 21.700 14 21.700S4 17.200 2.700 15.400c-.6-.9-.6-1.900 0-2.800C4 10.800 8 6.300 14 6.300z"/><circle class="k" cx="14" cy="14" r="4.700"/><circle cx="14" cy="14" r="2.300"/>')]];
  var css = document.createElement("style"); css.textContent =
    "#aam-dock{display:none}@media (max-width:759px){#aam-dock.on{display:block;position:fixed;z-index:60;left:14px;right:14px;bottom:calc(12px + env(safe-area-inset-bottom));height:62px;pointer-events:none;font-family:Inter,Figtree,system-ui,sans-serif}body.aam-docked:not(.aam-site-dock){padding-bottom:96px}}" +
    "#aam-dock *{box-sizing:border-box}#aam-dock nav{position:absolute;inset:0;pointer-events:auto;background:#15181d;border:1px solid #465160;border-radius:999px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));padding:4px 8px;overflow:hidden;box-shadow:0 10px 30px rgba(21,24,29,.28)}" +
    "#aam-dock a{display:grid;justify-items:center;align-content:center;gap:3px;min-height:54px;color:#c9d3de;text-decoration:none;font-size:11.5px;font-weight:600;line-height:1;-webkit-tap-highlight-color:transparent}#aam-dock nav a[aria-current]{color:#f0cd7d}#aam-dock a:focus-visible{outline:3px solid #1da1f2;outline-offset:-3px;border-radius:999px}" +
    "#aam-dock .do{position:absolute;right:0;bottom:0;height:62px;min-width:132px;max-width:62%;padding:0 26px;border-radius:999px;background:#e2b552;color:#15181d;font-size:17px;font-weight:700;box-shadow:0 10px 30px rgba(21,24,29,.28);opacity:0;visibility:hidden;transform:scale(.8)}" +
    "#aam-dock.fold .do{opacity:1;visibility:visible;transform:none;pointer-events:auto}" +
    "body.aam-site-dock .aamr-bar{display:none!important}#aam-dock.site:not(.fold) nav,#aam-dock.rest .do{opacity:0;visibility:hidden;transform:translateY(20px)}#aam-dock.site .mn{all:unset;box-sizing:border-box;cursor:pointer;display:grid;place-items:center;width:54px;height:54px;color:#fff;border-radius:999px;-webkit-tap-highlight-color:transparent}#aam-dock.site .mn:focus-visible{outline:3px solid #1da1f2;outline-offset:-3px}#aam-dock.site nav{right:calc(100% - 62px);padding:4px;grid-template-columns:54px}#aam-dock.site .do{min-width:180px;max-width:calc(100% - 74px);white-space:nowrap}@media (max-width:359px){#aam-dock.site .do{padding:0 18px}}body:has(#aam-hw-app:not([hidden])) #aam-new:not(.up){visibility:hidden;transform:translate(-50%,-160px)}" +
    "@media (max-width:759px){.aam-slide.aam-off{transform:translateY(-102%)!important}@media (prefers-reduced-motion:no-preference){.aam-slide{transition:transform .22s cubic-bezier(.2,.8,.2,1)!important}}}" +
    "#aam-new{all:unset;box-sizing:border-box;cursor:pointer;position:fixed;z-index:1001;left:50%;top:calc(var(--aam-top,64px) + 10px);transform:translate(-50%,-160px);visibility:hidden;display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:calc(100vw - 32px);padding:0 20px;border-radius:999px;background:#1766a6;color:#fff;font:700 16px/1.2 Inter,Figtree,system-ui,sans-serif;white-space:nowrap;box-shadow:0 8px 24px rgba(21,24,29,.3)}#aam-new.on{visibility:visible;transform:translate(-50%,0)}#aam-new.up{top:calc(10px + env(safe-area-inset-top))}#aam-new:focus-visible{outline:3px solid #e9b949;outline-offset:2px}" +
    "@media (prefers-reduced-motion:no-preference){#aam-new{transition:transform .28s cubic-bezier(.2,.8,.2,1),top .22s cubic-bezier(.2,.8,.2,1),visibility .28s}#aam-dock.site nav{transition:opacity .16s,transform .22s cubic-bezier(.2,.8,.2,1)}}" +
    "@media (prefers-reduced-motion:no-preference){#aam-dock nav{transition:right .22s cubic-bezier(.2,.8,.2,1)}#aam-dock .do{transition:opacity .16s,transform .22s cubic-bezier(.2,.8,.2,1)}}";
  // App mode on phones (27 Dec 2026, Alex: "why not just open into the app", "combine the A bubble with this menu on the bottom", "nothing cut off"): the app starts right under the menu bar and
  // uses the whole width; the page's title and explanation come after it. The bottom bar is flat on the edge of the screen, and its first place is the student.
  if (here) css.textContent += "@media (max-width:759px){.elementor:has(> .aamr-tool){display:flex;flex-direction:column}.elementor > .aamr-row.aamr-tool.aamr-tool{order:1;padding:0!important;margin:0!important}.elementor > .aamr-tool .elementor-container,.elementor > .aamr-tool .elementor-column,.elementor > .aamr-tool .elementor-widget-wrap,.elementor > .aamr-tool .elementor-widget,.elementor > .aamr-tool .elementor-widget-container{padding:0!important;margin:0!important;max-width:none!important;width:100%!important}.elementor > .aamr-tool ~ *{order:3}.elementor > .aamr-full:first-child{order:2}" +
    "#aam-dock.on{left:0;right:0;bottom:0;height:calc(56px + env(safe-area-inset-bottom))}#aam-dock.flat nav{border:0;border-top:1px solid #333c47;border-radius:0;box-shadow:none;padding:0 4px env(safe-area-inset-bottom)}#aam-dock.flat a{min-height:56px;gap:4px}" +
    // The fold (27 Dec 2026, Alex: "make the motion look more expensive"): one black shape that draws itself in to a circle while the first place glides into it; the other four leave one after the other, and the gold
    // button grows out of the right. Only clip-path, transform and opacity move, so a phone keeps it smooth. --e is the curve a phone's own sheets use; --s goes a little past and settles.
    "#aam-dock.flat{--e:cubic-bezier(.32,.72,0,1);--s:cubic-bezier(.3,1.35,.5,1);--sb:env(safe-area-inset-bottom)}#aam-dock.flat nav{background:none;border:0;overflow:visible;pointer-events:none}#aam-dock.flat nav a{pointer-events:auto;position:relative}" +
    "#aam-dock .bg,#aam-dock .rg{position:absolute;pointer-events:none}#aam-dock .bg{left:0;right:0;top:-12px;bottom:-70px;background:linear-gradient(#242a32,#15181d 46px);clip-path:inset(12px 0 0 0 round 0px)}#aam-dock.fold .bg{clip-path:inset(0 calc(100% - 70px) calc(82px + var(--sb)) 14px round 28px)}#aam-dock .rg{left:14px;top:-12px;width:56px;height:56px;box-sizing:border-box;border-radius:50%;border:1px solid #465160;box-shadow:0 10px 30px rgba(21,24,29,.28);opacity:0}#aam-dock.fold .rg{opacity:1}" +
    "#aam-dock .gi{display:block;width:27px;height:27px;margin:-1px 0 -2px;overflow:visible;fill:url(#aam-ag);filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}#aam-dock .gi .k{fill:#15181d}#aam-dock .gi .ks{fill:none;stroke:#15181d;stroke-width:1.7;stroke-linecap:round}#aam-dock .gi .b{fill:none;stroke:#8893a0;stroke-width:1.7;stroke-linecap:round}#aam-dock .av{display:grid;place-items:center;width:26px;height:26px;margin:-1px 0;border-radius:50%;background:linear-gradient(150deg,#fbe9b4,#e2b552 38%,#b98a34 72%,#e9c36b);color:#15181d;font-size:14px;font-weight:700;line-height:1}#aam-dock nav a[aria-current] .av{box-shadow:0 0 0 2px #fff}#aam-dock.fold nav a[aria-current] .av{box-shadow:0 0 0 0 #fff}#aam-dock.fold .av{transform:scale(1.31)}" +
    "#aam-dock.flat.fold nav a:first-of-type{transform:translate(calc(38.8px - 10vw),-4.2px)}#aam-dock.flat.fold nav a:first-of-type span{opacity:0}#aam-dock.flat.fold nav a:not(:first-of-type){opacity:0;visibility:hidden;transform:translateX(-22px) scale(.86)}" +
    "#aam-dock .nb{position:absolute;left:calc(50% + 6px);top:3px;min-width:18px;height:18px;padding:0 5px;box-sizing:border-box;border-radius:999px;background:#d93a3f;color:#fff;font:700 11.5px/18px Inter,Figtree,system-ui,sans-serif;font-style:normal;text-align:center;box-shadow:0 0 0 2px #15181d}#aam-dock .nb.dot{min-width:10px;width:10px;height:10px;padding:0;left:calc(50% + 7px);top:7px}#aam-dock .nb[hidden]{display:none}" +
    "@media (prefers-reduced-motion:no-preference){#aam-dock .bg{transition:clip-path .52s var(--e)}#aam-dock .rg{transition:opacity .2s}#aam-dock.fold .rg{transition:opacity .3s .26s}#aam-dock.flat nav a{transition:transform .46s var(--e),opacity .15s,visibility .46s}#aam-dock.flat nav a:first-of-type{transition:transform .52s var(--e)}#aam-dock nav a span,#aam-dock .av{transition:opacity .16s,transform .52s var(--e),box-shadow .3s}#aam-dock.flat .do{transition:opacity .2s,transform .3s var(--e),visibility .3s}#aam-dock.flat.fold .do{transition:opacity .22s .1s,transform .56s .08s var(--s),visibility 0s .08s}" +
    "#aam-dock.flat.fold nav a:nth-of-type(5){transition-delay:0s}#aam-dock.flat.fold nav a:nth-of-type(4){transition-delay:.025s}#aam-dock.flat.fold nav a:nth-of-type(3){transition-delay:.05s}#aam-dock.flat.fold nav a:nth-of-type(2){transition-delay:.075s}#aam-dock.flat:not(.fold) nav a:nth-of-type(2){transition-delay:.06s}#aam-dock.flat:not(.fold) nav a:nth-of-type(3){transition-delay:.1s}#aam-dock.flat:not(.fold) nav a:nth-of-type(4){transition-delay:.14s}#aam-dock.flat:not(.fold) nav a:nth-of-type(5){transition-delay:.18s}" +
    "#aam-dock.flat .do:active{transform:scale(.96);transition:transform .1s}@keyframes aam-nb{0%{transform:scale(0)}60%{transform:scale(1.25)}100%{transform:scale(1)}}#aam-dock .nb{animation:aam-nb .42s var(--e) .5s both}}" +
    // The press (27 Dec 2026, Alex: "make it look like we are pressing it - make the orangish color fill in slowly"): the place gives under the finger, a warm light comes up from the edge of the bar, and gold rises
    // through the word and then the icon; the place they leave runs empty. The next page picks the gold up where this one left it. dn: finger down. go: on its way. dry: no longer (or not yet) full. land: just arrived.
    "#aam-dock .ic{display:grid;position:relative}#aam-dock .ic .au{position:absolute;inset:0;margin:0;fill:url(#aam-au)}#aam-dock .ic .gi{margin:0}#aam-dock .ic{margin:-1px 0 -2px}#aam-dock .ic .au .b{stroke:#b98a34}#aam-dock.flat nav a[aria-current]{color:#c9d3de}#aam-dock.flat nav a span{position:relative}#aam-dock.flat nav a span::after{content:attr(data-t);position:absolute;left:0;top:0;color:#f0cd7d;white-space:nowrap}" +
    "#aam-dock.flat nav a .ic .au,#aam-dock.flat nav a span::after{clip-path:inset(var(--from,106%) -5px -5px)}#aam-dock.flat nav a.dn .ic .au,#aam-dock.flat nav a.go .ic .au,#aam-dock.flat nav a[aria-current]:not(.dry) .ic .au,#aam-dock.flat nav a.dn span::after,#aam-dock.flat nav a.go span::after,#aam-dock.flat nav a[aria-current]:not(.dry) span::after{clip-path:inset(-12% -5px -5px)}#aam-dock.flat nav a.dry .av{box-shadow:0 0 0 0 #fff}#aam-dock.flat nav a.go .av{box-shadow:0 0 0 2px #fff}" +
    "#aam-dock.flat nav a::before{content:'';position:absolute;left:0;right:0;top:0;bottom:0;background:radial-gradient(50% 84% at 50% 108%,rgba(240,205,125,.46),rgba(233,190,100,.27) 34%,rgba(226,181,82,.1) 66%,rgba(226,181,82,.03) 86%,rgba(226,181,82,0));opacity:0;transform:scaleY(.25);transform-origin:50% 100%;pointer-events:none}#aam-dock.flat nav a.dn::before,#aam-dock.flat nav a.go::before{opacity:1;transform:none}#aam-dock.fold nav a::before{display:none}" +
    "@media (prefers-reduced-motion:no-preference){#aam-dock.flat nav a .ic .au,#aam-dock.flat nav a span::after{transition:clip-path .34s var(--e)}#aam-dock.flat nav a:is(.dn,.go,.land) span::after{transition:clip-path .24s linear}#aam-dock.flat nav a:is(.dn,.go,.land) .ic .au{transition:clip-path .56s cubic-bezier(.4,.1,.3,1) .16s}#aam-dock.flat nav a::before{transition:opacity .5s,transform .5s var(--e)}#aam-dock.flat nav a.dn::before,#aam-dock.flat nav a.go::before{transition:opacity .22s,transform .6s var(--e)}" +
    "#aam-dock .ic{transition:transform .5s cubic-bezier(.3,1.9,.45,1)}#aam-dock.flat:not(.fold) nav a.dn :is(.ic,.av){transform:translateY(2px) scale(.8);transition:transform .11s ease-out}#aam-dock.flat nav a.land .ic,#aam-dock.flat:not(.fold) nav a.land .av{animation:aam-land .5s .3s var(--e)}@keyframes aam-land{45%{transform:translateY(-2px) scale(1.14)}}#aam-dock.flat nav a.set,#aam-dock.flat nav a.set::before,#aam-dock.flat nav a.set .ic .au,#aam-dock.flat nav a.set .av,#aam-dock.flat nav a.set span::after{transition:none!important}}" +
    "#aam-dock.flat .do{right:14px;bottom:calc(12px + var(--sb));height:56px;transform:translateX(26px) scale(.72);transform-origin:100% 60%}#aam-dock.flat.fold .do{transform:none}body.aam-docked:not(.aam-site-dock){padding-bottom:0}#aam-dock-end{display:none}body.aam-docked:not(.aam-site-dock) #aam-dock-end{display:block;height:84px;background:#15181d}}";
  document.head.appendChild(css);
  var box = document.createElement("div"); box.id = "aam-dock"; if (here) box.className = "flat"; box.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="aam-ag" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#dfe5eb"/><stop offset="1" stop-color="#9aa6b3"/></linearGradient><linearGradient id="aam-au" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fdf0c4"/><stop offset=".45" stop-color="#e9c167"/><stop offset="1" stop-color="#b3822c"/></linearGradient></defs></svg><nav aria-label="Practice apps">' + (here ? '<i class="bg" aria-hidden="true"></i><i class="rg" aria-hidden="true"></i>' : "") + ITEMS.map(function (x) { return '<a href="' + x[2] + '"' + (x[0] === here ? ' aria-current="page"' : "") + ">" + (x[0] === "home" ? '<i class="av" aria-hidden="true" style="font-style:normal">' + initial() + "</i>" : GG(x[3])) + '<span data-t="' + (x[0] === "home" ? "You" : x[1]) + '">' + (x[0] === "home" ? "You" : x[1]) + '</span><i class="nb' + (x[0] === "home" ? "" : " dot") + '" data-nb="' + x[0] + '" hidden></i></a>'; }).join("") + '</nav><a class="do" href="#"></a>'; document.body.appendChild(box); if (here) { var end = document.createElement("div"); end.id = "aam-dock-end"; end.setAttribute("aria-hidden", "true"); document.body.appendChild(end); }      // the page ends dark under the bar, not on a white strip
  if (site) { box.classList.add("site"); box.querySelector("nav").innerHTML = '<button type="button" class="mn" aria-label="Menu">' + I('<path d="M4 7h16M4 12h16M4 17h16"/>') + "</button>"; box.querySelector(".mn").onclick = function () { var m = bar() && bar().querySelector("details.mmenu > summary"); if (m) { hide(false); m.click(); } }; }
  var act = box.querySelector(".do"), home = box.querySelector("nav a"), early = false;
  if (here) (function () {
    var A = [].slice.call(box.querySelectorAll("nav a")), cur = box.querySelector("nav a[aria-current]"), calm = function () { A.forEach(function (a) { a.classList.remove("dn", "go", "dry", "land", "set"); a.style.removeProperty("--from"); }); }, KEY = "aam-dock-tap";
    A.forEach(function (a, i) {
      a.addEventListener("pointerdown", function (e) { if (!e.button) { a.classList.add("dn"); a.dataset.at = Date.now(); } });
      ["pointerup", "pointercancel", "pointerleave"].forEach(function (n) { a.addEventListener(n, function () { setTimeout(function () { a.classList.remove("dn"); }, n === "pointerup" ? Math.max(90, 130 - (Date.now() - (+a.dataset.at || 0))) : 0); }); });      // a quick tap still goes all the way down
      a.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || a === cur) return; try { if (navigator.vibrate) navigator.vibrate(8); } catch (x) {}
        a.classList.add("go"); if (cur) cur.classList.add("dry"); try { sessionStorage.setItem(KEY, JSON.stringify({ to: ITEMS[i][0], t: Math.min(Date.now(), +a.dataset.at || Date.now()) })); } catch (x) {} setTimeout(calm, 6000);      // the page never came: as it was
      });
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) calm(); });
    var was = null; try { was = JSON.parse(sessionStorage.getItem(KEY) || "null"); sessionStorage.removeItem(KEY); } catch (e) {}
    if (!was || was.to !== here || !cur || Date.now() - was.t > 8000) return; early = true; setTimeout(function () { early = false; later(); }, 5000);      // the bar is there from the first moment, not only when the app has loaded
    cur.style.setProperty("--from", Math.max(55, 106 - (Date.now() - was.t) / 7) + "%"); cur.classList.add("set", "dry"); void cur.offsetWidth; box.addEventListener("aam-up", function () { void cur.offsetWidth; cur.classList.remove("set", "dry"); cur.classList.add("land"); setTimeout(calm, 1100); }, { once: true });
  })();
  function bar() { return [].filter.call(document.querySelectorAll(".aam header.nav"), function (h) { return h.getClientRects().length; })[0] || null; }
  function slider() { var e = bar(); while (e && e !== document.body && getComputedStyle(e).position !== "sticky") e = e.parentElement; return e && e !== document.body ? e : null; }      // the part of the menu bar that sticks to the top
  function hide(f) { if (!BT) return; var e = slider(); if (!e) return; if (f && (e.querySelector(":focus-visible") || document.querySelector("dialog[open]"))) return; e.classList.add("aam-slide"); e.classList.toggle("aam-off", f); document.documentElement.style.setProperty("--aam-top", Math.round(e.offsetHeight) + "px"); if (pill) pill.classList.toggle("up", f); }
  document.addEventListener("focusin", function (e) { if (e.target.closest && e.target.closest(".aam header.nav")) hide(false); });
  if (home) home.addEventListener("click", function (e) { if (here === "home") { e.preventDefault(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); } });
  // "New homework is here" (from X's "new posts" pill): a planner this device has not shown yet. A tap opens it; My account shows it anyway, so being there counts as seen.
  var pill = null, seenId = function (v) { try { if (v) localStorage.setItem("aam-hw-seen", v); else return localStorage.getItem("aam-hw-seen") || ""; } catch (e) {} return ""; };
  function news(ok) {
    if (!BT) return; var HW = window.AAM_ACCT && window.AAM_ACCT.hw, h = HW && HW.get(), sample = h && /^sample-/.test(h.id); if (!h || sample && here !== "home" && !/[?&]pill/.test(location.search)) return;
    if (here === "home") { if (ok) seenId(h.id); return; }
    var fresh = h.id !== seenId() && !h.seen && !h.items.some(function (x, i) { var y = HW.stored(i) || x; return y.done || y.how || y.best; }) && Date.now() - new Date(h.date + "T00:00:00").getTime() < 15 * 864e5;
    if (fresh && !pill) { pill = document.createElement("button"); pill.type = "button"; pill.id = "aam-new"; pill.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5M6 11l6-6 6 6"/></svg><span role="status">New homework is here</span>'; document.body.appendChild(pill); hide(false);
      pill.onclick = function () { seenId(h.id); location.href = W + "/account/?" + (BT ? "beta&" : "") + "open=hw"; }; void pill.offsetWidth; }
    if (pill) pill.classList.toggle("on", !!(fresh && ok));
  }
  // The bubbles (27 Dec 2026, Alex: "maybe we need a little notification bubble", "daily questions ... need to be more apparent"): a dot on Theory and Ear while today's question is open, and on "You" how many homework
  // lines are left today. They only ever count things to do today and are gone once done: nothing red is left to nag.
  function bubbles() {
    if (site) return; var t = new Date(), k = t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2), set = function (n, v, say) { var b = box.querySelector('[data-nb="' + n + '"]'); if (!b) return; b.hidden = !v; if (n === "home") b.textContent = v || ""; if (v) b.setAttribute("aria-label", say); };
    var there = {}; try { there = JSON.parse(localStorage.getItem("aam-q") || "{}") || {}; } catch (e) {} if (there.d !== k) there = {}; var open = function (key, book) { try { if (there[book]) return false; var m = JSON.parse(localStorage.getItem(key) || "null"); return !!m && Object.keys(m.th || {}).length > 0 && !(k in (m.qd || {})) && !(k in (m.rd || {})); } catch (e) { return false; } }; set("theory", open("aam-cards", "theory"), "today's question is open"); set("ear", open("aam-ear", "ear"), "today's question is open");
    var HW = window.AAM_ACCT && window.AAM_ACCT.hw, h = HW && HW.get(), n = 0; if (h && h.items) h.items.forEach(function (x) { var v = HW.view ? HW.view(x) : x; if (!v.done && !(x.go && x.go.to === "none")) n++; }); set("home", n, n + " to do today");
  }
  window.addEventListener("aam-day-kept", bubbles); window.addEventListener("storage", bubbles);
  function doing() {                                       // the gold button: the next homework line; nothing left: today's question
    var HW = window.AAM_ACCT && window.AAM_ACCT.hw, h = HW && HW.get(), k = -1; if (h && h.items) h.items.some(function (it, i) { if (it.done) return false; var l = HW.links(h, i, it); if (l.length === 1) { k = i; act.href = l[0][1]; return true; } return false; });
    if (site && k < 0) { act.textContent = "Book a free lesson"; act.href = W + "/contact/#book"; return; }      // someone reading the website: the free lesson; a student with homework: the homework
    act.textContent = k >= 0 ? "Start homework" : "Daily question"; if (k < 0) act.href = W + "/theory/?" + (BT ? "beta&" : "") + "today";
  }
  var seen = function (e) { return !!e && !e.hidden && e.getClientRects().length > 0; };
  function busy() {
    var q = function (s) { return document.querySelector(s); }; if (document.querySelector("dialog[open]")) return true;
    if (site) return QUIET || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
    if (here === "home") return !seen(q('#aam-sight [data-r="prof"]')); if (here === "sight") return seen(q('#aam-sight [data-r="read"]')); return !!q("#aam-cards") && (seen(q('#aam-cards [data-c="game"]')) || !seen(q('#aam-cards [data-c="home"]')) && !!q('#aam-cards [data-c="home"]'));
  }
  var last = 0, on = null, timer = 0;
  function show() { timer = 0; var me = false; try { me = localStorage.getItem("aam-acct") === "1"; } catch (e) {} var v = (me || site) && (!busy() || early && here === "home" && !document.querySelector("dialog[open]")); news(me && !document.querySelector("dialog[open]") && (site || !busy())); if (v) { doing(); bubbles(); } if (v !== on) { on = v; box.classList.toggle("on", v); document.body.classList.toggle("aam-docked", v); document.body.classList.toggle("aam-site-dock", site); if (!v) fold(false); else box.dispatchEvent(new Event("aam-up")); } }
  function near() { return [].some.call(document.querySelectorAll('a[href*="/contact/"]'), function (a) { if (a === act || a.closest("header,dialog,#aam-dock")) return false; var r = a.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; }); }      // the page's own booking button is on the screen: one is enough
  function fold(f) { if (site) box.classList.toggle("rest", f && act.textContent === "Book a free lesson" && near()); box.classList.toggle("fold", f); act.tabIndex = f ? 0 : -1; act.setAttribute("aria-hidden", String(!f)); }
  var turn = 0, was = false;                               // where the finger turned: a small wobble changes nothing
  window.addEventListener("scroll", function () {
    if (document.body.style.position === "fixed") return;      // the menu is open and the page is pinned behind it: that is not reading
    var y = Math.max(0, window.scrollY), end = document.documentElement.scrollHeight - innerHeight, d = y - last; if (Math.abs(d) < 8) return;
    if (d > 0 === last < turn) turn = last; last = y;
    if (here === "home" && y > 60 && !was) doing(); var f = y > 60 && y < end - 24 && (y - turn > 20 ? true : turn - y > 12 ? false : was); if (f !== was) hide(f); was = f; fold(f);
  }, { passive: true });
  var later = function () { if (!timer) timer = setTimeout(show, 120); };
  new MutationObserver(later).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "open"], childList: false }); window.addEventListener("aam-acct-ready", later); window.addEventListener("aam-hw-kept", later); document.addEventListener("focusin", later); document.addEventListener("focusout", later); window.addEventListener("pageshow", later); fold(false); if (early) show(); else later(); setTimeout(later, 1500);
})();

// ---- inside an app, only the app (30 Dec 2026, Alex: "make sure that all the pages inside these features are on brand and in the theme"). The website's own sections above and below an app are for strangers who find the page:
// a student who is signed in never sees them, and a visitor stops seeing them with the first thing they press in the app.
(function () {
  "use strict"; if (window.__aamOnlyApp || window.top !== window.self) return; window.__aamOnlyApp = true;
  var M = /^\/(theory|ear-training|sight|play|metronome)\/?$/.exec(location.pathname), ROOT = { theory: "aam-cards", "ear-training": "aam-cards", sight: "aam-sight", play: "aam-play", metronome: "aam-met" }[M && M[1]]; if (!ROOT) return;
  var css = document.createElement("style"); css.textContent = ".aam-offapp{display:none!important}@media(max-width:759px){html.aam-onlyapp footer{display:none!important}}html.aam-onlyapp .aam-appbox,html.aam-onlyapp .aam-appbox>*{background:#e8f5fe}html.aam-onlyapp .aam-appbox{min-height:calc(100vh - var(--aam-top,0px));min-height:calc(100dvh - var(--aam-top,0px))}html.aam-onlyapp body.aam-docked .aam-appbox{padding-bottom:84px;box-sizing:border-box}html.aam-onlyapp body.aam-docked #aam-dock-end{display:none!important}"; document.head.appendChild(css);
  function box() { var r = document.getElementById(ROOT); if (!r) return null; while (r.parentElement && !/(^|\s)elementor(\s|$)/.test(r.parentElement.className) && r.parentElement !== document.body) r = r.parentElement; return r.parentElement && r.parentElement !== document.body ? r : null; }
  function only() { var b = box(); if (!b) return false; [].forEach.call(b.parentElement.children, function (e) { if (e !== b && !/^(STYLE|SCRIPT|LINK)$/.test(e.tagName)) e.classList.add("aam-offapp"); }); if (M[1] !== "play" && M[1] !== "metronome") { b.classList.add("aam-appbox"); b.style.setProperty("--aam-top", Math.max(0, Math.round(b.getBoundingClientRect().top + window.scrollY)) + "px"); } document.documentElement.classList.add("aam-onlyapp"); return true; }
  var me = false; try { me = localStorage.getItem("aam-acct") === "1"; } catch (e) {}
  if (me) { var n = 0, t = function () { if (!only() && n++ < 40) setTimeout(t, 250); }; t(); window.addEventListener("load", function () { setTimeout(only, 300); }); }
  else document.addEventListener("click", function on(e) { var r = document.getElementById(ROOT); if (r && r.contains(e.target)) { document.removeEventListener("click", on, true); setTimeout(only, 0); } }, true);
})();
