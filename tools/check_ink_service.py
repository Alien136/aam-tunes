"""The scan service's question about hairpins and words (24 Dec 2026): what of the AI model's answer is taken. No key, no network.  Usage: python3 tools/check_ink_service.py"""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scan")); os.environ.setdefault("AAM_AI_KEY", "")
import app as A
n = bad = 0
def expect(ok, what):
    global n, bad; n += 1; bad += not ok; print(("ok   " if ok else "FAIL ") + what)
T = "line 1\n1: C5/q D5/q E5/q F5/q\n2: G5/h r/h\n3: 3:C5/e 3:D5/e 3:E5/e r/h.\nline 2\n4: r/w\n5: C5/w"
g = A.parse_ink("< | 1 | 1 | 2 | 1\n> | 3 | 1 | 3 | 9\nword | 1 | 2 | dolce\nword | 5 | 1 | poco rit.", T, 5)
expect(g["hair"] == [["<", 1, 1, 2, 1], [">", 3, 1, 3, 3]], "both hairpins, an end past the bar's last note is that note (%s)" % g["hair"]); expect(g["words"] == [[1, 2, "dolce"], [5, 1, "poco rit."]], "both words (%s)" % g["words"])
expect(A.parse_ink("none", T, 5) is None and A.parse_ink("", T, 5) is None, "none is none")
g = A.parse_ink("< | 2 | 1 | 1 | 1\n< | 4 | 1 | 5 | 1\n< | 77 | 1 | 78 | 1\n< | 1 | 1 | 1 | 1\n< | x | 1 | 2 | 1", T, 5); expect(g is None, "backwards, on a bar of rests, on no bar, over one note, not a number: left out")
g = A.parse_ink("< | 1 | 1 | 2 | 1\n> | 1 | 3 | 3 | 1\n> | 2 | 1 | 3 | 1", T, 5); expect(len(g["hair"]) == 2, "two wedges never overlap (%s)" % g["hair"])
g = A.parse_ink("word | 1 | 1 | My heart will sing\nword | 1 | 1 | Alex\nword | 1 | 1 | Allegro ma non troppo\nword | 1 | 1 | <b>rit</b>", T, 5); expect(g["words"] == [[1, 1, "Allegro ma non troppo"]], "lyrics, names and anything that is not a word of music are left out (%s)" % g["words"])
g = A.parse_ink("| < | 1 | 1 | 2 | 1 |\n```\nword | 3 | 1 | a tempo", T, 5); expect(len(g["hair"]) == 1 and len(g["words"]) == 1, "a table or a code block round it does no harm")
# words that were refused (2 Jan 2027); Fine alone is a road sign, which the note check reads
g = A.parse_ink("word | 1 | 1 | stacc.\nword | 1 | 2 | brillante\nword | 2 | 1 | rit. al Fine\nword | 3 | 1 | Allegro moderato\nword | 3 | 1 | legato", T, 5); expect(g["words"] == [[1, 1, "stacc."], [1, 2, "brillante"], [2, 1, "rit. al Fine"], [3, 1, "Allegro moderato"], [3, 1, "legato"]], "stacc., brillante, rit. al Fine, and two words on one note (%s)" % g["words"])
g = A.parse_ink("word | 2 | 1 | Fine\nword | 2 | 1 | FINE.\nword | 3 | 1 | al Fine\nword | 3 | 1 | D.C. al Fine\nword | 3 | 1 | 8", T, 5); expect(g is None, "Fine, al Fine and D.C. al Fine are road signs, and a number is no word: left out (%s)" % g)
# 8va and 8vb (1 Jan 2027): both ends on real notes, in order, never overlapping
g = A.parse_ink("8va | 1 | 2 | 3 | 2\n8vb | 5 | 1 | 5 | 1", T, 5); expect(g["oct"] == [["8va", 1, 2, 3, 2], ["8vb", 5, 1, 5, 1]] and not g["hair"], "an 8va over a bar line, an 8vb on one note (%s)" % g["oct"])
g = A.parse_ink("8va | 4 | 1 | 5 | 1\n8va | 1 | 1 | 4 | 1\n8va | 3 | 1 | 1 | 1\n8va | 77 | 1 | 78 | 1\n8va | x | 1 | 2 | 1\n8 | 1 | 1 | 2 | 1\n15ma | 1 | 1 | 2 | 1", T, 5); expect(g is None, "an end on a bar of rests or on no bar, backwards, not a number, another sign: left out (%s)" % g)
g = A.parse_ink("8va | 1 | 1 | 2 | 1\n8va | 2 | 1 | 3 | 1\n8va | 3 | 1 | 3 | 3", T, 5); expect(g["oct"] == [["8va", 1, 1, 2, 1], ["8va", 3, 1, 3, 3]], "two octave signs never share a note (%s)" % g["oct"])
g = A.parse_ink("< | 1 | 1 | 2 | 1\nword | 1 | 1 | dolce", T, 5); expect("oct" not in g, "no octave sign: the answer is as it was"); expect("8va | first bar" in A.INK_PROMPT, "the question asks for it")
# an 8va the note reader saw itself (homr 1.0.0): the model is shown the notes where they are printed
osh = lambda t: '<direction><direction-type><octave-shift type="%s" size="8"/></direction-type></direction>' % t
nx = lambda o, d=4: '<note><pitch><step>G</step><octave>%d</octave></pitch><duration>%d</duration><type>quarter</type></note>' % (o, d)
pg = lambda a, b: '<score-partwise><part id="P1"><measure number="1">%s</measure><measure number="2">%s</measure></part></score-partwise>' % (a, b)
rt = lambda a, b: [x.split(": ")[1] for x in A.reading_text(pg(a, b))[0].splitlines() if x[:2] in ("1:", "2:")]
expect(rt(nx(5) + osh("down") + nx(6) + nx(6), nx(6) + osh("stop") + nx(5)) == ["G5/q G5/q G5/q", "G5/q G5/q"], "an 8va over a bar line (%s)" % rt(nx(5) + osh("down") + nx(6) + nx(6), nx(6) + osh("stop") + nx(5)))
expect(rt(osh("up") + nx(3) + osh("stop"), nx(4)) == ["G4/q", "G4/q"] and rt(nx(5), nx(6)) == ["G5/q", "G6/q"], "an 8vb; and without a sign nothing changes")
expect(rt(osh("down") + nx(6) + osh("stop") + nx(5) + "<backup><duration>8</duration></backup>" + nx(6) + nx(5), nx(5)) == ["G5/q G5/q G5/q G5/q", "G5/q"], "two voices under one sign")
expect(A.ai_ink(None, "<score-partwise/>", 60) is None, "no key: nothing is asked")
# The title and the composer (31 Dec 2026): two lines at the top of the bar-by-bar answer; a model that sees none says so in its own words
H = lambda head: (lambda m: (m["title"], m["by"], m["tempo"], m["time"]))(A.parse_annotation(head + "\n" + "\n".join("%d | | | |" % i for i in range(1, 6)), T, 5)[0])
for head, want in (("TITLE: Chaconne\nCOMPOSER: Gustav Holst\nTEMPO: 80\nTIME: 3/4", ("Chaconne", "Gustav Holst", 80, "3/4")), ("TITLE: Chaconne\nTEMPO: none\nTIME: C", ("Chaconne", None, None, "4/4")), ("**TITLE:** Etude #3\n**COMPOSER**: none", ("Etude #3", None, None, None)),
                   ("TITLE: None.\nCOMPOSER: (not visible)", (None, None, None, None)), ("TITLE: Not While I'm Around\nCOMPOSER: N/A", ("Not While I'm Around", None, None, None)), ("TITLE: \u201cNo More Blues\u201d\nCOMPOSER: unknown", ("No More Blues", None, None, None))):
    expect(H(head) == want, "title and composer: %r -> %r" % (head.replace("\n", " / "), H(head)))
expect("COMPOSER:" in A.ANNOTATE_PROMPT and "COMPOSER:" in A.ANNOTATE_PROMPT.replace(A.LITE_FROM, A.LITE_TO), "both forms of the question ask for the composer")
print("%d PROBLEM(S) of %d" % (bad, n) if bad else "%d checks passed" % n); sys.exit(1 if bad else 0)
