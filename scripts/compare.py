#!/usr/bin/env python3
"""compare.py ref.png mine.png out.png — side by side: reference | yours | |difference| x3."""
import sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 768, 432
a = Image.open(sys.argv[1]).convert("RGB").resize((W, H), Image.LANCZOS)
b = Image.open(sys.argv[2]).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(a, float) - np.asarray(b, float)) * 3, 0, 255).astype(np.uint8)
out = Image.new("RGB", (W * 3, H + 24), "white")
for i, (im, label) in enumerate([(a, "reference"), (b, "yours"), (Image.fromarray(d), "|difference| x3")]):
    out.paste(im, (i * W, 24))
    ImageDraw.Draw(out).text((i * W + 8, 6), label, fill="black")
out.save(sys.argv[3])
