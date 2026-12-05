#!/usr/bin/env python3
"""line-check.py <video.mp4> [...]

Measures thin bright lines or streaks in every frame at 30 fps, 960x540 grey: the positive
part of (blur sigma 1.5) - (blur sigma 8) picks out features a few pixels wide that are
brighter than their surroundings (a line, seam or streak) while grain is averaged away and
broad soft glow cancels out. Per frame it takes the 99.9th percentile; prints the median and
max over the clip, and the share of frames above 6 levels (a clearly visible line). The box
where the references carry a stock-site watermark (thin bright letters) is left out for every
video, so the reference is measured on its design only.
"""
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter

W, H = 960, 540
# watermark box (x0, y0, x1, y1) as fractions of the frame, from scripts/measure-look.py (898x506)
WM = (270 / 898, 290 / 506, 630 / 898, 370 / 506)
mask = np.ones((H, W), bool)
mask[:20] = mask[-20:] = False
mask[:, :20] = mask[:, -20:] = False
mask[int(WM[1] * H) - 8:int(WM[3] * H) + 8, int(WM[0] * W) - 8:int(WM[2] * W) + 8] = False
for p in sys.argv[1:]:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"fps=30,scale={W}:{H}", "-pix_fmt", "gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    V = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float64)[:150]
    vals = []
    for f in V:
        r = gaussian_filter(f, 1.5) - gaussian_filter(f, 8)
        vals.append(np.percentile(np.maximum(r, 0)[mask], 99.9))
    vals = np.array(vals)
    print(f"{p.split('/')[-1]:28s} line strength median {np.median(vals):.2f}  max {vals.max():.2f}  "
          f"frames > 6: {np.mean(vals > 6) * 100:.0f}%")
