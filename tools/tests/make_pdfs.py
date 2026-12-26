"""The PDFs tools/check_pdf.js opens, made fresh in the folder given (no PDF is kept on main): our own test pages, one of them blank, one file locked, one broken."""
import os, sys
from PIL import Image
from pypdf import PdfReader, PdfWriter
out, here = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "scanpages"); os.makedirs(out, exist_ok=True)
im = lambda n: Image.open(os.path.join(here, n + ".png")).convert("RGB")
a, b = im("page_b_bb_segno"), im("page_a_f_repeat"); blank = Image.new("RGB", a.size, "white")
a.save(os.path.join(out, "one_page.pdf"), resolution=150)
a.save(os.path.join(out, "twelve_pages.pdf"), resolution=150, save_all=True, append_images=[b, blank] + [a, b, b] * 3)
w = PdfWriter(); w.add_page(PdfReader(os.path.join(out, "one_page.pdf")).pages[0]); w.encrypt("x"); w.write(os.path.join(out, "locked.pdf"))
open(os.path.join(out, "broken.pdf"), "wb").write(b"%PDF-1.4 this is not a pdf at all")
