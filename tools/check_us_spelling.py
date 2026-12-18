#!/usr/bin/env python3
"""US spelling in the printed books: read the words of built PDFs and list British spellings a student would see.

  python3 tools/check_us_spelling.py tools/out/Sax_Welcome_Booklet_Alto.pdf [more.pdf ...]

Prints one line per find (file, page, word, the words around it) and ends with `US SPELLING: clear` or the number found.
It reads the PDF, not the generator, so comments and variable names in the code do not count, and text that comes from a
data file (a study's spec, a repertoire book's tips) is covered too. Titles of tunes are left alone: add them to TITLES.
The list is the words that have turned up or are likely in a music book; add to it when a new one is found."""
import re, subprocess, sys

WORDS = (r"\w*(?:colour|favour|honour|humour|labour|neighbour|behaviour|flavour|rumour)\w*|centr(?:e|es|ed|ing)|metres?|theatres?|"
         r"practis(?:e|es|ed|ing)|learnt|spelt|whilst|amongst|grey\w*|programmes?|judgement|skilful|fulfil|licences?|"
         r"\w*(?:labell|travell|cancell|modell|levell|signall|pencill)(?:ed|ing)|"
         r"\w+(?:[lmnrt]is|alys)(?:e|es|ed|ing|ation)|"
         r"crotchets?|quavers?|semiquavers?|minims?|semibreves?|semitones?|staves")
PAT = re.compile(r"\b(?:" + WORDS + r")\b", re.I)
FINE = re.compile(r"^(?:promis|premis|compromis|surpris|enterpris|compris|treatis|exercis|expertis|franchis|precis|concis|paradis|"
                  r"ris|aris|sunris|rais|prais|nois|pois|bruis|cruis|disguis|otherwis|likewis|clockwis|repris|apprais|tortois|"
                  r"turquois|advertis|chastis|merchandis|demis|polonais|malais|prom|rem|fin|pol|van|pun|garn|furn|varn|pol)\w*$", re.I)
TITLES = ("Speed the Plough",)

def finds(pdf):
    text = subprocess.run(["pdftotext", "-layout", pdf, "-"], capture_output=True, text=True, check=True).stdout
    for t in TITLES: text = text.replace(t, " " * len(t))
    for no, page in enumerate(text.split("\f"), 1):
        for m in PAT.finditer(page):
            w = m.group(0)
            if re.search(r"is(?:e|es|ed|ing|ation)$", w, re.I) and (FINE.match(w) or re.search(r"(?:nois|rais|pois|prais|ris|wis|cis)(?:e|es|ed|ing)$", w, re.I)): continue
            yield no, w, " ".join(page[max(0, m.start() - 40):m.end() + 30].split())

if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    n = 0
    for pdf in sys.argv[1:]:
        for no, w, ctx in finds(pdf):
            n += 1; print("%s page %d: %s   ... %s ..." % (pdf.split("/")[-1], no, w, ctx))
    print("US SPELLING: clear" if not n else "US SPELLING: %d to fix" % n); sys.exit(1 if n else 0)
