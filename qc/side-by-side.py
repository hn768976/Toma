#!/usr/bin/env python3
"""V1 | V2 side by side at the same frames, for the distinctness check.

usage: qc/side-by-side.py <v1.mp4> <v2.mp4> <out.png> f1 f2 f3 ...
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw


def frame(path, n, w=640, h=360):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=eq(n\\,{n}),scale={w}:{h}:flags=lanczos",
         "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        capture_output=True, check=True).stdout
    return Image.fromarray(np.frombuffer(raw, np.uint8).reshape(h, w, 3))


v1, v2, out, frames = sys.argv[1], sys.argv[2], sys.argv[3], [int(x) for x in sys.argv[4:]]
pad, w, h = 6, 640, 360
sheet = Image.new("RGB", (2 * w + 3 * pad, len(frames) * (h + pad) + pad + 24), (40, 40, 40))
d = ImageDraw.Draw(sheet)
d.text((pad, 6), "V1", fill=(230, 230, 230))
d.text((2 * pad + w, 6), "V2", fill=(230, 230, 230))
for i, n in enumerate(frames):
    y = 24 + pad + i * (h + pad)
    sheet.paste(frame(v1, n), (pad, y))
    sheet.paste(frame(v2, n), (2 * pad + w, y))
    d.text((pad + 4, y + 4), f"frame {n}", fill=(255, 255, 0))
sheet.save(out)
