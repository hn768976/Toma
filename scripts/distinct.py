#!/usr/bin/env python3
"""distinct.py <v1.mp4> <v2.mp4> <out.png> — check 11: V1 (top) and V2 (bottom) at 0, 1/4, 1/2, 3/4."""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
a, b, out = sys.argv[1:4]
def grab(v):
    n = int(subprocess.check_output(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0",
                                     "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", v]).strip())
    ims = []
    for f in [0, n // 4, n // 2, 3 * n // 4]:
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", v, "-vf", f"select='eq(n\\,{f})',scale=480:270",
                                       "-vsync", "0", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
        ims.append((f, Image.fromarray(np.frombuffer(raw, np.uint8).reshape(270, 480, 3))))
    return ims
sheet = Image.new("RGB", (1920, 2 * 290), "black"); d = ImageDraw.Draw(sheet)
for r, (v, lab) in enumerate([(a, "V1"), (b, "V2")]):
    for c, (f, im) in enumerate(grab(v)):
        sheet.paste(im, (c * 480, r * 290 + 20)); d.text((c * 480 + 4, r * 290 + 4), f"{lab} frame {f}", fill="white")
sheet.save(out)
