#!/usr/bin/env python3
"""region-diff.py REF.mp4 SECONDS MINE.png [cols rows] -> mean luma per cell: ref / mine / (mine-ref)"""
import sys, io, subprocess
import numpy as np
from PIL import Image
ref, t, mine = sys.argv[1:4]
cols, rows = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (8, 6)
png = subprocess.run(["ffmpeg", "-v", "error", "-ss", t, "-i", ref, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
W, H = 960, 540
a = np.asarray(Image.open(io.BytesIO(png)).convert("RGB").resize((W, H), Image.LANCZOS), float)
b = np.asarray(Image.open(mine).convert("RGB").resize((W, H), Image.LANCZOS), float)
la = a @ [0.2126, 0.7152, 0.0722]; lb = b @ [0.2126, 0.7152, 0.0722]
print("cell mean luma (0-255)   ref | mine | diff")
for r in range(rows):
    line = []
    for c in range(cols):
        sl = (slice(r * H // rows, (r + 1) * H // rows), slice(c * W // cols, (c + 1) * W // cols))
        line.append(f"{la[sl].mean():5.1f}|{lb[sl].mean():5.1f}|{lb[sl].mean()-la[sl].mean():+5.1f}")
    print("  ".join(line))
print("overall", round(la.mean(), 1), round(lb.mean(), 1))
