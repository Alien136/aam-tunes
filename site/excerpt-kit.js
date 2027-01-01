  // The music itself on a homework cover (2 Jan 2027, Alex: "if i assign scales is it possible we can show the scale in the square block?" and "if we know the tune ... or its a scan ... can we put an excerpt in the square art block?").
  // The assigned measures of a tune or a scan, or the scale in each key it asks for, engraved like the page a student plays from. The engraver is the one the apps use; it is fetched only when a cover is not on the device yet,
  // and a finished cover is kept (the newest 16), so it is there at once the next time. No music known: the old drawn cover stays. Source: site/excerpt-kit.js, written into the page by tools/home_kit.py.
  var EXCERPT = (function () {
    var LIB = "https://cdn.jsdelivr.net/npm/abcjs@6.4.4/dist/abcjs-basic-min.js", RAW = "https://raw.githubusercontent.com/Alien136/aam-tunes/main/tunes/", STORE = "aam-exc2", lib = null, busy = {}, esc = function (t) { return String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
    var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = function (k) { var m = /^([A-G])([b#\u266d\u266f]?)/.exec(k || ""); return m ? (PC[m[1]] + (/[b\u266d]/.test(m[2]) ? 11 : m[2] ? 1 : 0)) % 12 : -1; }, two = function () { return innerWidth < 760 ? 1 : 0; };
    function keep(k, v) { var K = {}; try { K = JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch (e) {} if (v === undefined) return K[k]; delete K[k]; K[k] = v; var a = Object.keys(K); while (a.length > 16) delete K[a.shift()]; try { localStorage.setItem(STORE, JSON.stringify(K)); } catch (e) {} }
    function engraver() { return lib || (lib = window.ABCJS ? Promise.resolve() : new Promise(function (y, n) { var s = document.createElement("script"); s.src = LIB; s.onload = function () { y(); }; s.onerror = function () { lib = null; n(new Error("engraver")); }; document.head.appendChild(s); })); }
    // ABC -> one small drawing, without anything a cover does not need
    function draw(abc, w, up) {
      var b = document.createElement("div"); b.style.cssText = "position:absolute;left:-9999px;top:0;width:" + (w + 40) + "px"; document.body.appendChild(b);
      try { window.ABCJS.renderAbc(b, abc, { staffwidth: w, paddingleft: 0, paddingright: 0, paddingtop: 0, paddingbottom: 0, scale: 1, visualTranspose: up || 0 }); var s = b.querySelector("svg"), q = s.getBBox(), f = function (x) { return +(+x).toFixed(1); };
        [].forEach.call(s.querySelectorAll("title,style,desc"), function (x) { x.remove(); }); [].forEach.call(s.querySelectorAll("*"), function (x) { [].slice.call(x.attributes).forEach(function (a) { if (!/^(d|x|y|x1|x2|y1|y2|cx|cy|r|rx|ry|width|height|transform|fill|stroke|stroke-width|font-size|font-family|font-weight|font-style|text-anchor)$/.test(a.name) || a.name === "fill" && a.value === "currentColor" || a.name === "stroke" && a.value === "none") x.removeAttribute(a.name); else if (a.name === "d") x.setAttribute("d", a.value.replace(/-?\d*\.\d{2,}/g, f)); }); });
        return '<svg viewBox="' + [q.x, q.y, q.width, q.height].map(f).join(" ") + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + s.innerHTML + "</svg>"; } finally { b.remove(); }
    }
    function page(head, sub, body, n) { return '<span class="sr-pg" style="--lb:#fff8ea"><span class="in"><span class="hd"><b>' + esc(head) + "</b>" + (sub ? "<em>" + esc(sub) + "</em>" : "") + "</span>" + (n ? '<span class="st" style="--n:' + n + '">' + body + "</span>" : body) + "</span></span>"; }
    // while it is being drawn: the same page with empty staves, never another picture first
    function blank(o) { return page(o.head, o.sub, '<svg viewBox="0 0 300 220" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + [20, 95, 170].map(function (y) { return [0, 8, 16, 24, 32].map(function (d) { return '<path d="M0 ' + (y + d) + 'h300v.8H0z" opacity=".35"/>'; }).join(""); }).join("") + "</svg>"); }
    // the scale itself, when the line names no exercise of ours: one octave up, in any key
    function scaleAbc(key, mode, down, oct) {
      var m = /^([A-G])([\u266d\u266f]?)(m?)$/.exec(key); if (!m) return ""; var minor = m[3] || /minor/.test(mode), L = "CDEFGAB", k = m[1] + (m[2] === "\u266d" ? "b" : m[2] ? "#" : "") + (minor ? "m" : ""), i = L.indexOf(m[1]), at = i, out = [], steps = mode.indexOf("chord") === 0 ? [0, 2, 4, 7, 4, 2, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      var sharps = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 }, maj = k.replace("m", ""), fl = "BEADGCF", sh = "FCGDAEB", sig = 0; if (minor) { var names = { A: 0, E: 1, B: 2, "F#": 3, "C#": 4, "G#": 5, "D#": 6, "A#": 7, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6, Ab: -7 }; sig = names[maj]; } else sig = sharps[maj]; if (sig === undefined) return "";
      if (oct === 2 && mode.indexOf("chord")) steps = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; else if (down && mode.indexOf("chord")) steps = steps.concat([7, 6, 5, 4, 3, 2, 1, 0]);
      steps.forEach(function (d) { var n = at + d, c = L[n % 7], oc = Math.floor(n / 7), acc = ""; if (minor && !/natural/.test(mode) && (d % 7 === 6 || /melodic/.test(mode) && d === 5) && mode.indexOf("chord")) acc = sig < 0 && fl.slice(0, -sig).indexOf(c) >= 0 ? "=" : sig > 0 && sh.slice(0, sig).indexOf(c) >= 0 ? "^^" : "^"; out.push(acc + (oc ? c.toLowerCase() + (oc > 1 ? "'" : "") : c)); });
      var s = ""; out.forEach(function (x, j) { s += x + (j === 7 && out.length > 8 ? " |\n" : j % 4 === 3 ? " " : ""); }); return "K:" + k + "\n" + s + " ||";
    }
    function music(t) { var s = t && (t.sections || []).filter(function (x) { return x.abc && x.abc.rh && x.abc.rh.length; })[0]; return s ? { bars: s.abc.rh, key: (t.notation || {}).key || "C", meter: t.meter || [4, 4], first: t.first_bar || 1 } : null; }
    var bare = function (b) { return !/[A-Ga-g]/.test(String(b).replace(/"[^"]*"|![^!]*!/g, "")); }, count = function (b) { return (String(b).replace(/"[^"]*"|![^!]*!|\[[A-Z]:[^\]]*\]/g, "").match(/[A-Ga-g]/g) || []).length; }, shift = function (from, to) { var a = pc(from), b = pc(to); if (a < 0 || b < 0) return 0; var d = ((b - a) % 12 + 12) % 12; return d > 6 ? d - 12 : d; };
    function tunePage(o, t) {
      var M = music(t); if (!M) return ""; var r = /(\d+)(?:\s*[-\u2013]\s*(\d+))?/.exec(o.bars || ""), a = r ? Math.max(0, r[1] - M.first) : 0, z = r && r[2] ? r[2] - M.first + 1 : M.bars.length, B = M.bars.slice(a, z); if (!B.length) B = M.bars.slice(); while (B.length > 1 && bare(B[0])) B.shift();
      var w = two(), avg = B.slice(0, 4).reduce(function (n, b) { return n + count(b); }, 0) / Math.min(4, B.length), per = w || avg > 6.5 ? 1 : 2, n = Math.min(B.length, per * 3), body = ""; for (var i = 0; i < n; i++) body += B[i] + (i === B.length - 1 && z >= M.bars.length ? " |]" : " |") + ((i + 1) % per === 0 && i < n - 1 ? "\n" : " ");
      return page(o.head, o.sub, draw("X:1\n%%stretchlast 1\n%%staffsep " + (w ? 34 : 46) + "\nM:" + M.meter.join("/") + "\nL:1/8\nK:" + M.key + " clef=treble\n" + body, w ? 236 : per > 1 ? 320 : 290, o.key ? shift(M.key, o.key) : 0));
    }
    function keysPage(o, t) {                              // a staff for each key, its name in front; an exercise of ours is moved to the key as the player does it. One key alone: the way up and the way down
      var M = t && music(t); if (o.slug && !M) return ""; var K = o.keys.slice(0, 3), one = K.length === 1, top = "X:1\n%%stretchlast 1\n%%staffsep 40\nM:none\nL:1/8\n", at = M && /arpeggio/i.test(o.slug) && /minor/i.test(o.mode || "") && M.bars.length > 1 ? 1 : 0;      // the arpeggio page has the major chord, then the minor one
      var rows = K.map(function (k) { var abc = M ? "K:" + M.key + (at ? "m" : "") + " clef=treble\n" + (at ? M.bars[at].replace(/_/g, "") : M.bars[at]) + (one && !at && M.bars[1] && !/arpeggio/i.test(o.slug) ? " |\n" + M.bars[1] : "") + " ||" : scaleAbc(k, o.mode || "major", one, o.oct); return abc ? "<i>" + esc(k) + "</i>" + draw(top + abc, 250, M ? shift(M.key, k) : 0) : ""; }); if (!rows.every(Boolean)) return "";
      return page(o.head, o.sub, rows.join(""), K.length);
    }
    // get(o, done): o = { head, sub, slug, bars, key, keys, mode, tune() }. -> the cover when it is on the device, else a page with empty staves, and done(cover) a moment later ("" when there is nothing to show)
    function id(o) { return [o.slug || "", o.bars || "", o.key || "", (o.keys || []).slice(0, 3).join(" "), o.mode || "", o.oct || "", o.head, o.sub || "", two()].join("|"); }
    function get(o, done) {
      var k = id(o), had = keep(k); if (had) return had; if (!done) return blank(o); if (busy[k]) { busy[k].push(done); return blank(o); } busy[k] = [done];
      var end = function (h) { var w = busy[k]; busy[k] = 0; if (h) keep(k, h); w.forEach(function (f) { f(h || ""); }); }, src = o.tune ? o.tune() : o.slug ? fetch(RAW + o.slug + ".json").then(function (r) { return r.ok ? r.json() : null; }) : Promise.resolve(null);
      Promise.all([src, engraver()]).then(function (v) { var h = ""; try { h = o.keys ? keysPage(o, v[0]) : v[0] ? tunePage(o, v[0]) : ""; } catch (e) {} end(h); }, function () { end(""); }); return blank(o);
    }
    return { get: get, has: function (o) { return !!keep(id(o)); } };
  })();
