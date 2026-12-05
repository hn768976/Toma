#!/usr/bin/env python3
"""measure-lightgrid.py REF_FRAME_DIR OUT.ts — measure the reference bubble's light layout.

For every reference frame: locate the bubble (lit mask L > 12, centroid and 0.5/99.5 percentile
extent, the same method as bubble_series.py), then take the per-channel MEDIAN colour (robust to
the watermark text) of 6 rings x 16 sectors in polar coordinates around it. The result is a very
coarse light map (96 colours per frame), lightly smoothed in time, written as a base64 sRGB
byte array for src/lightgrid.ts."""
import base64, glob, sys
import numpy as np
from PIL import Image

RING_EDGES = [0.0, 0.22, 0.45, 0.66, 0.82, 0.92, 1.0]
SECT = 16
files = sorted(glob.glob(sys.argv[1] + "/*.png"))
H, W = 432, 768
yy, xx = np.mgrid[0:H, 0:W]
grids = []
for f in files:
    a = np.asarray(Image.open(f).convert("RGB")).astype(float)
    L = a @ [.2126, .7152, .0722]; m = L > 12
    ys, xs = np.nonzero(m); cx, cy = xs.mean(), ys.mean()
    R = (np.percentile(xs, 99.5) - np.percentile(xs, 0.5)) / 2
    r = np.hypot(xx - cx, yy - cy) / R
    ang = (np.arctan2(-(yy - cy), xx - cx) / (2 * np.pi)) % 1.0     # 0 = right, counter-clockwise, +y up
    g = np.zeros((len(RING_EDGES) - 1, SECT, 3))
    for i in range(len(RING_EDGES) - 1):
        rm = (r >= RING_EDGES[i]) & (r < RING_EDGES[i + 1])
        if i == 0:
            g[0, :] = np.median(a[rm], 0)
            continue
        for s in range(SECT):
            sm = rm & (ang >= s / SECT) & (ang < (s + 1) / SECT)
            g[i, s] = np.median(a[sm], 0)
    grids.append(g)
G = np.array(grids)                                   # frames x 6 x 16 x 3 (sRGB 0..255)
# light temporal smoothing [1 2 1]/4 (H.264 noise), edges kept
Gs = G.copy(); Gs[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4
b = np.clip(np.round(Gs), 0, 255).astype(np.uint8)
open(sys.argv[2], "w").write(
    "/**\n * Light map of the reference, measured by scripts/measure-lightgrid.py: for each reference frame (25 fps)\n"
    " * the median sRGB colour of 6 rings x 16 sectors around the bubble centre (ring edges\n"
    f" * {RING_EDGES} of the measured radius; sector 0 starts at +x and runs\n"
    " * counter-clockwise). Layout: frame, ring, sector, rgb (uint8). Generated: do not edit by hand.\n */\n"
    f"export const LIGHTGRID_FPS = 25;\nexport const LIGHTGRID_FRAMES = {len(files)};\n"
    f"export const LIGHTGRID_RINGS = {len(RING_EDGES) - 1};\nexport const LIGHTGRID_SECTORS = {SECT};\n"
    f"export const LIGHTGRID_RING_EDGES = {RING_EDGES};\n"
    f"export const LIGHTGRID_B64 =\n  \"{base64.b64encode(b.tobytes()).decode()}\";\n")
print(G.shape, "ring means", G.mean((0, 2)).round(0).tolist())
