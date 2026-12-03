#!/usr/bin/env python3
"""Side-by-side: reference | render | |difference| x2, each 768x432.
usage: python3 compare.py ref.png mine.png out.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 768, 432
a = Image.open(sys.argv[1]).convert("RGB").resize((W, H), Image.LANCZOS)
b = Image.open(sys.argv[2]).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(a).astype(int) - np.asarray(b).astype(int)) * 2, 0, 255).astype(np.uint8)
out = Image.new("RGB", (W * 3 + 8, H + 22), (24, 24, 24))
for i, (im, label) in enumerate([(a, "reference"), (b, "render"), (Image.fromarray(d), "difference x2")]):
    out.paste(im, (i * (W + 4), 22))
    ImageDraw.Draw(out).text((i * (W + 4) + 6, 5), label, fill=(220, 220, 220))
out.save(sys.argv[3])
