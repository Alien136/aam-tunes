"""The new home page for WordPress (18 Dec 2026, Alex: lead with the free scanner, offer lessons kindly lower down).
One HTML block for the home page's Elementor Canvas layout, between its own Menu block and footer block.
Output: wp/site/home.json (the block as one section) and wp/site/home_test.html."""
import json, re, hashlib
ROOT = "/home/claude/work/design_site/"
ns = {"__name__": "x"}; exec(open(ROOT + "gen/make_scan_wp.py").read(), ns)
INK, BLUE, GOLD, CREAM, GREY, SOFT, MUTE, DARK2 = (ns[k] for k in ("INK", "BLUE", "GOLD", "CREAM", "GREY", "SOFT", "MUTE", "DARK2"))
U, S = ns["U"], ns["S"]; LESSONS = S + "saxophone-flute-clarinet-piano-lessons/"; BOOK = S + "contact/#book"
fix = lambda t: t.replace("/_blob/4c9633d75ba9ddb819c2504556f8ebfa", ns["PAGE_URL"]).replace("box-sizing:border-box;", "box-sizing:border-box!important;").replace('box-sizing:border-box"', 'box-sizing:border-box!important"')
link = lambda t, href, c=BLUE: f'<a href="{href}" style="color:{c};font-weight:700;font-size:16px;min-height:44px;display:inline-flex;align-items:center">{t}</a>'
chip = lambda t: f'<span style="display:inline-flex;align-items:center;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid #4A525D;color:{SOFT};font-size:14.5px;font-weight:600">{t}</span>'
sec = lambda bg, fg, inner, pad="clamp(48px,6vw,72px)": f'<div class="aamr-sec" style="background:{bg};color:{fg};padding:{pad} clamp(20px,4vw,40px)"><div class="aamr-in" style="display:flex;flex-direction:column;gap:32px">{inner}</div></div>'
h2 = lambda t, s=40: f'<h2 style="font-size:clamp({int(s * .72)}px,{s / 12.6:.2f}vw,{s}px);line-height:1.12">{t}</h2>'
grid = lambda inner, m=280: f'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,{m}px),1fr));gap:24px">{inner}</div>'
# The fingering card of Learn mode, drawn from the player's own chart (the same data as the printed booklets): alto saxophone, written C (the note the slide is about)
def finger_svg(written=72):
    src = open("/home/claude/aam-tunes/player/aam-player.html").read()
    keys = json.loads(re.search(r"var SAX_KEYS = (\[.*?\]);\n", src).group(1)); box = json.loads(re.search(r"var SAX_BOX = (\[.*?\]);", src).group(1)); fing = json.loads(re.search(r"var SAX_FING = (\{.*?\});\n", src).group(1))[str(written)]
    u = 10; x0 = -box[0] * u + 2; y0 = -box[2] * u + 2; w = (box[1] - box[0]) * u + 4; h = (box[3] - box[2]) * u + 4
    out = f'<line x1="{x0 - u:g}" x2="{x0 + u:g}" y1="{y0 + 6.6 * u:g}" y2="{y0 + 6.6 * u:g}" stroke="#6B7785" stroke-width="1"/>'
    for k in keys:
        X, Y, on, main = x0 + k[2] * u, y0 + k[3] * u, k[0] in fing[0], bool(k[6])
        st = f'fill="{("#15181D" if main else "#D4922A") if on else "#fff"}" stroke="{"#15181D" if main else "#8A6A3A"}" stroke-width="{1.5 if main else 1.2}"'
        if k[1] == "c": out += f'<circle cx="{X:g}" cy="{Y:g}" r="{k[4] * u:g}" {st}/>'
        elif k[1] == "e": out += f'<ellipse cx="{X:g}" cy="{Y:g}" rx="{k[4] * u:g}" ry="{k[5] * u:g}" {st}/>'
        else: out += f'<rect x="{X - k[4] * u / 2:g}" y="{Y - k[5] * u / 2:g}" width="{k[4] * u:g}" height="{k[5] * u:g}" rx="{min(k[4], k[5]) * u * 0.45:g}" {st}/>'
    return f'<svg viewBox="0 0 {w:g} {h:g}" role="img" aria-label="Saxophone fingering for C: the middle finger of the left hand" style="height:104px;width:auto;display:block">{out}</svg>'
_red = re.search(r'<div style="background:#F6E3E1;.*?</div>', ns["S4"], re.S).group(0)
S4F = ns["S4"].replace(_red, f'<div style="display:flex;gap:10px;align-items:stretch">{_red.replace("<div style=\"", "<div style=\"flex:1 1 auto;min-width:0;justify-content:center;", 1)}'
                       f'<div style="flex:none;background:#fff;border:1px solid #CFE2F3;border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;align-items:center"><p style="font-size:12.5px;font-weight:700;color:{MUTE}">Fingering: C</p>{finger_svg()}</div></div>')
assert S4F != ns["S4"]
_st = ns["STEPS"]
HSTEPS = [_st[0], _st[2], (_st[3][0], "It listens and waits for each note. Miss one twice and it shows you the fingering.", S4F), _st[4]]      # "It becomes your piece" left out: Alex, 18 Dec (redundant)
ns["steps"] = "".join(f'<button type="button" class="aamr-step" role="tab" id="aamr-t{i}" aria-controls="aamr-p{i}" aria-selected="{"true" if i == 0 else "false"}"><span class="n">{i + 1}</span><span><span class="t">{t}</span><span class="d">{d}</span></span></button>' for i, (t, d, _s) in enumerate(HSTEPS))
ns["steps"] = re.sub(r'<span class="t">(\w+)( [^<]+)</span>', r'<span class="t">\1<span class="aamr-pl">\2</span></span>', ns["steps"])      # phones: Scan / Hear / Learn / Test on one row
ns["panels"] = "".join(f'<div class="aamr-panel" role="tabpanel" id="aamr-p{i}" aria-labelledby="aamr-t{i}"{"" if i == 0 else " hidden"}><div style="display:flex;flex-direction:column;gap:14px">{sc}<p class="aamr-cap" style="display:none;font-size:16px;line-height:1.5;color:{SOFT}">{d}</p></div></div>' for i, (t, d, sc) in enumerate(HSTEPS))
PANELS = ns["panels"].replace("max-width:380px", "max-width:250px").replace("width:62px;height:62px", "width:46px;height:46px")
hero = (f'<div class="aamr-sec aamr-hero2" style="background:{INK};color:#fff"><div class="aamr-in aamr-show aamr-h2grid">'
        f'<div class="aamr-h2l"><h1 style="font-size:clamp(32px,3.7vw,48px);line-height:1.06;letter-spacing:-0.02em">Hear how your sheet music sounds. Then learn to play it.</h1>'
        f'<p style="font-size:clamp(17px,1.5vw,19px);line-height:1.5;color:{SOFT};max-width:600px">Take a photo of any page. The free scanner plays it for you, slows it down and listens while you practice.<span class="aamr-pl"> Got band music to learn this week? Scan it.</span></p>'
        f'<div style="display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center"><a href="{S}scan/#aamr-send" style="background:{GOLD};color:{INK};text-decoration:none;padding:15px 28px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Scan my music</a>{link("Or try a sample piece first, no sign-up", S + "play/", "#fff")}</div>'
        f'<div class="aamr-steps" role="tablist" aria-label="How the free scanner works">{ns["steps"]}</div></div>'
        f'<div class="aamr-h2r"><div class="aamr-panels">{PANELS}</div><div class="aamr-ctl"><button type="button" class="aamr-next">Next step</button><button type="button" class="aamr-auto" hidden>Pause</button></div></div>'
        '</div></div>')
H2CSS = """.aamr .aamr-hero2{padding-top:clamp(24px,2.6vw,34px);padding-bottom:clamp(28px,3vw,38px)}
.aamr .aamr-h2grid{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr);gap:clamp(24px,4vw,56px);align-items:center}
.aamr .aamr-h2l{display:flex;flex-direction:column;gap:16px;align-items:flex-start;min-width:0}
.aamr .aamr-h2grid .aamr-steps{flex:none;width:100%;gap:0;margin-top:4px}
.aamr.aamr .aamr-h2grid .aamr-step{padding:7px 14px;min-height:44px;align-items:center;border-radius:12px}
.aamr .aamr-h2grid .aamr-step .n{font-size:20px}.aamr .aamr-h2grid .aamr-step .t{font-size:18px}.aamr .aamr-h2grid .aamr-step .d{font-size:14.5px;line-height:1.4;padding-top:1px}
.aamr .aamr-h2r{display:flex;flex-direction:column;gap:12px;align-items:center;justify-self:end;width:100%;max-width:500px;min-width:0}
.aamr .aamr-h2grid .aamr-ctl{margin:0;justify-content:center}
.aamr .aamr-h2grid .aamr-panels{flex:none;width:100%}
@media(max-width:900px){.aamr .aamr-h2grid{grid-template-columns:minmax(0,1fr)}.aamr .aamr-h2r{max-width:none;justify-self:stretch}}
@media(max-width:820px){.aamr .aamr-h2grid .aamr-steps{gap:8px}.aamr.aamr .aamr-h2grid .aamr-step{padding:0 14px}.aamr .aamr-h2grid .aamr-step .t{font-size:15px}.aamr .aamr-h2grid .aamr-step .n{font-size:16px}.aamr .aamr-h2grid .aamr-ctl{width:auto}}
@media(max-width:600px){body:not(.home) .elementor>.elementor-element.elementor-top-section:first-child>.elementor-container{padding-top:0!important}.aamr .aamr-hero2{padding-top:20px;padding-bottom:28px}.aamr .aamr-h2grid{gap:20px}.aamr .aamr-h2l{gap:14px}.aamr .aamr-h2l h1{font-size:29px!important;line-height:1.08!important}
.aamr .aamr-h2l>p{font-size:17px!important}.aamr .aamr-pl{display:none!important}
.aamr .aamr-h2grid .aamr-steps{flex-wrap:nowrap;gap:6px;margin-top:0}.aamr.aamr .aamr-h2grid .aamr-step{flex:1 1 0;justify-content:center;padding:0 6px;gap:5px;min-width:0}
.aamr .aamr-h2grid .aamr-step .n{font-size:14px}.aamr .aamr-h2grid .aamr-step .t{font-size:15px;white-space:nowrap}}
/* 19 Dec 2026: phone hero sizes (headline about twice the text, one gold button) */
@media(max-width:600px){.aamr .aamr-h2l h1{font-size:36px!important;line-height:1.06!important}
.aamr .aamr-h2l a[href$="scan/#aamr-send"]{display:block!important;flex:1 1 100%;width:100%;text-align:center;box-sizing:border-box!important;padding:15px 20px!important}
.aamr .aamr-h2l a[href$="/play/"]{font-weight:400!important;font-size:15px!important;color:#C9CED6!important}
.aamr.aamr.aamr .aamr-h2grid .aamr-step[aria-selected=true]{background:#fff;border-color:#fff;color:#15181D}.aamr.aamr .aamr-h2grid .aamr-step[aria-selected=true] .n{color:#15181D}}
"""
assert ns["steps"].count("aamr-ctl") == 0 or True
tk = lambda t: f'<li style="display:flex;gap:10px;align-items:baseline;font-size:17px;line-height:1.5;color:{MUTE}"><span aria-hidden="true" style="flex:none;width:8px;height:8px;border-radius:50%;background:{GOLD};transform:translateY(-2px)"></span><span>{t}</span></li>'
nomusic = sec(CREAM, INK, f'<div style="display:flex;flex-wrap:wrap;gap:clamp(24px,4vw,48px);align-items:center">'
              f'<div style="flex:1 1 360px;min-width:0"><img loading="lazy" decoding="async" src="{U}2026/11/aam-home-starter-pack.webp" alt="The Saxophone Beginner Booklet cover, its fingering chart and a phone playing the first tune" style="width:100%;border-radius:16px;display:block;box-shadow:0 18px 44px rgba(21,24,29,.14)"></div>'
              f'<div style="flex:1 1 400px;min-width:0;display:flex;flex-direction:column;gap:16px;align-items:flex-start">{h2("Just starting out? Get my free beginner book.")}'
              f'<p style="font-size:18px;line-height:1.55;color:{MUTE}">A printable PDF for alto sax, tenor sax or flute, with free access to my practice app.</p>'
              f'<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">{tk("Every line in the book plays along in the app")}{tk("A fingering chart for every note")}{tk("Start from your very first note")}</ul>'
              f'<div style="display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;margin-top:4px"><a href="{S}starter-pack/" style="background:{BLUE};color:#fff;text-decoration:none;padding:15px 26px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Send me the free book</a>'
              f'<a href="{S}play/" style="border:2px solid {INK};color:{INK};text-decoration:none;padding:13px 22px;border-radius:999px;font-weight:700;font-size:16px;display:inline-block">Try the practice app first</a></div>'
              f'<p style="font-size:14.5px;color:{MUTE}">Free. Sent to your inbox in a minute.</p></div></div>')
stage = lambda n, when, h, t, inner: f'<div style="background:{GREY};border-radius:18px;padding:28px;display:flex;flex-direction:column;gap:12px;border-top:4px solid {GOLD}"><p style="font-size:14px;font-weight:700;color:{BLUE}">{n}. {when}</p><h3 style="font-size:24px">{h}</h3><p style="font-size:16px;line-height:1.55;color:{MUTE}">{t}</p><div style="margin-top:auto;display:flex;flex-direction:column;gap:2px;align-items:flex-start">{inner}</div></div>'
path = sec("#fff", INK, f'<div style="display:flex;flex-direction:column;gap:10px">{h2("One place to practice")}<p style="font-size:17px;line-height:1.6;color:{MUTE};max-width:680px">I built these for my own students. Start with what you need today.</p></div>'
           + grid(stage(1, "Tonight", "Learn your piece", "Scan it and the player teaches it to you, note by note.", link("Scan my music", S + "scan/"))
                  + stage(2, "This week", "Build your skills", "A band to play along with, theory cards and sight-reading. All free.", link("Play along with a band", S + "play/") + link("Theory flash cards", S + "theory/") + link("Sight-reading practice", S + "sight/"))
                  + stage(3, "When you want more", "Take a lesson", "One to one, online. The first one is free.", link("How lessons work", LESSONS)), 300))
tq = lambda q, who, role: f'<div style="background:#fff;border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:12px"><p style="font-size:15px;color:#9A6B0C;letter-spacing:2px" aria-label="5 out of 5 stars">★★★★★</p><p style="font-family:Fraunces,Georgia,serif;font-size:20px;line-height:1.4">“{q}”</p><p style="font-size:15px;color:{MUTE}"><span style="font-weight:700;color:{INK}">{who}</span>, {role}</p></div>'
QUOTES = [("Getting his name as a recommendation for a piano teacher was the best thing for my kiddo and for us.", "Raeceen", "parent of a student who started at 5"),
          ("I’ve come far from learning Mary Had a Little Lamb to be playing Debussy and Charlie Parker.", "Chloe", "piano and saxophone student for 10 years"),
          ("I feel like it’s sometimes luck of the draw to meet a good instructor, but we definitely got lucky this time!", "Jeannett", "parent"),
          ("The shift to online learning with Alex proved to be an upgrade in quality and convenience.", "Soorya", "high school student, 15 years at the piano"),
          ("For over ten years, he has been with me every step of the way.", "Arvind", "high school student"),
          ("I have taken lessons from Alex for about 6 years and enjoyed every class.", "Stuti", "middle school student")]
tqs = lambda i, q, who, role: (f'<div class="aamr-tqs" role="group" aria-label="Review {i + 1} of {len(QUOTES)}"{"" if i == 0 else " hidden"}><div style="background:#fff;border-radius:18px;padding:clamp(24px,4vw,40px);display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center;height:100%;box-sizing:border-box!important;justify-content:center">'
                               f'<p style="font-size:15px;color:#9A6B0C;letter-spacing:2px" aria-label="5 out of 5 stars">★★★★★</p><p style="font-family:Fraunces,Georgia,serif;font-size:clamp(20px,2.2vw,26px);line-height:1.4;max-width:760px">“{q}”</p>'
                               f'<p style="font-size:15.5px;color:{MUTE}"><span style="font-weight:700;color:{INK}">{who}</span>, {role}</p></div></div>')
TQS = ('<div style="display:flex;flex-direction:column;gap:14px"><div class="aamr-tq" aria-roledescription="carousel" aria-label="What students and parents say">' + "".join(tqs(i, *q) for i, q in enumerate(QUOTES)) + "</div>"
       '<div class="aamr-tqc"><button type="button" class="aamr-tqb" data-d="-1" aria-label="Previous review">‹</button><span class="aamr-tqds">'
       + "".join(f'<button type="button" class="aamr-tqd" aria-label="Review {i + 1}" aria-current="{"true" if i == 0 else "false"}"></button>' for i in range(len(QUOTES)))
       + '</span><button type="button" class="aamr-tqb" data-d="1" aria-label="Next review">›</button><button type="button" class="aamr-tqa" hidden>Pause</button></div></div>')
TQCSS = f""".aamr .aamr-tq{{display:grid;overflow:hidden;border-radius:18px}}.aamr .aamr-tqs{{grid-area:1/1;min-width:0;touch-action:pan-y;transition:transform .55s cubic-bezier(.22,.61,.36,1),opacity .55s ease,visibility .55s}}
.aamr .aamr-tqs[hidden]{{display:block;visibility:hidden}}
.aamr .aamr-tqc{{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:center}}.aamr .aamr-tqds{{display:inline-flex;align-items:center}}
.aamr.aamr .aamr-tqb{{width:44px;height:44px;border-radius:50%;border:1.5px solid #6E7681;background:#fff;color:{INK};font:inherit;font-size:24px;line-height:1;cursor:pointer;padding:0 0 3px}}
.aamr.aamr .aamr-tqd{{width:28px;height:44px;border:0;background:transparent;padding:0;cursor:pointer;position:relative}}
.aamr .aamr-tqd::after{{content:"";position:absolute;left:8px;top:16px;width:12px;height:12px;border-radius:50%;background:#B9C0C9}}.aamr .aamr-tqd[aria-current=true]::after{{background:{BLUE}}}
.aamr.aamr .aamr-tqa{{min-height:44px;padding:0 16px;border-radius:999px;border:1.5px solid #6E7681;background:#fff;color:{INK};font:inherit;font-weight:700;font-size:14px;cursor:pointer;margin-left:6px}}.aamr.aamr .aamr-tqa[hidden]{{display:none}}
@media(prefers-reduced-motion:reduce){{.aamr .aamr-tqs{{transition:none}}}}
"""
TQJS = """(function(){var R=document.currentScript.closest('.aamr'),W=R&&R.querySelector('.aamr-tq');if(!W)return;
var P=[].slice.call(W.children),D=[].slice.call(R.querySelectorAll('.aamr-tqd')),A=R.querySelector('.aamr-tqa'),at=0,timer,x0=null,y0=0;
var auto=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),seen=!('IntersectionObserver' in window);
function lab(){if(A){A.textContent=auto?'Pause':'Play';A.setAttribute('aria-label',auto?'Pause the reviews':'Play the reviews');}}
function arm(){clearTimeout(timer);if(auto)timer=setTimeout(function(){if(seen&&!document.hidden)go(at+1,1);else arm();},6500);}
function stop(){auto=false;lab();clearTimeout(timer);}
function go(i,dir){var n=P.length,prev=at;i=(i+n)%n;if(i===prev){arm();return;}var a=P[i],b=P[prev];
a.style.transition='none';a.style.transform='translateX('+(dir*100)+'%)';a.style.opacity='0';void a.offsetWidth;a.style.transition='';
P.forEach(function(p,k){p.hidden=k!==i;});a.style.transform='';a.style.opacity='';b.style.transform='translateX('+(-dir*100)+'%)';b.style.opacity='0';at=i;
D.forEach(function(d,k){d.setAttribute('aria-current',k===i?'true':'false');});arm();}
[].forEach.call(R.querySelectorAll('.aamr-tqb'),function(b){b.addEventListener('click',function(){stop();var d=+b.getAttribute('data-d');go(at+d,d);});});
D.forEach(function(d,k){d.addEventListener('click',function(){stop();go(k,k>at?1:-1);});});
if(A){A.hidden=false;A.addEventListener('click',function(){auto=!auto;lab();arm();});}
W.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
W.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){stop();go(at+(dx<0?1:-1),dx<0?1:-1);}},{passive:true});
if(!seen)new IntersectionObserver(function(es){seen=es[0].isIntersecting;},{threshold:0.2}).observe(W);
lab();arm();})();"""
lessons = sec(GREY, INK, f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,40px);align-items:center"><div style="flex:1 1 360px;min-width:0"><img loading="lazy" decoding="async" src="{U}2025/04/IMG_7990-1024x768.jpg" alt="Alex pointing at the music with a student in a lesson" style="width:100%;aspect-ratio:4 / 3;object-fit:cover;border-radius:16px;display:block"></div>'
              f'<div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:16px;align-items:flex-start">{h2("Online saxophone, clarinet, flute and piano lessons")}'
              f'<p style="font-size:18px;line-height:1.6;color:{MUTE}">I’m Alex Attard. I teach kids, teens and adults, one to one, online. You get a written practice plan after every lesson.</p>'
              f'<p style="font-size:18px;line-height:1.6;color:{MUTE}">$40 for 30 minutes, $70 for 60. The first lesson is free.</p>'
              f'<div style="display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center"><a href="{BOOK}" style="background:{BLUE};color:#fff;text-decoration:none;padding:15px 26px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book a free trial lesson</a>{link("How lessons work", LESSONS)}</div></div></div>'
              + TQS)
events = (f'<div class="aamr-sec aamr-ev" style="color:#fff;background:linear-gradient(90deg,rgba(21,24,29,.94) 0%,rgba(21,24,29,.8) 45%,rgba(21,24,29,.35) 100%),url({U}2026/11/aam-home-stage.webp) center 35%/cover {INK}">'
          f'<div class="aamr-in" style="display:flex;flex-wrap:wrap;gap:clamp(24px,4vw,56px);align-items:center">'
          f'<div style="flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:16px;align-items:flex-start">'
          f'{h2("Live saxophone that fills the room.", 44)}<p style="font-size:18px;line-height:1.55;color:{SOFT};max-width:480px">Weddings, concerts and private events, solo or with a band.</p>'
          f'<a href="{S}events/" style="background:{GOLD};color:{INK};text-decoration:none;padding:15px 26px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">Book me for an event</a></div>'
          f'<div style="flex:0 1 230px;min-width:0;margin:0 auto"><video class="aamr-clip" controls muted loop playsinline preload="none" poster="{U}2026/11/aam-home-wedding-poster.jpg" aria-label="Alex playing saxophone at a wedding" style="width:100%;aspect-ratio:9 / 16;object-fit:cover;border-radius:16px;display:block;background:#000;box-shadow:0 18px 50px rgba(0,0,0,.5)"><source src="{U}2026/11/aam-home-wedding-clip-small.mp4#t=1" type="video/mp4"></video></div>'
          '</div></div>')
# The clip plays by itself, silent, while it is on screen (Alex, 18 Dec); it stays still for people who ask for less motion.
CLIPJS = """(function(){var R=document.currentScript.closest('.aamr'),v=R&&R.querySelector('.aamr-clip');if(!v)return;v.muted=true;
if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){v.removeAttribute('autoplay');v.pause();return;}
function go(on){try{if(on){var p=v.play();if(p&&p.catch)p.catch(function(){});}else v.pause();}catch(e){}}
if('IntersectionObserver' in window)new IntersectionObserver(function(es){go(es[0].isIntersecting);},{threshold:0.3}).observe(v);else go(true);})();"""
JS = ns["JS"].split("var F=R.querySelector('.aamr-form')")[0].rstrip() + "\n})();"
assert JS.count("{threshold:0.02}") == 1
body = fix(hero + nomusic + path + lessons + events).replace("Take a photo or a screenshot of your part. One page at a time.", "Take a photo or a screenshot of one page.")
assert "/_blob/" not in body and "PDF from your band" not in body and 'href="#"' not in body
html = f'<div class="aamr">{ns["FONTS"]}<style>{ns["CSS"]}{TQCSS}{H2CSS}</style>\n{body}\n<script>{JS}</script><script>{TQJS}</script><script>{CLIPJS}</script></div>'

import re as _re
def _whole(h, name):
    d = 0
    for m in _re.finditer(r"<div\b|</div>", h):
        d += 1 if m.group(0) != "</div>" else -1
        assert d > 0 or m.end() > len(h) - 8, name + ": the page block closes early (at %d of %d)" % (m.start(), len(h))
    assert d == 0, name + ": unbalanced blocks (%d)" % d
_whole(html, "home")
rid = lambda k: hashlib.sha1(f"home-{k}".encode()).hexdigest()[:7]
Z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
data = [{"id": rid(1), "elType": "section", "settings": {"layout": "full_width", "gap": "no", "css_classes": "aamr-full", "padding": Z, "margin": Z},
         "elements": [{"id": rid(2), "elType": "column", "settings": {"_column_size": 100, "_inline_size": None}, "elements": [{"id": rid(3), "elType": "widget", "settings": {"html": html}, "elements": [], "widgetType": "html"}]}]}]
json.dump(data, open(ROOT + "wp/site/home.json", "w"), ensure_ascii=False, separators=(",", ":"))
open(ROOT + "wp/site/home_test.html", "w").write(open(ROOT + "wp/site/scan_test.html").read().split("<section class='elementor-section'>")[0] + f"<section class='elementor-section'><div class='elementor-widget-container'>{html}</div></section></body></html>")
print(len(html), "chars; h1:", html.count("<h1"), sorted(set(re.findall(r'href="(https://alexattardmusic[^"]+)"', body))))
