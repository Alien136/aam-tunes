#!/usr/bin/env python3
"""Shop (books by instrument), the four gear pages (what a beginner needs, and why) and the Events prices in the visitor's currency.
Writes site/drafts/shop-books.html, gear-<instrument>.html and events-currency.html: the HTML inside one Elementor HTML widget. Drafts only."""
import json, re, os
D = os.path.dirname(os.path.abspath(__file__)); B = "https://alexattardmusic.com/"; U = B + "wp-content/uploads/"; A25 = U + "2025/04/"; A26 = U + "2026/12/"
base = json.load(open(D + "/../shop.json"))
def find(a):
    for e in a:
        h = e.get("settings", {}).get("html")
        if h: return h
        r = find(e.get("elements", []))
        if r: return r
HEAD = find(base).split("</style>")[0]
END = find(base)[find(base).index('<div style="background:#15181D;color:#fff;padding:0 clamp(20px,4vw,40px) 80px;text-align:center'):]
CSS = """
.aamr .bk-chips{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}
.aamr .bk-chips a{border:2px solid rgba(255,255,255,.6);color:#fff;text-decoration:none;border-radius:999px;padding:10px 20px;font-weight:700;font-size:16px;min-height:24px}
.aamr .bk-wrap{max-width:1160px;margin:0 auto}
.aamr .bk-sec{padding:56px 0 8px;scroll-margin-top:84px}
.aamr .bk-sec h2{font-size:clamp(28px,3.2vw,38px);line-height:1.12;margin-bottom:20px}
.aamr .bk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:22px}
.aamr .bk{background:#fff;border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.aamr .bk img.cv{width:100%;aspect-ratio:4/2.96;object-fit:cover;object-position:top;display:block}
.aamr .bk div{padding:18px 20px 22px;display:flex;flex-direction:column;gap:9px;flex:1;align-items:flex-start}
.aamr .bk h3{font-size:22px}.aamr .bk p{font-size:16px;line-height:1.5}
.aamr .bk .go{margin-top:auto;background:#1766A6;color:#fff;text-decoration:none;border-radius:999px;padding:12px 22px;font-weight:700;font-size:16px}
.aamr .bk .soon{margin-top:auto;font-weight:700;font-size:15px;color:#5a626d;padding:12px 0}
.aamr .bk.gear{background:#15181D;color:#fff}.aamr .bk.gear .pic{background:#fff;padding:14px;display:block}.aamr .bk.gear .pic img{width:100%;aspect-ratio:4/2.6;object-fit:contain;display:block}
.aamr .bk.gear .go{background:#E2B552;color:#15181D}
.aamr .nd{padding:34px 0;border-top:1px solid #E6DFCF}.aamr .nd:first-child{border-top:0}
.aamr .nd h2{font-size:clamp(25px,2.8vw,32px);line-height:1.15;margin-bottom:8px}.aamr .nd>p{font-size:18px;line-height:1.55;max-width:680px;margin-bottom:18px}
.aamr .it{background:#fff;border-radius:16px;padding:16px;display:grid;grid-template-columns:104px minmax(0,1fr);gap:18px;align-items:center;text-decoration:none;color:#15181D}
.aamr .it img{width:104px;height:112px;object-fit:contain;display:block}
.aamr .it b{display:block;font-size:18px;line-height:1.25;margin-bottom:5px}.aamr .it span{display:block;font-size:16px;line-height:1.45}.aamr .it i{display:block;font-style:normal;font-weight:700;color:#1766A6;font-size:15px;margin-top:8px}
@media(max-width:600px){.aamr .bk-sec{padding-top:34px}.aamr .bk-sec h2{margin-bottom:14px}.aamr .bk-grid{gap:14px}.aamr .bk{display:grid;grid-template-columns:36% minmax(0,1fr);align-items:start}.aamr .bk>div:only-child{grid-column:1/-1}.aamr .bk img.cv{margin:16px 0 16px 14px;width:calc(100% - 14px);aspect-ratio:1/1;object-fit:contain;object-position:top}.aamr .bk div{padding:16px 16px 18px}.aamr .bk h3{font-size:19px}.aamr .bk p{font-size:15px}.aamr .bk .soon{padding:4px 0}.aamr .bk.gear{align-items:stretch}.aamr .bk.gear .pic{display:flex;align-items:center}.aamr .bk .go{padding:11px 18px;font-size:15px}.aamr .nd{padding:28px 0}}
.aamr .more{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:14px}
.aamr .more a{background:#fff;border-radius:14px;padding:14px;text-decoration:none;color:#15181D;font-weight:600;font-size:15px;line-height:1.3;text-align:center}.aamr .more img{width:100%;height:96px;object-fit:contain;display:block;margin-bottom:10px}
"""
top = lambda h, p, x="": f'<div class="aamr-staffbg aamr-top" style="color:#fff;padding:56px clamp(20px,4vw,40px)"><div class="bk-wrap" style="display:flex;flex-direction:column;gap:14px"><h1 style="font-size:clamp(34px,4.1vw,52px);line-height:1.06;max-width:760px">{h}</h1><p style="font-size:19px;line-height:1.55;color:#fff;max-width:620px">{p}</p>{x}</div></div>'
page = lambda t, body: HEAD + CSS + "</style>\n" + t + '<div style="background:#FBF7EE;color:#15181D;padding:0 clamp(20px,4vw,40px) 72px"><div class="bk-wrap">' + body + "</div></div>" + END
# ---------- the shop
def book(img, t, p, alt, go=None): return f'<div class="bk"><img class="cv" loading="lazy" decoding="async" src="{A26}{img}" alt="{alt}"><div><h3>{t}</h3><p>{p}</p>' + (f'<a class="go" href="{go[1]}">{go[0]}</a>' if go else '<span class="soon">Coming soon</span>') + "</div></div>"
# Until the checkout (Stripe) is on, a book button opens the request form, which emails Alex. To sell a book for real, put its Stripe Payment Link in PAY: nothing else changes.
PAY = {  # Stripe Payment Links, made 25 Dec 2026 (Managed Payments on). After paying, the buyer sees the book's download link and code; those live only in Stripe.
    "Flute Beginner Booklet": "https://buy.stripe.com/bJedRb2v9aNs5n6gAg24000",
    "Christmas Tunes for Flute": "https://buy.stripe.com/aFa00l1r58Fk6ra1Fm24001",
    "Graded Repertoire, Level 1": "https://buy.stripe.com/eVq9AVglZ9JodTC4Ry24002",
    "Saxophone Book 2": "https://buy.stripe.com/dRmdRb6LpdZE5n6gAg24003",
    "Saxophone Book 2, tenor": "https://buy.stripe.com/eVq8wRglZf3I5n63Nu24004",
    "Saxophone Beginner Booklet, tenor": "https://buy.stripe.com/7sY6oJd9Nf3I2aUbfW24005"}
def ask(name, words="Get this book"): return ("Buy this book", PAY[name]) if name in PAY else (words, B + "get-a-book/?book=" + __import__("urllib.parse").parse.quote(name))
def gear(i, img, name): return f'<div class="bk gear"><span class="pic"><img loading="lazy" decoding="async" src="{A25}{img}" alt="{name}"></span><div><h3>{name} gear</h3><p>What a beginner really needs, and why.</p><a class="go" href="{B}shop/{i}-gear/">See the gear</a></div></div>'
SHELF = [("saxophone", "Saxophone", [
    book("aam-book-sax-beginner-alto.webp", "Saxophone Beginner Booklet", "From your first sound to real tunes, a few new notes at a time. The alto starter edition is free.", "Cover of the Saxophone Beginner Booklet", ("Get the alto book free", B + "starter-pack/")),
    book("aam-book-sax-book2-alto.webp", "Saxophone Book 2", "You can play tunes already. Now go higher, lower and faster: low B♭ to high F, sixteenth notes and ten keys.", "Cover of Saxophone Book 2", ask("Saxophone Book 2")),
    book("aam-book-blues-1.webp", "Blues Études, Vol. 1", "Eight written solos over the blues, in the style of the bebop and hard bop players. For alto, tenor or flute.", "Contents page of Blues Études, Volume 1", ask("Blues Études, Vol. 1", "Tell me when it’s ready"))], ("yamaha-280.jpg", "Saxophone")),
  ("clarinet", "Clarinet", ['<div class="bk"><div><h3>Your own music</h3><p>My clarinet book isn’t ready yet. Until then, take a photo of any clarinet page and my free scanner plays it for you, as slowly as you need.</p><a class="go" href="' + B + 'scan/">Scan your music</a></div></div>'], ("Yamaha-clarinet-768x605.jpg", "Clarinet")),
  ("flute", "Flute", [
    book("aam-book-flute-beginner.webp", "Flute Beginner Booklet", "Your first notes to real tunes on flute, with a fingering chart.", "Cover of the Flute Beginner Booklet", ask("Flute Beginner Booklet")),
    book("aam-book-flute-christmas.webp", "Christmas Tunes for Flute", "Eight carols, easiest first. A piano plays along with you in the app.", "Cover of Christmas Tunes for Flute", ask("Christmas Tunes for Flute"))], ("Flute-768x766.jpg", "Flute")),
  ("piano", "Piano", [book("aam-book-graded-1.webp", "Graded Repertoire, Level 1", "Twelve real pieces by Haydn, Beethoven, Mozart, Handel and Petzold. Hear each hand alone in the app.", "Cover of Graded Repertoire, Level 1: Baroque and Classical", ask("Graded Repertoire, Level 1"))], ("yamah-piano-768x663.jpg", "Piano"))]
shop = page(top("Books that play along with you", "Print the page and scan its code. My practice app plays it with you, as slowly as you need. When I improve a book, you get the new edition and your codes keep working.", '<div class="bk-chips">' + "".join(f'<a href="#{i}">{n}</a>' for i, n, *_ in SHELF) + "</div>"),
    "".join(f'<section class="bk-sec" id="{i}"><h2>{n}</h2><div class="bk-grid">{"".join(b)}{gear(i, *g)}</div></section>' for i, n, b, g in SHELF) + '<p style="font-size:15px;margin-top:40px;color:#5a626d">The gear pages link to Amazon. As an Amazon Associate I earn from qualifying purchases.</p>')
# ---------- the gear pages
# Alex, 25 Dec 2026: where he has his own book or free tool, it replaces the Amazon one. An item with five parts is his own: (picture or icon, title, text, address, words on the link)
ICON = lambda g: "data:image/svg+xml," + __import__("urllib.parse").parse.quote('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 104 112"><rect width="104" height="112" rx="16" fill="#15181D"/><g fill="none" stroke="#E2B552" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + g + "</g></svg>")
I_MET = ICON('<path d="M40 24h24l14 62H26z"/><path d="M31 66h42"/><path d="M52 66 72 30"/>'); I_CARD = ICON('<rect x="22" y="34" width="42" height="54" rx="7"/><path d="M40 24h36a7 7 0 0 1 7 7v42"/><path d="M34 52h18M34 62h18M34 72h18"/>')
MET = (I_MET, "My metronome and tuner", "They’re free in my practice app. Open any tune and tap the metronome beside Play. The tuner tells you if you’re high or low.", B + "play/", "Open the free app")
BOOK1 = (A26 + "aam-book-sax-beginner-alto.webp", "My Saxophone Beginner Booklet", "From your first sound to real tunes, a few new notes at a time. Scan the code on a page and the app plays it with you.", B + "starter-pack/", "Get the alto book free")
FLUTE1 = (A26 + "aam-book-flute-beginner.webp", "My Flute Beginner Booklet", "Your first notes to real tunes, with a fingering chart. The app plays every line with you.", *ask("Flute Beginner Booklet")[::-1])
CARDS = (I_CARD, "My theory cards", "Ten minutes a week keeps your eyes ahead of your hands. Short, free, and they start at your level.", B + "theory/", "Open the free cards")
GR1 = (A26 + "aam-book-graded-1.webp", "My Graded Repertoire, Level 1", "Twelve real pieces by Haydn, Beethoven, Mozart, Handel and Petzold, for when the first book is done. Hear each hand alone in the app.", *ask("Graded Repertoire, Level 1")[::-1])
MS = ("3YcTdXE", "Hal-Leonard-Manuscript-paper-book-242x300.jpg", "Manuscript paper", "Write down the lines we play in lessons. A note you’ve written yourself is a note you can read.")
BEAT = ("A steady beat", "Beginners slow down where it’s hard and rush where it’s easy. A click shows you where, so you can fix it.", [MET])
G = {
 "saxophone": ("Starting saxophone? Here’s what you need, and why.", "When beginners get stuck, it’s usually one of three things: it squeaks, it’s uncomfortable to hold, or they don’t know what to practice. Everything on this list fixes one of those.", [
   ("A sound that comes out easily", "Your mouth is learning something new. The right mouthpiece and reed forgive small mistakes. The wrong ones squeak at every one.", [
     ("4j9wzIp", "Yamaha-4c-upright-98x300.jpg", "Yamaha 4C mouthpiece", "Easy to blow and easy to control. Change this before you blame yourself."),
     ("42g0Ttw", "Rico-Alto-Sax-reeds-257x300.jpg", "Rico reeds, size 2.5", "The reed makes the sound. This strength answers gentle air. Buy a box: they wear out."),
     ("42eXhbh", "Rovner-dark-ligature-300x251.jpg", "Rovner Dark ligature", "It holds the reed straight and even. A crooked reed squeaks.")]),
   ("A horn that’s comfortable to hold", "A saxophone is heavy for a beginner. If your thumb carries the weight, your fingers tighten and the notes stop coming.", [("4coBsKT", "DAddario-Neck-Strap-123x300.jpg", "Rico neck strap", "Set it so the mouthpiece comes to your mouth. You shouldn’t have to reach for it.")]),
   ("Something to play tomorrow", "The first weeks go best when you always know the next line to practice.", [BOOK1, MS]),
   BEAT,
   ("A horn that keeps working", "Moisture makes pads stick and leak, and a leaking pad sounds just like a beginner’s squeak.", [("42ss1GU", "Alto-Sax-Cleaning-Cloth-286x300.jpg", "Silk cleaning cloth", "Pull it through after every practice. It takes ten seconds.")]),
   ("The saxophone itself", "Renting is a good way to start. When you’re ready to buy, this is the one I recommend for a beginner.", [("4iN2qhC", "yamaha-280-300x300.jpg", "Yamaha YAS-280 alto saxophone", "It plays in tune, it feels solid, and repair shops know it well.")])],
   [("4jyp2lW", "selmer-c-star-85x300.jpg", "Selmer C* mouthpiece (classical)"), ("4cFdHyu", "vandoren-3-blue-168x300.jpg", "Vandoren Blue Box, size 3"), ("42MT53O", "meyer-5-97x300.jpg", "Meyer 5 mouthpiece (jazz)"), ("4ilG9X3", "vandoren-v-16-alto-164x300.jpg", "Vandoren V16, size 3"), ("4jsqdDu", "concert-and-contest-alto-223x300.jpg", "Concert and Contest Collection"), ("3XZ9QWN", "UM-book-232x300.jpg", "Universal Method for Saxophone"), ("4lDmEMS", "charlie-parker-omni-book-225x300.jpg", "Charlie Parker Omnibook")]),
 "clarinet": ("Starting clarinet? Here’s what you need, and why.", "When beginners get stuck, it’s usually one of three things: it squeaks, their thumb hurts, or they don’t know what to practice. Everything on this list fixes one of those.", [
   ("A sound that comes out easily", "The clarinet squeaks more than any instrument I teach. A good mouthpiece and a fresh reed take most of that away.", [
     ("4cqbHtF", "Clark-W-Fobes-mouthpiece-102x300.jpg", "Clark W Fobes mouthpiece", "The biggest upgrade a beginner can make. Notes speak right away."),
     ("3FSaEq9", "vandoren-2.5-291x300.jpg", "Vandoren Blue Box reeds, 2.5", "Firm enough for a clear tone, soft enough to start on. Take turns between three or four."),
     ("42fIr4b", "Rovenr-Clarinet-300x237.jpg", "Rovner Dark ligature", "It holds the reed straight and even, and it’s easy to put on right.")]),
   ("A clarinet that’s comfortable to hold", "The whole clarinet rests on your right thumb. When the thumb gets sore, practice ends early.", [("3XJVLwl", "Clarinet-thumb-rest-cushion-171x300.jpg", "Protec thumb rest cushion", "A small cushion, and one less reason to stop.")]),
   ("Something to play tomorrow", "The first weeks go best when you always know the next line to practice.", [("3R0M3lp", "Accent-on-Achievement-Clarinet-225x300.jpg", "Accent on Achievement, Book 1", "One new idea at a time, with tunes in between. Many school bands use it."), MS]), BEAT,
   ("A clarinet that keeps working", "Water left inside swells the pads, and in a wooden clarinet it can crack the wood.", [("3RvfWuf", "Clarinet-silk-cloth-272x300.jpg", "Silk swab", "Pull it through after every practice.")]),
   ("The clarinet itself", "Renting is a good way to start. When you’re ready to buy, this is the one I recommend for a beginner.", [("3QYAdbq", "Yamaha-clarinet-300x236.jpg", "Yamaha YCL-255 clarinet", "It plays in tune and stands up to a school year in a backpack.")])], []),
 "flute": ("Starting flute? Here’s what you need, and why.", "A flute has no reed, so there’s less to buy. What a beginner needs is a flute that works, a way to keep it that way, and something good to play.", [
   ("Something to play tomorrow", "On flute the first job is the sound. These give you a little tone work and a little music every day.", [FLUTE1, ("4i09tlS", "Trevor-wye-flute-240x300.jpg", "Trevor Wye, Book 1", "For your tone. A few minutes a day once the first notes come easily."), MS]), BEAT,
   ("A flute that keeps working", "The keys are light and bend easily, and moisture makes the pads stick.", [("3R5Sa83", "silk-flute-266x300.jpg", "Silk swab", "Dry the inside after every practice."), ("4lhhSEo", "cleaning-rod-300x300.jpg", "Cleaning rod", "It carries the swab all the way through."), ("4j0Cort", "71lHmKDX-TL._AC_SL1500_-300x233.jpg", "Polishing cloth", "Wipe off fingerprints before you close the case."), ("4i0G2jP", "Flute-case-300x172.jpg", "Protec case with shoulder strap", "Most dents happen on the way to school.")]),
   ("The flute itself", "Renting is a good way to start. When you’re ready to buy, this is the one I recommend for a beginner.", [("", "Flute-300x300.jpg", "Gemeinhardt 2SP", "A solid first flute that answers easily.")])], []),
 "piano": ("Starting piano? Here’s what you need, and why.", "Piano is the one instrument you can’t bring to a lesson, so what you have at home matters. After that it’s about having the right book for your age.", [
   ("Keys that feel like a piano", "Your fingers get strong by pressing real weight. On light keys you learn the notes but not the touch, and a real piano feels like a different instrument.", [("42tqqj6", "yamah-piano-300x259.jpg", "Yamaha Arius digital piano", "88 weighted keys, a stand and pedals, and headphones for the neighbors.")]),
   ("The right first book", "Children and adults don’t learn the same way. Start with the one written for you.", [("3EjHKie", "faber-prep-300x225.jpg", "Faber Primer Lesson Book", "For children starting from zero."), ("4cwVvXN", "faber-level-1-225x300.jpg", "Faber Lesson Book, Level 1", "The next step after the Primer."), ("42r0Rix", "adult-faber-225x300.jpg", "Faber Adult Piano Adventures, Book 1", "For adults. It moves faster, and the tunes aren’t nursery rhymes.")]),
   ("Reading that keeps up with your hands", "Many beginners play by memory and get stuck when the music gets longer. Ten minutes of theory a week prevents that.", [CARDS, MS]),
   ("Fingers that do what you ask", "A few minutes of patterns before your pieces makes everything else easier.", [("4cuP87g", "junior-hanon-222x300.jpg", "Junior Hanon", "Slow and even. One page is enough.")]),
   ("Real music, early", "Exercises get you ready. Pieces are why you started.", [GR1]), BEAT], [])}
def item(x):
    if len(x) == 5: return f'<a class="it" href="{x[3]}"><img loading="lazy" decoding="async" style="border-radius:10px" src="{x[0]}" alt=""><span style="display:block"><b>{x[1]}</b><span>{x[2]}</span><i>{x[4]}</i></span></a>'
    a, img, t, p = x; tag = (f'a class="it" href="https://amzn.to/{a}" target="_blank" rel="noopener sponsored"', "a") if a else ('div class="it"', "div")
    return f'<{tag[0]}><img loading="lazy" decoding="async" src="{A25}{img}" alt="{t}"><span style="display:block"><b>{t}</b><span>{p}</span>' + ("<i>See it on Amazon</i>" if a else "") + f"</span></{tag[1]}>"
out = {"shop-books": shop}
for k, (h, p, needs, more) in G.items():
    body = '<p style="font-size:15px;color:#5a626d;padding-top:26px">As an Amazon Associate I earn from qualifying purchases.</p>' + "".join(f'<section class="nd"><h2>{t}</h2><p>{w}</p><div class="bk-grid">{"".join(item(x) for x in it)}</div></section>' for t, w, it in needs)
    if more: body += '<section class="nd"><h2>When you’re ready for more</h2><p>Not for your first year. These are for the day your teacher says it’s time.</p><div class="more">' + "".join(f'<a href="https://amzn.to/{a}" target="_blank" rel="noopener sponsored"><img loading="lazy" decoding="async" src="{A25}{i}" alt="{t}">{t}</a>' for a, i, t in more) + "</div></section>"
    out["gear-" + k] = page(top(h, p), body)
# ---------- the page behind "Get this book": the contact page's layout with the book form. BOOKFORM becomes the form's number when it goes into WordPress
c = json.load(open(D + "/../contact.json")); top_, steps_ = c[0]["elements"][0]["elements"][0]["settings"], c[1]["elements"][0]["elements"][0]["settings"]
SWAP = [("Book your free trial lesson", "Get a book"), ('<span class="aamr-pl">Saxophone, clarinet, flute or piano. </span>30 minutes, online, one to one.', "Tell me which one you’d like. I’ll email you how to pay, and then your book."),
  ("We pick a time that suits you.", "With a simple way to pay."), ("We meet online", "Your book comes as a PDF"), ("You leave with a first practice plan.", "Print it, scan its code, and the app plays along with you.")]
for box in (top_, steps_):
    for a, b in SWAP: box["html"] = box["html"].replace(a, b)
    box["html"] = re.sub(r'<p style="font-family:Fraunces[^>]*border-left:3px solid #E2B552[^>]*>.*?</p>', "", box["html"])
    assert "lesson" not in re.sub(r"<style>.*?</style>", "", box["html"], flags=re.S).lower() and "Raeceen" not in box["html"]
for w in c[0]["elements"][1]["elements"]:
    if w.get("widgetType") == "fluent-form-widget": w["settings"]["form_list"] = "BOOKFORM"
    if w.get("widgetType") == "menu-anchor": w["settings"]["anchor"] = "form"
json.dump(c, open(D + "/get-a-book.json", "w"), ensure_ascii=False)
# ---------- Events: prices in the visitor's currency
out["events-currency"] = """<script>
(function () {   // Prices follow the country of the visitor's connection (Alex, 25 Dec 2026: by IP, no buttons). Dollars in the Americas and the Gulf, yen in the rest of Asia, euros everywhere else.
  // The country comes from Cloudflare's public trace page. Nothing is stored. Until it answers, or if it can't, the clock setting of the device decides.
  var P = { eur: ["€350", "€450", "€1,200", "€600"], usd: ["$380", "$480", "$1,300", "$650"], jpy: ["¥60,000", "¥78,000", "¥210,000", "¥105,000"] };
  var USD = " US CA MX PR VI GU BZ CR SV GT HN NI PA AR BO BR CL CO EC FK GF GY PY PE SR UY VE AG AI AW BB BL BM BQ BS CU CW DM DO GD GL GP HT JM KN KY LC MF MQ MS PM SX TC TT VC VG AE SA QA KW BH OM IL JO LB IQ YE ";
  var JPY = " JP CN HK MO TW KR KP MN IN PK BD LK NP BT MV AF KZ KG TJ TM UZ TH VN LA KH MM MY SG ID PH BN TL ";
  var of = function (c) { c = " " + c + " "; return USD.indexOf(c) >= 0 ? "usd" : JPY.indexOf(c) >= 0 ? "jpy" : "eur"; };
  var tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var guess = /^(America|US|Canada)\\//.test(tz) || tz === "Pacific/Honolulu" || /^Asia\\/(Dubai|Riyadh|Qatar|Kuwait|Bahrain|Muscat|Jerusalem|Amman|Beirut|Baghdad|Aden)$/.test(tz) ? "usd" : /^Asia\\//.test(tz) && !/Nicosia|Famagusta/.test(tz) ? "jpy" : "eur";
  function run() {
    var box = document.querySelector("#packages"); if (!box || box.dataset.cur) return;
    var spans = [].filter.call(box.querySelectorAll("span"), function (s) { return /^€[\\d,]+$/.test(s.textContent.trim()); }); if (spans.length !== 4) return;
    function show(c) { box.dataset.cur = c; spans.forEach(function (s, i) { s.textContent = P[c][i]; }); }
    show(guess);
    fetch("https://www.cloudflare.com/cdn-cgi/trace", { credentials: "omit", referrerPolicy: "no-referrer" }).then(function (r) { return r.text(); })
      .then(function (t) { var m = /^loc=([A-Z]{2})$/m.exec(t); if (m && m[1] !== "XX" && m[1] !== "T1") show(of(m[1])); }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
</script>"""
for k, v in out.items(): open(f"{D}/{k}.html", "w").write(v); print(k, len(v))
