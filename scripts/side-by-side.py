#!/usr/bin/env python3
"""side-by-side.py REF MINE OUT.png [--label TEXT]
Writes  reference | render | |difference|×3  at 898x506 per panel (Lanczos)."""
import sys
import numpy as np
from PIL import Image, ImageDraw
W, H = 898, 506
ref = Image.open(sys.argv[1]).convert("RGB").resize((W, H), Image.LANCZOS)
mine = Image.open(sys.argv[2]).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(ref, np.int16) - np.asarray(mine, np.int16)) * 3, 0, 255).astype(np.uint8)
out = Image.new("RGB", (W * 3 + 20, H + 26), (32, 32, 32))
out.paste(ref, (0, 26)); out.paste(mine, (W + 10, 26)); out.paste(Image.fromarray(d), (2 * W + 20, 26))
dr = ImageDraw.Draw(out)
label = sys.argv[sys.argv.index("--label") + 1] if "--label" in sys.argv else ""
for x, t in ((6, "reference"), (W + 16, "render"), (2 * W + 26, "|difference| x3")):
    dr.text((x, 6), t + ("  " + label if label and x == 6 else ""), fill=(230, 230, 230))
out.save(sys.argv[3])
