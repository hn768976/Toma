#!/usr/bin/env python3
"""V1 / V2 distinctness check.

usage: distinct.py V1.mp4 V2.mp4 OUT.png t1 t2 t3 ...

Writes a grid (one row per time: V1 | V2) and prints JSON with, per time:
  * mad: mean absolute RGB difference (0..1)
  * hue_v1 / hue_v2: circular mean hue (deg) of saturated pixels
  * changed_px: share of pixels whose RGB differs by more than 8/255
"""
import json, subprocess, sys
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw


def grab(path, t, w=640):
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", path, "-frames:v", "1", "-vf", f"scale={w}:-2",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    return Image.open(BytesIO(p.stdout)).convert("RGB")


def hue(a):
    mx, mn = a.max(-1), a.min(-1)
    s = (mx - mn) / np.maximum(mx, 1e-6)
    m = (s > 0.25) & (mx > 0.15)
    if m.sum() == 0:
        return None
    import colorsys
    px = a[m][:: max(1, m.sum() // 20000)]
    h = np.array([colorsys.rgb_to_hsv(*p)[0] for p in px]) * 2 * np.pi
    return round(float(np.degrees(np.arctan2(np.sin(h).mean(), np.cos(h).mean())) % 360), 1)


def main():
    v1, v2, out = sys.argv[1:4]
    times = [float(x) for x in sys.argv[4:]]
    rows, res = [], []
    for t in times:
        a, b = grab(v1, t), grab(v2, t)
        A, B = np.asarray(a, np.float32) / 255, np.asarray(b, np.float32) / 255
        d = np.abs(A - B)
        res.append({"t": t, "mad": round(float(d.mean()), 4), "changed_px": round(float((d.max(-1) > 8 / 255).mean()), 3),
                    "hue_v1": hue(A), "hue_v2": hue(B)})
        row = Image.new("RGB", (a.width * 2 + 8, a.height), (0, 0, 0))
        row.paste(a, (0, 0))
        row.paste(b, (a.width + 8, 0))
        ImageDraw.Draw(row).text((8, 6), f"V1  {t:.1f}s", fill=(255, 255, 255))
        ImageDraw.Draw(row).text((a.width + 16, 6), f"V2  {t:.1f}s", fill=(255, 255, 255))
        rows.append(row)
    g = Image.new("RGB", (rows[0].width, sum(r.height + 8 for r in rows) - 8), (0, 0, 0))
    y = 0
    for r in rows:
        g.paste(r, (0, y))
        y += r.height + 8
    g.save(out)
    print(json.dumps(res))


if __name__ == "__main__":
    main()
