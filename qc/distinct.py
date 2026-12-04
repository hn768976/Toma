#!/usr/bin/env python3
"""V1 vs V2 distinctness: side-by-side frames at start / middle / end, plus
per-frame mean absolute difference and colour statistics.

usage: distinct.py V1.mp4 V2.mp4 FRAMES OUT.png
"""
import io, json, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw


def frame(path, n):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=eq(n\\,{n})", "-frames:v", "1",
                          "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
    return Image.open(io.BytesIO(out)).convert("RGB")


def stats(im):
    a = np.asarray(im).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 0.05, (mx - mn) / np.maximum(mx, 1e-6), 0)
    import colorsys
    m = a.reshape(-1, 3)[(sat.reshape(-1) > 0.25)].mean(0)
    h = colorsys.rgb_to_hsv(*m)[0] * 360
    return {"mean_rgb": [round(float(x) * 255, 1) for x in a.reshape(-1, 3).mean(0)], "dominant_hue_deg": round(float(h), 1)}


v1, v2, n, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
idx = [0, n // 2, n - 1]
W, H = 960, 540
sheet = Image.new("RGB", (W * 2, H * 3), "black")
res = []
for r, i in enumerate(idx):
    a, b = frame(v1, i), frame(v2, i)
    d = float(np.abs(np.asarray(a, np.float32) - np.asarray(b, np.float32)).mean())
    sa, sb = a.resize((W, H), Image.LANCZOS), b.resize((W, H), Image.LANCZOS)
    for k, im in enumerate((sa, sb)):
        ImageDraw.Draw(im).text((12, 10), f"{'V1' if k == 0 else 'V2'}  frame {i}", fill=(255, 255, 255))
        sheet.paste(im, (k * W, r * H))
    res.append({"frame": i, "mean_abs_diff_255": round(d, 2), "v1": stats(a), "v2": stats(b)})
sheet.save(out)
print(json.dumps(res))
