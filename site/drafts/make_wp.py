"""Turn the tested Lessons mockup into the HTML block for WordPress (real pictures, real links, scoped styles)."""
import re, json, sys
P = "/home/claude/work/design_site/project/"
src = open("/home/claude/work/design_site/gen/build.py").read()
ids = dict(re.findall(r'"(\w+)": b\("([0-9a-f]{32})"\)', src))
U = "https://alexattardmusic.com/wp-content/uploads/"
LIVE = {"adults": "2026/11/aam-home-adults-tall.webp", "planner": "2026/11/aam-home-planner-sample.webp", "app": "2026/11/aam-home-practice-app.webp",
        "report": "2026/11/aam-home-progress-report.webp", "classroom": "2025/04/IMG_7990-1024x768.jpg"}
INK, GOLD, MUTE, BLUE = "#15181D", "#E2B552", "#3B424D", "#1766A6"
h = open(P + "Main.dc.html").read()
body = re.search(r"</helmet>(.*)</x-dc>", h, re.S).group(1)
# drop the mock header and footer: the site supplies its own
inner = body.split('<div style="width:100%;background:#fff">\n', 1)[1]
nav_end = inner.index('<div class="ph-point"'); inner = inner[nav_end:]
foot = inner.rindex('<div style="background:#15181D;color:#C9CED6;padding:28px'); inner = inner[:foot].rstrip()
used = set()
for k, v in ids.items():
    if "/_blob/" + v in inner:
        assert k in LIVE, k; inner = inner.replace("/_blob/" + v, U + LIVE[k]); used.add(k)
assert "/_blob/" not in inner
# class names scoped
for a, b in (("ph-point", "aamr-point"), ("herobox", "aamr-herobox"), ("heropic", "aamr-heropic"), ('class="staff"', 'class="aamr-staff"')):
    inner = inner.replace(a, b)
# links
BOOK = "https://alexattardmusic.com/contact/#book"
def link(text, url):
    global inner
    pat = re.compile(r'<a href="#"([^>]*)>' + re.escape(text) + "</a>")
    assert pat.search(inner), text
    inner = pat.sub(lambda m: f'<a href="{url}"{m.group(1)}>{text}</a>', inner)
link("Book a free trial lesson", BOOK)
# Where I teach: the in-person and online pages redirect to the home page today, so only Online keeps a button
cards = re.findall(r'<a href="#"[^>]*>Learn more</a>', inner); assert len(cards) == 3
inner = inner.replace(cards[0], "", 2)
inner = inner.replace(cards[0], cards[0].replace('href="#"', f'href="{BOOK}"').replace("Learn more", "Book a free trial"), 1)
# testimonials: the full review opens in place
FULL = {
 "Jeannett": "This review is for music lessons only. My 5 year old started 30 minute piano lessons with Mr. Alex 5 months ago. I feel like it's sometimes luck of the draw to meet a good instructor, but we definitely got lucky this time! Mr. Alex is patient and capable handling my young and often sassy child, as well as encouraging. I feel very happy with bringing him here.",
 "Raeceen": "Alex is a top notch piano teacher, especially with young kids! My now 8 year old has been seeing Alex for piano lessons since he was 5 and Alex has always been so patient but also encouraging, knowing exactly what to say when my son wasn't cooperating or getting emotional because he's struggling. He knows exactly what my son is capable of and gives him enough to challenge him but also not overwhelm him. Getting his name as a recommendation for a piano teacher was the best thing for my kiddo and for us.",
 "Arvind": "I have only glowing words for Alex. For over ten years, he has been with me every step of the way, from studying classical piano in grade school to my ventures in writing and composing music. Alex is as skilled and dedicated a musical professional as one can find, and he possesses a rare flexibility, always willing to shift gears and adapt to his students' creative flow. He was as excited to teach me how to digitally compose music as I was to learn it! It's a testament to his innovative spirit and his desire to instill in his students a love of the art form. If you are looking for a motivating, compassionate mentor with the range to help you actualize your musical needs, look no further. Alex has been a wonderful teacher and a good friend, and I cannot thank him enough.",
 "Chloe": "I'm a student of Alex's for 10 years now and I'm so grateful that he is my teacher. I can't imagine how my life would be now if I didn't have my teacher encouragement. Even when I got into that stump that all teenagers go through he still stayed supportive and gave me some of the best advice that I still use till this day. Through all that encouragement I've come to learn both the piano and the saxophone. I've come far from learning Mary had a Little Lamb to be playing Debussy and Charlie Parker as a multi-instrumentalist. He's the best piano and saxophone teacher I could have ever asked for and I highly recommend!",
 "Stuti": "Alex is a great music teacher. I took piano lessons from him since I started playing the piano and I could see big improvement within a short amount of time. His dedication to music is really good. He also motivated me to learn new songs and explore new musicians and their piano music so I could learn from them. He so made sure I practiced everyday (he could tell if I didn't too). I have taken lessons from Alex for about 6 years and enjoyed every class.",
}
SOORYA = "I've been playing the piano for 15 years and Alex has undoubtedly been the best mentor I've ever had. He helped me navigate a seamless transition from the RCM examination system into ABRSM, all while encouraging unparalleled artistic growth by guiding me to develop improvisation and composition skills. In the wake of COVID-19, the shift to online learning with Alex proved to be an upgrade in quality and convenience. Alex takes students with potential and helps them discover their love of music. Cannot recommend him more."
esc = lambda t: t.replace("&", "&amp;").replace("<", "&lt;")
rv = re.compile(r'<span style="font-weight:700;color:#15181D">(\w+)</span>, ([^<]*)</p><a href="#"[^>]*>Read the full review</a>')
n = 0
def sub(m):
    global n; n += 1
    return (f'<span style="font-weight:700;color:{INK}">{m.group(1)}</span>, {m.group(2)}</p>'
            f'<details><summary>Read the full review</summary><p style="font-size:15.5px;line-height:1.6;color:{MUTE};padding-top:8px">“{esc(FULL[m.group(1)])}”</p></details>')
inner = rv.sub(sub, inner); assert n == 5, n
a = '<p style="font-size:16px;color:#fff"><span style="font-weight:700">Soorya</span>, high school student, 15 years at the piano</p>'
assert a in inner
inner = inner.replace(a, a + f'<details class="aamr-dark"><summary>Read the full review</summary><p style="font-size:16px;line-height:1.6;color:#DDE1E7;padding-top:8px;max-width:680px">“{esc(SOORYA)}”</p></details>')
# --- 17 Dec: search phrase and common questions (facts from the studio policies page) ---
a = '>Lessons</p>'; assert inner.count(a) == 1
inner = inner.replace(a, '>Saxophone, clarinet, flute and piano lessons</p>')
a = 'Saxophone, clarinet, flute and piano for kids, teens and adults.'; assert a in inner
inner = inner.replace(a, 'Online saxophone lessons, plus clarinet, flute and piano, for kids, teens and adults.')
qa = lambda q, t: f'<details style="border-bottom:1px solid #D9DCE1;padding:6px 0"><summary style="font-size:18px;color:{INK};text-decoration:none">{q}</summary><p style="font-size:16.5px;line-height:1.6;color:{MUTE};padding:0 0 14px;max-width:760px">{t}</p></details>'
FAQ = (f'<div style="background:#fff;color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:18px"><h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">Common questions</h2><div>'
       + qa("How does the free trial work?", "Your first lesson is free, 30 minutes, with no obligation. If you would like to continue, you sign up through the enrollment form and I reserve a weekly time slot for you.")
       + qa("What do I need for an online lesson?", "Your instrument, a quiet room, and a laptop or tablet placed so I can see your hands, posture and instrument. Lessons are live and one to one over Microsoft Teams. For students under 18, a parent or guardian should be at home.")
       + qa("What happens between lessons?", "After every lesson you get a personalized practice planner for the week, and your pieces are in my practice app to play along with at any tempo.")
       + qa("When are lessons, and how is tuition billed?", "You get your own weekly time slot, listed in Pacific Time. Tuition is billed monthly, in advance.")
       + qa("Do online lessons really work for kids?", "Yes. I've taught online since 2020, and many of my students have stayed with me for years. Because I can see the space where your child actually practices, I fix posture, setup and habits right where they happen.")
       + qa("What if we need to cancel or go on vacation?", "Cancel with 24 hours' notice and you get a make-up lesson. Trips you tell me about a week ahead aren't charged, and your weekly slot stays yours. To stop lessons, give 30 days' notice.")
       + qa("Do you prepare students for band auditions and ABRSM exams?", "Yes. I prepare students for middle and high school band and honor band auditions, and my ABRSM students have passed every grade with merit or distinction.")
       + '</div></div></div>')
# ---- Moved here from the old home page (18 Dec 2026: the home page now leads with the free scanner) ----
CREAM, GREY, DARK2, SOFT = "#FBF7EE", "#F1F2F4", "#22272E", "#DDE1E7"
sec = lambda bg, fg, inner_: f'<div style="background:{bg};color:{fg};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:28px">{inner_}</div></div>'
h2m = lambda t: f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">{t}</h2>'
tick = lambda b_, t, c=MUTE: f'<li style="display:flex;gap:12px;align-items:baseline;font-size:17px;line-height:1.55;color:{c}"><span aria-hidden="true" style="flex:none;width:8px;height:8px;border-radius:50%;background:{GOLD};transform:translateY(-2px)"></span><span><strong style="color:inherit">{b_}</strong> {t}</span></li>'
ul = lambda items: f'<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px">{items}</ul>'
price = lambda a, b_: f'<div style="display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid #D9DCE1;font-size:17px;color:{MUTE}"><span>{a}</span><span>{b_}</span></div>'
stepm = lambda n_, t: f'<div style="display:flex;gap:14px;align-items:baseline"><p style="font-family:Fraunces,Georgia,serif;font-weight:600;font-size:28px;line-height:1;color:{BLUE};min-width:20px">{n_}</p><p style="font-size:17px;line-height:1.5;color:{MUTE}">{t}</p></div>'
PRICES = sec(CREAM, INK, f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:flex-start"><div style="flex:1 1 360px;min-width:0;display:flex;flex-direction:column;gap:14px">{h2m("What lessons cost")}<div>'
             + price("30-minute lesson", "$40") + price("60-minute lesson", "$70") + price("First lesson", "Free")
             + f'</div><p style="font-size:16px;line-height:1.55;color:{MUTE}">Billed monthly. The practice app is included.</p></div>'
             f'<div style="flex:1 1 360px;min-width:0;display:flex;flex-direction:column;gap:14px"><h3 style="font-size:24px">How to start</h3>'
             + stepm(1, "Fill in the booking form. It takes a minute.") + stepm(2, "I email you within 24 hours to set a time.") + stepm(3, "We meet online, and you leave with a first practice plan.")
             + f'<a class="aamr-book" href="{BOOK}" style="align-self:flex-start;background:{BLUE};color:#fff;text-decoration:none;padding:15px 26px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block;margin-top:6px">Book a free trial lesson</a></div></div>')
KIDS = sec("#fff", INK, f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:flex-start"><div style="flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:18px">{h2m("Do online lessons work for kids? Here’s why they do.")}'
           + ul(tick("No drive.", "That time goes back into practice, homework or family.") + tick("I see the practice space.", "Habits get fixed where they’re formed.") + tick("Nothing gets lost.", "The plan, the music and the app are all in one place."))
           + f'</div><div style="flex:1 1 340px;min-width:0;background:{GREY};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:16px"><h3 style="font-size:24px">All you need at home</h3>'
           + ul(tick("The instrument.", "Renting is fine. I’ll point you to the right one.") + tick("A laptop or tablet", "with Microsoft Teams, at eye level.") + tick("A music stand,", "or anywhere the music sits at eye level.") + tick("A quiet room", "for the length of the lesson."))
           + f'<p style="font-size:16px;line-height:1.55;color:{MUTE}">Not sure your setup will work? We check it together in the free first lesson.</p></div></div>')
KIT = sec(GREY, INK, f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:center"><div style="flex:1 1 400px;min-width:0;display:flex;flex-direction:column;gap:18px">{h2m("Built in Silicon Valley, for practice at home")}'
          f'<p style="font-size:17px;line-height:1.6;color:{MUTE}">I taught for years in the heart of Silicon Valley, and I brought its technology into my teaching. That’s why my lessons come with far more than the lesson itself.</p>'
          + ul(tick("My own method books.", "Beginner books for saxophone and flute, a scales book and blues études, each line playable in the practice app.")
               + tick("Theory, from classical to jazz.", "From reading notes and rhythm to the theory ABRSM exams ask for, chord symbols, the blues and which scale fits which chord.")
               + tick("Jazz chord and scale studies.", "For the tunes my students play: arpeggios, scales, licks and a sample solo, all with a play-along."))
          + f'<p style="font-size:16px"><a href="https://alexattardmusic.com/theory/" style="color:{BLUE};font-weight:700">Try my free theory flash cards</a> <span style="color:{MUTE}">or</span> <a href="https://alexattardmusic.com/scan/" style="color:{BLUE};font-weight:700">scan your own music, free</a></p></div>'
          f'<div style="flex:1 1 340px;min-width:0"><img src="{U}2026/11/aam-home-books.webp" alt="Pages from the Saxophone Beginner Booklet, a scales book and a jazz blues study" style="width:100%;border-radius:16px;display:block"></div></div>')
TEACH = sec(INK, "#fff", f'<div style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,56px);align-items:center"><div style="flex:1 1 340px;min-width:0"><img src="{U}2026/11/aam-home-stage.webp" alt="Alex Attard playing saxophone on a raised stage above a packed concert hall crowd" style="width:100%;border-radius:16px;display:block"></div>'
            f'<div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:18px">{h2m("Taught by a working musician")}'
            f'<p style="font-size:17px;line-height:1.6;color:{SOFT}">I’m Alex Attard. I perform for a living, including shows with Two Friends, the Tommy Igoe Groove Conspiracy and members of Tower of Power, and I’ve spent 13 years learning how to teach what I do.</p>'
            + ul(tick("Master’s and bachelor’s in Jazz Studies,", "California State University, East Bay", SOFT) + tick("San Francisco Symphony", "Music and Mentors and Adventures in Music programs", SOFT)
                 + tick("California All-State Band:", "students in the top chairs", SOFT) + tick("ABRSM:", "students through all eight piano grades, with merit and distinction", SOFT))
            + f'<p style="font-size:16px"><a href="https://alexattardmusic.com/events/" style="color:{GOLD};font-weight:700">Hear me play</a></p></div></div>')
# An ad's address may end ?i=sax (clarinet, flute, piano): the heading greets that instrument, as the old home page did.
GREET = """<script>(function(){try{var m={sax:"saxophone",saxophone:"saxophone",clarinet:"clarinet",flute:"flute",piano:"piano"},i=m[(new URLSearchParams(location.search).get("i")||"").toLowerCase()];if(!i)return;
var R=document.currentScript.closest(".aamr"),h=R&&R.querySelector("h1");if(h)h.textContent="Online "+i+" lessons you can see working.";}catch(e){}})();</script>"""
k = inner.rindex('<div style="background:#15181D;color:#fff;padding:0 '); _old = "30 minutes, online, no card needed. Name, email and instrument is all I ask."; assert _old in inner; inner = inner.replace(_old, "30 minutes, online.")
# The price is said once, quietly, in "What lessons cost" (Alex, 18 Dec 2026: it was on the page three times in big type)
_a = '<span style="font-size:16px">$40 for 30 minutes, $70 for 60. The first one is free.</span>'; assert inner.count(_a) == 1; inner = inner.replace(_a, '<span style="font-size:16px">The first one is free.</span>')
_a = '<p style="font-family:Fraunces,Georgia,serif;font-size:26px">$40 for 30 minutes. $70 for 60.</p>'; assert inner.count(_a) == 1; inner = inner.replace(_a, "")
k = inner.rindex('<div style="background:#15181D;color:#fff;padding:0 ')      # found again: the lines above changed text before it (18 Dec: the sections landed 140 characters into the closing block)
inner = inner[:k] + PRICES + "\n" + KIDS + "\n" + KIT + "\n" + TEACH + "\n" + FAQ + "\n" + inner[k:]
assert 'href="#"' not in inner, re.findall(r'<a href="#"[^>]*>[^<]*', inner)
# pictures below the first screen load lazily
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
TQCSS = TQCSS.replace(".aamr .aamr-tqs[hidden]{{display:block;visibility:hidden}}", ".aamr .aamr-tqs[hidden]{{display:block;visibility:hidden}}")
# ---- 18 Dec 2026 (Alex): the reviews as one slide show, no gold labels over headings, plainer words ----
_a = inner.rfind('<div style="background:#15181D', 0, inner.index("What students and parents say")); _b = inner.index(PRICES); assert 0 < _a < _b
assert len(re.findall(r"<div\b", inner[_a:_b])) == len(re.findall(r"</div>", inner[_a:_b])), "the reviews being replaced are not whole sections"
REV = [("Soorya", "high school student, 15 years at the piano", "The shift to online learning with Alex proved to be an upgrade in quality and convenience.", SOORYA),
       ("Jeannett", "parent of a 5 year old", "Mr. Alex is patient and capable handling my young and often sassy child, as well as encouraging.", FULL["Jeannett"]),
       ("Raeceen", "parent", "He knows exactly what my son is capable of and gives him enough to challenge him but also not overwhelm him.", FULL["Raeceen"]),
       ("Arvind", "high school student", "For over ten years, he has been with me every step of the way, from studying classical piano in grade school to my ventures in writing and composing music.", FULL["Arvind"]),
       ("Chloe", "high school student, 10 years", "I’ve come far from learning Mary had a Little Lamb to be playing Debussy and Charlie Parker as a multi-instrumentalist.", FULL["Chloe"]),
       ("Stuti", "middle school student", "I have taken lessons from Alex for about 6 years and enjoyed every class.", FULL["Stuti"])]
for _w, _r, _q, _f in REV: assert _q in inner[_a:_b], _w
_slide = lambda i, w, r, q, f: (f'<div class="aamr-tqs" role="group" aria-label="Review {i + 1} of {len(REV)}"{"" if i == 0 else " hidden"}><div style="background:#fff;border-radius:18px;padding:clamp(24px,4vw,40px);display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center;height:100%;box-sizing:border-box;justify-content:center">'
                                f'<p style="font-size:15px;color:#9A6B0C;letter-spacing:2px" aria-label="5 out of 5 stars">★★★★★</p><p style="font-family:Fraunces,Georgia,serif;font-size:clamp(20px,2.2vw,26px);line-height:1.4;max-width:760px">“{q}”</p>'
                                f'<p style="font-size:15.5px;color:{MUTE}"><span style="font-weight:700;color:{INK}">{w}</span>, {r}</p>'
                                f'<details style="max-width:760px"><summary>Read the full review</summary><p style="font-size:15.5px;line-height:1.6;color:{MUTE};padding-top:8px;text-align:left">“{esc(f)}”</p></details></div></div>')
REVIEWS = (f'<div style="background:#FBF7EE;color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:22px"><h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">What students and parents say</h2>'
           '<div style="display:flex;flex-direction:column;gap:14px"><div class="aamr-tq" aria-roledescription="carousel" aria-label="What students and parents say">' + "".join(_slide(i, *r) for i, r in enumerate(REV)) + "</div>"
           '<div class="aamr-tqc"><button type="button" class="aamr-tqb" data-d="-1" aria-label="Previous review">‹</button><span class="aamr-tqds">'
           + "".join(f'<button type="button" class="aamr-tqd" aria-label="Review {i + 1}" aria-current="{"true" if i == 0 else "false"}"></button>' for i in range(len(REV)))
           + '</span><button type="button" class="aamr-tqb" data-d="1" aria-label="Next review">›</button><button type="button" class="aamr-tqa" hidden>Pause</button></div></div></div></div>')
inner = inner[:_a] + REVIEWS + "\n" + inner[_b:]
inner, _n = re.subn(r'<p style="font-size:15px;font-weight:700;color:#E2B552">[^<]*</p>', "", inner); assert _n == 1, _n      # the gold label over the top heading
for _o, _nw in (("Read and write music with confidence", "Read and write music"), ("Audition like a pro", "Get ready for auditions"), ("Have fun and stay inspired", "Enjoy playing"),
                ("A positive, encouraging place to become a lifelong learner.", "Lessons you look forward to."), ("you get a personalized practice planner for the week", "you get a practice plan for the week")):
    assert inner.count(_o) == 1, _o; inner = inner.replace(_o, _nw)

# phones: the headline, one sentence and the booking button come first; the photo is a short band under them (19 Dec 2026)
_o = "for kids, teens and adults. Band auditions, ABRSM exams, jazz, or playing for the joy of it.</p>"; assert inner.count(_o) == 1
inner = inner.replace(_o, 'for kids, teens and adults.<span class="aamr-pl"> Band auditions, ABRSM exams, jazz, or playing for the joy of it.</span></p>')
inner = re.sub(r'<img (?!class="aamr-heropic")', '<img loading="lazy" decoding="async" ', inner)

# --- 19 Dec 2026, mobile guide (draft): phone order, compact cards, booking bar ---
def _tag_sections(h):
    out, d, i, last = [], 0, 0, 0
    for m in re.finditer(r'<div\b[^>]*>|</div>', h):
        if m.group(0) != "</div>":
            if d == 0:
                t = m.group(0)
                t = (t.replace('class="', f'class="aamr-s{i} ', 1) if 'class="' in t else t.replace("<div", f'<div class="aamr-s{i}"', 1))
                out.append(h[last:m.start()] + t); last = m.end(); i += 1
            d += 1
        else:
            d -= 1
    out.append(h[last:]); return "".join(out), i
inner, _ns = _tag_sections(inner); assert _ns == 12, _ns
assert inner.index("aamr-s5") < inner.index("What students and parents say") < inner.index("aamr-s6") < inner.index("What lessons cost") < inner.index("aamr-s7")
assert inner.index("aamr-s1") < inner.index("What you will learn") < inner.index("aamr-s2") < inner.index("What you get with every lesson") < inner.index("aamr-s3")
# 19 Dec 2026: links to the city pages, just before the closing "Try a lesson free"
_SL = "https://alexattardmusic.com/saxophone-flute-clarinet-piano-lessons/"
_CITY = [("Berkeley", "online-lessons-berkeley-ca"), ("Castro Valley", "online-lessons-castro-valley-ca"), ("Danville", "online-lessons-danville-ca"), ("Dublin", "online-lessons-dublin-ca"),
         ("Fremont", "in-person-lessons-fremont-ca"), ("Hayward", "online-lessons-hayward-ca"), ("Lafayette", "online-lessons-lafayette-ca"), ("Livermore", "online-lessons-livermore-ca"),
         ("Moraga", "online-lessons-moraga-ca"), ("Pleasanton", "online-lessons-pleasanton-ca"), ("San Ramon", "online-lessons-sanramon-ca"), ("Union City", "online-lessons-union-city-ca"),
         ("Walnut Creek", "online-lessons-walnutcreek-ca")]
CITYROW = (f'<div style="background:{GREY};color:{INK};padding:72px clamp(20px,4vw,40px)"><div style="max-width:1160px;margin:0 auto;display:flex;flex-direction:column;gap:20px">'
           f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">Online lessons across the Bay Area</h2><p style="font-size:17px;line-height:1.6;color:{MUTE};max-width:640px">Students join from all over the Bay Area. Find your city:</p><div style="display:flex;flex-wrap:wrap;gap:10px">'
           + "".join(f'<a href="{_SL}{s_}/" style="display:inline-block;padding:10px 16px;border:1.5px solid #C9CED6;border-radius:999px;color:{INK};text-decoration:none;font-weight:600;font-size:15px">{c_}</a>' for c_, s_ in _CITY)
           + '</div></div></div>')
_k = inner.index('<div class="aamr-s11"'); inner = inner[:_k] + CITYROW + "\n" + inner[_k:]
inner = '<div class="aamr-flow">' + inner + '</div>'
BAR = (f'<div class="aamr-bar" role="region" aria-label="Book a lesson"><p><b>First lesson free</b><span>Then $40 for 30 minutes</span></p>'
       f'<a href="{BOOK}">Book a free trial</a></div>')
MOB = f"""
.aamr .aamr-bar{{display:none}}
@media(max-width:600px){{
.aamr .aamr-flow{{display:flex;flex-direction:column}}
.aamr .aamr-flow>div{{order:10}}
.aamr.aamr .aamr-s0{{order:0}}.aamr.aamr .aamr-s6{{order:1}}.aamr.aamr .aamr-s5{{order:2}}.aamr.aamr .aamr-s2{{order:3}}.aamr.aamr .aamr-s1{{order:4}}.aamr.aamr .aamr-s3{{order:5}}.aamr.aamr .aamr-s4{{order:6}}
.aamr .aamr-flow>div:not(.aamr-s0):not(.aamr-s11){{padding-top:52px!important;padding-bottom:52px!important}}
.aamr .aamr-flow>div:not(.aamr-s0)>div{{gap:22px!important}}
.aamr .aamr-s1 [style*="grid-template-columns"]{{grid-template-columns:1fr 1fr!important;gap:10px!important}}
.aamr .aamr-s1 [style*="grid-template-columns"]>div{{padding:14px 14px 16px!important;border-radius:12px!important}}
.aamr .aamr-s1 [style*="grid-template-columns"] h3{{font-size:17px!important}}
.aamr .aamr-s1 [style*="grid-template-columns"] p{{display:none}}
.aamr .aamr-s2 [style*="grid-template-columns"]{{gap:18px!important}}
.aamr .aamr-s2 [style*="grid-template-columns"]>div{{display:grid!important;grid-template-columns:108px 1fr;grid-template-rows:auto 1fr;column-gap:14px;row-gap:4px!important;align-items:start}}
.aamr .aamr-s2 [style*="grid-template-columns"]>div>div{{grid-row:1 / 3;padding:5px!important;border-radius:10px!important}}
.aamr .aamr-s2 [style*="grid-template-columns"] h3{{font-size:18px!important}}
.aamr .aamr-s2 [style*="grid-template-columns"] p{{font-size:15px!important;line-height:1.45!important}}
.aamr .aamr-bar{{position:fixed;left:0;right:0;bottom:0;z-index:998;display:flex;align-items:center;justify-content:space-between;gap:12px;
 padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:{INK};color:#fff;box-shadow:0 -6px 20px rgba(0,0,0,.25);border-top:1px solid rgba(255,255,255,.14);
 box-sizing:border-box!important;transform:translateY(110%);visibility:hidden;transition:transform .3s ease,visibility .3s}}
.aamr .aamr-bar.on{{transform:none;visibility:visible}}
.aamr .aamr-bar p{{display:flex;flex-direction:column;line-height:1.25}}
.aamr .aamr-bar b{{font-size:16px;font-weight:700}}
.aamr .aamr-bar span{{font-size:13.5px;color:#C9CED6}}
.aamr.aamr .aamr-bar a{{background:{GOLD};color:{INK};text-decoration:none;font-weight:700;font-size:16px;padding:12px 18px;border-radius:999px;min-height:20px;white-space:nowrap}}
}}
@media(prefers-reduced-motion:reduce){{.aamr .aamr-bar{{transition:none}}}}
"""
BARJS = """(function(){var R=document.currentScript.closest('.aamr'),B=R&&R.querySelector('.aamr-bar');if(!B||!('IntersectionObserver' in window))return;
var w=[R.querySelector('.aamr-s0')];[].forEach.call(R.querySelectorAll('.aamr-flow a[href*="#book"]'),function(a){if(!B.contains(a))w.push(a)});
var f=document.querySelector('footer,.site-footer,#colophon');if(f)w.push(f);var v=new Map();
var io=new IntersectionObserver(function(es){es.forEach(function(e){v.set(e.target,e.isIntersecting)});var any=false;v.forEach(function(x){if(x)any=true});B.classList.toggle('on',!any)});
w.forEach(function(x){if(x)io.observe(x)})})();"""

G = f"linear-gradient(90deg,{INK} 0%,{INK} 44%,rgba(21,24,29,.55) 60%,rgba(21,24,29,0) 78%)"
css = f"""
.aamr.aamr,.aamr.aamr *{{box-sizing:content-box}}
.aamr.aamr{{font-family:Figtree,system-ui,sans-serif;color:{INK};background:#fff;font-size:16px;line-height:1.5;text-align:left}}
.aamr.aamr h1,.aamr.aamr h2,.aamr.aamr h3{{font-family:Fraunces,Georgia,serif;font-weight:600;margin:0;padding:0;color:inherit;text-transform:none;text-wrap:balance}}
.aamr.aamr h3{{line-height:1.25}}
.aamr.aamr p{{margin:0;padding:0}}
.aamr.aamr img{{max-width:100%;height:auto;border:0}}
.aamr.aamr a{{box-shadow:none}}
.aamr.aamr a:hover,.aamr.aamr a:focus{{opacity:.9}}
.aamr.aamr summary{{cursor:pointer;color:{BLUE};font-weight:600;font-size:15px;min-height:44px;display:flex;align-items:center;text-decoration:underline;list-style:none}}
.aamr.aamr summary::-webkit-details-marker{{display:none}}
.aamr.aamr details.aamr-dark summary{{color:{GOLD}}}
.aamr .aamr-point{{background:{G},url({U}{LIVE["adults"]}) right center/auto 100% no-repeat {INK}}}
.aamr .aamr-herobox{{padding:88px clamp(20px,4vw,40px);min-height:640px;box-sizing:border-box!important;display:flex;align-items:center}}
.aamr .aamr-heropic{{display:none}}
.aamr .aamr-staff{{height:29px;background:repeating-linear-gradient(rgba(227,176,75,.55) 0 1px,transparent 1px 7px)}}
@media(max-width:1100px){{.aamr .aamr-point{{background:{INK}}}.aamr.aamr .aamr-heropic{{display:block;height:auto}}.aamr .aamr-herobox{{min-height:0;padding-top:40px;padding-bottom:56px}}}}
@media(max-width:600px){{
body:not(.home) .elementor>.elementor-element.elementor-top-section:first-child>.elementor-container{{padding-top:0!important}}
.aamr .aamr-point{{display:flex;flex-direction:column}}
.aamr.aamr .aamr-heropic{{order:2;aspect-ratio:16 / 9!important;max-height:240px}}
.aamr.aamr .aamr-herobox{{padding:24px 20px 28px!important}}
.aamr .aamr-herobox>div{{gap:14px!important}}
.aamr .aamr-herobox h1{{font-size:30px!important;line-height:1.08!important}}
.aamr .aamr-herobox p{{font-size:17px!important}}
.aamr .aamr-pl{{display:none!important}}
}}
"""
# inline box-sizing:border-box declarations must keep winning over the reset
inner = inner.replace("box-sizing:border-box", "box-sizing:border-box!important")
fonts = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">'
out = f'<div class="aamr">{fonts}<style>{css}{TQCSS}{MOB}</style>\n{inner}\n{BAR}{GREET}<script>{TQJS}</script><script>{BARJS}</script></div>'

import re as _re
def _whole(h, name):
    d = 0
    for m in _re.finditer(r"<div\b|</div>", h):
        d += 1 if m.group(0) != "</div>" else -1
        assert d > 0 or m.end() > len(h) - 8, name + ": the page block closes early (at %d of %d)" % (m.start(), len(h))
    assert d == 0, name + ": unbalanced blocks (%d)" % d
_whole(out, "lessons")
open("/home/claude/work/design_site/wp/lessons.html", "w").write(out)
print(len(out), "chars;", out.count("<img"), "pictures;", out.count("<a "), "links;", out.count("<details"), "expanders; h1:", out.count("<h1"))
print(sorted(set(re.findall(r'href="([^"]+)"', out))))

import hashlib
el = [{"id": "a1e55f0", "elType": "section", "settings": {"layout": "full_width", "gap": "no", "css_classes": "aamr-full", "padding": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}, "margin": {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}},
       "elements": [{"id": "a1e55f1", "elType": "column", "settings": {"_column_size": 100, "_inline_size": None}, "elements": [{"id": "a1e55f2", "elType": "widget", "settings": {"html": out}, "elements": [], "widgetType": "html"}]}]}]
import os; os.makedirs("/home/claude/work/design_site/wp/site", exist_ok=True)
open("/home/claude/work/design_site/wp/site/lessons.json", "w").write(json.dumps(el, ensure_ascii=False, separators=(",", ":")))
