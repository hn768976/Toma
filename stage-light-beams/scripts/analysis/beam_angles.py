#!/usr/bin/env python3
"""Analysis tool (not needed to render): measures, per fixture column and
frame, how much light of that column's colour lies along each screen angle
fanning out from the fixture. Writes angle-vs-time heat maps (PNG) and a .npy
array used to keyframe the beam motion.

usage: python3 beam_angles.py <frames_dir> <out_prefix>
"""
import sys, glob
import numpy as np
from PIL import Image

fd, outp = sys.argv[1], sys.argv[2]
files = sorted(glob.glob(fd + "/*.png"))
COLS = [140, 232, 323, 415, 518, 627]
OY = 92
HUES = [280, 22, 210, 210, 22, 280]  # purple, orange, blue, blue, orange, purple
ANG = np.linspace(-85, 85, 69)        # 0 = straight down, + = toward screen right
RAD = np.linspace(25, 260, 48)
step = 2
res = np.zeros((len(files[::step]), 6, len(ANG)))
for fi, f in enumerate(files[::step]):
    a = np.asarray(Image.open(f).convert("RGB")).astype(float) / 255
    mx, mn = a.max(-1), a.min(-1)
    d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    for c, (cx, hue) in enumerate(zip(COLS, HUES)):
        w = np.clip(1 - np.abs(((h - hue + 180) % 360) - 180) / 35, 0, 1) * mx
        th = np.deg2rad(ANG)[:, None]
        xs = (cx + np.sin(th) * RAD[None]).round().astype(int)
        ys = (OY + np.cos(th) * RAD[None]).round().astype(int)
        ok = (xs >= 0) & (xs < 768) & (ys >= 0) & (ys < 432)
        vals = np.where(ok, w[ys.clip(0, 431), xs.clip(0, 767)], 0)
        res[fi, c] = vals.mean(1)
np.save(outp + ".npy", res)
for c in range(6):
    m = res[:, c] / (res[:, c].max() + 1e-6)
    im = Image.fromarray((m.T * 255).astype(np.uint8)).resize((len(files[::step]) * 2, len(ANG) * 3), Image.NEAREST)
    im.save(f"{outp}_col{c}.png")
print(res.shape)
