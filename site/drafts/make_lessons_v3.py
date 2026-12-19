"""Lessons page v3 (19 Dec 2026): one page for three visitors -- a parent of a child, a teen, an adult learner.
Built from the live Lessons page (make_wp.py): the first screen names all three, a three-way picker answers each one
in one phone screen, then the same price, plan, reviews, teacher, questions and booking for everyone.
Facts come only from the live site and Alex's own words; reviews are word for word."""
import runpy, re, json, html as _h
ROOT = "/home/claude/work/design_site/"
ns = runpy.run_path(ROOT + "gen/make_wp.py", run_name="lessons_parts")
INK, GOLD, MUTE, BLUE, U, BOOK, SOFT, GREY, CREAM = (ns[k] for k in ("INK", "GOLD", "MUTE", "BLUE", "U", "BOOK", "SOFT", "GREY", "CREAM"))
LIVE = open(ROOT + "wp/lessons.html").read()

def top_sections(h):
    """The live page's top-level blocks inside .aamr-flow, by their aamr-sN tag (the city row has no tag: key 'city')."""
    i = h.index('<div class="aamr-flow">') + len('<div class="aamr-flow">'); d = 0; start = None; out = {}
    for m in re.finditer(r"<div\b[^>]*>|</div>", h[i:]):
        if m.group(0) != "</div>":
            if d == 0: start = i + m.start(); tag = m.group(0)
            d += 1
        else:
            d -= 1
            if d == 0:
                k = re.search(r'aamr-s(\d+)', tag); out[f"s{k.group(1)}" if k else "city"] = h[start:i + m.end()]
            if d < 0: break
    return out
S = top_sections(LIVE)
assert {"s0", "s2", "s5", "s6", "s9", "s10", "s11", "city"} <= set(S), S.keys()

# ---- 1. first screen: name the lesson and all three visitors; price on the first screen
hero = S["s0"]
a = '>Learn from a working saxophonist, one to one.</h1>'; assert a in hero
hero = hero.replace(a, '>Online saxophone lessons for kids, teens and adults</h1>')
a = re.search(r'<p style="font-size:20px;line-height:1.55;max-width:500px">.*?</p>', hero).group(0)
hero = hero.replace(a, '<p style="font-size:20px;line-height:1.55;max-width:520px">Plus clarinet, flute and piano. Live and one to one, with a written practice plan after every lesson.</p>')
a = '<span style="font-size:16px">The first one is free.</span>'; assert a in hero
hero = hero.replace(a, '<span style="font-size:16px">First lesson free. Then $40 for 30 minutes.</span>')

# ---- 2. the three-way picker
def pts(items):
    return '<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px">' + "".join(
        f'<li style="display:flex;gap:12px;align-items:flex-start;font-size:17px;line-height:1.5;color:{INK}"><span aria-hidden="true" style="flex:none;width:8px;height:8px;border-radius:50%;background:{GOLD};margin-top:9px"></span><span>{t}</span></li>' for t in items) + "</ul>"
def quote(q, who, role):
    return (f'<figure style="margin:0;border-top:1px solid #E3E5E8;padding-top:16px"><blockquote style="margin:0;border:0;padding:0;font-style:normal;font-family:Fraunces,Georgia,serif;font-size:18px;line-height:1.4;color:{INK}">“{q}”</blockquote>'
            f'<figcaption style="font-size:15px;color:{MUTE};margin-top:8px"><span style="font-weight:700;color:{INK}">{who}</span>, {role}</figcaption></figure>')
BTN = f'<a href="{BOOK}" style="align-self:flex-start;background:{GOLD};color:{INK};text-decoration:none;padding:15px 26px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book a free trial lesson</a>'
REV = {r[0]: r for r in ns["REV"]}
PATHS = [
 ("child", "My child", "For your child",
  ["Patient one-to-one teaching from the very first notes.",
   "A written plan after every lesson, so you both know what to practice.",
   "A progress report every three months, with the next goals."],
  quote(REV["Jeannett"][2], "Jeannett", REV["Jeannett"][1])),
 ("teen", "My teen", "For your teen",
  ["Band, honor band and seating auditions, and ABRSM exams.",
   "Jazz: improvising, chord symbols and the blues.",
   "Students in top All-State Band chairs, and students who went on to UC Berkeley, Stanford, UCLA and USC."],
  quote(REV["Chloe"][2], "Chloe", REV["Chloe"][1])),
 ("adult", "Me (adult)", "For you, as an adult",
  ["Starting from scratch, at 40, 60 or any age, or coming back after years away.",
   "The music you always wanted to play: jazz standards, the blues, playing by ear.",
   "A weekly time that fits around work, online, with no drive."],
  f'<p style="font-size:16px;line-height:1.5;border-top:1px solid #E3E5E8;padding-top:16px"><a href="https://alexattardmusic.com/learning-saxophone-at-40-guide/" style="color:{BLUE};font-weight:700">Is 40 too old to learn saxophone? Read my honest answer</a></p>'),
]
tabs = "".join(f'<button type="button" class="aamr-ptab" role="tab" id="aamr-pt-{k}" aria-controls="aamr-pp-{k}" aria-selected="{"true" if i == 0 else "false"}">{lab}</button>' for i, (k, lab, *_r) in enumerate(PATHS))
panels = "".join(f'<div class="aamr-ppanel" role="tabpanel" id="aamr-pp-{k}" aria-labelledby="aamr-pt-{k}" data-path="{k}"><h3 style="font-size:24px;line-height:1.2">{h3}</h3>{pts(items)}{extra}{BTN}</div>'
                 for k, lab, h3, items, extra in PATHS)
PICK = (f'<div class="aamr-pick" style="background:#fff;color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:24px">'
        f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">Who are the lessons for?</h2>'
        f'<div class="aamr-ptabs" role="tablist" aria-label="Who are the lessons for?">{tabs}</div><div class="aamr-ppanels">{panels}</div></div></div>')
PCSS = f"""
.aamr .aamr-ptabs{{display:none}}
.aamr .aamr-ppanels{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}}
.aamr .aamr-ppanel{{background:{GREY};border-radius:18px;padding:28px;display:flex;flex-direction:column;gap:16px;box-sizing:border-box!important}}
@media(max-width:900px){{.aamr .aamr-ppanels{{grid-template-columns:1fr}}}}
.aamr .aamr-ppanel>a{{margin-top:auto}}
@media(min-width:601px){{.aamr.aamr .aamr-ppanel>a{{background:transparent!important;border:2px solid {INK};padding:13px 24px!important}}}}
@media(max-width:600px){{
.aamr .aamr-pick.aamr-pjs .aamr-ptabs{{display:flex;gap:8px}}
.aamr.aamr .aamr-ptab{{flex:1 1 0;min-height:48px;border:2px solid #C9CED6;border-radius:999px;background:#fff;color:{INK};font:700 16px/1.2 Figtree,system-ui,sans-serif;letter-spacing:0;text-transform:none;padding:0 8px;cursor:pointer}}
.aamr.aamr .aamr-ptab[aria-selected=true]{{background:{INK};border-color:{INK};color:#fff}}
.aamr .aamr-pick.aamr-pjs .aamr-ppanel[hidden]{{display:none}}
.aamr .aamr-ppanel{{padding:20px 18px}}
.aamr .aamr-flow .aamr-heropic{{max-height:210px!important;aspect-ratio:16 / 9!important}}
.aamr.aamr .aamr-s0 h1{{font-size:36px!important;line-height:1.06!important}}
.aamr .aamr-s9 a{{display:inline-block;padding:12px 0}}
}}
"""
PJS = """(function(){var R=document.currentScript.closest('.aamr'),P=R&&R.querySelector('.aamr-pick');if(!P)return;
var T=[].slice.call(P.querySelectorAll('.aamr-ptab')),Q=[].slice.call(P.querySelectorAll('.aamr-ppanel')),mq=window.matchMedia('(max-width:600px)');
function show(i,user){T.forEach(function(t,k){t.setAttribute('aria-selected',k===i?'true':'false');t.tabIndex=k===i?0:-1;});
Q.forEach(function(p,k){p.hidden=mq.matches&&k!==i;});
if(user&&window.gtag){try{gtag('event','lesson_path',{path:Q[i].getAttribute('data-path')});}catch(e){}}}
P.classList.add('aamr-pjs');T.forEach(function(t,k){t.addEventListener('click',function(){show(k,1);});
t.addEventListener('keydown',function(e){var d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(d){e.preventDefault();var n=(k+d+T.length)%T.length;show(n,1);T[n].focus();}});});
var at=0;try{var m=/[?&]for=(child|teen|adult)/.exec(location.search);if(m)at=['child','teen','adult'].indexOf(m[1]);}catch(e){}
show(at,0);if(mq.addEventListener)mq.addEventListener('change',function(){var i=T.findIndex?T.findIndex(function(t){return t.getAttribute('aria-selected')==='true'}):0;show(i<0?0:i,0);});})();"""

# ---- 3. what stays: price and how to start, what you get, reviews, teacher, questions, city row, last button
body = "\n".join([hero, PICK, S["s6"], S["s2"], S["s5"], S["s9"], S["s10"], S["city"], S["s11"]])

# ---- CSS: the live page's, minus the phone reordering (the order is now the page order)
MOB = "\n".join(l for l in ns["MOB"].splitlines() if not l.startswith(".aamr .aamr-flow>div{order") and not l.startswith(".aamr.aamr .aamr-s0{order"))
GREET = ns["GREET"].replace('"Online "+i+" lessons you can see working."', '"Online "+i+" lessons for kids, teens and adults"')
assert GREET != ns["GREET"]
html = (f'<div class="aamr">{ns["fonts"]}<style>{ns["css"]}{ns["TQCSS"]}{MOB}{PCSS}</style>\n<div class="aamr-flow">{body}</div>\n{ns["BAR"]}{GREET}'
        f'<script>{ns["TQJS"]}</script><script>{ns["BARJS"]}</script><script>{PJS}</script></div>')
assert html.count("<h1") == 1 and "In-studio" not in html and 'href="#"' not in html
d = 0
for m in re.finditer(r"<div\b|</div>", html):
    d += 1 if m.group(0) != "</div>" else -1; assert d >= 0
assert d == 0
live = json.load(open(ROOT + "wp/site/lessons.json"))
live[0]["elements"][0]["elements"][0]["settings"]["html"] = html
json.dump(live, open(ROOT + "wp/site/lessons-v3.json", "w"), ensure_ascii=False, separators=(",", ":"))
open(ROOT + "wp/lessons-v3.html", "w").write(html)
words = len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", html, flags=re.S).split())
print("v3:", len(html), "chars;", words, "words; live words:", len(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", LIVE, flags=re.S).split()))
