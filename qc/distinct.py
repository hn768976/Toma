#!/usr/bin/env python3
"""Step 11: V1 | V2 side by side at three times. usage: distinct.py v1.mp4 v2.mp4 t1,t2,t3 out.png"""
import sys, subprocess, numpy as np
from PIL import Image
v1, v2, ts, out = sys.argv[1:5]
def fr(p, t):
    r = subprocess.run(["ffmpeg", "-v", "error", "-ss", t, "-i", p, "-frames:v", "1", "-vf", "scale=640:360:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
    return Image.fromarray(np.frombuffer(r.stdout, np.uint8).reshape(360, 640, 3))
T = ts.split(","); s = Image.new("RGB", (1290, 365 * len(T) - 5), (255, 255, 255))
for i, t in enumerate(T):
    s.paste(fr(v1, t), (0, 365 * i)); s.paste(fr(v2, t), (650, 365 * i))
s.save(out)
