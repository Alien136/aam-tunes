/* Alex Attard Music · the account button in the site's menu bar (released copy, v1.12 · 2026-12-21 17:23 UTC (after e208cbb)).
   Loaded on every page by the small loader in WPCode > Header & Footer > Footer (account/header-loader.html).
   One menu item for everything a student uses (22 Dec 2026; it replaces the old "Students" drop-down and "Sign in"):
   signed out it reads "Free apps" (Play-along, Theory, Sight-reading, Free scanner, Sign in or create a free account, Lessons and billing);
   signed in it reads "Hi <name>" (My account, the four apps, Lessons and billing, Sign out). The phone menu gets the same list.
   It does not load Firebase: the account code keeps "aam-acct" and "aam-acct-name" up to date on this device. */
(function () {
  "use strict";
  var BETA = /[?&]beta(=|&|$)/.test(location.search), SITE = "https://alexattardmusic.com";
  var ACCOUNT = SITE + "/account/" + (BETA ? "?beta" : ""), SIGHT = SITE + "/sight/" + (BETA ? "?beta" : "");
  var APPS = [["Play-along", SITE + "/play/" + (BETA ? "?player=test&beta" : "")], ["Theory", SITE + "/theory/" + (BETA ? "?beta" : "")], ["Sight-reading", SIGHT], ["Free scanner", SITE + "/scan/"]];
  var HUB = SITE + "/student-login/", BILLING = ["Lessons and billing", HUB + "#billing"];
  var item = function (x, cls) { return '<a href="' + x[1] + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + x[0] + "</a>"; };
  var who = function () { try { return localStorage.getItem("aam-acct") === "1" ? { name: localStorage.getItem("aam-acct-name") || "" } : null; } catch (e) { return null; } };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var PERSON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  // ".aam header.nav": the site-wide header (class "aam aam-site") and the home page's own Menu block (class "aam", no "aam-site") alike
  var st = document.getElementById("aam-acct-css");        // a newer copy replaces the styles of an older one
  if (!st) { st = document.createElement("style"); st.id = "aam-acct-css"; document.head.appendChild(st); }
  {
    st.textContent =
      ".aam header.nav .aam-me{display:none;align-items:center;justify-content:center;flex:none;height:40px;padding:0 14px;margin-left:auto;margin-right:8px;border:1px solid rgba(255,255,255,.85);border-radius:999px;color:#fff;text-decoration:none;font-weight:600;font-size:14px;line-height:1;white-space:nowrap}" +
      ".aam header.nav .aam-me svg{display:none}" +
      ".aam header.nav .aam-me.compact{width:40px;padding:0}.aam header.nav .aam-me.compact span{display:none}.aam header.nav .aam-me.compact svg,.aam header.nav .aam-me.in svg{display:block}" +
      ".aam header.nav .aam-me.in{width:40px;padding:0;border:0;background:#e9b949;color:#15181d}" +
      ".aam header.nav .aam-me.in b{font:700 18px/1 inherit}" +
      ".aam header.nav .aam-me.on{display:inline-flex}" +
      ".aam header.nav .aam-me:focus-visible,.aam header.nav .aam-acct > a:focus-visible{outline:3px solid #e9b949;outline-offset:2px}" +
      ".aam header.nav nav.links .aam-acct > a{display:inline-flex;align-items:center;gap:6px}" +
      ".aam header.nav nav.links .aam-acct > a svg{flex:none}" +
      ".aam header.nav .mmenu nav .aam-acct-m{font-weight:700}" +
      ".aam header.nav [data-aam-old]{display:none!important}" +
      ".aam header.nav nav.links .aam-acct > a{white-space:nowrap}" +
      ".aam header.nav nav.links .aam-acct .drop .aam-sep{border-top:1px solid rgba(21,24,29,.12);margin-top:6px;padding-top:12px}" +
      ".aam header.nav nav.links .aam-acct .drop .aam-strong{font-weight:700}";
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
          APPS.map(function (x) { return item(x); }).join("") + item(["Sign in or create a free account", ACCOUNT], "aam-sep aam-strong") + item(BILLING) + "</div>";
        var book = links.querySelector("a.btn"); links.insertBefore(box, book || null);
      }
      // phone: a round button next to Menu, and the same item at the top of the Menu list
      var mm = h.querySelector("details.mmenu");
      if (mm) {
        var me = h.querySelector(".aam-me"); if (!me) { me = document.createElement("a"); me.className = "aam-me"; h.insertBefore(me, mm); }
        // signed out: a "Sign in" button like the Menu button; signed in: a gold circle with the first letter of their name
        me.href = ACCOUNT; me.setAttribute("aria-label", u ? "My account" + (name ? " (" + name + ")" : "") : "Sign in"); me.title = u ? (name ? "Hi " + name : "My account") : "Sign in";
        me.classList.toggle("in", !!u);
        me.innerHTML = u ? (name ? '<b aria-hidden="true">' + esc(name.charAt(0).toUpperCase()) + "</b>" : PERSON) : PERSON + "<span>Sign in</span>";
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
        fit(h);
      }
    });
  }
  function wraps(el) { try { var r = document.createRange(); r.selectNodeContents(el); return r.getClientRects().length > 1; } catch (e) { return false; } }
  function fit(h) {                                       // the phone button only where the phone menu shows (the computer links are hidden there)
    var links = h.querySelector("nav.links"), me = h.querySelector(".aam-me"), brand = h.querySelector("a.brand");
    if (!me) return;
    var on = !links || getComputedStyle(links).display === "none"; me.classList.toggle("on", on); me.classList.remove("compact");
    if (on && brand && wraps(brand)) me.classList.add("compact");          // a narrow phone: "Sign in" becomes an icon so the name stays on one line
  }
  window.__aamHeader = draw;
  draw();
  var refit = function () { [].forEach.call(document.querySelectorAll("header.nav"), fit); };
  window.addEventListener("resize", refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);   // the site's heading font can arrive late and change the name's width
  window.addEventListener("storage", function (e) { if (e.key === "aam-acct" || e.key === "aam-acct-name") draw(); });   // signed in or out in another tab
})();

/* ---------------------------------------------------------------------------------------------------------------------------
   Alex Attard Music · ACCOUNT CORE (21 Dec 2026). One small layer that every tool shares, loaded with the menu-bar button above.
   - Practice time: on the tool pages (/play/, /theory/, /sight/) it counts the minutes a student is really practicing: the page
     is in front and they touched it in the last minute, or the band is playing, or the microphone is listening. Seconds pile up
     on the device per day and per tool ("aam-usage-q"); a signed-in student's pile goes to their account (users/<uid>/days/<date>),
     so practice done before they signed up is credited too. Only minutes: no recordings, nothing about the music itself
     except which tunes were played.
   - Library: the booklets a student has unlocked go to their account (users/<uid>/data/library) and come back on any device
     where they sign in. The teacher code is never stored.
   - Theory progress: users/<uid>/data/theory.
   - Scanner: a signed-in, confirmed student gets the free scanner without the emailed link (the service makes the same pass).
   Firebase loads only on tool pages, and only when this device is signed in ("aam-acct" = "1"). Rules: tools/firestore.rules.
   Tools call window.AAM_ACCT (or wait for the "aam-acct-ready" event): busy(tool, what, on, label), count(what), libGet(),
   libPut(lib, titles), dataGet(name), dataPut(name, obj), scanPass(), usage(days). */
(function () {
  "use strict";
  if (window.AAM_ACCT && window.AAM_ACCT.v >= 1) return;
  var CFG = { apiKey: "AIzaSyCSu4Prn24Rv85s7Sx0RNoC_7m1AwUNyEc", authDomain: "alex-attard-music.firebaseapp.com", projectId: "alex-attard-music",
    storageBucket: "alex-attard-music.firebasestorage.app", messagingSenderId: "793937527349", appId: "1:793937527349:web:1cf31f2e80497144b5e77c" };
  var URL0 = "https://www.gstatic.com/firebasejs/12.0.0/", SERVICE = "https://aam-tunes-793937527349.us-west1.run.app";
  var P = location.pathname, PAGE_TOOL = /^\/play(\/|$)/.test(P) ? "player" : /^\/theory(\/|$)/.test(P) ? "theory" : /^\/sight(\/|$)/.test(P) ? "sight" : "";
  var TOOLS = ["player", "theory", "sight"], QK = "aam-usage-q";
  var signedHere = function () { try { return localStorage.getItem("aam-acct") === "1"; } catch (e) { return false; } };
  var day = function (t) { var d = new Date(t || Date.now()); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); };
  var getQ = function () { try { return JSON.parse(localStorage.getItem(QK) || "{}") || {}; } catch (e) { return {}; } };
  var putQ = function (q) { try { localStorage.setItem(QK, JSON.stringify(q)); } catch (e) {} };
  var slugOk = function (s) { s = String(s || ""); return /^[a-z0-9][a-z0-9-]{0,80}$/.test(s) ? s : ""; };   // a scanned tune ("~...") or anything odd is not named
  function add(tool, secs, label) {                        // pile seconds (or a count) onto today's line on this device
    var q = getQ(), d = day(), e = q[d] = q[d] || {};
    e[tool] = (e[tool] || 0) + secs;
    var s = slugOk(label); if (s && tool === "player") { e.tunes = e.tunes || {}; e.tunes[s] = (e.tunes[s] || 0) + secs; }
    var keys = Object.keys(q).sort(); while (keys.length > 60) delete q[keys.shift()];            // two months at most waits on one device
    putQ(q);
  }

  // ---- Firebase, shared with the account code on the sight-reading and My account pages (same app name, so the same sign-in)
  var fb = null, user = null, ready = null, readyGo = null;
  ready = new Promise(function (r) { readyGo = r; });
  function load() {
    if (fb) return fb;
    fb = Promise.all([import(URL0 + "firebase-app.js"), import(URL0 + "firebase-auth.js"), import(URL0 + "firebase-firestore.js")]).then(function (m) {
      var app = (m[0].getApps ? m[0].getApps() : []).filter(function (a) { return a.name === "aam-sight"; })[0] || m[0].initializeApp(CFG, "aam-sight");
      var o = { A: m[1], F: m[2], auth: m[1].getAuth(app), db: m[2].getFirestore(app) };
      m[1].onAuthStateChanged(o.auth, function (u) { user = u && u.emailVerified ? u : null; readyGo(user); if (user) flush(); fire("aam-acct-user"); });
      return o;
    });
    fb.catch(function () { fb = null; readyGo(null); });
    return fb;
  }
  function me() { if (!signedHere()) return Promise.resolve(null); load(); return Promise.race([ready, new Promise(function (r) { setTimeout(function () { r(user); }, 6000); })]); }
  function fire(name) { try { window.dispatchEvent(new Event(name)); } catch (e) {} }

  // ---- sending the pile: increments, so two devices never overwrite each other
  var sending = false;
  function flush() {
    if (sending || !user || !fb) return Promise.resolve();
    var q = getQ(), days = Object.keys(q); if (!days.length) return Promise.resolve();
    sending = true; putQ({});                              // taken off the pile now; put back if the account can't be reached
    return fb.then(function (o) {
      var F = o.F, uid = user.uid;
      return Promise.all(days.map(function (d) {
        var e = q[d], out = { t: F.serverTimestamp() };
        Object.keys(e).forEach(function (k) {
          if (k === "tunes") { out.tunes = {}; Object.keys(e.tunes).forEach(function (s) { out.tunes[s] = F.increment(Math.round(e.tunes[s])); }); }
          else if (TOOLS.indexOf(k) >= 0 || k === "scans") out[k] = F.increment(Math.round(e[k]));
        });
        return F.setDoc(F.doc(o.db, "users", uid, "days", d), out, { merge: true });
      }));
    }).catch(function () { var now = getQ(); days.forEach(function (d) { var a = now[d] = now[d] || {}, b = q[d]; Object.keys(b).forEach(function (k) {
        if (k === "tunes") { a.tunes = a.tunes || {}; Object.keys(b.tunes).forEach(function (s) { a.tunes[s] = (a.tunes[s] || 0) + b.tunes[s]; }); } else a[k] = (a[k] || 0) + b[k]; }); });
      putQ(now); }).then(function () { sending = false; });
  }

  // ---- the practice meter: every 5 seconds, on a tool page, while the student is practicing
  var busy = {}, lastInput = 0, STEP = 5;
  ["pointerdown", "keydown", "touchstart", "wheel"].forEach(function (ev) { window.addEventListener(ev, function () { lastInput = Date.now(); }, { passive: true, capture: true }); });
  function busyTool() { var k = Object.keys(busy); return k.length ? busy[k[0]] : null; }
  setInterval(function () {
    if (document.hidden) return;
    var b = busyTool(), tool = b ? b.tool : PAGE_TOOL; if (!tool) return;
    if (!b && Date.now() - lastInput > 60000) return;        // a page left open is not practice
    add(tool, STEP, b && b.label);
  }, STEP * 1000);
  setInterval(function () { if (user) flush(); }, 60000);
  document.addEventListener("visibilitychange", function () { if (document.hidden && user) flush(); });

  var API = {
    v: 1,
    busy: function (tool, what, on, label) { var k = tool + ":" + what; if (on) busy[k] = { tool: tool, label: label || "" }; else delete busy[k]; },
    count: function (what) { add(what, 1); if (user) flush(); },
    user: me,
    libGet: function () { return me().then(function (u) { if (!u) return null; return fb.then(function (o) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "data", "library")); }).then(function (d) { return d.exists() ? d.data() : {}; }); }).catch(function () { return null; }); },
    libPut: function (lib, titles) {                         // the booklets this device has unlocked, joined to the account's (never "all": the teacher code stays on its device)
      return me().then(function (u) {
        if (!u || !lib) return;
        var ids = (lib.pdfs || []).filter(function (x) { return x && x !== "all"; }), keys = {}; Object.keys(lib.keys || {}).forEach(function (k) { if (k !== "all") keys[k] = lib.keys[k]; });
        return API.libGet().then(function (have) {
          have = have || {}; var pdfs = have.pdfs || {}, changed = false;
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
    dataGet: function (name) { return me().then(function (u) { if (!u) return null; return fb.then(function (o) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "data", name)); }).then(function (d) { return d.exists() ? (d.data() || {}).v || null : null; }); }).catch(function () { return null; }); },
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
    usage: function (n) {                                    // the last n days from the account, newest first: [{ day, player, theory, sight, scans, tunes }]
      return me().then(function (u) {
        if (!u) return null;
        var list = []; for (var i = 0; i < (n || 7); i++) list.push(day(Date.now() - i * 86400000));
        return fb.then(function (o) { return Promise.all(list.map(function (d) { return o.F.getDoc(o.F.doc(o.db, "users", u.uid, "days", d)).then(function (x) { var v = x.exists() ? x.data() : {}; v.day = d; return v; }, function () { return { day: d }; }); })); });
      }).catch(function () { return null; });
    },
    pending: function () { return getQ(); },
    flush: flush,
    signOut: function () { user = null; }
  };
  window.AAM_ACCT = API;
  if (PAGE_TOOL && signedHere()) load();                     // tool pages: sign-in state and the pile, as early as possible
  fire("aam-acct-ready");
})();
