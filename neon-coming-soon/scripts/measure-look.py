#!/usr/bin/env python3
"""measure-look.py — objective "look" measurements for a video frame.

Only numpy + Pillow. Reports exposure, colour grade, glow falloff, haze,
grain, detail and vignette so a reproduction can be matched to a reference
numerically instead of by eye.

Usage:
  python3 scripts/measure-look.py frame.png [frame2.png ...]
      [--resize 596x336]        resample every frame to this size first, so
                                grain/detail numbers are comparable between a
                                low-res reference and a 4K/1080p render
      [--exclude x0,y0,x1,y1]   normalised box (0..1) ignored by all stats
                                (e.g. a stock-agency watermark); repeatable
      [--json out.json]         also write the numbers as JSON

All luminance values are Rec.709 luma in 0..1 (sRGB-encoded, as stored).
Distances (glow falloff) are fractions of the frame width.
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image


def box_blur(a, r):
    """Box blur of radius r (separable, edge-clamped) using cumulative sums."""
    if r < 1:
        return a.copy()
    out = a
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r + 1, r)
        p = np.pad(out, pad, mode="edge")
        c = np.cumsum(p, axis=axis, dtype=np.float64)
        n = out.shape[axis]
        hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
        lo = np.take(c, np.arange(0, n), axis=axis)
        out = (hi - lo) / (2 * r + 1)
    return out


def gauss(a, sigma):
    """Approximate Gaussian = 3 box blurs."""
    r = max(1, int(round(sigma * 0.85)))
    out = a
    for _ in range(3):
        out = box_blur(out, r)
    return out


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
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
    if w.sum() < 1e-3:
        return float("nan")
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    return float(np.rad2deg(math.atan2(y, x)) % 360)


def measure(path, resize=None, excludes=()):
    im = Image.open(path).convert("RGB")
    if resize:
        im = im.resize(resize, Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float64) / 255.0
    H, W, _ = rgb.shape
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]

    valid = np.ones((H, W), bool)
    for (x0, y0, x1, y1) in excludes:
        valid[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    Lv = L[valid]

    out = {"file": path, "size": [W, H]}
    pct = np.percentile(Lv, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], pct):
        out[k] = float(v)
    out["mean"] = float(Lv.mean())
    out["pct_above_90"] = float((Lv > 0.9).mean() * 100)
    out["pct_below_5"] = float((Lv < 0.05).mean() * 100)

    # colour grade
    hue, sat, val = rgb_to_hsv(rgb)
    out["mean_sat"] = float(sat[valid].mean())
    t1, t2 = np.percentile(Lv, [33.3, 66.6])
    w = sat * val  # chroma-ish weight: ignores near-black / grey pixels
    for name, m in (("shadows", L <= t1), ("mids", (L > t1) & (L <= t2)), ("highs", L > t2)):
        mm = m & valid
        out[f"hue_{name}"] = circ_mean_hue(hue[mm], w[mm])

    # glow falloff from the brightest element
    Lb = gauss(np.where(valid, L, 0), max(2, W / 300))
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - cy, xx - cx)
    maxr = int(min(W, H) * 0.5)
    bins = np.arange(0, maxr, max(1, W // 400))
    prof = []
    for i in range(len(bins) - 1):
        m = (rr >= bins[i]) & (rr < bins[i + 1]) & valid
        prof.append(L[m].mean() if m.any() else np.nan)
    prof = np.array(prof)
    peak = np.nanmax(prof[:3])
    bg = float(pct[1])
    norm = (prof - bg) / max(peak - bg, 1e-6)
    out["glow_center"] = [int(cx), int(cy)]
    for f in (0.5, 0.25, 0.1):
        idx = np.where(norm < f)[0]
        r = bins[idx[0]] if len(idx) else maxr
        out[f"glow_r{int(f * 100)}"] = float(r / W)

    # haze: contrast per third, and centre (near) vs border (far)
    for name, (a, b) in (("top", (0, H // 3)), ("mid", (H // 3, 2 * H // 3)), ("bot", (2 * H // 3, H))):
        seg = L[a:b][valid[a:b]]
        p95, p5 = np.percentile(seg, [95, 5])
        out[f"contrast_{name}"] = float(p95 - p5)
    cm = np.zeros((H, W), bool)
    cm[H // 4:3 * H // 4, W // 4:3 * W // 4] = True
    for name, m in (("center", cm & valid), ("border", (~cm) & valid)):
        p95, p5 = np.percentile(L[m], [95, 5])
        out[f"contrast_{name}"] = float(p95 - p5)

    # grain: std of high-pass in the flattest 20% of blocks
    hp = L - gauss(L, 1.5)
    lowp = gauss(L, 3)
    bs = max(8, W // 64)
    stats = []
    for y in range(0, H - bs + 1, bs):
        for x in range(0, W - bs + 1, bs):
            if not valid[y:y + bs, x:x + bs].all():
                continue
            blk = lowp[y:y + bs, x:x + bs]
            gy, gx = np.gradient(blk)
            stats.append((np.hypot(gx, gy).mean(), hp[y:y + bs, x:x + bs].std(), blk.mean()))
    stats.sort(key=lambda s: s[0])
    flat = stats[: max(1, len(stats) // 5)]
    out["grain"] = float(np.mean([s[1] for s in flat]))
    out["grain_flat_mean_L"] = float(np.mean([s[2] for s in flat]))

    # detail: Laplacian variance (x1000 for readability)
    lap = (np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1) - 4 * L)[1:-1, 1:-1]
    out["detail_lapvar_e3"] = float(lap[valid[1:-1, 1:-1]].var() * 1000)

    # vignette: mean of 4 corner patches / centre patch
    ch, cw = H // 8, W // 8
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[H // 2 - ch // 2:H // 2 + ch // 2, W // 2 - cw // 2:W // 2 + cw // 2]
    out["vignette_corner_over_center"] = float(corners.mean() / max(centre.mean(), 1e-6))
    out["mean_rgb"] = [float(v) for v in rgb[valid].mean(0)]
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--resize")
    ap.add_argument("--exclude", action="append", default=[])
    ap.add_argument("--json")
    a = ap.parse_args()
    resize = tuple(int(v) for v in a.resize.split("x")) if a.resize else None
    ex = [tuple(float(v) for v in e.split(",")) for e in a.exclude]
    res = [measure(f, resize, ex) for f in a.frames]
    keys = [k for k in res[0] if k not in ("file", "size", "glow_center", "mean_rgb")]
    print("measure".ljust(28) + "".join(r["file"].split("/")[-1][:14].rjust(15) for r in res))
    for k in keys:
        print(k.ljust(28) + "".join(f"{r[k]:15.4f}" for r in res))
    if a.json:
        with open(a.json, "w") as fh:
            json.dump(res, fh, indent=1)


if __name__ == "__main__":
    sys.exit(main())
