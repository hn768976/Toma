#!/usr/bin/env python3
"""Step 11: V1 | V2 side by side at three moments. usage: sidebyside.py v1.mp4 v2.mp4 frames(a,b,c) out.png"""
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw
v1, v2, frames, out = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(',')], sys.argv[4]
W, H = 800, 450
def grab(v, n):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'select=eq(n\\,{n}),scale={W}:{H}:flags=lanczos',
                          '-vsync', '0', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return Image.fromarray(np.frombuffer(raw, np.uint8).reshape(H, W, 3))
o = Image.new('RGB', (2 * W + 10, len(frames) * (H + 10) + 20), 'white')
d = ImageDraw.Draw(o); d.text((5, 3), 'V1', fill='black'); d.text((W + 15, 3), 'V2', fill='black')
for i, n in enumerate(frames):
    o.paste(grab(v1, n), (0, 20 + i * (H + 10))); o.paste(grab(v2, n), (W + 10, 20 + i * (H + 10)))
o.save(out)
