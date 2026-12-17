#!/usr/bin/env python3
"""Measure the "look" of one or more frames: exposure, colour grade, glow, haze,
grain, detail and vignette. Prints JSON (one object per input image).

Usage:
    python3 scripts/measure-look.py frame1.png [frame2.png ...]
    python3 scripts/measure-look.py --video clip.mp4 --times 0,2.5,5 [--scale 898x506]

All measures are computed on a common working size (default 898x506, the size of the
reference clips) so references and renders of any resolution compare like with like.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

WORK_W, WORK_H = 898, 506


def load(path, size):
    im = Image.open(path).convert("RGB")
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255.0


def luminance(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def hsv(rgb):
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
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
    return float((np.rad2deg(np.arctan2(y, x)) + 360.0) % 360.0)


def box_blur(img, r):
    if r <= 0:
        return img
    k = 2 * r + 1
    p = np.pad(img, r, mode="edge")
    c = p.cumsum(0)
    c = np.vstack([np.zeros((1, c.shape[1])), c])
    v = (c[k:] - c[:-k]) / k
    c = v.cumsum(1)
    c = np.hstack([np.zeros((c.shape[0], 1)), c])
    return (c[:, k:] - c[:, :-k]) / k


def glow_falloff(L):
    """Radial brightness profile from the brightest (smoothed) point.
    Returns distances (as % of frame width) where the profile falls to 50/25/10 % of
    the way from the local background to the peak."""
    sm = box_blur(L, 3)
    y0, x0 = np.unravel_index(np.argmax(sm), sm.shape)
    peak = float(sm[y0, x0])
    H, W = L.shape
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((yy - y0) ** 2 + (xx - x0) ** 2)
    maxr = int(0.25 * W)
    prof = []
    for r in range(0, maxr):
        ring = (d >= r) & (d < r + 1)
        if ring.any():
            # median of a ring: robust against other objects crossing it
            prof.append(float(np.median(L[ring])))
        else:
            prof.append(prof[-1] if prof else peak)
    prof = np.array(prof)
    bg = float(np.percentile(prof[-20:], 50))
    span = max(peak - bg, 1e-6)
    out = {}
    for frac in (0.5, 0.25, 0.1):
        thr = bg + frac * span
        idx = np.argmax(prof < thr) if (prof < thr).any() else maxr
        out[f"r{int(frac * 100)}_pct_w"] = round(100.0 * idx / W, 3)
    out["peak_xy_pct"] = [round(100.0 * x0 / W, 1), round(100.0 * y0 / H, 1)]
    out["peak_lum"] = round(peak, 4)
    return out


def contrast(L):
    return float(np.percentile(L, 95) - np.percentile(L, 5))


def grain(L):
    """Std-dev of a high-pass image within the flattest 10% of 16x16 tiles."""
    hp = L - box_blur(L, 2)
    H, W = L.shape
    t = 16
    stats = []
    for y in range(0, H - t, t):
        for x in range(0, W - t, t):
            tile = L[y:y + t, x:x + t]
            stats.append((float(box_blur(tile, 3).std()), float(hp[y:y + t, x:x + t].std()), float(tile.mean())))
    stats.sort(key=lambda s: s[0])
    flat = stats[: max(1, len(stats) // 10)]
    return float(np.median([s[1] for s in flat]))


def laplacian_var(L):
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    return float(lap.var())


def measure(rgb):
    L = luminance(rgb)
    h, s, v = hsv(rgb)
    H, W = L.shape
    p = {k: float(np.percentile(L, k)) for k in (1, 5, 50, 95, 99)}
    q33, q66 = np.percentile(L, [33, 66])
    shadows = L <= q33
    mids = (L > q33) & (L <= q66)
    highs = L > q66
    thirds = [L[: H // 3], L[H // 3: 2 * H // 3], L[2 * H // 3:]]
    cy, cx = H // 2, W // 2
    cw, chh = W // 10, H // 10
    centre = L[cy - chh:cy + chh, cx - cw:cx + cw].mean()
    corners = np.mean([L[:chh, :cw].mean(), L[:chh, -cw:].mean(), L[-chh:, :cw].mean(), L[-chh:, -cw:].mean()])
    # near vs far: bottom-centre is usually nearest the camera, top band the farthest
    near = L[2 * H // 3:, W // 4: 3 * W // 4]
    far = L[: H // 4]
    return {
        "lum_p1": round(p[1], 4), "lum_p5": round(p[5], 4), "lum_p50": round(p[50], 4),
        "lum_p95": round(p[95], 4), "lum_p99": round(p[99], 4),
        "pct_above_90": round(100.0 * float((L > 0.9).mean()), 3),
        "pct_below_5": round(100.0 * float((L < 0.05).mean()), 3),
        "mean_sat": round(float(s.mean()), 4),
        "hue_shadows": circ_mean_hue(h, s * shadows),
        "hue_mids": circ_mean_hue(h, s * mids),
        "hue_highs": circ_mean_hue(h, s * highs),
        "mean_rgb": [round(float(rgb[..., i].mean()), 4) for i in range(3)],
        "glow": glow_falloff(L),
        "haze_contrast_top": round(contrast(thirds[0]), 4),
        "haze_contrast_mid": round(contrast(thirds[1]), 4),
        "haze_contrast_bottom": round(contrast(thirds[2]), 4),
        "haze_contrast_near": round(contrast(near), 4),
        "haze_contrast_far": round(contrast(far), 4),
        "grain_std": round(grain(L), 5),
        "detail_laplacian_var": round(laplacian_var(L), 6),
        "vignette_corner_centre": round(float(corners / max(centre, 1e-6)), 4),
    }


def frames_from_video(path, times, tmp):
    out = []
    for t in times:
        f = os.path.join(tmp, f"t{t:.3f}.png")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t}", "-i", path, "-frames:v", "1", f], check=True)
        out.append((f"{path}@{t}s", f))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="*")
    ap.add_argument("--video")
    ap.add_argument("--times", default="")
    ap.add_argument("--scale", default=f"{WORK_W}x{WORK_H}")
    a = ap.parse_args()
    size = tuple(int(x) for x in a.scale.split("x"))
    items = [(p, p) for p in a.images]
    with tempfile.TemporaryDirectory() as tmp:
        if a.video:
            items += frames_from_video(a.video, [float(t) for t in a.times.split(",") if t], tmp)
        res = []
        for label, path in items:
            r = measure(load(path, size))
            r["source"] = label
            res.append(r)
    json.dump(res, sys.stdout, indent=1)
    print()


if __name__ == "__main__":
    main()
