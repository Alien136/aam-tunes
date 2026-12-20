#!/usr/bin/env python3
"""Write the My account page (account/account.html, the TEST COPY) from account/page.html plus the sign-in code shared with
the sight-reading page (sight/sight.html, between its BASE CSS / ACCOUNT CSS / ACCOUNT PANEL / ACCOUNT markers) and the
sight-reading level names (sight_curriculum.py). Run it after any change to either page's account code.

  python3 tools/build_account.py
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import sight_curriculum as C

def between(s, a, b):
    i = s.index(a); j = s.index(b, i)
    return s[s.index("\n", i) + 1:j].rstrip() + "\n"

def build():
    sight = open(os.path.join(ROOT, "sight", "sight.html"), encoding="utf-8").read()
    page = open(os.path.join(ROOT, "account", "page.html"), encoding="utf-8").read()
    parts = {
        "/*@BASE_CSS@*/": between(sight, "/* BASE CSS", "/* END BASE CSS */"),
        "/*@ACCOUNT_CSS@*/": between(sight, "/* ACCOUNT CSS", "/* END ACCOUNT CSS */"),
        "<!--@ACCOUNT_PANEL@-->": between(sight, "<!-- ACCOUNT PANEL", "<!-- END ACCOUNT PANEL -->"),
        "//@ACCOUNT_JS@": between(sight, "// ===== ACCOUNT:", "// ===== END ACCOUNT"),
        "/*@SECTIONS@*/[]": json.dumps(C.SECTIONS, ensure_ascii=False),
        "/*@LEVEL_NAMES@*/{}": json.dumps({inst: [l["name"] for l in C.build(inst)] for inst in C.NOTES}, ensure_ascii=False),
    }
    for k, v in parts.items():
        assert page.count(k) == 1, k
        page = page.replace(k, v)
    page = page.replace("<!-- Alex Attard Music · MY ACCOUNT. Source template:", "<!-- Alex Attard Music · MY ACCOUNT (written by tools/build_account.py: do not edit; edit account/page.html or the sight page's account code). Template:", 1)
    out = os.path.join(ROOT, "account", "account.html")
    open(out, "w", encoding="utf-8").write(page)
    print("account/account.html written (%d KB)" % (len(page.encode()) // 1024))

if __name__ == "__main__":
    build()
