"""Site theme pass, 19 Dec 2026 (Alex: "build this theme throughout the website").
1. No price on the pages people land on (Home, Lessons, city pages): the free first lesson is the only ask; the rates go
   out with the booking reply and stay on Enroll (and the studio policies' fees).
2. One voice for parents and adults: headings speak to everyone ("you"), no "parents"/"kids" in headings; the line
   "a working saxophonist who's great with beginners and serious about results"; proof side by side
   (results for parents, the music and the stage for adults).
3. Home's first screen leads with lessons: gold "Book a free lesson", outlined "Try my free practice app".
Run after make_wp.py, make_home_wp.py, make_site.py and make_city.py; reads their outputs, writes *-theme.json."""
import json, re, glob, os
ROOT = "/home/claude/work/design_site/"
INK, GOLD, MUTE, BLUE, GREY, SOFT = "#15181D", "#E2B552", "#3B424D", "#1766A6", "#F1F2F4", "#DDE1E7"
BOOK = "https://alexattardmusic.com/contact/#book"
LINE = "Great with beginners, serious about results."

def sub(h, a, b, n=1):
    c = h.count(a); assert c == n, (c, n, a[:90]); return h.replace(a, b)
def html_of(d):
    return d[0]["elements"][0]["elements"][0]["settings"]["html"]
def set_html(d, h):
    d[0]["elements"][0]["elements"][0]["settings"]["html"] = h; return d
tick = lambda b, t, col=MUTE: f'<li style="display:flex;gap:12px;align-items:flex-start;font-size:17px;line-height:1.5;color:{col}"><span aria-hidden="true" style="flex:none;width:8px;height:8px;border-radius:50%;background:{GOLD};margin-top:9px"></span><span><strong style="color:{INK if col == MUTE else "#fff"}">{b}</strong> {t}</span></li>'
ul = lambda items: f'<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px">{items}</ul>'
RESULTS = [("Top chairs", "in the California All-State Band."), ("ABRSM exams", "passed with merit and distinction."),
           ("Band, honor band and jazz band", "auditions."), ("Students who went on to", "UC Berkeley, Stanford, UCLA, USC, San José State and Boise State.")]
MUSIC = [("Jazz, the blues and playing by ear,", "next to the music you bring in."), ("Beginners of any age,", "and players coming back after years away."),
         ("Taught by a working saxophonist", "who plays with Two Friends, the Tommy Igoe Groove Conspiracy and members of Tower of Power.")]
PRICE_Q = ("How much are lessons?", "It depends on how long your lessons are. I send my rates with your booking reply, and the first lesson is free, with no card needed.")

def proof_section(h2_text="Serious results. Music you’ll love playing."):
    card = lambda title, items: (f'<div style="flex:1 1 340px;min-width:0;background:{GREY};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:16px">'
                                 f'<h3 style="font-size:23px;line-height:1.2">{title}</h3>{ul("".join(tick(b, t) for b, t in items))}</div>')
    return (f'<div style="background:#fff;color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:24px">'
            f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">{h2_text}</h2>'
            f'<p style="font-size:18px;line-height:1.6;color:{MUTE};max-width:680px">I’m a working saxophonist who’s great with beginners and serious about results. Here’s what that looks like.</p>'
            f'<div style="display:flex;flex-wrap:wrap;gap:20px">{card("Results my students reach", RESULTS)}{card("Music you’ll want to play", MUSIC)}</div>'
            f'<p style="font-size:16px"><a href="https://alexattardmusic.com/events/" style="color:{BLUE};font-weight:700;display:inline-block;padding:12px 0">Hear me play</a></p></div></div>')

def no_price_start(h):
    """'What lessons cost' + 'How to start' (Lessons and city pages) -> 'How lessons work' + 'How to start', no figures."""
    m = re.search(r'<h2[^>]*>What lessons cost</h2><div>.*?</div><p style="font-size:16px;line-height:1.55;color:#3B424D">Billed monthly\. The practice app is included\.</p>', h, re.S)
    assert m, "price block"
    new = (f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">How lessons work</h2>'
           + ul(tick("Live and one to one,", "online over Microsoft Teams.") + tick("A written practice plan", "after every lesson.")
                + tick("The practice app", "with every piece you’re learning.") + tick("Your own weekly time,", "listed in Pacific Time.")))
    h = h.replace(m.group(0), new)
    h = sub(h, "I email you within 24 hours to set a time.", "I email you within 24 hours with a time and my rates.")
    return h

def bar(h):
    return sub(h, "<span>Then $40 for 30 minutes</span>", "<span>30 minutes, online</span>")

def faq_add(h, after_q):
    i = h.index(after_q); j = h.index("</details>", i) + len("</details>")
    q, a = PRICE_Q
    style_sum = re.search(r'<details style="[^"]*"><summary style="[^"]*">', h[h.rindex("<details", 0, i):i]).group(0)
    p_style = re.search(r'<p style="[^"]*">', h[i:j]).group(0)
    return h[:j] + f'{style_sum}{q}</summary>{p_style}{a}</p></details>' + h[j:]

def reviews_heading(h):
    h = h.replace(">What students and parents say</h2>", ">In their own words</h2>")
    return h.replace('aria-label="What students and parents say"', 'aria-label="In their own words"')

out = {}
# ---------------- Lessons (2012)
d = json.load(open(ROOT + "wp/site/lessons.json")); h = html_of(d)
h = sub(h, '>Online saxophone lessons, plus clarinet, flute and piano, for kids, teens and adults.<span class="aamr-pl"> Band auditions, ABRSM exams, jazz, or playing for the joy of it.</span></p>',
        f'>Online saxophone, clarinet, flute and piano lessons. {LINE}</p>')
h = sub(h, '"Online "+i+" lessons you can see working."', '"Learn "+i+" from a working musician, one to one."')
# Who I teach -> the side-by-side proof; Where I teach -> gone
s3 = re.search(r'<div class="aamr-s3".*?(?=<div class="aamr-s4")', h, re.S).group(0)
h = h.replace(s3, proof_section().replace('<div style="background:#fff', '<div class="aamr-s3" style="background:#fff', 1) + "\n")
s4 = re.search(r'<div class="aamr-s4".*?(?=<div class="aamr-s5")', h, re.S).group(0); assert "Where I teach" in s4
h = h.replace(s4, "")
h = reviews_heading(h); h = no_price_start(h); h = bar(h)
h = sub(h, ">Do online lessons work for kids? Here’s why they do.</h2>", ">Do online lessons really work? Here’s why they do.</h2>")
h = faq_add(h, "How does the free trial work?")
# phone order: the proof right after the top, then how lessons work, reviews, what you get, what you will learn
h = sub(h, ".aamr.aamr .aamr-s0{order:0}.aamr.aamr .aamr-s6{order:1}.aamr.aamr .aamr-s5{order:2}.aamr.aamr .aamr-s2{order:3}.aamr.aamr .aamr-s1{order:4}.aamr.aamr .aamr-s3{order:5}.aamr.aamr .aamr-s4{order:6}",
        ".aamr.aamr .aamr-s0{order:0}.aamr.aamr .aamr-s3{order:1}.aamr.aamr .aamr-s6{order:2}.aamr.aamr .aamr-s5{order:3}.aamr.aamr .aamr-s2{order:4}.aamr.aamr .aamr-s1{order:5}")
h = sub(h, "</style>", "@media(max-width:600px){.aamr.aamr .aamr-s0 h1{font-size:36px!important;line-height:1.06!important}}</style>")
out["lessons"] = set_html(d, h)

# ---------------- city pages
for f in sorted(glob.glob(ROOT + "wp/city/*.json")):
    if os.path.basename(f).startswith("_"): continue
    d = json.load(open(f)); h = html_of(d)
    h = reviews_heading(h); h = no_price_start(h); h = bar(h)
    h = faq_add(h, "What time are lessons?")
    h = sub(h, "Plus clarinet, flute and piano. Live and one to one, from first notes and school band to college auditions, and for adults at any age.",
            f"Plus clarinet, flute and piano, live and one to one. {LINE}")
    h = sub(h, "</style>", "@media(max-width:600px){.aamr.aamr .aamr-s0 h1{font-size:32px!important;line-height:1.08!important}}</style>")
    out["city/" + os.path.basename(f)[:-5]] = set_html(d, h)

# ---------------- Home (3739, middle block)
d = json.load(open(ROOT + "wp/site/home.json")); h = html_of(d)
h = sub(h, ">Hear how your sheet music sounds. Then learn to play it.</h1>", ">Learn to play the music you love.</h1>")
h = re.sub(r'(<div class="aamr-h2l"><h1[^>]*>[^<]*</h1><p style="[^"]*">)Take a photo of any page\..*?</p>',
           r'\1Online saxophone, clarinet, flute and piano lessons from a working saxophonist who’s great with beginners and serious about results.</p>', h, count=1, flags=re.S)
old_btns = re.search(r'<a href="https://alexattardmusic.com/scan/#aamr-send"[^>]*>Scan my music</a><a href="https://alexattardmusic.com/play/"[^>]*>Or try a sample piece first, no sign-up</a>', h).group(0)
h = h.replace(old_btns, f'<a class="aamr-hbook" href="{BOOK}" style="background:{GOLD};color:{INK};text-decoration:none;padding:15px 28px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book a free lesson</a>'
                        f'<a class="aamr-happ" href="https://alexattardmusic.com/scan/" style="background:transparent;color:#fff;text-decoration:none;padding:13px 24px;border:2px solid rgba(255,255,255,.75);border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Try my free practice app</a>')
h = sub(h, '<div class="aamr-steps" role="tablist"', f'<p class="aamr-applab" style="font-size:15px;line-height:1.5;color:#C9CED6">My free practice app: take a photo of any page, hear it, and practice with it.</p><div class="aamr-steps" role="tablist"')
h = sub(h, '.aamr .aamr-h2l a[href$="scan/#aamr-send"]{display:block!important;flex:1 1 100%;width:100%;text-align:center;box-sizing:border-box!important;padding:15px 20px!important}',
        '.aamr .aamr-h2l a.aamr-hbook,.aamr .aamr-h2l a.aamr-happ{display:block!important;flex:1 1 100%;width:100%;text-align:center;box-sizing:border-box!important}.aamr .aamr-h2l a.aamr-hbook{padding:15px 20px!important}.aamr .aamr-h2l a.aamr-happ{padding:13px 20px!important}')
h = sub(h, '.aamr .aamr-h2l a[href$="/play/"]{font-weight:400!important;font-size:15px!important;color:#C9CED6!important}', "")
# lessons band on Home: no price; one line each for results and for the music
h = sub(h, '<p style="font-size:18px;line-height:1.6;color:#3B424D">I’m Alex Attard. I teach kids, teens and adults, one to one, online. You get a written practice plan after every lesson.</p>',
        f'<p style="font-size:18px;line-height:1.6;color:{MUTE}">I’m Alex Attard. I teach one to one, online, with a written practice plan after every lesson.</p>'
        + ul(tick("Results:", "top All-State Band chairs, ABRSM merit and distinction, and students who went on to UC Berkeley, Stanford, UCLA and USC.")
             + tick("The fun part:", "jazz, the blues, playing by ear and the music you bring in. Beginners of any age are welcome.")))
h = sub(h, '<p style="font-size:18px;line-height:1.6;color:#3B424D">$40 for 30 minutes, $70 for 60. The first lesson is free.</p>',
        f'<p style="font-size:18px;line-height:1.6;color:{MUTE}">Your first lesson is free.</p>')
h = reviews_heading(h)
out["home"] = set_html(d, h)

# ---------------- Enroll (3469): the rates live here, for people signing up
d = json.load(open(ROOT + "wp/site/enroll.json"))
def walk(e, fn):
    if isinstance(e, dict):
        if e.get("widgetType") == "html": e["settings"]["html"] = fn(e["settings"]["html"])
        for c in e.get("elements", []): walk(c, fn)
done = []
def enroll_fn(x):
    a = '<div style="display:flex;flex-direction:column;gap:4px"><h3 style="font-size:19px;color:#fff">Your own weekly time slot</h3><p style="font-size:15.5px;line-height:1.55;color:#DDE1E7">Reserved for you once you sign up.</p></div>'
    if a in x:
        done.append(1)
        x = x.replace(a, a + '<div style="display:flex;flex-direction:column;gap:4px"><h3 style="font-size:19px;color:#fff">Tuition</h3><p style="font-size:15.5px;line-height:1.55;color:#DDE1E7">$40 for 30 minutes or $70 for 60, billed monthly. The practice app is included.</p></div>')
    return x
for e in d: walk(e, enroll_fn)
assert done == [1]
out["enroll"] = d

os.makedirs(ROOT + "wp/theme", exist_ok=True)
for k, v in out.items():
    p = ROOT + "wp/theme/" + k.replace("/", "_") + ".json"; json.dump(v, open(p, "w"), ensure_ascii=False, separators=(",", ":"))
# checks: no price on the landing pages, no "parents"/"kids" in headings
for k, v in out.items():
    hh = json.dumps(v, ensure_ascii=False)
    text = re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", hh, flags=re.S)
    if k != "enroll": assert not re.search(r"\$\d", text), (k, re.findall(r".{30}\$\d.{20}", text)[:2])
    heads = re.findall(r"<h[12][^>]*>(.*?)</h[12]>", hh)
    assert not [x for x in heads if re.search(r"parent|kid|child", x, re.I)], (k, heads)
print(len(out), "pages themed:", ", ".join(sorted(out)))
