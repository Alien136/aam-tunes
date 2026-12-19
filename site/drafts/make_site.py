"""Build the WordPress layout (Elementor data) for every remaining page of the site refresh.

Each page is a list of full-width sections. Text and pictures are our own HTML blocks (class aamr, own styles).
Working parts (booking form, My Music Staff, MailerLite, player, theory, sight-reading, blog list, policy text)
are the live page's own widgets, copied across unchanged and only wrapped in a styled row.
Output: wp/site/<slug>.json (the _elementor_data) and wp/site/<slug>_test.html (a local stand-in for testing).
"""
import json, re, copy, hashlib, os, sys
ROOT = "/home/claude/work/design_site/"
src = open(ROOT + "gen/build.py").read().split("\nlayout = ")[0]
ns = {}; exec(src, ns)
B, IMG = ns["B"], ns["IMG"]
INK, BLUE, GOLD, CREAM, GREY, SOFT, MUTE, DARK2 = (ns[k] for k in ("INK", "BLUE", "GOLD", "CREAM", "GREY", "SOFT", "MUTE", "DARK2"))
slim, wrap, grid, h2, para, gold, ghost, blue, pic, step, fact, cat = (ns[k] for k in ("slim", "wrap", "grid", "h2", "para", "gold", "ghost", "blue", "pic", "step", "fact", "cat"))
CTA, REFER, SIZES = ns["CTA"], ns["REFER"], ns["SIZES"]
LIVEP = json.load(open(ROOT + "live_pages.json"))
U = "https://alexattardmusic.com/wp-content/uploads/"
S = "https://alexattardmusic.com/"
BOOK = S + "contact/#book"
LIVE = {"side": "2025/03/Alex-with-sax-side-view-800x835-1.webp", "up": "2025/03/Alex-looking-up-800-x-835.webp", "neon": "2025/03/alex-neon-sign.jpg",
        "band": "2025/03/alex-with-band-1024x768.jpg", "starter": "2026/11/aam-home-starter-pack-1024x587.webp", "concert": "2026/11/aam-home-concert-poster.jpg",
        "wedding": "2026/11/aam-home-wedding-poster.jpg", "g_sax": "2025/04/yamaha-280.jpg", "g_cl": "2025/04/Yamaha-clarinet-768x605.jpg", "g_fl": "2025/04/Flute-768x766.jpg",
        "g_pn": "2025/04/yamah-piano-768x663.jpg", "greenlight": "2025/03/MG_4417-1536x1024.jpg", "djcrowd": "2025/03/MG_3920-1536x1024.jpg",
        "brassband": "2025/03/IMG_1393-1024x768.jpeg", "horns": "2025/03/IMG_4779-1024x525.jpg", "yosemite": "2025/03/2032.Yosemite_Wedding_Photographer-1024x683.jpg",
        "bigstage": "2025/03/IMG_0954-1536x1024.jpg", "app": "2026/11/aam-home-practice-app.webp"}
BLOB = {v: k for k, v in IMG.items()}
G = ns["G"]

def fix(body):
    """Same responsive rewrites the mockup pages got, then real pictures and scoped class names."""
    body = body.replace("px 40px", "px clamp(20px,4vw,40px)").replace("padding:0 40px 80px", "padding:0 clamp(20px,4vw,40px) 80px")
    for px, (mn, vw) in SIZES.items():
        body = body.replace(f"font-size:{px}px", f"font-size:clamp({mn}px,{vw}vw,{px}px)")
    def sw(m):
        k = BLOB["/_blob/" + m.group(1)]; assert k in LIVE, k
        return U + LIVE[k]
    body = re.sub(r"/_blob/([0-9a-f]{32})", sw, body)
    body = re.sub(r'class="(ph-|staffbg\b|staff\b)', lambda m: 'class="aamr-' + m.group(1), body)      # also when another class follows (aamr-top)
    body = body.replace("box-sizing:border-box", "box-sizing:border-box!important")
    return body

def link(body, text, url, new=False, count=0):
    pat = re.compile(r'<a href="#"([^>]*)>' + re.escape(text) + "</a>")
    assert pat.search(body), text
    ex = ' target="_blank" rel="noopener"' if new else ""
    return pat.sub(lambda m: f'<a href="{url}"{ex}{m.group(1)}>{text}</a>', body, count=count)

MAILTO = None
for e in json.loads(LIVEP["starter-pack"]["meta"]["_elementor_data"])[-1]["elements"]:
    if e.get("widgetType") == "button": MAILTO = e["settings"]["link"]["url"]
assert MAILTO and MAILTO.startswith("mailto:")
REFER_L = link(REFER, "Tell a friend", MAILTO.replace("&", "&amp;").replace('"', "&quot;"))
CTA_L = link(CTA, "Book a free trial lesson", BOOK)

FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">'
u = lambda k: U + LIVE[k]
small = lambda k: u(k).replace("1536x1024", "1024x683")
CSS = f"""
.aamr.aamr,.aamr.aamr *{{box-sizing:content-box}}
.aamr.aamr{{font-family:Figtree,system-ui,sans-serif;color:{INK};font-size:16px;line-height:1.5;text-align:left}}
.aamr.aamr h1,.aamr.aamr h2,.aamr.aamr h3{{font-family:Fraunces,Georgia,serif;font-weight:600;margin:0;padding:0;color:inherit;text-transform:none;text-wrap:balance}}
.aamr.aamr h3{{line-height:1.25}}
.aamr.aamr p{{margin:0;padding:0}}
.aamr.aamr img,.aamr.aamr video{{max-width:100%;border:0}}
.aamr.aamr img{{height:auto}}
.aamr.aamr a{{box-shadow:none}}
.aamr.aamr a:hover,.aamr.aamr a:focus{{opacity:.9}}
.aamr .aamr-ph-stage{{background:{G},url({u("bigstage")}) center 35%/cover {INK}}}
.aamr .aamr-ph-green{{background:{G},url({u("greenlight")}) center 30%/cover {INK}}}
.aamr .aamr-ph-cta3{{background:linear-gradient(rgba(21,24,29,.74),rgba(21,24,29,.74)),url({u("djcrowd")}) center 40%/cover {INK}}}
@media(max-width:1024px){{.aamr .aamr-ph-stage{{background-image:{G},url({small("bigstage")})}}.aamr .aamr-ph-green{{background-image:{G},url({small("greenlight")})}}.aamr .aamr-ph-cta3{{background-image:linear-gradient(rgba(21,24,29,.74),rgba(21,24,29,.74)),url({small("djcrowd")})}}}}
.aamr .aamr-staffbg{{background:repeating-linear-gradient(rgba(227,176,75,.22) 0 1px,transparent 1px 11px) right clamp(20px,4vw,40px) bottom 28px/24% 45px no-repeat {INK}}}
.aamr .aamr-staff{{height:29px;background:repeating-linear-gradient(rgba(227,176,75,.55) 0 1px,transparent 1px 7px)}}
.aamr-row{{padding:clamp(40px,6vw,72px) clamp(20px,4vw,40px)!important;font-family:Figtree,system-ui,sans-serif}}
.aamr-row>.elementor-container{{max-width:1160px!important;margin:0 auto!important;display:flex!important;flex-wrap:wrap!important;gap:clamp(24px,4vw,48px);align-items:flex-start}}
.aamr-row>.elementor-container>.elementor-column{{width:auto!important;min-width:0;flex:1 1 400px}}
.aamr-row>.elementor-container>.elementor-column>.elementor-widget-wrap{{padding:0!important;row-gap:16px}}
.aamr-row .elementor-widget-wrap>.elementor-element{{margin-bottom:0!important;width:100%}}
.aamr-row.aamr-dark{{background:{INK}}}.aamr-row.aamr-grey{{background:{GREY}}}.aamr-row.aamr-cream{{background:{CREAM}}}.aamr-row.aamr-white{{background:#fff}}
.aamr-row.aamr-center>.elementor-container{{align-items:center}}
.aamr-row .elementor-column.aamr-f3{{flex:3 1 460px}}.aamr-row .elementor-column.aamr-f2{{flex:2 1 320px}}
.aamr-row .elementor-column.aamr-fbig{{flex:999 1 460px}}.aamr-row .elementor-column.aamr-fpic{{flex:1 1 400px;max-width:520px}}
.aamr-row .elementor-column.aamr-card>.elementor-widget-wrap,.aamr-row .aamr-cardw>.elementor-widget-container{{background:#fff;color:{INK};border-radius:16px;padding:clamp(20px,3vw,32px)!important}}
.aamr-row .aamr-cardw{{max-width:520px}}
.aamr-row.aamr-narrow>.elementor-container{{max-width:720px!important}}
.aamr-row.aamr-wide>.elementor-container{{max-width:1200px!important}}
.aamr-row.aamr-tool{{padding-top:24px!important;padding-bottom:40px!important}}
.aamr-card .fluentform,.aamr-card .fluentform-widget-wrapper,.aamr-card .frm-fluent-form{{max-width:none!important;width:100%!important}}
.aamr-row .aamr-card form.frm-fluent-form button.ff-btn-submit,.aamr-row .aamr-card form.frm-fluent-form button.ff-btn-submit:hover{{background:{GOLD}!important;color:{INK}!important;border:0!important;border-radius:999px!important;font-family:Figtree,system-ui,sans-serif!important;font-weight:700!important;font-size:17px!important;padding:16px 28px!important;width:100%;min-height:52px}}
.aamr-card .frm-fluent-form label,.aamr-card .frm-fluent-form input,.aamr-card .frm-fluent-form select{{font-family:Figtree,system-ui,sans-serif!important}}
.aamr-card .frm-fluent-form input,.aamr-card .frm-fluent-form select{{border-radius:10px!important;min-height:48px;font-size:16px!important}}
.aamr-prose{{font-family:Figtree,system-ui,sans-serif;font-size:17px;line-height:1.65;color:{MUTE}}}
.aamr-prose h2,.aamr-prose h3{{font-family:Fraunces,Georgia,serif!important;font-weight:600;color:{INK};text-transform:none}}
.aamr-prose a{{color:{BLUE}}}
.aamr .aamr-pd{{display:none}}
@media(max-width:600px){{
body:not(.home) .elementor>.elementor-element.elementor-top-section:first-child>.elementor-container{{padding-top:0!important}}
.aamr .aamr-top{{padding:24px 20px 28px!important;min-height:0!important}}
.aamr .aamr-top>div,.aamr .aamr-top>div>div:first-child{{gap:14px!important}}
.aamr .aamr-top h1,.aamr .aamr-top h2{{font-size:30px!important;line-height:1.08!important}}
.aamr .aamr-top p{{font-size:17px!important}}
.aamr .aamr-top.aamr-staffbg{{background-image:none!important}}
.aamr-row.aamr-toprow{{padding-top:18px!important;padding-bottom:32px!important}}
.aamr-row.aamr-toprow>.elementor-container{{gap:14px!important}}
.aamr-row.aamr-toprow h1{{font-size:30px!important;line-height:1.08!important}}
.aamr-row.aamr-toprow .elementor-column:first-child p{{font-size:17px!important}}
.aamr-row.aamr-toprow .elementor-column:first-child .aamr>div{{gap:14px!important}}
.aamr-row.aamr-second{{padding-top:16px!important}}
.aamr-row.aamr-second .elementor-widget-container{{margin-top:0!important}}
.aamr .aamr-top+div{{padding-top:24px!important}}
.aamr-row.aamr-tool{{padding-top:12px!important}}
.aamr .aamr-pl{{display:none!important}}
.aamr .aamr-pd{{display:block}}
.aamr-row.aamr-toprow .aamr-card>.elementor-widget-wrap,.aamr-row.aamr-second .aamr-card>.elementor-widget-wrap{{row-gap:0!important;padding:10px 14px!important}}
.aamr-row.aamr-toprow .aamr-card .ff-el-group{{margin-bottom:8px!important}}
.aamr-row.aamr-toprow .aamr-card .ff-el-input--label{{margin-bottom:4px!important}}
}}
"""

# ---------- Elementor pieces ----------
_n = [0]
def rid(slug):
    _n[0] += 1
    return hashlib.sha1(f"{slug}-{_n[0]}".encode()).hexdigest()[:7]
ZERO = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
class Page:
    def __init__(self, slug, live_slug, title):
        self.slug, self.live, self.title, self.secs, self.first = slug, live_slug, title, [], True
        self.data = json.loads(LIVEP[live_slug]["meta"]["_elementor_data"])
    def html(self, body):
        body = fix(body)
        # 18 Dec 2026 (Alex): no gold label over a heading, and plain, short wording
        body = re.sub(r'<p style="font-size:15px;font-weight:700;color:#E2B552">[^<]*</p>\s*', "", body)
        for _o, _n in (("30 minutes, online, no card needed. Name, email and instrument is all I ask.", "30 minutes, online."), ("A personalized practice planner for the week.", "A practice plan for the week."),
                       ("30 minutes, online, one to one. No card needed.", "30 minutes, online, one to one.")):
            body = body.replace(_o, _n)
        assert 'href="#"' not in body, (self.slug, re.findall(r'<a href="#"[^>]*>[^<]*', body))
        assert "/_blob/" not in body and "<input" not in body and "<button" not in body, self.slug
        if self.slug != "starter-pack": body = body.replace("<img ", '<img loading="lazy" decoding="async" ')
        pre = FONTS + "<style>" + CSS + "</style>" if self.first else ""
        self.first = False
        return {"id": rid(self.slug), "elType": "widget", "settings": {"html": f'<div class="aamr">{pre}\n{body}\n</div>'}, "elements": [], "widgetType": "html"}
    def livew(self, wtype, nth=0, cls=None, needle=None):
        found = []
        def walk(els):
            for e in els:
                if e.get("widgetType") == wtype and (needle is None or needle in json.dumps(e["settings"])): found.append(e)
                walk(e.get("elements", []))
        walk(self.data)
        w = copy.deepcopy(found[nth]); w["id"] = rid(self.slug)
        if cls: w["settings"]["_css_classes"] = cls
        w["_live"] = True
        return w
    def col(self, items, cls="", size=50):
        return {"id": rid(self.slug), "elType": "column", "settings": {"_column_size": size, "_inline_size": None, "css_classes": cls}, "elements": items}
    def sec(self, cols, cls):
        self.secs.append({"id": rid(self.slug), "elType": "section", "settings": {"layout": "full_width", "gap": "no", "css_classes": cls, "padding": ZERO, "margin": ZERO}, "elements": cols})
    def full(self, body):
        if not self.secs:      # the top of the page (phone layout, 19 Dec 2026)
            body = body.lstrip()
            assert body.startswith("<div"), self.slug
            m = re.match(r'<div( class="([^"]*)")?', body)
            body = ('<div class="' + (m.group(2) + " " if m.group(2) else "") + 'aamr-top"' + body[m.end():]) if m.group(1) else '<div class="aamr-top"' + body[4:]
        self.sec([self.col([self.html(body)], size=100)], "aamr-full")
    def row(self, cls, *cols):
        if not self.secs: cls += " aamr-toprow"
        elif len(self.secs) == 1 and "aamr-top" in json.dumps(self.secs[0]): cls += " aamr-second"
        self.sec(list(cols), "aamr-row " + cls)

PAGES = []
def newpage(slug, live_slug, title):
    p = Page(slug, live_slug, title); PAGES.append(p); return p
tool = lambda h1, sub: f'<div class="aamr-staffbg" style="color:#fff;padding:40px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:8px"><h2 style="font-size:clamp(30px,3.6vw,42px);line-height:1.08">{h1}</h2><p style="font-size:17px;line-height:1.5;color:#fff;max-width:620px">{sub}</p></div></div>'

# ---------- About ----------
p = newpage("about", "alex-attard-about", "About")
b = B["About.dc.html"][3]
old = "Private students have completed all eight grades of ABRSM piano exams with merit and distinction."
assert old in b
b = b.replace(old, old[:-1] + ", and earned top chair positions in the California All-State Band and in local school jazz and symphonic bands.")
old = "and a regular with DJs at weddings and private events.", SOFT
perf = "Jazz, contemporary and brass band music. Saxophonist of Ajavu, a Steely Dan and Chicago tribute band, and a regular with DJs at weddings and private events."
assert para(perf) in b
b = b.replace(para(perf), para(perf) + para("Touring has led to collaborations with Grammy Award-winning musicians from Tower of Power, Whitesnake, the Doobie Brothers, Santana, Earth, Wind &amp; Fire and Steely Dan. I have also shared the stage with Lenny Pickett of Saturday Night Live, the Tommy Igoe Groove Conspiracy, Kyle Athayde Dance Party and Two Friends."))
old_ = para("Thirteen years of teaching, privately and for programs in San Francisco, in person and online.", SOFT); assert old_ in b
b = b.replace(old_, para("Born and raised in the San Francisco Bay Area, I began piano lessons at six and took up the saxophone in grade school. I earned a bachelor’s and a master’s degree in music at California State University, East Bay, specializing in jazz saxophone and jazz studies.", SOFT) + old_)
b = link(b, "Learn about lessons", S + "saxophone-flute-clarinet-piano-lessons/")
b = link(b, "Find out more about events", S + "events/")
b = link(b, "Book a free trial lesson", BOOK)
p.full(b)

# ---------- Events ----------
CLIPJS = """(function(){var R=document.currentScript.closest('.aamr'),v=R&&R.querySelector('.aamr-clip');if(!v)return;v.muted=true;
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){v.removeAttribute('autoplay');v.pause();return;}
function go(on){try{if(on){var p=v.play();if(p&&p.catch)p.catch(function(){});}else v.pause();}catch(e){}}
if('IntersectionObserver' in window)new IntersectionObserver(function(es){go(es[0].isIntersecting);},{threshold:0.3}).observe(v);else go(true);})();"""
p = newpage("events", "events", "Events")
b = B["Events.dc.html"][3]
for old_, new_ in (("Two ways to book", "Book a wedding saxophonist or a full band"),
    ("Saxophone alongside top DJs, through my relationship with Sounds Elevated events.", "I work with some of the area’s top DJs through my relationship with Sounds Elevated events, at weddings, private events and corporate gatherings. As a wedding saxophonist I play alongside the DJ, from an elegant cocktail hour to a full dance floor, lifting the energy of the room so your guests remember the night."),
    ("Ajavu plays the music of Steely Dan and Chicago, with hundreds of shows behind it.", "I am the saxophonist of Ajavu, a Steely Dan and Chicago tribute band with hundreds of shows behind it. If you want those classics at your festival or private event, Ajavu brings high-energy performances with intricate arrangements and faithful renditions.")):
    assert old_ in b, old_; b = b.replace(old_, new_)
b = link(b, "Book Alex via Sounds Elevated", "https://www.soundselevated.com/contact", new=True)
b = link(b, "Book Ajavu", "http://www.ajavu.com", new=True)
a = b.index('<div style="background:' + CREAM); z = b.index('<div class="ph-cta3"')
vid = lambda k, mp4, lab, st: f'<video controls playsinline preload="none" poster="{IMG[k]}" aria-label="{lab}" style="{st};display:block;border-radius:16px;background:#000;object-fit:cover"><source src="{U}2026/11/{mp4}" type="video/mp4"></video>'
clips = (f'<div style="display:flex;flex-wrap:wrap;gap:24px;justify-content:center;align-items:flex-start">'
         f'<div style="flex:3.16 1 420px;min-width:0">{vid("concert", "aam-home-concert-clip-small.mp4", "Concert clip: Alex on stage with the band", "width:100%;aspect-ratio:16 / 9")}<p style="font-size:15px;font-weight:600;padding-top:10px">Concert clip</p></div>'
         f'<div style="flex:1 1 220px;min-width:0;max-width:340px">{vid("wedding", "aam-home-wedding-clip-small.mp4", "Wedding clip: Alex playing saxophone on a dance floor", "width:100%;aspect-ratio:9 / 16")}<p style="font-size:15px;font-weight:600;padding-top:10px">Wedding clip</p></div></div>')
clips = f'<div style="max-width:860px;margin:0 auto;width:100%">{vid("concert", "aam-home-concert-clip-small.mp4", "Concert clip: Alex on stage with the band", "width:100%;aspect-ratio:16 / 9")}</div>'
b = b[:a] + wrap(h2("See it live") + clips, CREAM) + b[z:]
# The top of the page: words on the left, the wedding clip playing by itself (silent) on the right (Alex, 18 Dec 2026)
_e = b.index("</div>\n</div>\n</div>") + len("</div>\n</div>\n</div>"); _old = b[:_e]
_h1 = re.search(r"<h1[^>]*>(.*?)</h1>", _old, re.S).group(1); _sub = re.search(r"</h1>\s*<p[^>]*>(.*?)</p>", _old, re.S).group(1); _btn = re.search(r'<div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">(.*?)</div>\s*</div>\s*</div>$', _old, re.S).group(1)
b = (f'<div class="ph-stage" style="color:#fff;padding:56px 40px"><div style="max-width:1160px;margin:0 auto;display:flex;flex-wrap:wrap;gap:40px;align-items:center">'
     f'<div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:20px;align-items:flex-start"><h1 style="font-size:58px;line-height:1.04;letter-spacing:-0.02em">{_h1}</h1><p style="font-size:20px;line-height:1.55;color:#fff;max-width:540px">{_sub}</p><div style="display:flex;flex-wrap:wrap;gap:14px;align-items:center">{_btn}</div></div>'
     f'<div style="flex:0 1 240px;min-width:0;margin:0 auto"><video class="aamr-clip" controls muted loop playsinline preload="none" poster="{U}2026/11/aam-home-wedding-poster.jpg" aria-label="Wedding clip: Alex playing saxophone on a dance floor" style="width:100%;aspect-ratio:9 / 16;object-fit:cover;border-radius:16px;display:block;background:#000;box-shadow:0 18px 50px rgba(0,0,0,.5)"><source src="{U}2026/11/aam-home-wedding-clip-small.mp4#t=1" type="video/mp4"></video></div>'
     '</div></div>') + b[_e:] + "<script>" + CLIPJS + "</script>"
p.full(b)

# ---------- Contact (booking form: live Fluent Form 3 and its #book anchor, unchanged) ----------
p = newpage("contact", "contact", "Contact")
CSTEPS = (f'{step(1, "Fill out the form", "It takes less than a minute.")}{step(2, "I email you within 24 hours", "We pick a time that suits you.")}{step(3, "We meet online", "You leave with a first practice plan.")}'
          f'<p style="font-family:Fraunces,Georgia,serif;font-size:20px;line-height:1.4;border-left:3px solid {GOLD};padding-left:16px">“Getting his name as a recommendation was the best thing for my kiddo and for us.” <span style="font-family:Figtree,sans-serif;font-size:14px">Raeceen, parent</span></p>')
left = f'''<div style="color:#fff;display:flex;flex-direction:column;gap:24px">
<h1 style="font-size:56px;line-height:1.05">Book your free trial lesson</h1>
<p style="font-size:19px;line-height:1.55"><span class="aamr-pl">Saxophone, clarinet, flute or piano. </span>30 minutes, online, one to one. No card needed.</p>
<div class="aamr-pl" style="display:flex;flex-direction:column;gap:24px">{CSTEPS}</div>
</div>'''
p.row("aamr-dark", p.col([p.html(left)]),
      p.col([p.livew("menu-anchor"), p.html('<h2 class="aamr-pl" style="font-size:26px">Your details</h2>'), p.livew("fluent-form-widget")], "aamr-card"))
p.full(f'<div class="aamr-pd">' + wrap(f'<div style="display:flex;flex-direction:column;gap:24px">{CSTEPS}</div>', INK, 32, "#fff") + '</div>')

# ---------- Student login (live My Music Staff login widget, unchanged) ----------
p = newpage("student-login", "student-login", "Student Login")
p.full(slim("Student and parent login", "Your schedule, your practice tools and your theory cards in one place.").replace("<p style=", '<p class="aamr-pl" style=', 1))      # phones: the login boxes and button on the first screen
dark = lambda h, t, btn, url: f'<div style="background:{INK};color:#fff;border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:12px;align-items:flex-start"><h2 style="font-size:23px">{h}</h2><p style="font-size:16px;line-height:1.55;color:{SOFT}">{t}</p>{link(gold(btn), btn, url)}</div>'
p.row("aamr-grey",
      p.col([p.html(f'<h2 class="aamr-pl" style="font-size:24px">Lessons and billing</h2><p class="aamr-pl" style="font-size:16px;line-height:1.55;color:{MUTE};padding-top:10px">Log in to see your lesson schedule, invoices, payment settings and lesson notes.</p>'),
             p.livew("html", needle="mymusicstaff")], "aamr-card"),
      p.col([p.html(f'<div style="display:flex;flex-direction:column;gap:24px">'
                    + dark("Practice with the band", "Play along with your PDFs at any tempo. Scan the QR code on page 1, or open My tunes.", "Open the player", S + "play/")
                    + dark("Music theory", "Flash cards for notes, keys and rhythms.", "Open theory", S + "theory/")
                    + dark("Sight-reading", "A new line every time, made from the notes your booklet has taught you.", "Open sight-reading", S + "sight/") + "</div>")]))
p.full(REFER_L)

# ---------- Enroll (live My Music Staff sign-up widget, unchanged) ----------
p = newpage("enroll", "enroll", "Enroll")
p.full(slim("Welcome to the family", "Sign up here to reserve your weekly time slot."))
side = f'''<div style="display:flex;flex-direction:column;gap:24px">
<div style="background:{INK};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:18px;border-top:3px solid {GOLD}">
<h2 style="font-size:23px;color:#fff">How lessons work</h2>
{fact("Live and one to one", "Online over Microsoft Teams. Lesson times are listed in Pacific Time.")}
{fact("A planner after every lesson", "A personalized practice planner for the week.")}
{fact("Your own weekly time slot", "Reserved for you once you sign up.")}
</div>
<div style="background:#fff;border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:12px"><h2 style="font-size:21px">Before you sign up</h2><p style="font-size:16px;line-height:1.55;color:{MUTE}">Tuition, payment, cancellations and make-ups are in the studio policies.</p>{link(blue("Read the studio policies"), "Read the studio policies", S + "policy/")}<a href="{S}student-login/" style="font-size:15px;font-weight:600;display:inline-flex;align-items:center;min-height:44px;color:{BLUE}">Already enrolled? Student login</a></div>
</div>'''
p.row("aamr-grey",
      p.col([p.html('<h2 style="font-size:26px">Enrollment form</h2>'), p.livew("html", needle="mymusicstaff")], "aamr-card aamr-f3"),
      p.col([p.html(side)], "aamr-f2"))
p.full(REFER_L)

# ---------- Starter Pack (live MailerLite block, unchanged) ----------
p = newpage("starter-pack", "starter-pack", "Starter Pack")
txt = f'''<div style="color:#fff;display:flex;flex-direction:column;gap:20px">
<p style="font-size:15px;font-weight:700;color:{GOLD}">Free download</p>
<h1 style="font-size:58px;line-height:1.05">Free Saxophone Starter Pack</h1>
<style>@media(max-width:1024px){{.aamr-cardw #mlb2-48848204.ml-form-embedContainer .ml-form-embedWrapper .ml-form-embedBody .ml-form-fieldRow input[type=email]{{font-size:16px!important;min-height:48px!important}}.aamr-cardw #mlb2-48848204.ml-form-embedContainer .ml-form-embedWrapper .ml-form-embedBody button[type=submit]{{font-size:16px!important;min-height:48px!important}}}}</style>
<p style="font-size:19px;line-height:1.55;color:{SOFT};max-width:540px">A printable beginner booklet for alto saxophone, with a play-along for every line.<span class="aamr-pl"> Enter your email and it is in your inbox in a minute.</span></p>
</div>'''
p.row("aamr-dark aamr-center",
      p.col([p.html(txt), p.livew("html", needle="mailerlite", cls="aamr-cardw")], "aamr-fbig"),
      p.col([p.html(f'<div style="background:#fff;border-radius:20px;padding:12px">{pic("starter", "The Saxophone Beginner Booklet cover and pages", "760 / 436", "border-radius:10px")}</div>')], "aamr-fpic"))
p.full(REFER_L)

# ---------- Shop ----------
p = newpage("shop", "shop", "Shop")
cats = ""
for k, n, s in (("g_sax", "Saxophone", "saxophone"), ("g_cl", "Clarinet", "clarinet"), ("g_fl", "Flute", "flute"), ("g_pn", "Piano", "piano")):
    cats += cat(k, n).replace('<a href="#"', f'<a href="{S}shop/{s}-gear/"', 1)
amazon = f'<div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px"><p style="font-size:17px;font-weight:600">Shop on</p><img src="{U}2025/04/amazon-affiliate.jpg" alt="Amazon affiliate" style="width:160px;border-radius:8px"></div>'
p.full(slim("Gear I recommend to my own students", "Beginner-friendly picks for saxophone, clarinet, flute and piano.") + wrap(grid(cats, 230) + amazon, CREAM) + CTA_L)

# ---------- Blog (live post list, unchanged; the empty second list and the pager are left out) ----------
p = newpage("blog", "blog", "Blog")
p.full(slim("Tips for beginning saxophone and clarinet players", "Gear guides, reeds, fixing squeaks, and honest answers for adult beginners."))
p.row("aamr-cream", p.col([p.livew("ucaddon_post_list")], size=100))
p.full(CTA_L)

# ---------- Play, Theory, Sight reading (live loader blocks, unchanged) ----------
p = newpage("play", "play", "Play")
p.full(tool("Play-along", "Your PDFs with a band, at any tempo. Scan the QR code on page 1, or open My tunes."))
p.row("aamr-white aamr-wide aamr-tool", p.col([p.livew("html", needle="aam-boot")], size=100))
p.full(REFER_L)
p = newpage("theory", "theory", "Theory")
p.full(tool("Music theory", "Flash cards for notes, keys and rhythms."))
p.row("aamr-white aamr-wide aamr-tool", p.col([p.livew("html", needle="aam-theory-boot")], size=100))
p.full(REFER_L)
p = newpage("sight", "sight", "Sight Reading")
p.full(tool("Sight-reading practice", "A new line every time, made from the notes your booklet has taught you. Play it once with the click and see how you did.").replace("<p style=", '<p class="aamr-pl" style=', 1))      # the tool says the same right under it
p.row("aamr-white aamr-wide aamr-tool", p.col([p.livew("html", needle="aam-sight-boot")], size=100))
blurb = lambda h, t: f'<div style="display:flex;flex-direction:column;gap:6px"><h3 style="font-size:20px">{h}</h3><p style="font-size:15.5px;line-height:1.55;color:{MUTE}">{t}</p></div>'
p.full(wrap(grid(blurb("Green, amber, red", "Each note is marked right and in time, right but early or late, or missed.") + blurb("Only what you have learned", "Lines use the notes, rhythms and keys taught up to your unit.") + blurb("Share a line", "Copy a link that opens the exact same line.")), CREAM, 56) + REFER_L.replace(CREAM, "#fff", 1))

# ---------- Privacy policy and Studio policies (live text, word for word) ----------
head = lambda h1, sub="": (lambda sub: f'<div style="background:{INK};color:#fff;padding:64px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:12px"><h1 style="font-size:48px">{h1}</h1>{sub}</div></div>')(f'<p style="font-size:18px;color:{SOFT}">{sub}</p>' if sub else "")
p = newpage("privacy-policy", "privacy-policy", "Privacy Policy")
p.full(head("Privacy policy"))
p.row("aamr-white aamr-narrow aamr-prose", p.col([p.livew("text-editor", 0)], size=100))
p = newpage("policy", "policy", "Policy")
p.full(head("Studio policies", "Alex Attard Music").replace("<p style=", '<p class="aamr-pl" style=', 1))      # the policy text repeats its own title
p.row("aamr-white aamr-narrow aamr-prose", p.col([p.livew("html", needle="Studio Policies")], size=100))
p.full(REFER_L)

# ---------- write ----------
OUT = ROOT + "wp/site/"; os.makedirs(OUT, exist_ok=True)
FD = "/opt/frame-emulator/run/type-g740ocev/emulator-fonts/"
FONT = "".join(f"@font-face{{font-family:Figtree;font-weight:{w};src:url(file://{FD}figtree-latin-{w}-normal.woff2)}}" for w in (400, 500, 600, 700)) + f"@font-face{{font-family:Fraunces;font-weight:100 900;src:url(file://{FD}fraunces-latin-standard-normal.woff2)}}"
THEME = ("html{box-sizing:border-box}*,*:before,*:after{box-sizing:inherit}body{margin:0;font-family:Lato,sans-serif;font-size:17px;line-height:1.85;color:#444}h1,h2,h3{color:#1b1b1b;margin:0 0 20px;line-height:1.3;text-transform:capitalize}p{margin:0 0 1.6em}a{color:#046bd2;text-decoration:underline}img{max-width:100%;height:auto}"
         ".elementor-section{position:relative}.elementor-container{display:flex;margin:0 auto;position:relative;max-width:1140px}.elementor-section-full_width>.elementor-container{max-width:100%}.elementor-column{position:relative;min-height:1px;display:flex}.elementor-widget-wrap{position:relative;width:100%;flex-wrap:wrap;align-content:flex-start;display:flex}.elementor-widget-wrap>.elementor-element{width:100%}.elementor-widget:not(:last-child){margin-bottom:20px}"
         "@media(min-width:768px){.elementor-col-50{width:50%}.elementor-col-100{width:100%}}@media(max-width:767px){.elementor-column{width:100%}.elementor-container{flex-wrap:wrap}}")
STUB = {"fluent-form-widget": '<div class="fluentform"><form class="frm-fluent-form" style="max-width:457px"><label>Name</label><input style="width:100%;box-sizing:border-box"><label>Email</label><input style="width:100%;box-sizing:border-box"><label>Instrument</label><select style="width:100%"><option>Saxophone</option></select><div style="height:78px;width:304px;max-width:100%;background:#eee">reCAPTCHA</div><button class="ff-btn-submit" type="button">Book my free trial</button></form></div>',
        "menu-anchor": '<div id="book"></div>', "ucaddon_post_list": '<div style="display:flex;flex-direction:column;gap:60px">' + '<div style="background:#fff;display:flex;flex-wrap:wrap"><div style="flex:0 1 400px;height:250px;background:#ccc"></div><div style="flex:1 1 300px;padding:15px 25px 25px"><p style="font-size:36px;line-height:48px;margin:0">A post title that is fairly long for testing</p><p>Intro text…</p></div></div>' * 4 + "</div>",
        "text-editor": None, "html": None}
def render(e):
    t = e["elType"]; s = e["settings"]
    if t == "section":
        return f'<section class="elementor-section elementor-section-full_width {s.get("css_classes", "")}"><div class="elementor-container">' + "".join(render(c) for c in e["elements"]) + "</div></section>"
    if t == "column":
        return f'<div class="elementor-column elementor-col-{s["_column_size"]} {s.get("css_classes", "")}"><div class="elementor-widget-wrap">' + "".join(render(c) for c in e["elements"]) + "</div></div>"
    wt = e["widgetType"]
    if wt == "html" and not e.get("_live"): inner = s["html"]
    elif wt == "text-editor": inner = s["editor"]
    elif wt == "html" and "Studio Policies" in s["html"]: inner = s["html"]
    elif wt == "html": inner = '<div style="min-height:420px;border:2px dashed #C9CED6;display:grid;place-items:center">live widget loads here</div>'
    else: inner = STUB[wt]
    return f'<div class="elementor-element elementor-widget elementor-widget-{wt} {s.get("_css_classes", "")}"><div class="elementor-widget-container">{inner}</div></div>'
summary = {}
for p in PAGES:
    test = f"<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><style>{FONT}{THEME}</style></head><body><header style='height:64px;background:#fff'></header>" + "".join(render(s) for s in p.secs) + "</body></html>"
    open(OUT + p.slug + "_test.html", "w").write(test)
    data = copy.deepcopy(p.secs)
    def strip(els):
        for e in els:
            e.pop("_live", None); strip(e.get("elements", []))
    strip(data)
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    open(OUT + p.slug + ".json", "w").write(js)
    kinds = []
    def kk(els):
        for e in els:
            if e["elType"] == "widget": kinds.append(e["widgetType"])
            kk(e.get("elements", []))
    kk(data)
    summary[p.slug] = {"live": p.live, "id": LIVEP[p.live]["id"], "title": p.title, "chars": len(js), "h1": js.count("<h1"), "widgets": kinds}
    print(p.slug, len(js), "chars; h1:", js.count("<h1"), kinds)
json.dump(summary, open(OUT + "_summary.json", "w"), indent=1)
