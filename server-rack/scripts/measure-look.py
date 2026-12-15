#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a single frame (numpy + Pillow only).

Usage:
  python3 measure-look.py frame.png [frame2.png ...] [--resize 596x336] [--json out.json]

All measures are computed on Rec.709 luma in 0..1. Distances are given as a fraction of the
frame width so frames of different resolution can be compared; for grain and detail, pass
--resize to bring every frame to the same (reference) resolution first.
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image


def gauss_blur(a, sigma):
    """Separable gaussian blur (reflect padding)."""
    if sigma <= 0:
        return a
    r = int(math.ceil(sigma * 3))
    x = np.arange(-r, r + 1)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    k /= k.sum()
    p = np.pad(a, ((r, r), (0, 0)), mode="reflect")
    a = sum(k[i] * p[i:i + a.shape[0]] for i in range(len(k)))
    p = np.pad(a, ((0, 0), (r, r)), mode="reflect")
    a = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(len(k)))
    return a


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m, (mx - r) / np.maximum(d, 1e-6), 0)
    gc = np.where(m, (mx - g) / np.maximum(d, 1e-6), 0)
    bc = np.where(m, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(r == mx, bc - gc, np.where(g == mx, 2.0 + rc - bc, 4.0 + gc - rc))
    h = (h / 6.0) % 1.0
    h = np.where(m, h, 0)
    return h * 360.0, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-9:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    return float(np.rad2deg(math.atan2(y, x)) % 360)


def measure(path, resize=None):
    im = Image.open(path).convert("RGB")
    if resize:
        im = im.resize(resize, Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float64) / 255.0
    H, W = rgb.shape[:2]
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {"file": path, "size": [W, H]}

    # --- exposure ---
    pct = np.percentile(lum, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], pct):
        out[k] = round(float(v), 4)
    out["mean"] = round(float(lum.mean()), 4)
    out["pct_above_90"] = round(float((lum > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((lum < 0.05).mean() * 100), 2)

    # --- colour ---
    hue, sat, val = rgb_to_hsv(rgb)
    out["mean_sat"] = round(float(sat.mean()), 4)
    q33, q90 = np.percentile(lum, [33, 90])
    bands = {"shadows": lum <= q33, "mids": (lum > q33) & (lum <= q90), "highs": lum > q90}
    for name, m in bands.items():
        hm = circ_mean_hue(hue[m], sat[m] * val[m])
        out[f"hue_{name}"] = None if hm is None else round(hm, 1)
        out[f"sat_{name}"] = round(float(sat[m].mean()) if m.any() else 0, 4)

    # --- glow falloff around the brightest element ---
    sm = gauss_blur(lum, max(1.0, W / 400))
    cy, cx = np.unravel_index(np.argmax(sm), sm.shape)
    yy, xx = np.indices(lum.shape)
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    rmax = int(W * 0.25)
    prof = np.bincount(rr.astype(int).ravel(), lum.ravel(), minlength=rmax + 1)[: rmax + 1]
    cnt = np.bincount(rr.astype(int).ravel(), minlength=rmax + 1)[: rmax + 1]
    prof = prof / np.maximum(cnt, 1)
    bg = float(pct[2])
    peak = float(prof[0])
    out["glow_center"] = [round(cx / W, 3), round(cy / H, 3)]
    out["glow_peak"] = round(peak, 4)
    for frac in (0.5, 0.25, 0.1):
        target = bg + (peak - bg) * frac
        idx = np.where(prof <= target)[0]
        d = int(idx[0]) if len(idx) else rmax
        out[f"glow_r{int(frac*100)}"] = round(d / W, 4)

    # --- haze: contrast per third (vertical and horizontal) ---
    for name, sl in (("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))):
        p = np.percentile(lum[sl, :], [5, 95])
        out[f"contrast_{name}"] = round(float(p[1] - p[0]), 4)
    for name, sl in (("left", slice(0, W // 3)), ("center", slice(W // 3, 2 * W // 3)), ("right", slice(2 * W // 3, W))):
        p = np.percentile(lum[:, sl], [5, 95])
        out[f"contrast_{name}"] = round(float(p[1] - p[0]), 4)

    # --- grain: high-pass std in the flattest non-black blocks ---
    hp = lum - gauss_blur(lum, 1.5)
    struct = gauss_blur(lum, 1.5)
    bs = max(8, W // 60)
    stats = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            blk = struct[y:y + bs, x:x + bs]
            if blk.mean() < 0.04:
                continue
            stats.append((blk.std(), hp[y:y + bs, x:x + bs].std()))
    if stats:
        stats.sort()
        flat = stats[: max(3, len(stats) // 10)]
        out["grain"] = round(float(np.median([s[1] for s in flat])), 5)
    else:
        out["grain"] = 0.0

    # --- detail: Laplacian variance ---
    lap = (-4 * lum[1:-1, 1:-1] + lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:])
    out["detail_lapvar"] = round(float(lap.var() * 1e4), 3)

    # --- vignette: corners / centre ---
    cs = int(min(W, H) * 0.12)
    corners = np.concatenate([lum[:cs, :cs].ravel(), lum[:cs, -cs:].ravel(), lum[-cs:, :cs].ravel(), lum[-cs:, -cs:].ravel()])
    c = lum[H // 2 - cs:H // 2 + cs, W // 2 - cs:W // 2 + cs]
    out["vignette"] = round(float(corners.mean() / max(c.mean(), 1e-6)), 4)

    # dominant colours of the brightest 1% (hex) for reference
    m = lum >= np.percentile(lum, 99)
    out["hex_highlight"] = "#%02x%02x%02x" % tuple(int(v * 255) for v in rgb[m].mean(0))
    m = (lum > q33) & (lum <= q90)
    out["hex_mid"] = "#%02x%02x%02x" % tuple(int(v * 255) for v in rgb[m].mean(0))
    m = lum <= q33
    out["hex_shadow"] = "#%02x%02x%02x" % tuple(int(v * 255) for v in rgb[m].mean(0))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--resize", help="WxH, resize before measuring (use the reference size)")
    ap.add_argument("--json", help="write results to this JSON file")
    a = ap.parse_args()
    rs = tuple(int(v) for v in a.resize.split("x")) if a.resize else None
    res = [measure(f, rs) for f in a.frames]
    for r in res:
        print(json.dumps(r))
    if a.json:
        with open(a.json, "w") as fh:
            json.dump(res, fh, indent=1)


if __name__ == "__main__":
    sys.exit(main())
