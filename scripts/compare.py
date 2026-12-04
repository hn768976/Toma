#!/usr/bin/env python3
"""compare.py REF_VIDEO REF_TIME MINE.png OUT.png  -> side-by-side: reference | mine | |difference| x3"""
import sys, subprocess
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw
ref_path, t, mine_path, out = sys.argv[1], float(sys.argv[2]), sys.argv[3], sys.argv[4]
raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", ref_path, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
ref = Image.open(BytesIO(raw)).convert("RGB")
mine = Image.open(mine_path).convert("RGB").resize(ref.size, Image.LANCZOS)
d = np.clip(np.abs(np.asarray(ref, np.int16) - np.asarray(mine, np.int16)) * 3, 0, 255).astype(np.uint8)
W, H = ref.size
canvas = Image.new("RGB", (W * 3 + 20, H + 24), (40, 40, 40))
for i, im in enumerate([ref, mine, Image.fromarray(d)]):
    canvas.paste(im, (i * (W + 10), 24))
dr = ImageDraw.Draw(canvas)
for i, label in enumerate(["reference", "ours", "|difference| x3"]):
    dr.text((i * (W + 10) + 6, 6), label, fill=(230, 230, 230))
canvas.save(out)
