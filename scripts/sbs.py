#!/usr/bin/env python3
"""sbs.py ref.png out.png dest.png [label] — side-by-side: reference | output | |difference|×2"""
import sys
import numpy as np
from PIL import Image, ImageDraw
ref, out, dest = sys.argv[1:4]
W = 960
def ld(p):
    im = Image.open(p).convert("RGB")
    return im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
a, b = ld(ref), ld(out)
b = b.resize(a.size, Image.LANCZOS)
d = Image.fromarray(np.clip(np.abs(np.asarray(a, float) - np.asarray(b, float)) * 2, 0, 255).astype(np.uint8))
canvas = Image.new("RGB", (W * 3 + 20, a.height + 28), (30, 30, 30))
for i, (im, lab) in enumerate([(a, "reference"), (b, "output"), (d, "|difference| x2")]):
    canvas.paste(im, (i * (W + 10), 28))
    ImageDraw.Draw(canvas).text((i * (W + 10) + 6, 6), lab + (("  " + sys.argv[4]) if len(sys.argv) > 4 and i == 1 else ""), fill=(230, 230, 230))
canvas.save(dest)
