#!/usr/bin/env python3
"""The Shop, second layout (Alex, 25 Dec 2026: the pictures are too big, a search bar like the player's, and the Amazon gear apart from the books he sells).
Writes shop-v2.html (his books only, small covers, instrument buttons) and gear-home.html (/shop/gear/: the four gear lists, the only place with Amazon).
The search box is built in and shows by itself from SEARCH_FROM books; add ?search=1 to the address to see it sooner."""
import os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from make_shop import HEAD, END, CSS, A25, A26, B, PAY, ask
SEARCH_FROM = 20
# US dollars, set with Alex on 25 Dec 2026. A book without a price shows none.
PRICE = {"Saxophone Beginner Booklet, tenor": 10, "Saxophone Book 2": 10, "Flute Beginner Booklet": 10, "Graded Repertoire, Level 1": 8, "Christmas Tunes for Flute": 6}
CSS2 = """
.aamr .s2{max-width:1080px;margin:0 auto}
.aamr .s2-top{background:#15181D;color:#fff;padding:44px clamp(20px,4vw,40px) 36px}
.aamr .s2-top h1{font-size:clamp(32px,3.6vw,46px);line-height:1.08}
.aamr .s2-top p{font-size:18px;line-height:1.55;color:#DDE1E7;max-width:640px;margin-top:12px}
.aamr .s2-body{background:#FBF7EE;color:#15181D;padding:26px clamp(20px,4vw,40px) 56px}
.aamr .s2-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 8px;margin-bottom:22px}
.aamr .s2-bar button{appearance:none;box-sizing:border-box;font:600 16px/1.2 Figtree,system-ui,sans-serif;color:#15181D;background:#fff;border:1.5px solid #CFC7B5;border-radius:999px;min-height:44px;padding:0 18px;margin:0;cursor:pointer;text-transform:none;letter-spacing:0}
.aamr .s2-bar button:hover{border-color:#15181D}
.aamr .s2-bar button[aria-pressed=true]{background:#15181D;border-color:#15181D;color:#fff}
.aamr .s2-bar button:focus-visible,.aamr .s2 a:focus-visible,.aamr .s2-q input:focus-visible{outline:3px solid #1766A6;outline-offset:2px}
.aamr .s2-q{margin-left:auto;position:relative;flex:0 1 300px}.aamr .s2-q[hidden]{display:none}
.aamr .s2-q svg{position:absolute;left:14px;top:12px;width:20px;height:20px;fill:none;stroke:#5a626d;stroke-width:2;stroke-linecap:round;pointer-events:none}
.aamr .s2-q input{box-sizing:border-box;width:100%;height:44px;border:1.5px solid #CFC7B5;border-radius:999px;background:#fff;padding:0 16px 0 42px;font:500 16px Figtree,system-ui,sans-serif;color:#15181D;margin:0}
.aamr .s2-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;list-style:none;margin:0;padding:0}
.aamr .s2-list li{background:#fff;border-radius:14px;padding:18px;display:grid;grid-template-columns:148px minmax(0,1fr);gap:18px;align-items:start;margin:0;list-style:none}
.aamr .s2-list li[hidden],.aamr .s2-none[hidden]{display:none}
.aamr .s2-list img{width:148px;height:110px;object-fit:cover;object-position:top;border-radius:8px;display:block}
.aamr .s2-t{display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-height:100%}
.aamr .s2-t h2{font-size:21px;line-height:1.2}.aamr .s2-t .for{font-size:15px;font-weight:600;color:#5a626d}.aamr .s2-t .d{font-size:16px;line-height:1.45}
.aamr .s2-go{margin-top:auto;padding-top:8px;display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px}
.aamr .s2-go strong{font:600 22px/1 Fraunces,Georgia,serif}
.aamr .s2-go a.b{background:#1766A6;color:#fff;text-decoration:none;border-radius:999px;padding:11px 20px;font-weight:700;font-size:16px;line-height:1.35}
.aamr .s2-go a.q{color:#1766A6;font-weight:600;font-size:15px;padding:10px 0;text-decoration:underline;text-underline-offset:3px}
.aamr .s2 p.s2-how{font-size:16px;line-height:1.5;color:#5a626d;max-width:680px;margin-top:22px}
.aamr .s2-none{background:#fff;border-radius:14px;padding:22px;max-width:620px;margin-top:0}.aamr .s2-none p{font-size:17px;line-height:1.5;margin-bottom:14px}.aamr .s2-none a{color:#1766A6;font-weight:700}
.aamr .s2-gear{border-top:1px solid #E1D9C7;margin-top:44px;padding-top:26px;display:flex;flex-wrap:wrap;gap:14px 28px;align-items:center;justify-content:space-between}
.aamr .s2-gear h2{font-size:22px;line-height:1.2;margin-bottom:4px}.aamr .s2-gear p{font-size:16px;line-height:1.5;max-width:560px}
.aamr .s2-gear a{border:1.5px solid #15181D;color:#15181D;text-decoration:none;border-radius:999px;padding:11px 20px;font-weight:700;font-size:16px}
.aamr .s2-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:0}
.aamr .s2-tiles a{background:#fff;border-radius:14px;padding:16px;display:grid;grid-template-columns:96px minmax(0,1fr);gap:18px;align-items:center;text-decoration:none;color:#15181D}
.aamr .s2-tiles img{width:96px;height:96px;object-fit:contain;display:block}.aamr .s2-tiles b{display:block;font:600 21px/1.2 Fraunces,Georgia,serif;margin-bottom:4px}.aamr .s2-tiles span{display:block;font-size:16px;line-height:1.45}
@media(max-width:860px){.aamr .s2-list,.aamr .s2-tiles{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){.aamr .s2-top{padding:26px 20px 24px}.aamr .s2-top p{font-size:17px;margin-top:8px}.aamr .s2-body{padding-top:18px}.aamr .s2-bar{gap:8px;margin-bottom:16px}.aamr .s2-bar button{padding:0 14px;font-size:15px}.aamr .s2-q{flex:1 1 100%;order:-1}.aamr .s2-list{gap:12px}.aamr .s2-list li{grid-template-columns:96px minmax(0,1fr);gap:14px;padding:14px}.aamr .s2-list img{width:96px;height:72px}.aamr .s2-t h2{font-size:19px}.aamr .s2-go a.b{padding:11px 16px;font-size:15px}}
"""
wrap = lambda h, p, body: HEAD + CSS + CSS2 + "</style>\n" + f'<div class="s2-top aamr-top"><div class="s2"><h1>{h}</h1><p>{p}</p></div></div><div class="s2-body"><div class="s2">{body}</div></div>' + END
# picture, title, who it is for, instruments (for the buttons), text, button, small second link
BOOKS = [
 ("aam-book-sax-beginner-alto.webp", "Saxophone Beginner Booklet", "Alto or tenor sax, from your first note", "saxophone", "Your first sound to real tunes, a few new notes at a time.", ("Get the alto book free", B + "starter-pack/"), (f"Tenor edition, ${PRICE['Saxophone Beginner Booklet, tenor']}", PAY["Saxophone Beginner Booklet, tenor"])),
 ("aam-book-sax-book2-alto.webp", "Saxophone Book 2", "Alto or tenor sax, after the first book", "saxophone", "Higher, lower and faster: low B♭ to high F, sixteenth notes and ten keys.", ("Buy the alto book", PAY["Saxophone Book 2"]), ("Buy the tenor book", PAY["Saxophone Book 2, tenor"])),
 ("aam-book-blues-1.webp", "Blues Études, Vol. 1", "Alto, tenor or flute, for jazz players", "saxophone flute", "Eight written solos over the blues, in the style of the bebop and hard bop players.", ask("Blues Études, Vol. 1", "Tell me when it’s ready"), None),
 ("aam-book-flute-beginner.webp", "Flute Beginner Booklet", "Flute, from your first note", "flute", "Your first notes to real tunes, with a fingering chart.", ask("Flute Beginner Booklet"), None),
 ("aam-book-flute-christmas.webp", "Christmas Tunes for Flute", "Flute, once you know a few notes", "flute", "Eight carols, easiest first. A piano plays along with you in the app.", ask("Christmas Tunes for Flute"), None),
 ("aam-book-graded-1.webp", "Graded Repertoire, Level 1", "Piano, after your first book", "piano", "Twelve real pieces by Haydn, Beethoven, Mozart, Handel and Petzold.", ask("Graded Repertoire, Level 1"), None)]
cost = lambda b: f"<strong>${PRICE[b[1]]}</strong>" if b[1] in PRICE else ""
li = lambda b: f'<li data-i="{b[3]}"><img loading="lazy" decoding="async" src="{A26}{b[0]}" alt=""><div class="s2-t"><h2>{b[1]}</h2><p class="for">{b[2]}</p><p class="d">{b[4]}</p><div class="s2-go">{cost(b)}<a class="b" href="{b[5][1]}">{b[5][0]}</a>' + (f'<a class="q" href="{b[6][1]}">{b[6][0]}</a>' if b[6] else "") + "</div></div></li>"
NAMES = [("", "All books"), ("saxophone", "Saxophone"), ("clarinet", "Clarinet"), ("flute", "Flute"), ("piano", "Piano")]
JS = """<script>
(function () {
  function run() {
    var bar = document.querySelector(".s2-bar"); if (!bar || bar.dataset.on) return; bar.dataset.on = 1;
    var items = [].slice.call(document.querySelectorAll(".s2-list li")), btn = [].slice.call(bar.querySelectorAll("button")), box = bar.querySelector(".s2-q"), q = box.querySelector("input"), cl = document.querySelector("#s2-clarinet"), no = document.querySelector("#s2-nothing"), now = "";
    var flat = function (s) { return s.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLowerCase(); };
    if (items.length >= %d || /[?&]search=1/.test(location.search)) box.hidden = false;
    function show() {
      var words = flat(q.value).split(/\\s+/).filter(Boolean), n = 0;
      items.forEach(function (x) { var t = flat(x.textContent), ok = (!now || (" " + x.dataset.i + " ").indexOf(" " + now + " ") >= 0) && words.every(function (w) { return t.indexOf(w) >= 0; }); x.hidden = !ok; if (ok) n++; });
      btn.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f === now)); });
      cl.hidden = !(now === "clarinet" && !words.length); no.hidden = !(n === 0 && cl.hidden);
    }
    btn.forEach(function (b) { b.addEventListener("click", function () { now = b.dataset.f; show(); }); });
    q.addEventListener("input", show);
    function hash() { var h = location.hash.slice(1); if (btn.some(function (b) { return b.dataset.f && b.dataset.f === h; })) { now = h; } show(); }
    window.addEventListener("hashchange", hash); hash();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
</script>""" % SEARCH_FROM
shop = wrap("Books that play along with you", "Print the page, scan its code, and my practice app plays it with you, as slowly as you need.",
  '<div class="s2-bar" role="group" aria-label="Choose your instrument">' + "".join(f'<button type="button" data-f="{k}" aria-pressed="{"false" if k else "true"}">{n}</button>' for k, n in NAMES) +
  '<div class="s2-q" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" placeholder="Search the books" aria-label="Search the books" autocomplete="off"></div></div>'
  '<ul class="s2-list">' + "".join(li(b) for b in BOOKS) + "</ul>"
  '<p class="s2-how">You get the PDF and the code for my practice app right after you pay. Prices are in US dollars. Sales tax or VAT is added at checkout where it applies.</p>'
  f'<div class="s2-none" id="s2-clarinet" hidden><p>My clarinet book isn’t ready yet. Until then, take a photo of any clarinet page and my free scanner plays it for you, as slowly as you need.</p><a href="{B}scan/">Scan your music</a></div>'
  f'<div class="s2-none" id="s2-nothing" hidden><p>No book matches that. Try an instrument or a style, or tell me what you’re looking for.</p><a href="{B}get-a-book/">Ask me for a book</a></div>'
  f'<div class="s2-gear"><div><h2>Need an instrument, reeds or a case?</h2><p>I keep a short list of the gear I’d buy for a beginner, and why.</p></div><a href="{B}shop/gear/">See the gear I recommend</a></div>' + JS)
TILES = [("saxophone", "Saxophone", "yamaha-280.jpg", "Mouthpiece, reeds, strap and the horn itself."), ("clarinet", "Clarinet", "Yamaha-clarinet-768x605.jpg", "Mouthpiece, reeds, thumb rest and the clarinet itself."), ("flute", "Flute", "Flute-768x766.jpg", "Cleaning kit, a good case and the flute itself."), ("piano", "Piano", "yamah-piano-768x663.jpg", "A digital piano that feels real, and first lesson books.")]
gear = wrap("The gear I recommend", "What a beginner really needs for each instrument, and why. Nothing here is a must on day one.",
  '<div class="s2-tiles">' + "".join(f'<a href="{B}shop/{k}-gear/"><img loading="lazy" decoding="async" src="{A25}{i}" alt=""><span><b>{n}</b><span>{t}</span></span></a>' for k, n, i, t in TILES) + "</div>"
  '<p style="font-size:15px;margin-top:26px;color:#5a626d">These lists link to Amazon. As an Amazon Associate I earn from qualifying purchases.</p>'
  f'<div class="s2-gear"><div><h2>Looking for something to play?</h2><p>My own books play along with you in the app.</p></div><a href="{B}shop/">See my books</a></div>')
for k, v in {"shop-v2": shop, "gear-home": gear}.items(): open(f"{D}/{k}.html", "w").write(v); print(k, len(v))
