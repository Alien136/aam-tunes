"""Scripted AI answers for run_scan.py, written from a page's truth table.
correct: what a careful reader would answer. flawed: realistic slips (a sign missed or one bar off, a chord row shifted), per page below."""
import json, re

def reading_lines(text):
    lines, cur = [], None
    for x in text.splitlines():
        if x.startswith("line "): cur = []; lines.append(cur)
        elif re.match(r"^\d+:", x) and cur is not None: n, b = x.split(":", 1); cur.append((int(n), b.strip()))
    return lines

def mapping(truth, text):
    """scanner bar number -> truth bar (1-based) or None (a bar not on the page, e.g. an empty bar the scanner made of a repeat sign)."""
    out, t0 = {}, 0
    R = reading_lines(text)
    for li, L in enumerate(R):
        want = truth["bars_per_line"][li] if li < len(truth["bars_per_line"]) else 0
        real = [(n, b) for n, b in L if b != "(nothing read)"] if len(L) > want else L
        for j, (n, b) in enumerate(real): out[n] = t0 + j + 1 if j < want else None
        for n, b in L:
            out.setdefault(n, None)
        t0 += want
    return out

def flag_for(read, printed):
    if read == printed: return ""
    rt, pt = read.split(), printed.split()
    ln = lambda t: (t[:2] if re.match(r"^\d:", t) else "") + (t.split("/")[1] if "/" in t else "")      # a triplet's 3: is part of its length: a lost 3 is a rhythm slip
    if len(rt) == len(pt) and all(ln(a) == ln(b) for a, b in zip(rt, pt)):
        if any(a.startswith("r/") and not b.startswith("r/") for a, b in zip(rt, pt)): return "missing 3"
        return "pitch 3"
    return "rhythm 3"

def road_json(truth, mode):
    if mode == "none": return "no"
    B = truth["bars"]; lines = []; k = 0
    for n in truth["bars_per_line"]:
        bars = []
        for b in B[k:k + n]:
            s = b["signs"].split()
            bars.append({"n": 1, "chords": b["chords"], "rs": "rs" in s, "re": "re" in s, "ending": 1 if "e1" in s else 2 if "e2" in s else 0,
                         "segno": "segno" in s, "coda": "coda" in s, "end": next((w for w in s if w in ("tocoda", "fine", "ds-coda", "ds-fine", "dc-coda", "dc-fine")), ""),
                         "double": "dbl" in s, "section": next((w.split("=")[1] for w in s if w.startswith("section=")), "")})
        lines.append({"piece": True, "bars": bars}); k += n
    if mode == "flawed":
        P = truth["page"]
        if P.startswith("page_a"): lines[0]["bars"][0]["rs"] = False                       # the start repeat not seen
        if P.startswith("page_b"): lines[6]["bars"][3]["end"] = ""                         # D.S. al Coda not seen by this reading
        if P.startswith("page_c"): lines[0]["bars"] = lines[0]["bars"][1:]                 # the pickup not counted as a bar
        if P.startswith("page_e"): lines[2]["bars"][0]["rs"] = True                         # the double bar drawn at the start of B's line read as a start repeat (Alex's Donna Lee, bar 17)
    return json.dumps({"title": None, "tempo": None, "lines": lines})

def annotate(truth, text, mode):
    if mode == "none": return "no"
    B = truth["bars"]; mp = mapping(truth, text); read = {n: b for L in reading_lines(text) for n, b in L}
    rows = {}
    for n in sorted(read):
        t = mp.get(n)
        if t is None: rows[n] = ["", "", "extra 3" if read[n] == "(nothing read)" else "", ""]; continue
        tb = B[t - 1]; fl = flag_for(read[n], tb["notes"])
        rows[n] = [tb["chords"], tb["signs"], fl, tb["notes"] if fl else ""]
        if mode == "chords": rows[n][2:] = ["", ""]                                         # right chords and signs, no note check
    if mode == "flawed":
        P = truth["page"]; inv = {v: k for k, v in mp.items() if v}
        def sign(tbar, old, new=None):
            n = inv[tbar]; s = rows[n][1].split(); s = [w for w in s if w != old]
            rows[n][1] = " ".join(s)
            if new: m = inv[new[0]]; rows[m][1] = (rows[m][1] + " " + new[1]).strip()
        if P.startswith("page_a"):
            sign(8, "re"); sign(7, "e1"); sign(9, "e2")                                    # end repeat missed, endings half-read
            sign(2, "", None); n1 = min(read); rows[inv[1]][1] = ""; rows[n1][1] = "section=A rs"   # the start signs on the scanner's empty first bar
            ch = [rows[inv[t]][0] for t in (13, 14, 15, 16)]                                 # line 4's chords one bar to the right
            for t, c in zip((13, 14, 15, 16), [""] + ch[:3]): rows[inv[t]][0] = c
        if P.startswith("page_b"):
            sign(9, "segno"); sign(20, "tocoda", (21, "tocoda"))                           # segno missed, To Coda a bar late
            ch = [rows[inv[t]][0] for t in (5, 6, 7, 8, 9)]                                  # line 2's chords one bar to the left
            for t, c in zip((5, 6, 7, 8), ch[1:]): rows[inv[t]][0] = c
        if P.startswith("page_c"):
            ns = sorted(read); ch = [rows[n][0] for n in ns]                                 # the pickup missed: every chord one bar early
            for i, n in enumerate(ns): rows[n][0] = ch[i + 1] if i + 1 < len(ns) else ""
            sign(10, "section=B", (9, "section=B")); sign(1, "", None)
            for n in ns:
                if rows[n][2]: rows[n][2] = ""; rows[n][3] = ""; break                        # one wrong bar not flagged
        if P.startswith("page_e"):
            rows[inv[9]][1] = (rows[inv[9]][1] + " rs").strip()                            # the same slip in this reading too: the || at the start of B's line taken for a start repeat
            sign(4, "re")                                                                    # the lone end repeat (back to the top) not seen by this reading
    out = ["TITLE: " + truth["page"], "TEMPO: none"] + ["%d | %s | %s | %s | %s" % (n, *rows[n]) for n in sorted(rows)]
    return "\n".join(out)
