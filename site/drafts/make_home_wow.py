#!/usr/bin/env python3
"""Home, first screen on phones (27 Dec 2026, Alex: "people need to say wow when they first arrive"; the video above the buttons, the stage photo back in).
Usage: python3 site/drafts/make_home_wow.py LIVE.json OUT.json [BLOCK.html]     LIVE.json = the live page's _elementor_data. Only widget 4bd0dee changes, and only what phones and tablets show, plus where the app button goes."""
import json, sys
APPS = "https://alexattardmusic.com/practice-apps/"
# --aamr-hh: the screen's height when the page opens. iPhone Safari recounts svh when its address bar folds away, and the photo grew 120 px under the reader's finger (27 Dec 2026).
CSS = '''<script data-no-optimize="1" data-no-defer="1">(function(){var d=document.documentElement,w=0;function f(){if(innerWidth===w)return;w=innerWidth;d.style.setProperty("--aamr-hh",innerHeight+"px")}f();addEventListener("resize",f)})()</script><style id="aamr-wow">
.aamr .aamr-hsub2{display:none}
@media(max-width:900px){
.aamr .aamr-hero2{position:relative;isolation:isolate;overflow:hidden;background:#15181D!important;padding-top:0!important}
.aamr .aamr-hero2:before{content:"";position:absolute;z-index:-2;left:0;right:0;top:0;height:calc(var(--aamr-hh,100svh) - 64px);min-height:540px;max-height:900px;background:url(https://alexattardmusic.com/wp-content/uploads/2026/12/hero-stage-phone.webp) 50% 0%/cover no-repeat;transform-origin:56% 42%;animation:aamrStage 9s cubic-bezier(.2,.7,.2,1) both}
.aamr .aamr-hero2:after{content:"";position:absolute;z-index:-1;left:0;right:0;top:0;height:calc(var(--aamr-hh,100svh) - 63px);min-height:541px;max-height:901px;background:linear-gradient(to bottom,rgba(21,24,29,.12) 0%,rgba(21,24,29,0) 18%,rgba(21,24,29,0) 36%,rgba(21,24,29,.60) 56%,rgba(21,24,29,.92) 72%,#15181D 90%);box-shadow:0 80px 0 #15181D}
.aamr .aamr-h2l{min-height:min(calc(var(--aamr-hh,100svh) - 64px),900px);justify-content:flex-end;gap:14px!important;padding-bottom:20px;box-sizing:border-box!important}
.aamr .aamr-h2l h1{font-size:clamp(46px,14.2vw,76px)!important;line-height:.98!important;max-width:7.2em;text-shadow:0 2px 24px rgba(21,24,29,.55)}
.aamr .aamr-h2l>p.aamr-hsub{display:none}.aamr .aamr-h2l>p.aamr-hsub2{display:block;font-size:17px!important;line-height:1.42!important;color:#EEF0F3;margin:0;max-width:26em}
.aamr .aamr-h2l .aamr-vid{order:1}.aamr .aamr-h2l .aamr-hbtn{order:2;width:100%;gap:10px!important;flex-wrap:nowrap!important}.aamr .aamr-h2l .aamr-rev{display:none}
.aamr .aamr-h2l a.aamr-hbook{flex:1.45 1 0!important;width:auto!important;padding:16px 8px!important;white-space:nowrap}
.aamr .aamr-h2l a.aamr-happ{flex:1 1 0!important;width:auto!important;padding:14px 8px!important;white-space:nowrap;background:rgba(21,24,29,.45)!important}.aamr .aamr-happ .l{display:none}
.aamr .aamr-vid:not(.on):not(.end){aspect-ratio:auto;height:76px;background:rgba(21,24,29,.62);border:1px solid rgba(255,255,255,.22);border-radius:16px;box-shadow:none;box-sizing:border-box!important;max-width:560px}
.aamr .aamr-vid:not(.on):not(.end) video{position:absolute;left:0;top:0;width:132px;height:74px;border-radius:15px 0 0 15px}
.aamr .aamr-vid:not(.on):not(.end) button.aamr-vplay{background:none!important;align-items:center!important;justify-content:space-between!important;flex-direction:row-reverse!important;padding:0 14px 0 150px!important}
.aamr .aamr-vid:not(.on):not(.end) .aamr-vic{width:46px;height:46px}.aamr .aamr-vid:not(.on):not(.end) .aamr-vic svg{width:24px;height:24px}
.aamr .aamr-vid:not(.on):not(.end) .aamr-vlab{padding:0;font-size:17px}.aamr .aamr-vid:not(.on):not(.end) .aamr-vlab span{display:block;margin:2px 0 0;font-size:15px}
.aamr .aamr-h2r{margin-top:20px!important}
}
@media(max-width:900px) and (max-height:610px){.aamr .aamr-h2l h1{font-size:clamp(34px,10.2vw,44px)!important;max-width:none}.aamr .aamr-h2l{gap:11px!important}.aamr .aamr-h2l>p.aamr-hsub2{font-size:16px!important}.aamr .aamr-hero2:before{background-position:50% 12%}}
@media(min-width:601px) and (max-width:900px){.aamr .aamr-h2l a.aamr-hbook,.aamr .aamr-h2l a.aamr-happ{text-align:center}.aamr .aamr-h2l .aamr-hbtn{max-width:560px}}
@media(max-width:350px){.aamr .aamr-h2l .aamr-hbtn{flex-wrap:wrap!important}.aamr .aamr-h2l a.aamr-hbook,.aamr .aamr-h2l a.aamr-happ{flex:1 1 100%!important}}
@media(min-width:901px){.aamr .aamr-happ .s{display:none}}
@keyframes aamrStage{from{transform:scale(1.14)}to{transform:none}}
@media(prefers-reduced-motion:reduce){.aamr .aamr-hero2:before{animation:none}}
</style>'''
def once(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:90]); return s.replace(a, b)
def block(s):
    s = once(s, '\n<div class="aamr-sec aamr-hero2"', CSS + '\n<div class="aamr-sec aamr-hero2"')
    s = once(s, '<p style="font-size:clamp(17px,1.5vw,19px);line-height:1.5;color:#DDE1E7;max-width:600px">Online saxophone,', '<p class="aamr-hsub" style="font-size:clamp(17px,1.5vw,19px);line-height:1.5;color:#DDE1E7;max-width:600px">Online saxophone,')
    s = once(s, 'serious about results.</p><div style="display:flex;', 'serious about results.</p><p class="aamr-hsub2">Online saxophone, clarinet, flute and piano lessons with a working saxophonist.</p><div class="aamr-hbtn" style="display:flex;')
    s = once(s, 'class="aamr-happ" href="https://alexattardmusic.com/scan/"', f'class="aamr-happ" href="{APPS}"')
    return once(s, '>Try my free practice app</a>', '><span class="l">Try my free practice apps</span><span class="s">Free apps</span></a>')
def walk(n):
    for e in n:
        if e.get("id") == "4bd0dee": e["settings"]["html"] = block(e["settings"]["html"]); return e["settings"]["html"]
        r = walk(e.get("elements", []))
        if r: return r
if __name__ == "__main__":
    d = json.load(open(sys.argv[1])); d = json.loads(d) if isinstance(d, str) else d; h = walk(d); assert h
    json.dump(d, open(sys.argv[2], "w"), ensure_ascii=False)
    if len(sys.argv) > 3: open(sys.argv[3], "w").write(h)
