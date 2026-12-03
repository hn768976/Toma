#!/usr/bin/env python3
"""measure-look.py — objective "look" numbers for a frame (light, atmosphere, texture).

Usage:
  python3 measure-look.py frame.png [frame2.png ...]          # JSON per frame
  python3 measure-look.py --table ref.png mine.png             # side-by-side table + % diff

All frames are resampled to 768x432 (Lanczos) first, so references and renders
of any size are compared on the same pixel grid. The centre box where stock
agencies put their watermark is excluded from the grain and detail measures
for every image (reference and render alike), so the watermark doesn't count
as "texture".

Luminance is Rec.709 luma of the gamma-encoded sRGB values, 0..1.
"""
import json
import sys

import numpy as np
from PIL import Image

W, H = 768, 432
WM = (slice(165, 265), slice(270, 500))  # watermark box (rows, cols) at 768x432


def load(path):
    im = Image.open(path).convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def gblur(a, sigma):
    """Separable Gaussian blur (reflect padding), numpy only."""
    r = max(1, int(3 * sigma + 0.5))
    x = np.arange(-r, r + 1)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    k /= k.sum()
    p = np.pad(a, r, mode="reflect")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 1, p)
    p = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 0, p)
    return p


def hsv(rgb):
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-6)) % 6, 0)
    gc = np.where(m & (mx == g) & (mx != r), (b - r) / np.maximum(d, 1e-6) + 2, 0)
    bc = np.where(m & (mx == b) & (mx != r) & (mx != g), (r - g) / np.maximum(d, 1e-6) + 4, 0)
    h = (rc + gc + bc) * 60.0
    return h, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    return float(np.rad2deg(np.arctan2(y, x)) % 360)


def measure(path):
    rgb = load(path)
    Y = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {}
    p = np.percentile(Y, [1, 5, 50, 95, 99])
    for k, v in zip(["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99"], p):
        out[k] = round(float(v), 4)
    out["pct_above_90"] = round(float((Y > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((Y < 0.05).mean() * 100), 3)

    h, s, v = hsv(rgb)
    out["mean_saturation"] = round(float(s.mean()), 4)
    bands = {"shadows": (0.02, 0.2), "midtones": (0.2, 0.55), "highlights": (0.55, 1.01)}
    for name, (lo, hi) in bands.items():
        m = (Y >= lo) & (Y < hi)
        frac = m.mean()
        hue = circ_mean_hue(h[m], s[m]) if frac > 0.002 else None
        out[f"hue_{name}"] = None if hue is None else round(hue, 1)
        out[f"frac_{name}"] = round(float(frac * 100), 2)

    # Glow falloff around the brightest element (blurred to find a stable peak).
    Yb = gblur(Y, 3)
    py, px = np.unravel_index(np.argmax(Yb), Yb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot(yy - py, xx - px)
    bg = float(np.percentile(Y, 5))
    peak = float(Yb[py, px])
    prof = []
    for rr in range(0, 400):
        m = (r >= rr) & (r < rr + 1)
        if not m.any():
            break
        prof.append(float(Y[m].mean()))
    prof = np.array(prof)
    out["glow_peak_xy"] = [int(px), int(py)]
    out["glow_peak"] = round(peak, 4)
    for frac in (0.5, 0.25, 0.1):
        thr = bg + (peak - bg) * frac
        idx = np.where(prof < thr)[0]
        dist = int(idx[0]) if len(idx) else len(prof)
        out[f"glow_r{int(frac*100)}_pct_w"] = round(dist / W * 100, 2)

    # Haze / depth: contrast per horizontal third and centre vs periphery.
    for i, name in enumerate(["top", "middle", "bottom"]):
        band = Y[i * H // 3:(i + 1) * H // 3]
        q = np.percentile(band, [5, 95])
        out[f"contrast_{name}"] = round(float(q[1] - q[0]), 4)
    cm = np.zeros_like(Y, bool)
    cm[H // 4:3 * H // 4, W // 4:3 * W // 4] = True
    for name, m in (("centre", cm), ("periphery", ~cm)):
        q = np.percentile(Y[m], [5, 95])
        out[f"contrast_{name}"] = round(float(q[1] - q[0]), 4)

    # Grain: std of high-pass in the flattest, non-black 16x16 blocks.
    hp = Y - gblur(Y, 1.5)
    lo = gblur(Y, 4)
    gx = np.abs(np.diff(lo, axis=1, append=lo[:, -1:])) + np.abs(np.diff(lo, axis=0, append=lo[-1:]))
    valid = np.ones_like(Y, bool)
    valid[WM] = False
    blocks = []
    B = 16
    for by in range(0, H - B + 1, B):
        for bx in range(0, W - B + 1, B):
            sl = (slice(by, by + B), slice(bx, bx + B))
            if not valid[sl].all():
                continue
            mean = Y[sl].mean()
            if mean < 0.03 or mean > 0.97:
                continue
            blocks.append((gx[sl].mean(), hp[sl].std()))
    if blocks:
        blocks.sort()
        k = max(1, len(blocks) // 10)
        out["grain_std"] = round(float(np.median([b[1] for b in blocks[:k]])) * 255, 3)
    else:
        out["grain_std"] = None  # frame is all black/white: no grain measurable

    # Detail: Laplacian variance (watermark masked).
    lap = (-4 * Y + np.roll(Y, 1, 0) + np.roll(Y, -1, 0) + np.roll(Y, 1, 1) + np.roll(Y, -1, 1))
    lap = lap[2:-2, 2:-2]
    vm = valid[2:-2, 2:-2]
    out["detail_lapvar_x1e4"] = round(float(lap[vm].var()) * 1e4, 3)

    # Vignette: mean of 4 corner boxes / centre box.
    ch, cw = H // 8, W // 8
    corners = np.concatenate([Y[:ch, :cw].ravel(), Y[:ch, -cw:].ravel(), Y[-ch:, :cw].ravel(), Y[-ch:, -cw:].ravel()])
    cbox = np.zeros_like(Y, bool)
    cbox[H // 2 - 2 * ch:H // 2 + 2 * ch, W // 2 - 2 * cw:W // 2 + 2 * cw] = True
    centre = Y[cbox & valid]  # centre region with the watermark box masked out
    out["vignette_corner_over_centre"] = round(float(corners.mean() / max(centre.mean(), 1e-3)), 4)
    out["mean_rgb"] = [round(float(rgb[..., c].mean() * 255), 1) for c in range(3)]
    return out


def pct(a, b):
    if a is None or b is None:
        return "n/a"
    if isinstance(a, list):
        return ""
    if abs(a) < 1e-9:
        return "0" if abs(b) < 1e-9 else "inf"
    return f"{(b - a) / abs(a) * 100:+.1f}%"


def hue_diff(a, b):
    if a is None or b is None:
        return "n/a"
    d = (b - a + 180) % 360 - 180
    return f"{d:+.1f}°"


def table(ref, mine):
    a, b = measure(ref), measure(mine)
    rows = ["| measure | reference | render | diff |", "|---|---|---|---|"]
    for k in a:
        d = hue_diff(a[k], b[k]) if k.startswith("hue_") else pct(a[k], b[k])
        rows.append(f"| {k} | {a[k]} | {b[k]} | {d} |")
    return "\n".join(rows)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "--table":
        print(table(args[1], args[2]))
    else:
        print(json.dumps({p: measure(p) for p in args}, indent=1))
