#!/usr/bin/env python3
"""compare.py ref.png mine.png out.png [label] — side-by-side: reference | ours | |difference| x3.
Both frames are resized to 768x432 (reference resolution)."""
import sys
import numpy as np
from PIL import Image, ImageDraw

W, H = 768, 432
ref = Image.open(sys.argv[1]).convert("RGB").resize((W, H), Image.LANCZOS)
ours = Image.open(sys.argv[2]).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(ref, float) - np.asarray(ours, float)) * 3, 0, 255).astype(np.uint8)
out = Image.new("RGB", (W * 3, H + 22), (20, 20, 20))
out.paste(ref, (0, 22)); out.paste(ours, (W, 22)); out.paste(Image.fromarray(d), (2 * W, 22))
dr = ImageDraw.Draw(out)
label = sys.argv[4] if len(sys.argv) > 4 else ""
for i, t in enumerate(["reference", "ours", "|difference| x3"]):
    dr.text((i * W + 8, 5), f"{t}  {label}", fill=(230, 230, 230))
out.save(sys.argv[3])
