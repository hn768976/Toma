#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measures for one or more frames.

Usage:
  python3 scripts/measure-look.py frame1.png [frame2.png ...] [--json out.json] [--flat x,y,w,h]

All measures are computed on a frame resized to 768x432 (the reference resolution), so a
1080p or 4K render is compared on equal terms with the 768x432 reference clips.

Reported per frame:
  lum_p1/p5/p50/p95/p99      luminance percentiles (0-255, Rec.709 luma of sRGB values)
  pct_above90 / pct_below5   % of pixels brighter than 90% / darker than 5%
  sat_mean                   mean HSV saturation (0-1)
  hue_shadows/mid/high       circular-mean hue (deg) of pixels in the bottom 25% / middle / top 25% luma
  glow_r50/r25/r10           radius (px @768w) at which the radial brightness profile around the
                             brightest blurred region falls to 50/25/10% of its above-background peak
  haze_top/mid/bot           contrast (p95-p5) of each horizontal third
  haze_near_far_ratio        contrast of bottom third / contrast of top third
  grain                      std of a high-pass (img - gaussian3) in the flattest 64x64 tile (or --flat)
  detail                     variance of the Laplacian (high-frequency energy)
  vignette                   mean luma of 4 corner patches / mean luma of the centre patch
"""
import argparse
import json
import sys

import numpy as np
from PIL import Image

W, H = 768, 432


def load(path):
    im = Image.open(path).convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return im


def luma(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def circ_mean_deg(h, w=None):
    if h.size == 0:
        return float("nan")
    a = h * 2 * np.pi
    if w is None:
        w = np.ones_like(a)
    s, c = (np.sin(a) * w).sum(), (np.cos(a) * w).sum()
    return float((np.degrees(np.arctan2(s, c)) + 360) % 360)


def gauss(img2d, r):
    """Separable Gaussian blur (sigma = r), edge-padded, pure numpy."""
    k = np.arange(-int(3 * r) - 1, int(3 * r) + 2)
    k = np.exp(-0.5 * (k / r) ** 2)
    k /= k.sum()
    pad = len(k) // 2
    a = np.pad(img2d.astype(np.float64), pad, mode="edge")
    a = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 1, a)
    a = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 0, a)
    return a


def measure(path, flat=None):
    im = load(path)
    rgb = np.asarray(im, dtype=np.float64)
    L = luma(rgb)
    out = {"file": path}
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(L, p))
    out["pct_above90"] = float((L > 0.9 * 255).mean() * 100)
    out["pct_below5"] = float((L < 0.05 * 255).mean() * 100)

    hsv = np.asarray(im.convert("HSV"), dtype=np.float64) / 255.0
    hue, sat = hsv[..., 0], hsv[..., 1]
    out["sat_mean"] = float(sat.mean())
    q25, q75 = np.percentile(L, 25), np.percentile(L, 75)
    for name, m in (("shadows", L <= q25), ("mid", (L > q25) & (L < q75)), ("high", L >= q75)):
        out[f"hue_{name}"] = circ_mean_deg(hue[m], sat[m])

    # glow falloff around the brightest blurred region
    Lb = gauss(L, 6)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.indices(L.shape)
    rr = np.hypot(yy - cy, xx - cx).astype(int)
    prof = np.bincount(rr.ravel(), L.ravel()) / np.maximum(np.bincount(rr.ravel()), 1)
    bg = np.percentile(L, 50)
    peak = prof[0] - bg
    for frac, key in ((0.5, "glow_r50"), (0.25, "glow_r25"), (0.10, "glow_r10")):
        idx = np.where(prof - bg <= frac * peak)[0]
        out[key] = float(idx[0]) if idx.size else float(len(prof))
    out["glow_center"] = [int(cx), int(cy)]

    thirds = np.array_split(L, 3, axis=0)
    con = [float(np.percentile(t, 95) - np.percentile(t, 5)) for t in thirds]
    out["haze_top"], out["haze_mid"], out["haze_bot"] = con
    out["haze_near_far_ratio"] = con[2] / max(con[0], 1e-6)

    hp = L - gauss(L, 3)
    if flat:
        x, y, w, h = flat
        out["grain"] = float(hp[y:y + h, x:x + w].std())
    else:
        best = None
        for ty in range(0, H - 64, 32):
            for tx in range(0, W - 64, 32):
                # flatness = std of the low-passed tile (large-scale variation only)
                lowvar = np.std(L[ty:ty + 64, tx:tx + 64] - hp[ty:ty + 64, tx:tx + 64])
                if best is None or lowvar < best[0]:
                    best = (lowvar, tx, ty)
        _, tx, ty = best
        out["grain"] = float(hp[ty:ty + 64, tx:tx + 64].std())
    lap = (np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1) - 4 * L)[1:-1, 1:-1]
    out["detail"] = float(lap.var())

    p = 48
    corners = [L[:p, :p], L[:p, -p:], L[-p:, :p], L[-p:, -p:]]
    centre = L[H // 2 - p:H // 2 + p, W // 2 - p:W // 2 + p]
    out["vignette"] = float(np.mean([c.mean() for c in corners]) / max(centre.mean(), 1e-6))
    return out


KEYS = ["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "pct_above90", "pct_below5", "sat_mean",
        "hue_shadows", "hue_mid", "hue_high", "glow_r50", "glow_r25", "glow_r10", "haze_top", "haze_mid",
        "haze_bot", "haze_near_far_ratio", "grain", "detail", "vignette"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--json")
    ap.add_argument("--flat", help="x,y,w,h of a flat area (768x432 coords) for the grain measure")
    a = ap.parse_args()
    flat = tuple(int(v) for v in a.flat.split(",")) if a.flat else None
    res = [measure(f, flat) for f in a.frames]
    mean = {k: float(np.mean([r[k] for r in res])) for k in KEYS}
    print("measure".ljust(22) + "".join(f"{i:>10}" for i in range(len(res))) + f"{'mean':>10}")
    for k in KEYS:
        print(k.ljust(22) + "".join(f"{r[k]:10.3f}" for r in res) + f"{mean[k]:10.3f}")
    if a.json:
        with open(a.json, "w") as fh:
            json.dump({"frames": res, "mean": mean}, fh, indent=1)


if __name__ == "__main__":
    sys.exit(main())
