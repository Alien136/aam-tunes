"""Meet Alex v6: v5 with clean ends.
Start: the first 0.5 s fades from the poster frame (master frame 100), so pressing play doesn't jump.
End: after "Let's get you playing." (ends 77.59 s) the picture fades into an end card, held until 80.4 s.
Writes v6/master.mp4 (CRF 12, no audio), v6/poster.webp, v6/endcard.png.
Usage: python3 v6_ends.py [--stills]"""
import cv2, numpy as np, subprocess, sys, os
from PIL import Image, ImageDraw, ImageFont

FPS, W, H = 30, 1920, 1080
POSTER_F = 100                 # smiling with the sax
START_FADE = 9                 # frames: poster -> live picture (0.3 s, before the first note)
END_A, END_M, END_B = 2334, 2344, 2354   # live -> dark (77.8-78.1 s), dark -> end card (78.1-78.5 s)
LAST = 2412                    # 80.4 s
INK, GOLD = (0x15, 0x18, 0x1D), (0xE2, 0xB5, 0x52)
FB = "/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf"
FM = "/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf"
os.makedirs("v6", exist_ok=True)

cap = cv2.VideoCapture("v5/master.mp4")
def frame(n):
    cap.set(cv2.CAP_PROP_POS_FRAMES, n); ok, f = cap.read(); return f

def endcard(photo):
    """Dark card: Alex on the left in a rounded frame, the line on the right; the bottom right stays clear for
    the page's buttons (Book a free lesson / Watch again)."""
    im = Image.new("RGB", (W, H), INK); d = ImageDraw.Draw(im)
    # photo: centre crop of the smiling end frame (face and sax)
    ph = cv2.cvtColor(photo, cv2.COLOR_BGR2RGB)
    x0, y0, cw, ch = 560, 150, 700, 860
    crop = Image.fromarray(ph[y0:y0 + ch, x0:x0 + cw]).resize((640, 786), Image.LANCZOS)
    mask = Image.new("L", crop.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, *crop.size), 36, fill=255)
    im.paste(crop, (150, 147), mask)
    X = 900
    d.rounded_rectangle((X, 300, X + 10, 520), 5, fill=GOLD)
    fb = ImageFont.truetype(FB, 104); fm = ImageFont.truetype(FM, 46)
    d.text((X + 44, 288), "Your first lesson", font=fb, fill="white")
    d.text((X + 44, 410), "is on me.", font=fb, fill="white")
    d.text((X + 44, 580), "Book it free at alexattardmusic.com", font=fm, fill=(0xDD, 0xE1, 0xE7))
    return cv2.cvtColor(np.array(im), cv2.COLOR_RGB2BGR)

poster = frame(POSTER_F)
card = endcard(frame(2340))
cv2.imwrite("v6/endcard.png", card)
Image.fromarray(cv2.cvtColor(poster, cv2.COLOR_BGR2RGB)).resize((1280, 720), Image.LANCZOS).save("v6/poster.webp", quality=84, method=6)
Image.fromarray(cv2.cvtColor(card, cv2.COLOR_BGR2RGB)).resize((1280, 720), Image.LANCZOS).save("v6/endcard.webp", quality=84, method=6)

DARK = np.full((H, W, 3), INK[::-1], np.uint8)
def ease(u): u = min(max(u, 0), 1); return u * u * (3 - 2 * u)

def out_frame(n, live):
    if n < START_FADE:
        a = ease(n / START_FADE)
        return cv2.addWeighted(live, a, poster, 1 - a, 0)
    if n >= END_B:
        return card
    if n >= END_M:
        a = ease((n - END_M) / (END_B - END_M))
        return cv2.addWeighted(card, a, DARK, 1 - a, 0)
    if n >= END_A:
        a = ease((n - END_A) / (END_M - END_A))
        return cv2.addWeighted(DARK, a, live, 1 - a, 0)
    return live

if "--stills" in sys.argv:
    for n in [0, 4, 9, 2334, 2339, 2344, 2349, 2354, 2411]:
        live = frame(min(n, 2368))
        cv2.imwrite(f"v6/s_{n}.jpg", cv2.resize(out_frame(n, live), (640, 360), interpolation=cv2.INTER_AREA))
    sys.exit()

enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                        "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", "v6/master.mp4"],
                       stdin=subprocess.PIPE)
cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
n = 0
while n < LAST:
    if n < END_M:
        ok, live = cap.read()
    enc.stdin.write(out_frame(n, live).tobytes()); n += 1
enc.stdin.close(); enc.wait(); print("frames", n)
