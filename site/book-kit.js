  // The cover of a book (2 Jan 2027, Alex: "make it look more premium ... match the brand we are creating", then yes to a color for each series). One source for My music in the account and for the music menu of the player on a phone.
  // BOOK.of(id, title) -> { n: name, a + b: the two lines on the cover, ed: "Alto sax", inst, c: the series' color }. BOOK.cover(o) -> the cover. Source: site/book-kit.js, written into the pages by tools/home_kit.py.
  var BOOK = (function () {
    var PIC = /*PIC*/{}/*END PIC*/, esc = function (s) { return String(s || "").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var TONES = [[/christmas/, "#7d2f2b"], [/graded/, "#5a4424"], [/^be\d|blues-etude/, "#274a78"], [/book2/, "#6b3350"], [/starter/, "#3f5b3a"], [/beginner/, "#1f5f63"], [/welcome/, "#2f3e4e"], [/demo/, "#4a4378"]];
    function of(id, title) {
      var w = String(title || "").replace(/^Free (?=Sax|Flute|Clar|Piano)|^Alex Attard /, "").replace(/^Free demo$/, "Free tunes").split(" \u00b7 "), ed = w.length > 1 && /^(alto|tenor|soprano|bari|clarinet|flute|piano)/i.test(w[w.length - 1]) ? w.pop() : "", n = w.filter(function (x) { return x !== "Free Sample"; }).join(", "), m = /^((?:\S+ (?:Tunes|Repertoire|\u00c9tudes))|\S+)\s*(.*)$/.exec(w[0] + (w[1] && /^Level/.test(w[1]) ? " " + w[1] : "")) || [0, n, ""];
      var t = TONES.filter(function (x) { return x[0].test(id); })[0], i = (/alto|tenor|clarinet|flute|piano/i.exec(id + " " + title) || [/graded/.test(id) ? "piano" : "alto"])[0].toLowerCase();
      return { n: n, a: m[1], b: /sample/.test(id) ? (m[2] + " Sample").trim() : m[2], ed: /^(alto|tenor|soprano|bari)( sax)?$/i.test(ed) ? ed.replace(/ sax$/i, "") + " sax" : ed, inst: i, c: t ? t[1] : "", own: !!t };
    }
    function cover(o, p) {                                     // p: the book itself. One outside our series (a piece of its own) gets a drawn cover, like a tune
      if (p && !o.own) { var d = drawn(p.id, o.n, 0); return '<span class="bk-c art" style="--bk:' + d[1] + '">' + d[0] + "</span>"; }
      return '<span class="bk-c own" style="--bk:' + (o.c || "#2f3e4e") + '"><b>' + esc(o.a) + "</b><em>" + esc(o.b) + "</em>" + (PIC[{ alto: "sax", tenor: "sax" }[o.inst] || o.inst] || PIC.sax || "") + "</span>";
    }
    function drawn(id, title, pal) { var s = COVER.draw({ id: id, title: title, sub: "", kind: "tune", palette: pal || 0, notes: null }).replace(' xmlns="http://www.w3.org/2000/svg"', ' aria-hidden="true"'), bg = (/<rect[^>]*fill="(#[0-9a-f]{3,6})"/i.exec(s) || [0, "#f3ead6"])[1]; return [s, bg]; }
    return { of: of, cover: cover, drawn: drawn };
  })();
