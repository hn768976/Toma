#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a frame (light, atmosphere, texture).

Usage:
  python3 scripts/measure-look.py frame.png [frame2.png ...] [--json] [--size 596x336]

Every frame is first resampled (Lanczos) to a common analysis size (default
596x336, the reference resolution) so references and renders are comparable.
Distances are reported as a fraction of the frame width.
"""
import json
import sys

import numpy as np
from PIL import Image


def gauss_kernel(sigma):
    r = max(1, int(3 * sigma))
    x = np.arange(-r, r + 1)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    return k / k.sum()


def blur(img, sigma):
    k = gauss_kernel(sigma)
    pad = len(k) // 2
    out = np.pad(img, ((pad, pad), (0, 0)), mode="reflect")
    out = np.apply_along_axis(lambda c: np.convolve(c, k, mode="valid"), 0, out)
    out = np.pad(out, ((0, 0), (pad, pad)), mode="reflect")
    out = np.apply_along_axis(lambda r: np.convolve(r, k, mode="valid"), 1, out)
    return out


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
    return h * 360.0, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    if abs(x) + abs(y) < 1e-6:
        return None
    return float(np.rad2deg(np.arctan2(y, x)) % 360)


def measure(path, size=(596, 336), mask_box=None):
    im = Image.open(path).convert("RGB")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    rgb = np.asarray(im).astype(np.float64) / 255.0
    H, W = rgb.shape[:2]
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    # Optional exclusion box (x0,y0,x1,y1 in analysis px), e.g. a stock watermark:
    # excluded from the grain and detail statistics only.
    keep = np.ones((H, W), bool)
    if mask_box:
        x0, y0, x1, y1 = mask_box
        keep[y0:y1, x0:x1] = False
    out = {}
    p = np.percentile(lum, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], p):
        out["lum_" + k] = round(float(v) * 100, 2)
    out["pct_above_90"] = round(float((lum > 0.9).mean() * 100), 2)
    out["pct_below_5"] = round(float((lum < 0.05).mean() * 100), 2)

    hue, sat, val = rgb_to_hsv(rgb)
    out["mean_saturation"] = round(float(sat.mean() * 100), 2)
    t1, t2 = np.percentile(lum, [33, 66])
    for name, m in [("shadows", lum <= t1), ("midtones", (lum > t1) & (lum <= t2)), ("highlights", lum > t2)]:
        hv = circ_mean_hue(hue[m], (sat * val)[m])
        out["hue_" + name] = None if hv is None else round(hv, 1)

    # glow falloff: mean brightness against distance from the brightest element
    # (pixels within 15% of the frame's peak), measured outward from its edge.
    sm = blur(lum, 1.0)
    smk = np.where(keep, sm, -1.0)
    py, px = np.unravel_index(np.argmax(smk), sm.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    bright = (smk >= 0.85 * smk.max()) & keep
    dist = np.full((H, W), 10 ** 6)
    dist[bright] = 0
    cur = bright.copy()
    maxd = int(0.6 * W)
    for d in range(1, maxd):
        grown = cur.copy()
        grown[1:, :] |= cur[:-1, :]
        grown[:-1, :] |= cur[1:, :]
        grown[:, 1:] |= cur[:, :-1]
        grown[:, :-1] |= cur[:, 1:]
        if d % 2 == 0:  # octagonal growth approximates Euclidean distance
            g2 = grown.copy()
            g2[1:, 1:] |= cur[:-1, :-1]
            g2[1:, :-1] |= cur[:-1, 1:]
            g2[:-1, 1:] |= cur[1:, :-1]
            g2[:-1, :-1] |= cur[1:, 1:]
            grown = g2
        new_px = grown & ~cur
        dist[new_px] = d
        cur = grown
        if cur.all():
            break
    valid = keep & (dist < 10 ** 6)
    prof = np.bincount(dist[valid].ravel(), lum[valid].ravel(), minlength=maxd) / np.maximum(
        np.bincount(dist[valid].ravel(), minlength=maxd), 1)
    base = float(np.percentile(lum, 5))
    peak = float(prof[0])
    for frac in (0.5, 0.25, 0.1):
        thr = base + (peak - base) * frac
        idx = np.nonzero(prof[1:] < thr)[0]
        d = int(idx[0]) + 1 if len(idx) else len(prof)
        out[f"glow_r{int(frac*100)}"] = round(d / W, 4)
    out["glow_peak_xy"] = [round(px / W, 3), round(py / H, 3)]

    # haze: local contrast by thirds and near (centre) vs far (edge ring)
    for name, sl in [("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))]:
        q = np.percentile(lum[sl], [5, 95])
        out["contrast_" + name] = round(float(q[1] - q[0]) * 100, 2)
    cy, cx = H / 2, W / 2
    nd = np.sqrt(((yy - cy) / (H / 2)) ** 2 + ((xx - cx) / (W / 2)) ** 2)
    for name, m in [("near", nd < 0.5), ("far", nd > 0.9)]:
        q = np.percentile(lum[m], [5, 95])
        out["contrast_" + name] = round(float(q[1] - q[0]) * 100, 2)

    # grain: std of high-pass in the flattest non-black 24px blocks
    hp = lum - blur(lum, 2.0)
    lp = blur(lum, 4.0)
    gy, gx = np.gradient(lp)
    gm = np.hypot(gx, gy)
    B = 24
    cands = []
    for y0 in range(0, H - B, B):
        for x0 in range(0, W - B, B):
            blk = lum[y0:y0 + B, x0:x0 + B]
            if blk.mean() < 0.02 or not keep[y0:y0 + B, x0:x0 + B].all():
                continue
            cands.append((gm[y0:y0 + B, x0:x0 + B].mean(), hp[y0:y0 + B, x0:x0 + B].std()))
    cands.sort()
    out["grain"] = round(float(np.median([c[1] for c in cands[:6]])) * 1000, 3) if cands else 0.0

    # detail: Laplacian variance
    lap = (-4 * lum[1:-1, 1:-1] + lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:])
    out["detail_lapvar"] = round(float(lap[keep[1:-1, 1:-1]].var()) * 1e4, 3)

    # vignette: mean corner / centre brightness
    c = max(4, int(min(H, W) * 0.12))
    corners = np.mean([lum[:c, :c].mean(), lum[:c, -c:].mean(), lum[-c:, :c].mean(), lum[-c:, -c:].mean()])
    centre = lum[H // 2 - c:H // 2 + c, W // 2 - c:W // 2 + c].mean()
    out["vignette_ratio"] = round(float(corners / max(centre, 1e-6)), 4)
    return out


def main():
    args = sys.argv[1:]
    as_json = "--json" in args
    size = (596, 336)
    if "--size" in args:
        i = args.index("--size")
        w, h = args[i + 1].split("x")
        size = (int(w), int(h))
        del args[i:i + 2]
    files = [a for a in args if not a.startswith("--")]
    box = None
    if "--mask-box" in args:
        i = args.index("--mask-box")
        box = tuple(int(v) for v in args[i + 1].split(","))
        del args[i:i + 2]
        files = [a for a in args if not a.startswith("--")]
    res = {f: measure(f, size, box) for f in files}
    if as_json:
        print(json.dumps(res, indent=1))
    else:
        for f, r in res.items():
            print(f)
            for k, v in r.items():
                print(f"  {k:18s} {v}")


if __name__ == "__main__":
    main()
