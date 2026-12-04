#!/usr/bin/env python3
"""Glyph-lattice probe: strongest 2D FFT peaks of a high-passed crop (period in px of a 600-wide frame, angle)."""
import sys, numpy as np
from PIL import Image
im = Image.open(sys.argv[1]).convert('L').resize((600, 316), Image.LANCZOS)
cx, cy = float(sys.argv[2]), float(sys.argv[3])
a = np.asarray(im, float)
x0, y0 = int(cx * 600) - 64, int(cy * 316) - 64
c = a[y0:y0 + 128, x0:x0 + 128]
c = c - c.mean()
w = np.hanning(128)[:, None] * np.hanning(128)[None]
F = np.abs(np.fft.fftshift(np.fft.fft2(c * w)))
yy, xx = np.mgrid[-64:64, -64:64]
r = np.hypot(xx, yy)
F[r < 3] = 0; F[yy < 0] = 0; F[(yy == 0) & (xx < 0)] = 0
peaks = []
for _ in range(4):
    i = np.unravel_index(F.argmax(), F.shape)
    fy, fx = yy[i], xx[i]
    per = 128 / np.hypot(fx, fy)
    ang = np.degrees(np.arctan2(fy, fx))  # direction of the wave vector (perpendicular to the lines)
    peaks.append((round(per, 1), round(ang, 1)))
    F[max(0, i[0] - 3):i[0] + 4, max(0, i[1] - 3):i[1] + 4] = 0
print(sys.argv[1].split('/')[-1], (cx, cy), peaks)
