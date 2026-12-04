#!/usr/bin/env python3
"""pair.py REF.mp4 SECONDS MINE.png OUT.png -> left: reference, right: attempt (no labels)"""
import sys, io, subprocess
from PIL import Image
ref, t, mine, out = sys.argv[1:5]
png = subprocess.run(["ffmpeg", "-v", "error", "-ss", t, "-i", ref, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
W, H = 960, 540
a = Image.open(io.BytesIO(png)).convert("RGB").resize((W, H), Image.LANCZOS)
b = Image.open(mine).convert("RGB").resize((W, H), Image.LANCZOS)
c = Image.new("RGB", (W * 2 + 12, H), (0, 0, 0)); c.paste(a, (0, 0)); c.paste(b, (W + 12, 0)); c.save(out)
