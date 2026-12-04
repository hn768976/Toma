#!/usr/bin/env python3
"""Measure reference A's low-frequency light field as a small periodic grid.

Each frame -> 'k' (position along the blue ramp, from the green channel),
watermark area masked out, normalised Gaussian blur, sampled on a GWxGH grid,
then a temporal Fourier series (period = whole clip) is fitted per cell.
Output: JSON {gw, gh, harmonics, coef[cell][2K+1]} for src/lightfield.ts
"""
import sys, json, glob, importlib.util, numpy as np
from PIL import Image
spec = importlib.util.spec_from_file_location('m', sys.argv[0].replace('extract-lightfield.py', 'measure-look.py'))
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
frames = sorted(glob.glob(sys.argv[1] + '/*.png'))
GW, GH, K = int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
N = len(frames) - 1  # last frame ~ duplicates first (loop) -> period N
fields = []
for f in frames[:N]:
    a = np.asarray(Image.open(f), dtype=np.float64)
    H, W = a.shape[:2]
    k = np.clip((a[..., 1] - 19.0) / (96.0 - 19.0), 0, 1.2)
    # watermark band: fill each column by linear interpolation between the rows just above/below it
    y0, y1, x0, x1 = int(H * .58), int(H * .74), int(W * .30), int(W * .69)
    top = k[y0 - 6:y0 - 2, x0:x1].mean(0); bot = k[y1 + 2:y1 + 6, x0:x1].mean(0)
    t = np.linspace(0, 1, y1 - y0)[:, None]
    k = k.copy(); k[y0:y1, x0:x1] = top[None] * (1 - t) + bot[None] * t
    s = W / GW * float(sys.argv[6] if len(sys.argv) > 6 else 0.6)
    kb = m.blur(k, s)
    ys = ((np.arange(GH) + 0.5) / GH * H).astype(int); xs = ((np.arange(GW) + 0.5) / GW * W).astype(int)
    fields.append(kb[np.ix_(ys, xs)])
F = np.array(fields).reshape(N, -1)  # N x cells
t = np.arange(N) / N
cols = [np.ones(N)]
for h in range(1, K + 1):
    cols += [np.cos(2*np.pi*h*t), np.sin(2*np.pi*h*t)]
B = np.stack(cols, 1)
coef, *_ = np.linalg.lstsq(B, F, rcond=None)
rec = B @ coef
print('rms err', np.sqrt(((rec - F)**2).mean()), 'field std', F.std())
json.dump({'gw': GW, 'gh': GH, 'harmonics': K, 'coef': np.round(coef.T, 4).tolist()}, open(sys.argv[2], 'w'))
