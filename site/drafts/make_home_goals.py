#!/usr/bin/env python3
"""Home page draft blocks (19 Dec 2026, Alex: ideas from Athletic Motion Golf's site): a proof strip under the hero, a "What do you want to
play?" goal list (each goal opens three next steps), and a FAQ before the events block. Writes site/drafts/home-goals.json:
{"strip": html, "goals": html, "faq": html}. Inline styles like the rest of the Home block; one small scoped <style> for the open/close rows."""
import json, os, html as H
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "home-goals.json")
INK, GOLD, BLUE, MUTE, SOFT = "#15181D", "#E2B552", "#1766A6", "#3B424D", "#F1F2F4"
BOOK = "https://alexattardmusic.com/contact/#book"
A = lambda href, t: f'<a href="{href}" style="color:{BLUE};font-weight:700;font-size:16px;min-height:44px;display:inline-flex;align-items:center">{t}</a>'

CSS = f"""<style id="aamg-css">
.aamr .aamg-row{{border-top:1px solid #DADDE2}} .aamr .aamg-row:last-child{{border-bottom:1px solid #DADDE2}}
.aamr .aamg-row summary{{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 2px;min-height:44px}}
.aamr .aamg-row summary::-webkit-details-marker{{display:none}}
.aamr .aamg-row summary:focus-visible{{outline:3px solid {BLUE};outline-offset:2px;border-radius:8px}}
.aamr .aamg-arr{{flex:none;width:44px;height:44px;border-radius:50%;background:{INK};display:grid;place-items:center;transition:transform .2s ease}}
.aamr .aamg-row[open] .aamg-arr{{transform:rotate(90deg);background:{GOLD}}}
.aamr .aamg-row[open] .aamg-arr path{{stroke:{INK}}}
.aamr .aamg-steps{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px;padding:0 0 24px}}
.aamr .aamg-faq summary{{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px 2px;min-height:44px;font-weight:700;font-size:18px}}
.aamr .aamg-faq summary::-webkit-details-marker{{display:none}}
.aamr .aamg-faq summary::after{{content:"+";font-size:26px;line-height:1;color:{BLUE};flex:none}}
.aamr .aamg-faq[open] summary::after{{content:"\\2212"}}
.aamr .aamg-faq{{border-top:1px solid #DADDE2}} .aamr .aamg-faq:last-child{{border-bottom:1px solid #DADDE2}}
@media (prefers-reduced-motion: reduce){{.aamr .aamg-arr{{transition:none}}}}
</style>"""

# ---- 1. proof strip, right under the hero (dark like the hero)
proof = [("Top All-State Band chairs", "ABRSM merit and distinction. Students now at UC Berkeley, Stanford, UCLA and USC."),
         ("13 years teaching", "One to one in the Bay Area, now online."),
         ("On stage with Grammy-winning artists", "Jazz with members of Tower of Power and Tommy Igoe's Groove Conspiracy, main stages with Two Friends.")]
items = "".join(f'<div style="border-left:3px solid {GOLD};padding:2px 0 2px 16px;display:flex;flex-direction:column;gap:4px">'
                 f'<p style="font-family:Fraunces,Georgia,serif;font-weight:600;font-size:20px;line-height:1.25;color:#fff">{H.escape(t)}</p>'
                 f'<p style="font-size:15px;line-height:1.5;color:#B9C0CA">{H.escape(d)}</p></div>' for t, d in proof)
strip = (f'<div class="aamr-sec aamg-strip" style="background:{INK};color:#fff;padding:8px clamp(20px,4vw,40px) clamp(40px,5vw,56px)">'
         f'<div class="aamr-in"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:24px">{items}</div></div></div>')

# ---- 2. "What do you want to play?": each goal opens three next steps
G = [
 ("Get ready for an audition",
  [("Start free", "Scan your audition music. Hear it, slow it down and learn it note by note.", A("https://alexattardmusic.com/scan/", "Scan my music")),
   ("Practice daily", "A few sight-reading lines at your level, every day.", A("https://alexattardmusic.com/sight/", "Sight-reading practice")),
   ("With me", "My students have earned top All-State Band chairs. We plan your audition together.", A(BOOK, "Book a free lesson"))]),
 ("Play a song you love",
  [("Start free", "Have the sheet music? Scan it and hear how it goes.", A("https://alexattardmusic.com/scan/", "Scan my music")),
   ("Practice daily", "Play along with a band at any speed.", A("https://alexattardmusic.com/play/", "Play along with a band")),
   ("With me", "Bring the song to a lesson and we find a version that fits where you are.", A(BOOK, "Book a free lesson"))]),
 ("Pass an exam",
  [("Start free", "Theory flash cards, from your first notes up.", A("https://alexattardmusic.com/theory/", "Theory flash cards")),
   ("Practice daily", "Sight-reading lines that grow with you.", A("https://alexattardmusic.com/sight/", "Sight-reading practice")),
   ("With me", "My ABRSM students have earned merit and distinction. We prepare pieces, scales and aural together.", A(BOOK, "Book a free lesson"))]),
 ("Learn jazz and improvise",
  [("Start free", "Play along with a swing, bossa nova or funk band.", A("https://alexattardmusic.com/play/", "Play along with a band")),
   ("Practice daily", "Theory flash cards for keys and chords.", A("https://alexattardmusic.com/theory/", "Theory flash cards")),
   ("With me", "Learn from a working jazz saxophonist: the blues, playing by ear and your own solos.", A(BOOK, "Book a free lesson"))]),
 ("Start from zero, or start again",
  [("Start free", "My beginner book for alto sax, tenor sax or flute, free in your inbox.", A("https://alexattardmusic.com/starter-pack/", "Get the free book")),
   ("Practice daily", "The app listens and shows you the fingering when a note goes wrong.", A("https://alexattardmusic.com/play/", "Try the practice app")),
   ("With me", "Beginners of any age are welcome. Your first lesson is free.", A(BOOK, "Book a free lesson"))]),
]
ARROW = '<span class="aamg-arr" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>'
def step(lbl, txt, link):
    return (f'<div style="background:{SOFT};border-radius:14px;padding:18px 18px 8px;display:flex;flex-direction:column;gap:6px">'
            f'<p style="font-size:13px;font-weight:700;color:{BLUE}">{lbl}</p><p style="font-size:16px;line-height:1.5;color:{MUTE}">{H.escape(txt)}</p>'
            f'<div style="margin-top:auto">{link}</div></div>')
rows = "".join(f'<details class="aamg-row"><summary><span style="font-family:Fraunces,Georgia,serif;font-weight:600;font-size:clamp(22px,2.6vw,30px);line-height:1.2;color:{INK}">{H.escape(t)}</span>{ARROW}</summary>'
               f'<div class="aamg-steps">{"".join(step(*s) for s in ss)}</div></details>' for t, ss in G)
goals = (f'<div class="aamr-sec aamg-goals" style="background:#fff;color:{INK};padding:clamp(48px,6vw,72px) clamp(20px,4vw,40px)">'
         f'<div class="aamr-in" style="display:flex;flex-direction:column;gap:20px">{CSS}'
         f'<div style="display:flex;flex-direction:column;gap:10px"><h2 style="font-size:clamp(28px,3.17vw,40px);line-height:1.12">What do you want to play?</h2>'
         f'<p style="font-size:17px;line-height:1.6;color:{MUTE};max-width:680px">Pick your goal. Each one shows where to start free, what to practice, and how I can help.</p></div>'
         f'<div>{rows}</div></div></div>')

# ---- 3. FAQ, before the events block
Q = [
 ("How much are lessons?", "It depends on how long your lessons are. I send my rates with your booking reply, and the first lesson is free, with no card needed."),
 ("Who are the lessons for?", "Beginners of any age, players coming back after a break, and students getting ready for auditions and exams. Kids, teens and adults."),
 ("How do online lessons work?", "One to one over Microsoft Teams. You need your instrument and a phone, tablet or computer with a camera. After every lesson you get a written practice plan."),
 ("Which instruments do you teach?", "Saxophone, clarinet, flute and piano."),
 ("Is the practice app really free?", "Yes. The play-along band, theory flash cards and sight-reading are free, and the scanner reads one page a day for free."),
 ("What if I need to cancel?", "Cancel 24 hours ahead and you get a make-up lesson. Trips you tell me about a week ahead aren't charged, and your weekly slot stays yours."),
]
qs = "".join(f'<details class="aamg-faq"><summary>{H.escape(q)}</summary><p style="font-size:16px;line-height:1.6;color:{MUTE};padding:0 2px 20px;max-width:720px">{H.escape(a)}</p></details>' for q, a in Q)
faq = (f'<div class="aamr-sec aamg-faqs" style="background:#fff;color:{INK};padding:clamp(48px,6vw,72px) clamp(20px,4vw,40px)">'
       f'<div class="aamr-in" style="display:flex;flex-direction:column;gap:20px;max-width:820px">'
       f'<h2 style="font-size:clamp(28px,3.17vw,40px);line-height:1.12">Questions</h2><div>{qs}</div></div></div>')

json.dump({"strip": strip, "goals": goals, "faq": faq}, open(OUT, "w"), ensure_ascii=False, indent=0)
print("wrote", OUT, {k: len(v) for k, v in {"strip": strip, "goals": goals, "faq": faq}.items()})
