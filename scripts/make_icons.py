"""Regenerate the Android launcher icon set from a single source image.

Usage:  python make_icons.py <source-image>
Writes icon.png + android adaptive-icon layers into ../assets.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(r"C:\Users\arfan.azman\Downloads\guntinglab-icon.jpeg")
ASSETS = Path(__file__).resolve().parent.parent / "assets"
SIZE = 1024
SAFE = 0.70  # fraction of the canvas the logo occupies inside the adaptive safe zone


def square(img: Image.Image) -> Image.Image:
    """Pad to a square by replicating the edge rows/cols so the gradient keeps going."""
    a = np.asarray(img)
    h, w = a.shape[:2]
    side = max(h, w)
    top = (side - h) // 2
    left = (side - w) // 2
    out = np.pad(a, ((top, side - h - top), (left, side - w - left), (0, 0)), mode="edge")
    return Image.fromarray(out)


src = Image.open(SRC).convert("RGB")
sq = square(src)

# 1. Main icon — full square logo.
sq.resize((SIZE, SIZE), Image.LANCZOS).save(ASSETS / "icon.png")

# 2. Adaptive foreground — the logo ELEMENTS matted off the dark background
#    (alpha from the brightest channel, so white/grey/green/teal all survive),
#    then placed in the safe zone. No background square -> no seam.
rgb = np.asarray(sq).astype(np.float32)
bright = rgb.max(axis=2)                       # dark navy bg is low in every channel
a = np.clip((bright - 55) / (115 - 55), 0, 1)  # bg -> transparent, logo -> opaque
matte = np.dstack([np.asarray(sq), (a * 255).astype(np.uint8)])
logo = Image.fromarray(matte, "RGBA")

fg = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
d = int(SIZE * SAFE)
fg.paste(logo.resize((d, d), Image.LANCZOS), ((SIZE - d) // 2, (SIZE - d) // 2))
fg.save(ASSETS / "android-icon-foreground.png")

# 3. Adaptive background — a clean diagonal gradient interpolated from the four
#    corner colours of the source (no logo ghost behind the matted foreground).
def corner(x, y):
    return np.array(sq.getpixel((x, y)), np.float32)

w0, h0 = sq.size
tl, tr = corner(2, 2), corner(w0 - 3, 2)
bl, br = corner(2, h0 - 3), corner(w0 - 3, h0 - 3)
u = np.linspace(0, 1, SIZE)[None, :, None]
v = np.linspace(0, 1, SIZE)[:, None, None]
grad = (tl * (1 - u) * (1 - v) + tr * u * (1 - v) + bl * (1 - u) * v + br * u * v)
bg = Image.fromarray(grad.astype(np.uint8)).filter(ImageFilter.GaussianBlur(8))
bg.save(ASSETS / "android-icon-background.png")

# 4. Monochrome (Android 13+ themed icons) — white silhouette by luminance.
g = np.asarray(sq.convert("L")).astype(np.float32)
alpha = np.clip((g - 45) / (190 - 45), 0, 1)  # dark bg -> transparent, bright logo -> opaque
mono = np.zeros((*g.shape, 4), np.uint8)
mono[..., :3] = 255
mono[..., 3] = (alpha * 255).astype(np.uint8)
Image.fromarray(mono).resize((SIZE, SIZE), Image.LANCZOS).save(ASSETS / "android-icon-monochrome.png")

print("Wrote: icon.png, android-icon-foreground.png, android-icon-background.png, android-icon-monochrome.png")
for f in ("icon.png", "android-icon-foreground.png", "android-icon-background.png", "android-icon-monochrome.png"):
    p = ASSETS / f
    print(f"  {f:34} {Image.open(p).size}  {round(p.stat().st_size/1024,1)} KB")
