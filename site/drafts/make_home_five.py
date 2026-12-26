#!/usr/bin/env python3
"""Home page draft: five apps in one moving strip, one review under the buttons, the free book for alto sax only.
Usage: python3 site/drafts/make_home_five.py LIVE.json OUT.json [MEDIA_BASE]
LIVE.json is the live page's _elementor_data; only the main block (widget 4bd0dee) changes. The films come from tools/lab/film_home.js."""
import json, re, sys
LIVE, OUT = sys.argv[1:3]; BASE = sys.argv[3] if len(sys.argv) > 3 else "https://alexattardmusic.com/wp-content/uploads/2026/12/"
SITE = "https://alexattardmusic.com/"
APPS = [("scan", "Scan", "Your sheet music plays.", "Open the scanner", "scan/", "The scanner: a photo of a page of music becomes notes that play"),
        ("play", "Play", "With a band behind you.", "Open the play-along", "play/", "The play-along: Ode to Joy with the note to play lit up"),
        ("read", "Read", "New music at your level.", "Open sight-reading", "sight/", "Sight-reading: a new line of music, played and scored"),
        ("hear", "Hear", "Train your ear.", "Open ear training", "ear-training/", "Ear training: which melody do you hear?"),
        ("know", "Know", "Notes, keys and chords.", "Open theory cards", "theory/", "Theory cards: which note is this?")]
CSS = '''<style id="aamr-five">
/* the site adds its own menu and footer to every page; on Home a rule keyed to .home hides the page's copies, so a draft needs the same */
body:not(.home) .elementor-element-409ca849,body:not(.home) .elementor-element-3b73ae3d{display:none!important}
.aamr .aamr-rev{margin:0;max-width:600px;font-size:16px;line-height:1.45;color:#fff}.aamr .aamr-rev .s{color:#E2B552;letter-spacing:1.5px;font-size:14px;display:block;margin-bottom:2px}.aamr .aamr-rev .b{color:#C9CED6;font-size:15px}
.aamr .aamr-h2r h2{font-size:23px;line-height:1.15;text-align:center;margin:0;color:#fff;text-wrap:balance}
.aamr .aamr-h2r{max-width:405px}.aamr.aamr.aamr .aamr-h2r .aamr-step{padding:0 4px}
.aamr .aamr-app{display:block;text-decoration:none;color:#fff;border-radius:20px;background:#22272E;overflow:hidden;height:100%;box-sizing:border-box!important}
.aamr .aamr-app video{display:block;width:100%;aspect-ratio:390/470;object-fit:cover;background:#E8F4FE;pointer-events:none}
.aamr .aamr-app .c{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px 14px;min-height:44px}
.aamr .aamr-app .w{font-size:16px;line-height:1.35;color:#DDE1E7}.aamr .aamr-app .w b{display:block;color:#fff;font-size:18px}
.aamr .aamr-app .o{flex:none;font-weight:700;font-size:15px;color:#fff;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1.5px}
.aamr.aamr .aamr-app:focus-visible{outline:3px solid #E2B552;outline-offset:-3px}
.aamr.aamr .aamr-h2r .aamr-auto{background:transparent;color:#DDE1E7;border:0;min-height:44px;padding:0 16px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
@media(max-width:900px){.aamr .aamr-h2r{max-width:430px;justify-self:center;margin-top:14px}}
@media(max-width:600px){.aamr .aamr-h2l{gap:16px}.aamr .aamr-h2r h2{font-size:25px}.aamr .aamr-app .w{font-size:15px}.aamr .aamr-app .o{font-size:14.5px}.aamr .aamr-h2r{gap:10px}}
.aamr .aamr-h2r .aamr-ctl{margin-top:-6px!important}
</style>'''
JS = '''<script>(function(){var R=document.currentScript.closest('.aamr');if(!R)return;
var T=[].slice.call(R.querySelectorAll('.aamr-step')),P=[].slice.call(R.querySelectorAll('.aamr-panel')),V=P.map(function(p){return p.querySelector('video');}),W=R.querySelector('.aamr-panels'),A=R.querySelector('.aamr-auto');
var still=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),auto=!still,seen=false,live=false,at=0,timer,x0=null,y0=0,swiped=0;
function load(i){var v=V[i];if(v&&!v.src)v.src=v.getAttribute('data-src');return v;}
function run(){clearTimeout(timer);V.forEach(function(v,k){if(k!==at||!seen||still)v.pause();});if(still||!seen)return;
var v=load(at);load((at+1)%V.length).preload='auto';v.muted=true;v.loop=!auto;if(auto||v.dataset.play!=='0'){var p=v.play();if(p&&p.catch)p.catch(function(){});}
if(auto)timer=setTimeout(function(){next();},9000);}
function next(){if(auto&&seen&&!document.hidden)show(at+1);}
function show(i,focus){var n=T.length,prev=at;i=(i+n)%n;var dir=(i===(prev+1)%n||i>prev)&&!(prev===0&&i===n-1)?1:-1,a=P[i],b=P[prev],go=live&&i!==prev;at=i;
if(go){V[i].currentTime=0;a.style.transition='none';a.style.transform='translateX('+(dir*100)+'%)';a.style.opacity='0';void a.offsetWidth;a.style.transition='';}
T.forEach(function(t,k){t.setAttribute('aria-selected',k===at?'true':'false');t.tabIndex=k===at?0:-1;P[k].hidden=k!==at;});
if(go){a.style.transform='';a.style.opacity='';b.style.transform='translateX('+(-dir*100)+'%)';b.style.opacity='0';}
live=true;if(focus)T[at].focus();run();}
function label(){A.textContent=auto?'Pause':'Play';A.setAttribute('aria-label',auto?'Pause the moving pictures':'Play the moving pictures');}
function pick(i,focus){auto=false;show(i,focus);A.textContent='Pause';A.setAttribute('aria-label','Pause the moving pictures');A.dataset.on='1';}
V.forEach(function(v){v.addEventListener('ended',function(){if(v===V[at])next();});});
T.forEach(function(t,k){t.addEventListener('click',function(){pick(k);});t.addEventListener('keydown',function(e){if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();pick(at+1,true);}if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();pick(at-1,true);}});});
if(!still){A.hidden=false;A.addEventListener('click',function(){var on=auto||A.dataset.on==='1';if(on){auto=false;A.dataset.on='';clearTimeout(timer);V[at].pause();label();}else{auto=true;A.dataset.on='';label();run();}});}
W.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY;},{passive:true});
W.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;x0=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){swiped=Date.now();pick(at+(dx<0?1:-1));}},{passive:true});
W.addEventListener('click',function(e){if(Date.now()-swiped<500)e.preventDefault();},true);
label();show(0);
function vis(on){if(on===seen)return;seen=on;if(!on){run();return;}if(auto||A.dataset.on==='1')run();}
if('IntersectionObserver' in window)new IntersectionObserver(function(es){vis(es[es.length-1].isIntersecting);},{threshold:0.35}).observe(W);else vis(true);
})();</script>'''
def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
def main_block(s):
    review = ('<p class="aamr-rev"><span class="s" role="img" aria-label="5 out of 5 stars">★★★★★</span>“I’ve come far from learning Mary Had a Little Lamb to be playing Debussy and Charlie Parker.” '
              '<span class="b">Chloe, piano and saxophone student for 10 years</span></p>')
    s = once(s, '<div class="aamr-vid">', review + '<div class="aamr-vid">')
    tabs = "".join(f'<button type="button" class="aamr-step" role="tab" id="aamr-t{i}" aria-controls="aamr-p{i}" aria-selected="{"true" if not i else "false"}"><span class="t">{t}</span></button>' for i, (_, t, *_r) in enumerate(APPS))
    panels = "".join(f'<div class="aamr-panel" role="tabpanel" id="aamr-p{i}" aria-labelledby="aamr-t{i}"{" hidden" if i else ""}><a class="aamr-app" href="{SITE}{url}"><video data-src="{BASE}home-{k}.mp4" poster="{BASE}home-{k}.webp" preload="none" muted playsinline disablepictureinpicture aria-label="{alt}"></video><span class="c"><span class="w"><b>{t} it.</b>{line}</span><span class="o">{op}</span></span></a></div>'
                     for i, (k, t, line, op, url, alt) in enumerate(APPS))
    a = s.index('<div class="aamr-h2r">'); b = s.index('<div class="aamr-sec"', a)
    s = s[:a] + f'<div class="aamr-h2r"><h2>Five free apps I built for my students</h2><div class="aamr-steps" role="tablist" aria-label="Five free practice apps">{tabs}</div><div class="aamr-panels">{panels}</div><div class="aamr-ctl"><button type="button" class="aamr-auto" hidden>Pause</button></div></div></div></div>\n' + s[b:]
    # the section that listed the same apps again
    secs = [m.start() for m in re.finditer(r'<div class="aamr-sec', s)]; k = next(i for i in range(len(secs) - 1) if 'One place to practice' in s[secs[i]:secs[i + 1]]); s = s[:secs[k]] + s[secs[k + 1]:]
    # the free book: alto sax only, everyone else to the practice app
    s = once(s, 'Just starting out? Get my free beginner book.', 'Just starting alto sax? Get my free beginner book.')
    s = once(s, 'A printable PDF for alto sax, tenor sax or flute, with free access to my practice app.', 'A printable PDF for alto sax, with free access to my practice app. On another instrument? Start with the app. It’s free too.')
    s = once(s, '>Try the practice app first</a>', '>Open the practice app</a>')
    # Chloe moved up, so she leaves the sliding reviews
    s, n = re.subn(r'<div class="aamr-tqs" role="group" aria-label="Review 2 of 6" hidden>.*?(?=<div class="aamr-tqs")', '', s, flags=re.S); assert n == 1
    for old, new in ((1, 1), (3, 2), (4, 3), (5, 4), (6, 5)): s = once(s, f'aria-label="Review {old} of 6"', f'aria-label="Review {new} of 5"')
    s = once(s, '<button type="button" class="aamr-tqd" aria-label="Review 6" aria-current="false"></button>', '')
    a = s.index("<script>(function(){var R=document.currentScript.closest('.aamr');if(!R)return;"); b = s.index('</script>', a) + 9
    s = s[:a] + JS + s[b:]
    return once(s, '</style>\n<div class="aamr-sec aamr-hero2"', '</style>' + CSS + '\n<div class="aamr-sec aamr-hero2"')
def walk(n):
    for e in n:
        if e.get("id") == "4bd0dee": e["settings"]["html"] = main_block(e["settings"]["html"]); return 1
        if walk(e.get("elements", [])): return 1
if __name__ == "__main__":
    d = json.load(open(LIVE)); d = json.loads(d) if isinstance(d, str) else d; assert walk(d)
    json.dump(d, open(OUT, "w"), ensure_ascii=False)
