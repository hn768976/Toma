#!/usr/bin/env python3
"""Seeded, tileable tangent-space micro-scratch normal map for the coin (coin_v2.glb).

Output: public/textures/coin_scratch_normal.png (1024x1024 RGB, 8-bit, linear data, not sRGB).

What it contains
  * fine hairline scratches: straight-ish segments with random (uniform) direction, power-law length,
    mostly faint with a few deeper ones, tapered ends, sub-pixel-to-1px wide grooves;
  * very light isotropic grain (periodic-blurred white noise).
Everything is built on a torus (all indexing is modulo the image size, blurs are done with FFT),
so the map tiles seamlessly in both U and V.

Strength: the map is authored "full range" (deep scratch walls tilt ~25-35 deg, grain ~3 deg) so that at
the intended three.js `normalScale = (0.05, 0.05)` the effect is a subtle sparkle in the specular
highlight only. Convention: OpenGL / glTF (+Y = green up), which is what three.js expects.

Determinism: every random number comes from numpy's PCG64 generator seeded with --seed
(default 20261218). Same seed + size => byte-identical PNG.

usage: python3 make_scratch_normal.py [--seed N] [--size 1024] [--out PATH] [--count 1400]
requires: numpy, Pillow
"""
import argparse
import os

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_OUT = os.path.normpath(os.path.join(HERE, '..', 'public', 'textures', 'coin_scratch_normal.png'))


def periodic_blur(img, sigma):
    """Gaussian blur on a torus via FFT (keeps the result tileable)."""
    n = img.shape[0]
    f = np.fft.fftfreq(n)
    g = np.exp(-2.0 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(img) * g))


def splat_scratches(rng, n, count):
    """Accumulate scratch grooves into a height field (negative = cut into the metal)."""
    h = np.zeros((n, n), np.float64)
    # 3x3 tap offsets; each sample is a tiny gaussian (sigma ~0.45px) for a sub-pixel hairline
    ox, oy = np.meshgrid(np.arange(-1, 2), np.arange(-1, 2))
    ox = ox.ravel(); oy = oy.ravel()
    for _ in range(count):
        x0, y0 = rng.uniform(0, n, 2)
        ang = rng.uniform(0, np.pi)                      # random direction (scratch is undirected)
        length = n * 0.015 * (1.0 - rng.random()) ** -0.9  # power law: many short, few long
        length = min(length, n * 0.45)
        depth = 0.25 * rng.exponential(1.0)              # mostly faint, a few deeper
        depth = min(depth, 1.2)
        width = rng.uniform(0.35, 0.7)                   # gaussian sigma in px
        curve = rng.normal(0.0, 0.25) / max(length, 1.0)  # slight arc (rad per px)
        steps = max(int(length * 2.0), 2)                # 0.5 px spacing
        s = np.linspace(-0.5, 0.5, steps) * length
        a = ang + curve * s
        # integrate the (slightly curving) direction to get the polyline
        dx = np.cos(a) * (length / steps); dy = np.sin(a) * (length / steps)
        px = x0 + np.cumsum(dx) - dx.sum() / 2
        py = y0 + np.cumsum(dy) - dy.sum() / 2
        t = np.linspace(-1.0, 1.0, steps)
        taper = np.clip(1.0 - t ** 4, 0.0, 1.0)          # fade in/out at the ends
        amp = depth * taper * (0.75 + 0.25 * rng.random(steps))
        ix = np.floor(px).astype(np.int64); iy = np.floor(py).astype(np.int64)
        fx = px - ix; fy = py - iy
        for k in range(len(ox)):
            ddx = ox[k] + 0.5 - fx; ddy = oy[k] + 0.5 - fy
            w = np.exp(-(ddx * ddx + ddy * ddy) / (2 * width * width))
            np.add.at(h, ((iy + oy[k]) % n, (ix + ox[k]) % n), -amp * w * 0.5)
    return h


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--seed', type=int, default=20261218)
    ap.add_argument('--size', type=int, default=1024)
    ap.add_argument('--count', type=int, default=1400, help='number of scratches at 1024px (scaled with area)')
    ap.add_argument('--out', default=DEFAULT_OUT)
    args = ap.parse_args()

    n = args.size
    rng = np.random.Generator(np.random.PCG64(args.seed))
    count = int(round(args.count * (n / 1024.0) ** 2))

    h = splat_scratches(rng, n, count)
    # very light grain: white noise, periodic blur ~0.8px, small amplitude
    grain = periodic_blur(rng.standard_normal((n, n)), 0.8)
    grain *= 0.035 / (grain.std() + 1e-12)
    h = h + grain

    # periodic central differences -> tangent-space normal (OpenGL: +Y up, image rows go down)
    dhdx = (np.roll(h, -1, axis=1) - np.roll(h, 1, axis=1)) * 0.5
    dhdy = (np.roll(h, 1, axis=0) - np.roll(h, -1, axis=0)) * 0.5
    nx, ny, nz = -dhdx, -dhdy, np.ones_like(h)
    inv = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack([nx * inv, ny * inv, nz * inv], -1)
    img = np.clip(np.round((rgb * 0.5 + 0.5) * 255.0), 0, 255).astype(np.uint8)

    os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
    Image.fromarray(img, 'RGB').save(args.out, optimize=True)
    tilt = np.degrees(np.arccos(rgb[..., 2]))
    print(f'wrote {args.out} {n}x{n} seed={args.seed} scratches={count} '
          f'tilt p50={np.percentile(tilt, 50):.2f} p99={np.percentile(tilt, 99):.2f} max={tilt.max():.2f} deg')


if __name__ == '__main__':
    main()
