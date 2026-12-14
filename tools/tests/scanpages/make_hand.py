"""Turns a clean LilyPond PNG into a hand-copy-like phone photo for the scanner tests (deterministic: fixed seed).
   python3 make_hand.py IN.png OUT.jpg
Wobbly lines (a smooth random warp, ~2.5 px), a slight tilt, strokes a little heavier and softer, warm paper with uneven light and grain."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, map_coordinates

src, dst = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(1991)
g = np.asarray(Image.open(src).convert("L"), dtype=np.float32) / 255.0
H, W = g.shape
dx = gaussian_filter(rng.standard_normal((H, W)), 35); dy = gaussian_filter(rng.standard_normal((H, W)), 35)
dx *= 2.5 / (np.abs(dx).max() + 1e-9); dy *= 2.5 / (np.abs(dy).max() + 1e-9)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
a = np.deg2rad(0.8); cy, cx = H / 2, W / 2                                     # tilt about the centre
xr = cx + (xx - cx) * np.cos(a) - (yy - cy) * np.sin(a); yr = cy + (xx - cx) * np.sin(a) + (yy - cy) * np.cos(a)
w = map_coordinates(g, [yr + dy, xr + dx], order=1, mode="constant", cval=1.0)
im = Image.fromarray((w * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))   # heavier pen
im = im.filter(ImageFilter.GaussianBlur(0.9))
ink = 1.0 - np.asarray(im, dtype=np.float32) / 255.0
light = 0.93 - 0.10 * (xx / W) * (yy / H) + 0.02 * gaussian_filter(rng.standard_normal((H, W)), 60) / 0.01 * 0.01
paper = np.stack([light * 1.0, light * 0.97, light * 0.88], -1)
grain = rng.normal(0, 0.025, (H, W, 1))
out = paper * (1 - 0.88 * ink[..., None]) + grain
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(dst, quality=85)
print(dst, W, "x", H)
