#!/usr/bin/env python3
"""compare.py REF.png MINE.png OUT.png [label] — side-by-side: reference | yours | difference (x2)."""
import sys
import numpy as np
from PIL import Image, ImageDraw

ref, mine, out = sys.argv[1:4]
label = sys.argv[4] if len(sys.argv) > 4 else ""
a = Image.open(ref).convert("RGB")
b = Image.open(mine).convert("RGB").resize(a.size, Image.LANCZOS)
d = np.clip(np.abs(np.asarray(a, float) - np.asarray(b, float)) * 2, 0, 255).astype(np.uint8)
W, H = a.size
canvas = Image.new("RGB", (W * 3, H + 22), (20, 20, 20))
for i, im in enumerate([a, b, Image.fromarray(d)]):
    canvas.paste(im, (i * W, 22))
dr = ImageDraw.Draw(canvas)
for i, t in enumerate(["reference", "yours", "difference x2"]):
    dr.text((i * W + 6, 5), f"{t}  {label}", fill=(230, 230, 230))
canvas.save(out)
