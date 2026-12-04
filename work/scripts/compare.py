#!/usr/bin/env python3
"""compare.py ref.png mine.png out.png — side-by-side: reference | attempt | |difference|×3 (all resized to 960x540)."""
import sys
import numpy as np
from PIL import Image, ImageDraw
W, H = 960, 540
a = Image.open(sys.argv[1]).convert("RGB").resize((W, H), Image.LANCZOS)
b = Image.open(sys.argv[2]).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(a, float) - np.asarray(b, float)) * 3, 0, 255).astype(np.uint8)
out = Image.new("RGB", (W * 3, H + 28), (20, 20, 20))
for i, im in enumerate([a, b, Image.fromarray(d)]):
    out.paste(im, (i * W, 28))
dr = ImageDraw.Draw(out)
for i, t in enumerate(["reference", "attempt", "|difference| x3"]):
    dr.text((i * W + 10, 8), t, fill=(230, 230, 230))
out.save(sys.argv[3])
