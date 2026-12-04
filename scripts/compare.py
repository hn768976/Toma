#!/usr/bin/env python3
"""compare.py REF.mp4 SECONDS MINE.png OUT.png  -> reference | mine | |difference|x2"""
import sys, io, subprocess
import numpy as np
from PIL import Image, ImageDraw
ref, t, mine, out = sys.argv[1:5]
png = subprocess.run(["ffmpeg", "-v", "error", "-ss", t, "-i", ref, "-frames:v", "1", "-f", "image2pipe",
                      "-vcodec", "png", "-"], capture_output=True, check=True).stdout
W, H = 960, 540
a = Image.open(io.BytesIO(png)).convert("RGB").resize((W, H), Image.LANCZOS)
b = Image.open(mine).convert("RGB").resize((W, H), Image.LANCZOS)
d = np.clip(np.abs(np.asarray(a, float) - np.asarray(b, float)) * 2, 0, 255).astype(np.uint8)
canvas = Image.new("RGB", (W * 3 + 20, H + 28), (20, 20, 20))
for i, im in enumerate([a, b, Image.fromarray(d)]):
    canvas.paste(im, (i * (W + 10), 28))
dr = ImageDraw.Draw(canvas)
for i, s in enumerate([f"reference @ {t}s", "this build", "|difference| x2"]):
    dr.text((i * (W + 10) + 8, 8), s, fill=(230, 230, 230))
canvas.save(out)
