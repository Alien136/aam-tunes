"""City pages (19 Dec 2026): one online-lessons page per Bay Area city, in the Lessons page's design.
Every local fact below was checked on the web on 18-19 Dec 2026 (school district and school lists from the
California Department of Education directory and the districts' own pages); Alex's own past teaching places come
from his old city pages. Nothing here names a student."""
import runpy, json, re, os, html as _h
ROOT = "/home/claude/work/design_site/"
ns = runpy.run_path(ROOT + "gen/make_wp.py", run_name="lessons_parts")
INK, GOLD, MUTE, BLUE, U, BOOK = ns["INK"], ns["GOLD"], ns["MUTE"], ns["BLUE"], ns["U"], ns["BOOK"]
CREAM, GREY, SOFT = ns["CREAM"], ns["GREY"], ns["SOFT"]
sec, h2m, ul, tick = ns["sec"], ns["h2m"], ns["ul"], ns["tick"]
S = "https://alexattardmusic.com/saxophone-flute-clarinet-piano-lessons/"

# name, page id (None = new page), slug, region note, schools (verified), local paragraph, taught here before (Alex's old pages)
CITIES = [
 ("Livermore", 3293, "online-lessons-livermore-ca",
  ["Granada High", "Livermore High", "Christensen, East Avenue and William Mendenhall middle schools"],
  "Livermore Valley Joint Unified has two comprehensive high schools, Granada and Livermore High, and Granada’s music program runs band, color guard, orchestra and jazz.", None),
 ("Fremont", 3253, "in-person-lessons-fremont-ca",
  ["American High", "Irvington High", "John F. Kennedy High", "Mission San Jose High", "Washington High"],
  "Fremont Unified has five comprehensive high schools, each with its own band program, fed by Centerville, Horner, Thornton, Walters and Hopkins middle schools.",
  "Before my lessons moved online I taught in person in Fremont, at Fremont Mission Music on Fremont Boulevard."),
 ("Dublin", None, "online-lessons-dublin-ca",
  ["Dublin High", "Emerald High", "Wells and Fallon middle schools"],
  "Dublin Unified now has two comprehensive high schools: Dublin High and the newer Emerald High.",
  "I taught students in person in Dublin before my lessons moved online."),
 ("Pleasanton", 3310, "online-lessons-pleasanton-ca",
  ["Amador Valley High", "Foothill High"],
  "Pleasanton’s two high schools take band seriously: Amador Valley’s wind ensembles have played Carnegie Hall and the Midwest Clinic, and Foothill runs marching band, concert band, wind ensemble and jazz band.",
  "I taught students in person in Pleasanton before my lessons moved online."),
 ("San Ramon", 3311, "online-lessons-sanramon-ca",
  ["California High", "Dougherty Valley High"],
  "San Ramon students go to California High or Dougherty Valley High, both in San Ramon Valley Unified.",
  "I taught students in person in San Ramon before my lessons moved online."),
 ("Danville", 3322, "online-lessons-danville-ca",
  ["San Ramon Valley High", "Monte Vista High"],
  "Danville’s two public high schools, San Ramon Valley High and Monte Vista, are part of San Ramon Valley Unified.", None),
 ("Walnut Creek", 3312, "online-lessons-walnutcreek-ca",
  ["Las Lomas High"],
  "Las Lomas High, in the Acalanes Union district, is known for an award-winning visual and performing arts program.", None),
 ("Lafayette", 3313, "online-lessons-lafayette-ca",
  ["Acalanes High"],
  "Lafayette students go to Acalanes High, the first of the four high schools in the Acalanes Union district.", None),
 ("Moraga", 3314, "online-lessons-moraga-ca",
  ["Campolindo High", "Miramonte High"],
  "Moraga students go to Campolindo High in town or to Miramonte, which serves Moraga and Orinda.", None),
 ("Castro Valley", 3320, "online-lessons-castro-valley-ca",
  ["Castro Valley High", "Canyon Middle"],
  "Castro Valley High runs a full instrumental music program, and the town even has its own adult community band.",
  "I taught students in person in Castro Valley before my lessons moved online."),
 ("Hayward", 3326, "online-lessons-hayward-ca",
  ["Hayward High", "Mt. Eden High", "Tennyson High"],
  "Hayward Unified has three comprehensive high schools, Hayward High, Mt. Eden and Tennyson, and the city has its own municipal band.", None),
 ("Union City", 3324, "online-lessons-union-city-ca",
  ["James Logan High"],
  "Union City students go to James Logan High, whose band and color guard program is one of the biggest in the area.", None),
 ("Berkeley", 3241, "online-lessons-berkeley-ca",
  ["Berkeley High"],
  "Berkeley’s school jazz program is famous: Berkeley High Jazz now has five bands, its Jazz Ensemble has often earned a spot at the Monterey Jazz Festival, and saxophonist Joshua Redman came up through it.",
  "I taught students in person in Berkeley before my lessons moved online."),
]
# Claims to keep checkable: "one of the biggest in the area" (Union City) is opinion; replaced below with the plain fact.
CITIES = [c if c[0] != "Union City" else (c[0], c[1], c[2], c[3], "Union City students go to James Logan High, which runs its own band and color guard program.", c[5]) for c in CITIES]

def esc(t): return _h.escape(t, quote=False)

def hero(city):
    return (f'<div class="aamr-s0 aamr-point" style="color:#fff">\n<img class="aamr-heropic" src="{U}2026/11/aam-home-adults-tall.webp" alt="Alex Attard pointing at the camera with his saxophone" style="width:100%;aspect-ratio:16 / 11;max-height:440px;object-fit:cover;object-position:center 22%">\n'
            f'<div class="aamr-herobox"><div style="max-width:1160px;width:100%;margin:0 auto;display:flex;flex-direction:column;gap:22px;align-items:flex-start">'
            f'<h1 style="font-size:clamp(40px,5.2vw,66px);line-height:1.02;letter-spacing:-0.02em;max-width:min(640px,100%)">Online saxophone lessons in {city} for students and adults</h1>'
            f'<p style="font-size:20px;line-height:1.55;max-width:520px">Plus clarinet, flute and piano. Live and one to one, from first notes and school band to college auditions, and for adults at any age.</p>'
            f'<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center;max-width:520px"><a href="{BOOK}" style="background:{GOLD};color:{INK};text-decoration:none;padding:16px 28px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book a free trial lesson</a>'
            f'<a href="https://alexattardmusic.com/scan/" style="background:transparent;color:#fff;text-decoration:none;padding:14px 24px;border:2px solid rgba(255,255,255,.75);border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Try my free practice app</a></div>'
            f'<p style="font-size:16px;line-height:1.5;max-width:520px;color:{SOFT}">The first lesson is free. The practice app is the one I built for my students: scan your sheet music, hear it, and play along.</p>'
            '</div></div></div>')

COLLEGES = ["UC Berkeley", "Stanford", "UCLA", "USC", "San José State", "Boise State"]
FIRST = {"Berkeley": "UC Berkeley", "Fremont": "Stanford", "Union City": "San José State", "Hayward": "San José State", "Livermore": "UCLA",
         "Pleasanton": "Stanford", "Dublin": "UCLA", "San Ramon": "USC", "Danville": "USC", "Walnut Creek": "UC Berkeley", "Lafayette": "Stanford",
         "Moraga": "UCLA", "Castro Valley": "Boise State"}
def colleges(city):
    i = COLLEGES.index(FIRST.get(city, "UC Berkeley")); pick = (COLLEGES[i:] + COLLEGES[:i])[:4]
    return ", ".join(pick[:-1]) + " and " + pick[-1]
ADULT_BAND = {"Castro Valley": "Castro Valley even has its own adult community band, a 60-piece volunteer concert band, to work toward.", "Hayward": "Hayward has its own municipal band, a good goal to work toward."}
def local(city, schools, para, taught):
    li = "".join(tick(s, "") for s in schools)
    t = f'<p style="font-size:17px;line-height:1.6;color:{MUTE}">{esc(taught)}</p>' if taught else ""
    return sec("#fff", INK,
        f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:flex-start"><div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:16px">'
        + h2m(f"Lessons for {city} students and adults")
        + f'<p style="font-size:17px;line-height:1.6;color:{MUTE}">{esc(para)}</p>'
        + f'<p style="font-size:17px;line-height:1.6;color:{MUTE}">Lessons work on what school bands ask for: tone, scales and sight-reading for seating auditions, the excerpts for honor band, and the swing and improvising jazz band needs. Beginners start from the first note.</p>'
        + t + f'<p style="font-size:17px;line-height:1.6;color:{MUTE}"><strong style="color:{INK}">Where my students have gone:</strong> {colleges(city)}, among others.</p></div>'
        f'<div style="flex:1 1 320px;min-width:0;background:{GREY};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:14px"><h3 style="font-size:22px">{city} schools</h3>{ul(li)}'
        f'<p style="font-size:15px;line-height:1.5;color:{MUTE}">Private and homeschool students too.</p>'
        f'<h3 style="font-size:22px;padding-top:10px">For adults in {city}</h3>'
        + ul(tick("Starting from scratch,", "at 40, 60 or any age.") + tick("Coming back", "after years away from the instrument.") + tick("Jazz and improvising:", "standards, the blues and playing by ear."))
        + (f'<p style="font-size:15px;line-height:1.5;color:{MUTE}">{ADULT_BAND[city]}</p>' if city in ADULT_BAND else "")
        + f'<p style="font-size:15px"><a href="https://alexattardmusic.com/learning-saxophone-at-40-guide/" style="color:{BLUE};font-weight:700">Is 40 too old to learn saxophone?</a></p></div></div>')

qa = lambda q, a: f'<details style="border-bottom:1px solid #D9DCE1;padding:6px 0"><summary style="font-size:18px;color:{INK};text-decoration:none">{q}</summary><p style="font-size:16px;line-height:1.6;color:{MUTE};padding:4px 0 14px">{a}</p></details>'
def faq(city):
    return (f'<div style="background:#fff;color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:18px">{h2m("Common questions")}<div>'
            + qa(f"Do you teach in person in {city}?", f"Lessons are online now, live and one to one over Microsoft Teams, so {city} students skip the drive and practice time stays at home. I taught in the Bay Area for 13 years and have taught online since 2020.")
            + qa("What time are lessons?", "You get your own weekly time slot, listed in Pacific Time. Tuition is billed monthly, in advance.")
            + qa("Do you prepare students for band auditions and ABRSM exams?", "Yes. I prepare students for middle and high school band and honor band auditions, and my ABRSM students have passed every grade with merit or distinction.")
            + '</div></div></div>')

def nearby(cur):
    links = "".join(f'<a href="{S}{c[2]}/" style="display:inline-block;padding:10px 16px;border:1.5px solid #C9CED6;border-radius:999px;color:{INK};text-decoration:none;font-weight:600;font-size:15px;min-height:20px">{c[0]}</a>'
                    for c in sorted(CITIES, key=lambda c: c[0]) if c[0] != cur)
    return sec(GREY, INK, f'{h2m("Online lessons across the Bay Area")}<p style="font-size:17px;line-height:1.6;color:{MUTE};max-width:640px">The same lessons, wherever you are. <a href="{S}" style="color:{BLUE};font-weight:700">How lessons work</a></p><div style="display:flex;flex-wrap:wrap;gap:10px">{links}</div>')

CTA = (f'<div class="aamr-s9" style="background:{INK};color:#fff;padding:0 clamp(20px,4vw,40px) 80px;text-align:center;display:flex;flex-direction:column;gap:22px;align-items:center">'
       f'<div class="aamr-staff" aria-hidden="true" style="width:100%;margin-bottom:58px"></div><h2 style="font-size:clamp(30px,3.6vw,46px)">Try a lesson free</h2><p style="font-size:19px;color:#fff">30 minutes, online.</p>'
       f'<a href="{BOOK}" style="background:{GOLD};color:{INK};text-decoration:none;padding:16px 28px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book a free trial lesson</a></div>')

def mob():
    m = ns["MOB"]; i = m.index(".aamr .aamr-bar{position:fixed")
    bar = m[i:m.rindex("}", 0, m.index("@media(prefers-reduced-motion"))]       # the bar rules, without the media query's closing brace
    return (".aamr .aamr-bar{display:none}\n@media(max-width:600px){\n"
            ".aamr .aamr-flow>div:not(.aamr-s0):not(.aamr-s9){padding-top:52px!important;padding-bottom:52px!important}\n"
            ".aamr .aamr-flow>div:not(.aamr-s0)>div{gap:22px!important}\n" + bar + "}\n"
            "@media(prefers-reduced-motion:reduce){.aamr .aamr-bar{transition:none}}\n")

def reviews(city):
    i = [c[0] for c in CITIES].index(city); rv = ns["REV"]; pick = [rv[i % len(rv)], rv[(i + 3) % len(rv)]]
    card = lambda w, r, q: (f'<figure style="margin:0;flex:1 1 300px;min-width:0;background:#fff;border-radius:16px;padding:26px;display:flex;flex-direction:column;gap:12px">'
                            f'<p style="font-size:15px;color:#9A6B0C;letter-spacing:2px" aria-label="5 out of 5 stars">★★★★★</p>'
                            f'<blockquote style="margin:0;border:0;padding:0;font-style:normal;font-family:Fraunces,Georgia,serif;font-size:20px;line-height:1.4">“{q}”</blockquote>'
                            f'<figcaption style="font-size:15px;color:{MUTE}"><span style="font-weight:700;color:{INK}">{w}</span>, {r}</figcaption></figure>')
    return sec(CREAM, INK, h2m("What students and parents say") + '<div style="display:flex;flex-wrap:wrap;gap:20px">' + "".join(card(w, r, q) for w, r, q, f in pick) + "</div>")
def page(c):
    city, pid, slug, schools, para, taught = c
    teach = ns["TEACH"]; anchor = tick("ABRSM:", "students through all eight piano grades, with merit and distinction", SOFT); assert anchor in teach
    teach = teach.replace(anchor, anchor + tick("College:", "students who went on to UC Berkeley, Stanford, UCLA, USC, San José State, Boise State and more", SOFT))
    body = (hero(city) + "\n" + local(city, schools, para, taught) + "\n" + ns["PRICES"] + "\n" + reviews(city) + "\n"
            + teach + "\n" + faq(city) + "\n" + nearby(city) + "\n" + CTA)
    body = re.sub(r'<img (?!class="aamr-heropic")', '<img loading="lazy" decoding="async" ', body).replace("box-sizing:border-box", "box-sizing:border-box!important")
    bar = ns["BAR"]
    html = (f'<div class="aamr">{ns["fonts"]}<style>{ns["css"]}{mob()}</style>\n<div class="aamr-flow">{body}</div>\n{bar}'
            f'<script>{ns["BARJS"]}</script></div>')
    assert html.count("<h1") == 1 and 'href="#"' not in html
    d = 0
    for m in re.finditer(r"<div\b|</div>", html):
        d += 1 if m.group(0) != "</div>" else -1
        assert d >= 0
    assert d == 0, (city, d)
    el = [{"id": "c1" + slug[-5:].replace("-", "0"), "elType": "section", "settings": {"layout": "full_width", "gap": "no", "css_classes": "aamr-full",
           "padding": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}, "margin": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}},
           "elements": [{"id": "c2" + slug[-5:].replace("-", "0"), "elType": "column", "settings": {"_column_size": 100, "_inline_size": None},
                         "elements": [{"id": "c3" + slug[-5:].replace("-", "0"), "elType": "widget", "settings": {"html": html}, "elements": [], "widgetType": "html"}]}]}]
    seo = {"title": f"Saxophone Lessons in {city}, CA, Online | Alex Attard",
           "desc": f"Online saxophone, clarinet, flute and piano lessons in {city} for students and adults, from a Bay Area teacher of 13 years. First lesson free.",
           "kw": f"saxophone lessons {city} CA"}
    return el, html, seo

OUT = ROOT + "wp/city/"; os.makedirs(OUT, exist_ok=True)
summary = []
for c in CITIES:
    el, html, seo = page(c)
    json.dump(el, open(OUT + c[2] + ".json", "w"), ensure_ascii=False, separators=(",", ":"))
    summary.append({"city": c[0], "id": c[1], "slug": c[2], "chars": len(html), "words": len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", html, flags=re.S).split()), **seo})
json.dump(summary, open(OUT + "_summary.json", "w"), indent=1, ensure_ascii=False)
for s in summary: print(s["city"], s["id"], s["chars"], s["words"], len(s["title"]), len(s["desc"]))
