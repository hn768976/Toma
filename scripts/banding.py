#!/usr/bin/env python3
"""banding.py VIDEO FRAME OUT.png  - levels stretched x4 around each region's median, plus a step count.

Shows the full frame with contrast x4 (centred on the median of the frame region) so 8-bit steps in soft
gradients become visible. Also reports, for the smoothest 64x64 tiles, the largest run of identical
values along rows (long flat runs next to 1-level steps = banding)."""
import subprocess, sys
import numpy as np
from PIL import Image
v, f, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", v, "-vf", f"select=eq(n\\,{f})", "-vframes", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3).astype(float)
L = a.mean(2)
lit = L[L > 0]
mid = np.median(lit) if lit.size else 0
dark = np.percentile(lit, 20) if lit.size else 0
# two stretches: around the median (soft mid-tone gradients) and around the dark end
s1 = np.clip((a - mid) * 4 + 128, 0, 255)
s2 = np.clip((a - dark) * 4 + 32, 0, 255) * (a > 0)
im = np.concatenate([s1, s2], 0).astype(np.uint8)
Image.fromarray(im).resize((1280, 1440)).save(out)
# smooth tiles: lowest gradient energy, excluding pure black
runs = []
H, W = L.shape
for y in range(0, H - 64, 64):
    for x in range(0, W - 64, 64):
        t = L[y:y + 64, x:x + 64]
        if t.min() == 0:
            continue
        g = np.abs(np.diff(t, axis=1)).mean()
        runs.append((g, y, x))
runs.sort()
worst = 0
for g, y, x in runs[:20]:
    t = np.round(L[y:y + 64, x:x + 64]).astype(int)
    for row in t:
        d = np.flatnonzero(np.diff(row)) 
        edges = np.concatenate([[-1], d, [63]])
        worst = max(worst, int(np.diff(edges).max()))
print(f"{v.split('/')[-1]} frame {f}: smooth-tile longest flat run {worst}px (of 64); median {mid:.0f}")
