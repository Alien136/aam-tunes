/* Alex Attard Music · the account button in the site's menu bar (released copy, v1.12 · 2026-12-20 23:56 UTC (after d289ac1)).
   Loaded on every page by the small loader in WPCode > Header & Footer > Footer (account/header-loader.html).
   Signed out: "Sign in". Signed in: "Hi <name>" with My account, Sight-reading and Sign out. It does not load Firebase:
   the account code on the sight-reading and My account pages keeps "aam-acct" and "aam-acct-name" up to date on this device. */
(function () {
  "use strict";
  var BETA = /[?&]beta(=|&|$)/.test(location.search), SITE = "https://alexattardmusic.com";
  var ACCOUNT = SITE + "/account/" + (BETA ? "?beta" : ""), SIGHT = SITE + "/sight/" + (BETA ? "?beta" : "");
  var who = function () { try { return localStorage.getItem("aam-acct") === "1" ? { name: localStorage.getItem("aam-acct-name") || "" } : null; } catch (e) { return null; } };
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var PERSON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  var st = document.getElementById("aam-acct-css");        // a newer copy replaces the styles of an older one
  if (!st) { st = document.createElement("style"); st.id = "aam-acct-css"; document.head.appendChild(st); }
  {
    st.textContent =
      ".aam-site header.nav .aam-me{display:none;align-items:center;justify-content:center;flex:none;height:40px;padding:0 14px;margin-left:auto;margin-right:8px;border:1px solid rgba(255,255,255,.85);border-radius:999px;color:#fff;text-decoration:none;font-weight:600;font-size:14px;line-height:1;white-space:nowrap}" +
      ".aam-site header.nav .aam-me svg{display:none}" +
      ".aam-site header.nav .aam-me.compact{width:40px;padding:0}.aam-site header.nav .aam-me.compact span{display:none}.aam-site header.nav .aam-me.compact svg,.aam-site header.nav .aam-me.in svg{display:block}" +
      ".aam-site header.nav .aam-me.in{width:40px;padding:0;border:0;background:#e9b949;color:#15181d}" +
      ".aam-site header.nav .aam-me.in b{font:700 18px/1 inherit}" +
      ".aam-site header.nav .aam-me.on{display:inline-flex}" +
      ".aam-site header.nav .aam-me:focus-visible,.aam-site header.nav .aam-acct > a:focus-visible{outline:3px solid #e9b949;outline-offset:2px}" +
      ".aam-site header.nav nav.links .aam-acct > a{display:inline-flex;align-items:center;gap:6px}" +
      ".aam-site header.nav nav.links .aam-acct > a svg{flex:none}" +
      ".aam-site header.nav .mmenu nav .aam-acct-m{font-weight:700}";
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
        if (u) box.innerHTML = '<a href="' + ACCOUNT + '" aria-haspopup="true">' + PERSON + "<span>" + label + '</span><span class="car" aria-hidden="true"></span></a><div class="drop"><a href="' + ACCOUNT + '">My account</a><a href="' + SIGHT + '">Sight-reading</a><a href="' + ACCOUNT + (BETA ? "&" : "?") + 'signout=1">Sign out</a></div>';
        else box.innerHTML = '<a href="' + ACCOUNT + '">' + PERSON + "<span>Sign in</span></a>";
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
          var first = mnav.firstElementChild;
          var a1 = document.createElement("a"); a1.className = "aam-acct-m"; a1.href = ACCOUNT; a1.textContent = u ? (name ? "My account (" + name + ")" : "My account") : "Sign in"; mnav.insertBefore(a1, first);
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
