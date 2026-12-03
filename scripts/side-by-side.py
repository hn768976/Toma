#!/usr/bin/env python3
"""side-by-side.py V1.mp4 V2.mp4 OUT.png t1 t2 t3 : V1 (left) | V2 (right), one row per time."""
import io, subprocess, sys
from PIL import Image
v1, v2, out, *ts = sys.argv[1:]
def frame(p, t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', t, '-i', p, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw)).convert('RGB').resize((960, 540), Image.LANCZOS)
sheet = Image.new('RGB', (1920, 540 * len(ts)))
for i, t in enumerate(ts):
    sheet.paste(frame(v1, t), (0, i * 540)); sheet.paste(frame(v2, t), (960, i * 540))
sheet.save(out)
