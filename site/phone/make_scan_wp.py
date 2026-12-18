"""The free scanner page for WordPress (17 Dec 2026), from the mockup. Only what works today is on it: a photo or screenshot, the
emailed link, hear it, learn it, play it through, fix notes. Not on it yet: choosing lines, PDF upload.
Output: wp/site/scan.json (Elementor data: one full-width HTML widget) and wp/site/scan_test.html."""
import json, re, os, hashlib
ROOT = "/home/claude/work/design_site/"
ns = {}; exec(open(ROOT + "gen/scan_page.py").read().split("\nHEAD = lambda")[0].replace('os.makedirs', '#'), ns)
INK, BLUE, GOLD, CREAM, GREY, SOFT, MUTE, DARK2 = (ns[k] for k in ("INK", "BLUE", "GOLD", "CREAM", "GREY", "SOFT", "MUTE", "DARK2"))
staff, sheet, pill, play, row, key, pagefig, dark = (ns[k] for k in ("staff", "sheet", "pill", "play", "row", "key", "pagefig", "dark"))
S2, S3, S4, S5 = ns["S2"], ns["S3"], ns["S4"], ns["S5"]
U = "https://alexattardmusic.com/wp-content/uploads/"; S = "https://alexattardmusic.com/"
PAGE_URL = U + "2026/12/aam-scan-chaconne-page.webp"
SCAN = "https://aam-tunes-793937527349.us-west1.run.app/pass"
S1 = dark(pagefig(False) + '<span aria-hidden="true" style="width:62px;height:62px;border-radius:50%;background:#fff;border:5px solid #6E7681;box-sizing:border-box!important"></span>'
          f'<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">{pill("Photo", True)}{pill("Screenshot")}</div>')
S2 = S2.replace("The two lines you chose: the solo at letter C", "Read from your photo: the solo at letter C")
STEPS = [("Scan it", "Take a photo or a screenshot of your part. One page at a time.", S1),
         ("It becomes your piece", "A minute or two later your music is in the player, in the right key for your instrument.", S2),
         ("Hear it", "Press play to hear how it goes. Slow it down as far as you need, with a click or a band.", S3),
         ("Learn it", "It listens through your microphone, waits for each note and shows you the ones you missed.", S4),
         ("Test yourself in time", "Play the whole piece with the click and see how much of it you got right.", S5)]
CSS = f"""
.aamr.aamr,.aamr.aamr *{{box-sizing:content-box}}
.aamr.aamr{{font-family:Figtree,system-ui,sans-serif;color:{INK};font-size:16px;line-height:1.5;text-align:left}}
.aamr.aamr h1,.aamr.aamr h2,.aamr.aamr h3{{font-family:Fraunces,Georgia,serif;font-weight:600;margin:0;padding:0;color:inherit;text-transform:none;text-wrap:balance}}
.aamr.aamr h3{{line-height:1.25}}
.aamr.aamr p{{margin:0;padding:0}}
.aamr.aamr img{{max-width:100%;height:auto;border:0}}
.aamr.aamr a{{box-shadow:none}}
.aamr.aamr a:hover,.aamr.aamr a:focus{{opacity:.9}}
.aamr.aamr button{{text-transform:none;letter-spacing:0;box-shadow:none;margin:0;line-height:1.3}}
.aamr.aamr button:focus-visible,.aamr.aamr a:focus-visible,.aamr.aamr input:focus-visible{{outline:3px solid {GOLD};outline-offset:3px}}
.aamr .aamr-sec{{padding:clamp(48px,6vw,80px) clamp(20px,4vw,40px)}}
.aamr .aamr-in{{max-width:1160px;margin:0 auto}}
.aamr .aamr-show{{display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start}}
.aamr .aamr-steps{{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:6px}}
.aamr .aamr-panels{{flex:1.5 1 440px;min-width:0}}
.aamr.aamr .aamr-step{{text-align:left;display:flex;gap:14px;align-items:flex-start;padding:14px 16px;border-radius:14px;font:inherit;cursor:pointer;width:100%;box-sizing:border-box;background:transparent;border:0;border-left:4px solid transparent;color:{SOFT};min-height:52px}}
.aamr.aamr .aamr-step:hover{{background:rgba(255,255,255,.05);color:#fff}}
.aamr .aamr-step .n{{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:26px;line-height:1;color:#8A93A0;min-width:20px}}
.aamr .aamr-step .t{{font-family:Fraunces,Georgia,serif;font-weight:600;font-size:20px;line-height:1.2;display:block}}
.aamr .aamr-step .d{{font-size:15px;line-height:1.5;color:{SOFT};display:none;padding-top:3px}}
.aamr.aamr .aamr-step[aria-selected=true]{{background:{DARK2};border-left-color:{GOLD};color:#fff}}
.aamr .aamr-step[aria-selected=true] .n{{color:{GOLD}}}
.aamr .aamr-step[aria-selected=true] .d{{display:block}}
.aamr .aamr-panels{{display:grid;overflow:hidden;border-radius:18px}}.aamr .aamr-panel{{grid-area:1/1;min-width:0;touch-action:pan-y;transition:transform .55s cubic-bezier(.22,.61,.36,1),opacity .55s ease,visibility .55s}}
@media(prefers-reduced-motion:reduce){{.aamr .aamr-panel{{transition:none}}}}.aamr .aamr-panel[hidden]{{display:block;visibility:hidden}}
.aamr .aamr-ctl{{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0 0 16px}}
.aamr.aamr .aamr-next,.aamr.aamr .aamr-auto{{min-height:44px;padding:0 20px;border-radius:999px;border:2px solid #fff;background:transparent;color:#fff;font:inherit;font-weight:700;font-size:15px;cursor:pointer}}
.aamr.aamr .aamr-auto{{border-color:#6E7681;color:{SOFT};min-width:52px}}
.aamr.aamr .aamr-auto[hidden]{{display:none}}
.aamr.aamr .aamr-next:hover,.aamr.aamr .aamr-auto:hover{{background:#fff;color:{INK};border-color:#fff}}
.aamr.aamr .aamr-go{{background:{GOLD};color:{INK};border:0;min-height:54px;border-radius:999px;font:inherit;font-weight:700;font-size:17px;cursor:pointer;padding:0 24px}}
.aamr.aamr .aamr-go:hover{{background:#EBC56F;color:{INK}}}
.aamr.aamr .aamr-go[disabled]{{opacity:.6;cursor:default}}
.aamr.aamr .aamr-mail{{padding:14px 16px;border:1.5px solid #6E7681;border-radius:12px;font:inherit;font-size:16px;color:{INK};background:#fff;box-sizing:border-box;width:100%;min-height:52px;margin:0}}
.aamr .aamr-said{{font-size:15px;line-height:1.5;color:{MUTE};min-height:1.5em}}
.aamr .aamr-said.ok{{color:#1E7A46;font-weight:600}}.aamr .aamr-said.no{{color:#8A2E1E;font-weight:600}}
@media(max-width:820px){{.aamr .aamr-steps{{flex-direction:row;flex-wrap:wrap;gap:8px}}.aamr.aamr .aamr-step{{width:auto;border:2px solid #5A626E;border-radius:999px;padding:0 16px;min-height:44px;align-items:center;gap:8px}}.aamr .aamr-step .n{{font-size:16px;min-width:0;color:inherit}}.aamr .aamr-step .t{{font-family:Figtree,system-ui,sans-serif;font-weight:700;font-size:15px}}.aamr .aamr-step[aria-selected=true] .d{{display:none}}.aamr.aamr .aamr-step[aria-selected=true]{{background:{GOLD};border-color:{GOLD};color:{INK}}}.aamr .aamr-step[aria-selected=true] .n{{color:{INK}}}.aamr .aamr-ctl{{margin:4px 0 0;width:100%}}.aamr .aamr-cap{{display:block!important}}}}
"""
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
_red = re.search(r'<div style="background:#F6E3E1;.*?</div>', S4, re.S).group(0)
S4F = S4.replace(_red, f'<div style="display:flex;gap:10px;align-items:stretch">{_red.replace("<div style=\"", "<div style=\"flex:1 1 auto;min-width:0;justify-content:center;", 1)}'
                       f'<div style="flex:none;background:#fff;border:1px solid #CFE2F3;border-radius:12px;padding:8px 12px;display:flex;flex-direction:column;gap:4px;align-items:center"><p style="font-size:12.5px;font-weight:700;color:{MUTE}">Fingering: C</p>{finger_svg()}</div></div>')
assert S4F != S4
STEPS4 = [(STEPS[0][0], "Take a photo or a screenshot of one page.", STEPS[0][2]), STEPS[2], (STEPS[3][0], "It listens and waits for each note. Miss one twice and it shows you the fingering.", S4F), STEPS[4]]      # "It becomes your piece" left out (Alex, 18 Dec)
steps = "".join(f'<button type="button" class="aamr-step" role="tab" id="aamr-t{i}" aria-controls="aamr-p{i}" aria-selected="{"true" if i == 0 else "false"}"><span class="n">{i + 1}</span><span><span class="t">{t}</span><span class="d">{d}</span></span></button>' for i, (t, d, _s) in enumerate(STEPS4))
steps = re.sub(r'<span class="t">(\w+)( [^<]+)</span>', r'<span class="t">\1<span class="aamr-pl">\2</span></span>', steps)      # phones show Scan / Hear / Learn / Test on one row (19 Dec 2026)
panels = "".join(f'<div class="aamr-panel" role="tabpanel" id="aamr-p{i}" aria-labelledby="aamr-t{i}"{"" if i == 0 else " hidden"}><div style="display:flex;flex-direction:column;gap:14px">{s}<p class="aamr-cap" style="display:none;font-size:16px;line-height:1.5;color:{SOFT}">{d}</p></div></div>' for i, (t, d, s) in enumerate(STEPS4))
gold = lambda t, href: f'<a href="{href}" style="background:{GOLD};color:{INK};text-decoration:none;padding:16px 28px;border-radius:999px;font-weight:700;font-size:17px;display:inline-block">{t}</a>'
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
"""
hero = (f'<div class="aamr-sec aamr-hero2" style="background:{INK};color:#fff"><div class="aamr-in aamr-show aamr-h2grid">'
        f'<div class="aamr-h2l"><h1 style="font-size:clamp(32px,3.7vw,48px);line-height:1.06;letter-spacing:-0.02em">Hear how your sheet music sounds. Then learn to play it.</h1>'
        f'<p style="font-size:clamp(17px,1.5vw,19px);line-height:1.5;color:{SOFT};max-width:600px">Take a photo of any page. The free scanner plays it for you, slows it down and listens while you practice.</p>'
        f'<div style="display:flex;flex-wrap:wrap;gap:8px 20px;align-items:center">{gold("Scan my music", "#aamr-send")}<span style="font-size:15.5px;color:{SOFT}">One page a day, free.</span></div>'
        f'<div class="aamr-steps" role="tablist" aria-label="How it works">{steps}</div></div>'
        f'<div class="aamr-h2r"><div class="aamr-panels">{panels.replace("max-width:380px", "max-width:250px").replace("width:62px;height:62px", "width:46px;height:46px")}</div><div class="aamr-ctl"><button type="button" class="aamr-next">Next step</button><button type="button" class="aamr-auto" hidden>Pause</button></div></div>'
        '</div></div>')
mini = lambda n, t: f'<div style="display:flex;gap:14px;align-items:flex-start"><p style="font-family:Fraunces,Georgia,serif;font-weight:600;font-size:30px;line-height:1;color:{BLUE};min-width:22px">{n}</p><p style="font-size:17px;line-height:1.5;color:{MUTE}">{t}</p></div>'
send = (f'<div class="aamr-sec" id="aamr-send" style="background:{CREAM}"><div class="aamr-in" style="display:flex;flex-wrap:wrap;gap:clamp(28px,4vw,48px);align-items:flex-start">'
        f'<div style="flex:1 1 380px;min-width:0;display:flex;flex-direction:column;gap:18px"><h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">Where should we send your link?</h2>'
        + mini(1, "Type your email address.") + mini(2, "Open the email on the phone or computer you practice with and tap Start scanning.") + mini(3, "Take a photo of your music and pick your instrument. It is read in a minute or two.")
        + f'</div><form class="aamr-form" novalidate style="flex:1 1 400px;min-width:0;background:#fff;border-radius:18px;padding:clamp(22px,3vw,32px);display:flex;flex-direction:column;gap:16px;box-shadow:0 18px 50px rgba(21,24,29,.08);margin:0">'
        f'<div style="display:flex;flex-direction:column;gap:6px"><label for="aamr-email" style="font-size:14px;font-weight:700;color:{INK}">Your email <span style="font-weight:500;color:{MUTE}">(under 18? use a parent’s)</span></label><input class="aamr-mail" id="aamr-email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="120" placeholder="you@example.com"></div>'
        f'<button type="submit" class="aamr-go">Email me my link</button>'
        f'<p class="aamr-said" role="status" aria-live="polite">One page a day, free.</p>'
        f'<p style="font-size:13.5px;line-height:1.5;color:{MUTE}">Use music you own. See how your photo and email are handled in the <a href="{S}privacy-policy/" style="color:{BLUE}">privacy policy</a>.</p></form></div></div>')
fixer = (f'<div style="background:#fff;border:1px solid #D7DBE0;border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:12px;max-width:420px;width:100%;box-sizing:border-box!important">'
         f'<p style="font-size:14px;font-weight:700;color:{MUTE}">Fix notes: bar 3</p>{staff(colors={5: BLUE}, mark=5, w=380, lines=1)}'
         '<div style="display:flex;flex-wrap:wrap;gap:8px">' + "".join(f'<span style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;min-height:44px;padding:0 12px;border:1.5px solid #6E7681;border-radius:12px;font-weight:700;font-size:{s}px;{("background:" + INK + ";color:#fff;border-color:" + INK) if on else ""}">{t}</span>' for t, on, s in (("♯", False, 20), ("♭", True, 20), ("♮", False, 20), ("Longer", False, 15), ("Shorter", False, 15), ("Hear this bar", False, 15))) + "</div></div>")
honest = (f'<div class="aamr-sec" style="background:#fff"><div class="aamr-in" style="display:flex;flex-wrap:wrap;gap:clamp(24px,4vw,48px);align-items:center">'
          f'<div style="flex:1 1 420px;min-width:0;display:flex;flex-direction:column;gap:14px"><h2 style="font-size:clamp(26px,2.6vw,32px);line-height:1.15">If it misreads a note, fix it in two taps</h2>'
          f'<p style="font-size:17px;line-height:1.6;color:{MUTE}">Tap the note, then sharp, flat or natural, or make it longer or shorter. Your fix stays with the piece.</p>'
          f'<p style="font-size:15px;line-height:1.6;color:#5F6875">The reader works best on clear, printed music. It can misread a note on small or blurry photos, and it does not read handwritten music well yet. It gets better every month.</p></div>'
          f'<div style="flex:1 1 360px;min-width:0;display:flex;justify-content:center">{fixer}</div></div></div>')
plan = lambda bg, fg, h, price, t, btn, href, bst: f'<div style="background:{bg};color:{fg};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:12px"><h3 style="font-size:22px">{h}</h3><p style="font-size:30px;font-family:Fraunces,Georgia,serif">{price}</p><p style="font-size:16px;line-height:1.6">{t}</p><a href="{href}" style="margin-top:auto;text-decoration:none;text-align:center;padding:14px;border-radius:999px;font-weight:700;{bst}">{btn}</a></div>'
more = (f'<div class="aamr-sec" style="background:{INK};color:#fff"><div class="aamr-in" style="display:flex;flex-direction:column;gap:32px">'
        f'<h2 style="font-size:clamp(30px,3.3vw,42px);line-height:1.1">Want a teacher to hear you play?</h2>'
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:24px">'
        + plan("#fff", INK, "Free", "$0", "One page a day. Hear it, slow it down, learn it and test yourself.", "Scan my music", "#aamr-send", f"border:2px solid {BLUE};color:{BLUE}")
        + plan(GOLD, INK, "With lessons", "Included", "As many pages as you need, a written practice plan after every lesson, and a teacher who listens and helps. Your first lesson is free.", "Book a free trial lesson", S + "contact/#book", f"background:{INK};color:#fff")
        + f'<div style="background:{DARK2};border-radius:16px;padding:28px;display:flex;flex-direction:column;gap:12px"><img loading="lazy" decoding="async" src="{U}2025/03/Alex-with-sax-side-view-800x835-1.webp" alt="Alex Attard playing saxophone" style="width:88px;height:88px;border-radius:50%;object-fit:cover;object-position:center 20%"><h3 style="font-size:22px;color:#fff">Made by a music teacher</h3><p style="font-size:16px;line-height:1.6;color:{SOFT}">I am Alex Attard. I built this for my own students, who needed to practice their band music at home. I teach saxophone, clarinet, flute and piano online.</p></div></div></div></div>')
JS = """(function(){var R=document.currentScript.closest('.aamr');if(!R)return;
var T=[].slice.call(R.querySelectorAll('.aamr-step')),P=[].slice.call(R.querySelectorAll('.aamr-panel')),at=0;
var live=false;
function show(i,focus){var n=T.length,prev=at;i=(i+n)%n;var dir=(i===(prev+1)%n||i>prev)&&!(prev===0&&i===n-1&&n>2)?1:-1,a=P[i],b=P[prev],go=live&&i!==prev;at=i;
if(go){a.style.transition='none';a.style.transform='translateX('+(dir*100)+'%)';a.style.opacity='0';void a.offsetWidth;a.style.transition='';}
T.forEach(function(t,k){t.setAttribute('aria-selected',k===at?'true':'false');t.tabIndex=k===at?0:-1;P[k].hidden=k!==at;});
if(go){a.style.transform='';a.style.opacity='';b.style.transform='translateX('+(-dir*100)+'%)';b.style.opacity='0';}
live=true;if(focus)T[at].focus();arm();}
T.forEach(function(t,k){t.addEventListener('click',function(){stop();show(k);});t.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();stop();show(at+1,true);}if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();stop();show(at-1,true);}});});
var N=R.querySelector('.aamr-next');if(N)N.addEventListener('click',function(){stop();show(at+1);});
var A=R.querySelector('.aamr-auto'),B=R.querySelector('.aamr-show'),auto=!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),hold=false,seen=!('IntersectionObserver' in window),timer;
function label(){if(A){A.textContent=auto?'Pause':'Play';A.setAttribute('aria-label',auto?'Pause the slide show':'Play the slide show');}}
function arm(){clearTimeout(timer);if(auto)timer=setTimeout(function(){if(!hold&&seen&&!document.hidden)show(at+1);else arm();},5000);}
function stop(){auto=false;label();clearTimeout(timer);}
if(A){A.hidden=false;A.addEventListener('click',function(){auto=!auto;label();arm();});}
if(!seen)new IntersectionObserver(function(es){seen=es[0].isIntersecting;},{threshold:0.02}).observe(B);
var W=R.querySelector('.aamr-panels'),x0=null,y0=0;
W.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
W.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){stop();show(at+(dx<0?1:-1));}},{passive:true});
label();show(0);
var F=R.querySelector('.aamr-form'),M=R.querySelector('.aamr-mail'),G=R.querySelector('.aamr-go'),S=R.querySelector('.aamr-said');
function say(t,c){S.textContent=t;S.className='aamr-said'+(c?' '+c:'');}
F.addEventListener('submit',function(e){e.preventDefault();var em=(M.value||'').trim();
if(!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(em)){say('Type an email address, for example you@example.com.','no');M.focus();return;}
var fd=new FormData();fd.append('email',em);G.disabled=true;say('Sending…');
fetch('%s',{method:'POST',body:fd}).then(function(r){return r.json().catch(function(){return null;}).then(function(j){G.disabled=false;
if(j&&j.ok){say('Sent. Open the email on the device you practice with and tap Start scanning. It can take a minute; look in the spam folder too.','ok');try{if(window.gtag)gtag('event','aam_scan_pass_ask',{});}catch(x){}}
else say((j&&j.error)||('The link could not be sent ('+r.status+'). Try again in a minute.'),'no');});},function(){G.disabled=false;say('The link could not be sent. Check your connection and try again.','no');});});
})();""".replace("'%s'", "'" + SCAN + "'")
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap">'
body = (hero + send + honest + more).replace("/_blob/4c9633d75ba9ddb819c2504556f8ebfa", PAGE_URL).replace("box-sizing:border-box;", "box-sizing:border-box!important;").replace('box-sizing:border-box"', 'box-sizing:border-box!important"')
assert "/_blob/" not in body and "{{" not in body and "PDF" not in body, "leftover"
html = f'<div class="aamr">{FONTS}<style>{CSS}{H2CSS}</style>\n{body}\n<script>{JS}</script></div>'

import re as _re
def _whole(h, name):
    d = 0
    for m in _re.finditer(r"<div\b|</div>", h):
        d += 1 if m.group(0) != "</div>" else -1
        assert d > 0 or m.end() > len(h) - 8, name + ": the page block closes early (at %d of %d)" % (m.start(), len(h))
    assert d == 0, name + ": unbalanced blocks (%d)" % d
_whole(html, "scan")
rid = lambda k: hashlib.sha1(f"scan-{k}".encode()).hexdigest()[:7]
Z = {"unit": "px", "top": "0", "right": "0", "bottom": "0", "left": "0", "isLinked": True}
data = [{"id": rid(1), "elType": "section", "settings": {"layout": "full_width", "gap": "no", "css_classes": "aamr-full", "padding": Z, "margin": Z},
         "elements": [{"id": rid(2), "elType": "column", "settings": {"_column_size": 100, "_inline_size": None}, "elements": [{"id": rid(3), "elType": "widget", "settings": {"html": html}, "elements": [], "widgetType": "html"}]}]}]
OUT = ROOT + "wp/site/"
open(OUT + "scan.json", "w").write(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
FD = "/opt/frame-emulator/run/type-g740ocev/emulator-fonts/"
FONT = "".join(f"@font-face{{font-family:Figtree;font-weight:{w};src:url(file://{FD}figtree-latin-{w}-normal.woff2)}}" for w in (400, 500, 600, 700)) + f"@font-face{{font-family:Fraunces;font-weight:100 900;src:url(file://{FD}fraunces-latin-standard-normal.woff2)}}"
THEME = "html{box-sizing:border-box}*,*:before,*:after{box-sizing:inherit}body{margin:0;font-family:Lato,sans-serif;font-size:17px;line-height:1.85;color:#444}h1,h2,h3{color:#1b1b1b;margin:0 0 20px;line-height:1.3;text-transform:capitalize}p{margin:0 0 1.6em}a{color:#046bd2;text-decoration:underline}img{max-width:100%;height:auto}button{text-transform:uppercase;padding:10px 20px;border-radius:2px}input{margin-bottom:10px}form{margin-bottom:20px}"
open(OUT + "scan_test.html", "w").write(f"<!doctype html><html><head><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><style>{FONT}{THEME}</style></head><body><header style='height:64px;background:#15181D'></header><section class='elementor-section'><div class='elementor-widget-container'>{html}</div></section></body></html>")
print(len(html), "chars; h1:", html.count("<h1"), "steps:", len(STEPS), sorted(set(re.findall(r'href="([^"]+)"', body))))
