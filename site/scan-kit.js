  // The eye of the scanner (2 Jan 2027, Alex: "access the users camera to scan a page correctly like they have when you scan a credit card or an ID ... this way we can force people to take good pictures").
  // PAGE.look(picture, x, y, w, h) reads eleven thin upright strips of the picture and finds the staves on each: five dark lines, evenly spaced. From those it knows how big, how straight, how sharp and how well lit the music is.
  // PAGE.say(what it saw) -> { k: a short name, t: what to do about it } or k "ok". Nothing leaves the device. Source: site/scan-kit.js, written into the player by tools/home_kit.py.
  var PAGE = (function () {
    var AT = [0.012, 0.075, 0.18, 0.29, 0.4, 0.5, 0.6, 0.71, 0.82, 0.925, 0.988], W = 6, c = null, x2 = null;
    var med = function (a) { if (!a.length) return 0; a = a.slice().sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
    function staves(p, H) {                                  // p: the brightness down one strip
      var B = 24, nb = Math.ceil(H / B), mx = [], i, k, d = new Float32Array(H), pk = [], out = [], bgs = [];
      for (i = 0; i < nb; i++) { var m = 0; for (k = i * B; k < Math.min(H, (i + 1) * B); k++) if (p[k] > m) m = p[k]; mx.push(m); }
      for (i = 0; i < H; i++) { var b = i / B - 0.5, lo = Math.max(0, Math.floor(b)), hi = Math.min(nb - 1, lo + 1), f = Math.min(1, Math.max(0, b - lo)), bg = Math.max(20, Math.max(mx[lo], mx[hi]) * 0.5 + (mx[lo] * (1 - f) + mx[hi] * f) * 0.5); d[i] = Math.max(0, (bg - p[i]) / bg); if (i % B === 0) bgs.push(bg); }
      for (i = 2; i < H - 2; i++) if (d[i] > 0.07 && d[i] >= d[i - 1] && d[i] > d[i + 1]) {      // the middle of a line, to a part of a pixel
        var s = d[i - 1] + d[i] + d[i + 1], y = i + (d[i + 1] - d[i - 1]) / (s || 1); if (pk.length && y - pk[pk.length - 1][0] < 2.2) { if (d[i] > pk[pk.length - 1][1]) pk[pk.length - 1] = [y, d[i]]; } else pk.push([y, d[i]]);
      }
      for (i = 0; i < pk.length - 4; i++) {
        var best = null; for (k = i + 1; k < Math.min(pk.length, i + 4); k++) {
          var g = pk[k][0] - pk[i][0]; if (g < 3.2 || g > H / 9) continue; var L = [pk[i]], e = 0, at = i, tol = Math.max(0.9, g * 0.17);
          for (var n = 1; n < 5; n++) { var want = pk[i][0] + g * n, hit = null; for (var q = at + 1; q < pk.length && pk[q][0] < want + tol; q++) if (Math.abs(pk[q][0] - want) <= tol && (!hit || Math.abs(pk[q][0] - want) < Math.abs(hit[0][0] - want))) hit = [pk[q], q]; if (!hit) break; L.push(hit[0]); e += Math.abs(hit[0][0] - want); at = hit[1]; }
          if (L.length < 5) continue; var ds = L.map(function (v) { return v[1]; }), lo2 = Math.min.apply(null, ds), hi2 = Math.max.apply(null, ds); if (lo2 < hi2 * 0.36 || hi2 < 0.11 || e / g > 0.42) continue; if (!best || e / g < best.e) best = { e: e / g, L: L, at: at };
        }
        if (!best) continue; var Y = best.L.map(function (v) { return v[0]; }), G = (Y[4] - Y[0]) / 4, line = med(best.L.map(function (v) { return v[1]; })), mid = [];
        for (k = 0; k < 4; k++) { var ym = Math.round((Y[k] + Y[k + 1]) / 2); mid.push(Math.min(d[ym], d[ym - 1] === undefined ? 1 : G > 7 ? d[ym - 1] : 1)); }
        out.push({ y: (Y[0] + Y[4]) / 2, g: G, d: line, m: Math.max(0, (line - med(mid)) / line) }); i = best.at;
      }
      return { s: out, rough: med(Array.prototype.slice.call(d).filter(function (_, n) { return n % 3 === 0; })), bg: med(bgs), lo: Math.min.apply(null, bgs) };
    }
    function look(src, sx, sy, sw, sh, most) {
      var H = Math.round(Math.min(most || 1800, sh)), k, i; if (!c) { c = document.createElement("canvas"); x2 = c.getContext("2d", { willReadFrequently: true }); } if (c.height !== H || c.width !== AT.length * W) { c.width = AT.length * W; c.height = H; }
      x2.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in x2) x2.imageSmoothingQuality = "medium"; var wd = Math.max(4, Math.min(16, sw * 0.008));
      AT.forEach(function (a, n) { x2.drawImage(src, Math.max(sx, Math.min(sx + sw - wd, sx + a * sw - wd / 2)), sy, wd, sh, n * W, 0, W, H); });
      var D = x2.getImageData(0, 0, AT.length * W, H).data, S = AT.map(function (_, n) { var p = new Float32Array(H); for (var y = 0; y < H; y++) { var t = 0; for (var q = 1; q < W - 1; q++) { var o = (y * AT.length * W + n * W + q) * 4; t += D[o] * 0.3 + D[o + 1] * 0.59 + D[o + 2] * 0.11; } p[y] = t / (W - 2); } return staves(p, H); });
      var all = []; S.forEach(function (s, n) { s.s.forEach(function (v) { all.push({ n: n, x: AT[n] * sw, y: v.y * sh / H, g: v.g * sh / H, d: v.d, m: v.m }); }); }); // a real staff goes on into the next strip, with the same spacing; grain of wood or carpet does not
      var like = function (a, b) { return Math.abs(a.g - b.g) < Math.min(a.g, b.g) * 0.14; }, hold = all.filter(function (v) { return all.some(function (u) { return u.n !== v.n && Math.abs(u.n - v.n) < 3 && like(u, v) && Math.abs(u.y - v.y) < Math.abs(u.x - v.x) * 0.26 + v.g * 0.6; }); });
      var g = 0, bg = 0; hold.forEach(function (v) { var w = 0; hold.forEach(function (u) { if (like(u, v)) w += u.d; }); if (w > bg) { bg = w; g = v.g; } }); var ok = hold.filter(function (v) { return Math.abs(v.g - g) < g * 0.3; });
      // how far the page is turned: the turn that puts the most staves of neighboring strips on one level
      var bestT = 0, bs = -1; for (var t = -14; t <= 14; t += 0.5) { var tn = Math.tan(t * Math.PI / 180), sc = 0; for (i = 0; i < ok.length; i++) for (k = i + 1; k < ok.length; k++) { if (ok[i].n === ok[k].n || Math.abs(ok[i].n - ok[k].n) > 4) continue; var dy = Math.abs((ok[i].y - ok[i].x * tn) - (ok[k].y - ok[k].x * tn)); if (dy < g) sc += 1 - dy / g; } sc -= Math.abs(t) * 0.01; if (sc > bs) { bs = sc; bestT = t; } }
      var tl = Math.tan(bestT * Math.PI / 180); ok = ok.filter(function (v) { return ok.some(function (u) { return u.n !== v.n && Math.abs(u.n - v.n) < 4 && Math.abs((u.y - u.x * tl) - (v.y - v.x * tl)) < g * 0.9; }); });
      var has = AT.map(function (_, n) { return ok.filter(function (v) { return v.n === n; }).length; }); g = med(ok.map(function (v) { return v.g; }));
      var part = function (f) { return med(ok.filter(f).map(function (v) { return v.g; })); }, near = function (a, b) { return a && b ? Math.abs(a - b) / Math.max(a, b) : 0; }, inn = S.slice(1, 10);
      return { has: has, n: med(has.slice(2, 9)), most: Math.max.apply(null, has), cover: has.slice(1, 10).filter(Boolean).length, left: has[1] + has[2] > 0, right: has[8] + has[9] > 0, outL: has[0], outR: has[10], gap: g, turn: bestT,
        lean: Math.max(near(part(function (v) { return v.y < sh * 0.4; }), part(function (v) { return v.y > sh * 0.6; })), near(part(function (v) { return v.n < 4; }), part(function (v) { return v.n > 6; }))),
        rough: med(inn.map(function (s) { return s.rough; })), light: med(inn.map(function (s) { return s.bg; })), shade: Math.min.apply(null, inn.map(function (s) { return s.bg; })) / Math.max(1, Math.max.apply(null, inn.map(function (s) { return s.bg; }))), ink: med(ok.map(function (v) { return v.d; })), sharp: med(ok.map(function (v) { return v.m; })), ys: ok.map(function (v) { return [v.n, v.y]; }) };
    }
    var GAP = 6.5, SHARP = 0.6;                              // the smallest staff the reader reads well, and the least sharpness (measured with the reader itself: tools/check_camera.js)
    function say(r, still) {                                 // still: a photo already taken, where "hold still" makes no sense
      var out = function (k, t) { return { k: k, t: t }; };
      if (r.light < 62) return out("dark", "It\u2019s too dark here. Find more light"); if (r.cover < 3 || !r.most || r.rough > 0.075)      // paper is smooth between the lines; wood, cloth and carpet are not
        return out("none", "Point at one page of music");
      if (r.outL && r.outR && r.cover > 6) return out("far", "Move back a little"); if (r.outL && !r.outR && !r.right) return out("left", "Move a little to the left"); if (r.outR && !r.outL && !r.left) return out("right", "Move a little to the right");
      if (Math.abs(r.turn) > 5.5) return out("turn", "Line the music up with the blue lines"); if (r.lean > 0.16) return out("lean", "Hold the phone flat above the page");
      if (r.cover < 6 && r.ink < 0.3) return out("blur", "Hold still, getting it sharp"); if (r.cover < 6 || !r.left || !r.right) return out("near", "Move closer, fill the frame"); if (r.gap < GAP) return out("small", "Move closer, fill the frame"); if (r.light < 88 || r.ink < 0.13) return out("dim", "A bit more light"); if (r.shade < 0.42) return out("shade", "Move your shadow off the page"); if (r.sharp < SHARP) return out("blur", "Hold still, getting it sharp");
      return out("ok", "Perfect. Hold it there");
    }
    var WARN = { dark: "This photo is too dark to read well.", dim: "This photo is a little dark.", none: "No music lines could be found on this photo.", turn: "The page is turned in this photo.", lean: "The page is at an angle in this photo.", small: "The music is very small on this photo.", near: "The music is small on this photo.", shade: "There is a shadow over the music.", blur: "This photo is blurry.", far: "The edges of the music may be cut off.", left: "The left side of the music may be cut off.", right: "The right side of the music may be cut off." };
    function photo(src, w, h) { var r = look(src, 0, 0, w, h, 2400), s = say(r, true); if (/^(far|left|right|near)$/.test(s.k)) s = r.gap >= GAP && r.sharp >= SHARP && r.light >= 88 ? { k: "ok" } : r.gap < GAP ? { k: "small" } : r.sharp < SHARP ? { k: "blur" } : s; return { r: r, k: s.k, warn: WARN[s.k] || "" }; }      // a photo from the gallery may be cropped to the music: its edges prove nothing
    return { look: look, say: say, photo: photo, WARN: WARN, GAP: GAP, SHARP: SHARP };
  })();

  // The live camera. CAM.open({ root: where it goes, n: the page's number, shot: function (picture, { k, warn, auto }), pick: choose a file instead, close: the X }) -> a promise that fails when there is no camera or it was not allowed.
  // It takes the picture by itself once PAGE says "ok" for most of a second with the page still; the round button takes it at any time.
  var CAM = (function () {
    var can = function () { try { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.matchMedia("(pointer: coarse)").matches; } catch (e) { return false; } };      // a phone or a tablet: a computer's camera looks at the person, not at the music
    var box = null, stream = null, timer = null, on = null;
    var q = function (c) { return box.querySelector(c); }, ic = function (d, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 24) + '" height="' + (s || 24) + '" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
    function stop() { clearTimeout(timer); timer = null; if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (box && box.parentNode) box.parentNode.removeChild(box); box = null; on = null; document.removeEventListener("visibilitychange", away); window.removeEventListener("resize", fit); }
    function away() { if (document.hidden && on) { var f = on.close; stop(); f(); } }
    function fit() {                                         // the frame: a sheet of paper, as large as the screen allows
      var m = q(".cm-mid").getBoundingClientRect(), wide = m.width > m.height * 1.15, r = wide ? 11 / 8.5 : 8.5 / 11, w = Math.min(m.width, m.height * r), f = q(".cm-f"); f.style.width = Math.floor(w) + "px"; f.style.height = Math.floor(w / r) + "px"; var W = Math.floor(w), H = Math.floor(w / r), R = 14; f.querySelector("svg").setAttribute("viewBox", "-2 -2 " + (W + 4) + " " + (H + 4)); f.querySelector(".cm-g").setAttribute("d", guides(W, H)); f.querySelector(".cm-v").setAttribute("d", "M" + W * 0.14 + " " + H / 2 + "H" + W * 0.86); f.querySelector(".cm-v").style.transformOrigin = W / 2 + "px " + H / 2 + "px"; f.querySelector(".cm-t").setAttribute("d", "M" + W / 2 + " 0H" + (W - R) + "A" + R + " " + R + " 0 0 1 " + W + " " + R + "V" + (H - R) + "A" + R + " " + R + " 0 0 1 " + (W - R) + " " + H + "H" + R + "A" + R + " " + R + " 0 0 1 0 " + (H - R) + "V" + R + "A" + R + " " + R + " 0 0 1 " + R + " 0Z");
    }
    // Lines to line the page up with (2 Jan 2027, Alex: "can we add some lines so it makes it even easier to line up the photo?"): level ones for the staves, one down each side for the margins.
    // The thick one in the middle turns with the page, like the level in a phone's own camera, and lies flat in gold when the page is straight.
    function guides(W, H) { var d = ""; [1, 2, 4, 5].forEach(function (n) { d += "M0 " + Math.round(H * n / 6) + "H" + W; }); [0.07, 0.93].forEach(function (f) { d += "M" + Math.round(W * f) + " 0V" + H; }); return d; }
    function part(grow) {                                    // the piece of the camera's picture that is inside the frame
      var v = q("video"), b = v.getBoundingClientRect(), f = q(".cm-f").getBoundingClientRect(), W = v.videoWidth, H = v.videoHeight, k = Math.max(b.width / W, b.height / H), ox = (b.width - W * k) / 2, oy = (b.height - H * k) / 2, g = f.width * (grow || 0);
      var x = Math.max(0, (f.left - g - b.left - ox) / k), y = Math.max(0, (f.top - g - b.top - oy) / k), x1 = Math.min(W, (f.right + g - b.left - ox) / k), y1 = Math.min(H, (f.bottom + g - b.top - oy) / k); return [x, y, x1 - x, y1 - y];
    }
    function take(auto) {
      if (!on || on.busy) return; var v = q("video"); if (!v.videoWidth) return; on.busy = true; clearTimeout(timer); var p = part(0.03), c = document.createElement("canvas"); c.width = Math.round(p[2]); c.height = Math.round(p[3]); c.getContext("2d").drawImage(v, p[0], p[1], p[2], p[3], 0, 0, c.width, c.height); v.pause();
      box.classList.add("snap"); try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) {} var s = PAGE.photo(c, c.width, c.height), o = on;
      c.toBlob(function (b) { setTimeout(function () { if (on !== o) return; stop(); o.shot(b, { k: s.k, warn: s.warn, auto: !!auto, w: c.width, h: c.height }); }, 380); }, "image/jpeg", 0.93);
    }
    function open(o) {
      stop(); on = o; var me = o; box = document.createElement("div"); box.className = "cm"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Scan a page with the camera"); box.setAttribute("data-r", "cam");
      box.innerHTML = '<video playsinline muted autoplay></video><div class="cm-top"><button type="button" class="cm-x" aria-label="Close the camera">' + ic('<path d="M5.500 5.500l13 13M18.500 5.500l-13 13"/>', 20) + "</button><b>" + (o.n > 1 ? "Page " + o.n : "Scan a page") + '</b><button type="button" class="cm-l" aria-label="Light" aria-pressed="false" hidden>' + ic('<path d="M13 3L6 13.500h5L10 21l8-11h-5.500z"/>', 21) + '</button></div>' +
        '<div class="cm-mid"><div class="cm-f"><svg aria-hidden="true"><path class="cm-g"/><path class="cm-v"/><path class="cm-t" pathLength="100"/></svg><i></i><i></i><i></i><i></i></div></div><p class="cm-say" role="status"><span>Starting the camera\u2026</span></p>' +
        '<div class="cm-low"><button type="button" class="cm-p">' + ic('<rect x="3.500" y="5" width="17" height="14" rx="2.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4 17l5-4 3.500 2.500L16 12l4.500 4"/>', 26) + '<span>Photos, PDF</span></button><button type="button" class="cm-s" aria-label="Take the picture"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38"/><circle class="go" cx="42" cy="42" r="38" pathLength="100" transform="rotate(-90 42 42)"/></svg><i></i></button><span class="cm-a">Automatic</span></div>';
      box.addEventListener("click", function (e) { e.stopPropagation(); }); o.root.appendChild(box); q(".cm-x").onclick = function () { stop(); o.close(); }; q(".cm-p").onclick = function () { stop(); o.pick(); }; q(".cm-s").onclick = function () { take(false); }; box.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); stop(); o.close(); } }); fit(); window.addEventListener("resize", fit); document.addEventListener("visibilitychange", away);
      return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 3840 }, height: { ideal: 2160 } } }).then(function (s) {
        if (on !== me) { s.getTracks().forEach(function (t) { t.stop(); }); return; } stream = s; var v = q("video"), t = s.getVideoTracks()[0], cap = {}; try { cap = t.getCapabilities ? t.getCapabilities() : {}; } catch (e) {} v.srcObject = s; if (cap.focusMode && cap.focusMode.indexOf("continuous") >= 0) try { t.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(function () {}); } catch (e) {}
        if (cap.torch) { var L = q(".cm-l"); L.hidden = false; L.onclick = function () { var y = L.getAttribute("aria-pressed") !== "true"; t.applyConstraints({ advanced: [{ torch: y }] }).then(function () { L.setAttribute("aria-pressed", String(y)); }, function () {}); }; }
        var p = v.play(); if (p && p.catch) p.catch(function () {}); watch(me);
      }, function (e) { if (on === me) stop(); throw e; });
    }
    function watch(me) {
      var last = null, tilt = 0, good = 0, k = "", want = "", since = 0, t0 = Date.now(), seen = Date.now();
      var step = function () {
        if (on !== me || me.busy) return; var v = q("video"), now = Date.now(), dt = Math.min(260, now - seen); seen = now; timer = setTimeout(step, 110); if (!v.videoWidth || v.readyState < 2) return;
        var p = part(0), r = PAGE.look(v, p[0], p[1], p[2], p[3], 1700), s = PAGE.say(r), calm = false; me.saw = r;
        if (last && r.ys.length && last.ys.length) { var d = []; r.ys.forEach(function (a) { var b = 1e9; last.ys.forEach(function (c) { if (c[0] === a[0]) b = Math.min(b, Math.abs(c[1] - a[1])); }); if (b < 1e9) d.push(b); }); d.sort(function (a, b) { return a - b; }); calm = d.length > 2 && d[d.length >> 1] < Math.max(2.5, r.gap * 0.4); } last = r;
        if (s.k === "small" && Math.max(v.videoWidth, v.videoHeight) < 2000 && r.cover > 6 && r.gap > PAGE.GAP * 0.86) s = { k: "ok", t: "Perfect. Hold it there" };      // a small camera that already sees the whole page cannot do better
        if (s.k === "ok" && !calm) s = { k: "still", t: "Hold still" }; good = s.k === "ok" ? good + dt : Math.max(0, good - dt * 2);
        if (s.k !== want) { want = s.k; since = now; } if (s.k !== k && (s.k === "ok" || now - since > 260 || !k)) { k = s.k; q(".cm-say span").textContent = k !== "ok" && now - t0 > 14000 ? s.t + ", or press the button" : s.t; box.setAttribute("data-k", k); }
        var V = q(".cm-v"), see = r.cover > 3 && r.ys.length > 4; tilt = see ? tilt + (r.turn - tilt) * 0.45 : tilt * 0.8; V.style.transform = "rotate(" + tilt.toFixed(2) + "deg)"; V.classList.toggle("on", see); V.classList.toggle("flat", see && Math.abs(r.turn) < 2.5);
        var f = Math.min(1, good / 900); q(".cm-s .go").style.strokeDashoffset = q(".cm-t").style.strokeDashoffset = String(100 - 100 * f); if (f >= 1) take(true);
      }; step();
    }
    return { can: can, open: open, stop: stop, now: function () { return on && on.saw; } };
  })();
