#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measures for a frame.

Only numpy + Pillow.  Every image is resized to a common analysis width
(default 898 px, the reference preview width) so 4K / 1080p renders and the
reference preview are measured on the same pixel scale.

Usage
  python3 measure-look.py frame.png [frame2.png ...]          -> JSON per frame
  python3 measure-look.py --compare ref1.png,ref2.png out1.png,out2.png
                                                             -> table ref vs out
Options
  --width N          analysis width (default 898)
  --near x0,y0,x1,y1 normalised box for the "near" region (default bottom-left)
  --far  x0,y0,x1,y1 normalised box for the "far" region  (default top-right)
  --json             in compare mode, also print the raw JSON
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image


# ---------------------------------------------------------------- helpers
def load(path, width):
    im = Image.open(path).convert("RGB")
    if im.width != width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def srgb_to_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def luma(rgb):
    # Rec.709 luma on gamma-encoded values (what a viewer perceives as "brightness")
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def gauss_kernel(sigma):
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    return k / k.sum()


def blur(img, sigma):
    k = gauss_kernel(sigma)
    r = len(k) // 2
    p = np.pad(img, ((r, r), (0, 0)), mode="reflect")
    out = np.zeros_like(img)
    for i, w in enumerate(k):
        out += w * p[i:i + img.shape[0], :]
    p = np.pad(out, ((0, 0), (r, r)), mode="reflect")
    out2 = np.zeros_like(img)
    for i, w in enumerate(k):
        out2 += w * p[:, i:i + img.shape[1]]
    return out2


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
    if abs(x) + abs(y) < 1e-9:
        return None
    return float(np.rad2deg(math.atan2(y, x)) % 360)


def box(arr, b):
    H, W = arr.shape[:2]
    x0, y0, x1, y1 = b
    return arr[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)]


def contrast(l):
    return float(np.percentile(l, 95) - np.percentile(l, 5))


# ---------------------------------------------------------------- measures
def measure(path, width=898, near=(0, .5, .5, 1), far=(.5, 0, 1, .5)):
    rgb = load(path, width)
    L = luma(rgb)
    H, W = L.shape
    out = {"file": path}

    # 1. luminance percentiles
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(L, p))
    # 2. clipping-ish fractions
    out["pct_above_90"] = float((L > 0.9).mean() * 100)
    out["pct_below_05"] = float((L < 0.05).mean() * 100)

    # 3. saturation + split-tone hues (weighted by saturation)
    hue, sat, _ = rgb_to_hsv(rgb)
    out["mean_sat"] = float(sat.mean())
    q1, q2 = np.percentile(L, [33.3, 66.6])
    for name, m in (("shadows", L <= q1), ("mids", (L > q1) & (L <= q2)), ("highs", L > q2)):
        out[f"hue_{name}"] = circ_mean_hue(hue[m], sat[m] * (0.02 + L[m]))

    # 4. glow falloff from the brightest element
    Lb = blur(L, 3)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    maxr = int(min(H, W) * 0.5)
    prof = np.array([L[(rr >= r) & (rr < r + 1)].mean() if ((rr >= r) & (rr < r + 1)).any() else np.nan
                     for r in range(maxr)])
    base = float(np.percentile(L, 5))
    peak = float(prof[0])
    falloff = {}
    for f in (0.5, 0.25, 0.10):
        thr = base + (peak - base) * f
        idx = np.where(prof < thr)[0]
        falloff[f] = float(idx[0] / W * 100) if len(idx) else float(maxr / W * 100)
    out["glow_peak"] = peak
    out["glow_r50_pctW"] = falloff[0.5]
    out["glow_r25_pctW"] = falloff[0.25]
    out["glow_r10_pctW"] = falloff[0.10]

    # 5. haze: contrast in thirds, near vs far
    out["contrast_top"] = contrast(L[:H // 3])
    out["contrast_mid"] = contrast(L[H // 3:2 * H // 3])
    out["contrast_bot"] = contrast(L[2 * H // 3:])
    out["contrast_near"] = contrast(box(L, near))
    out["contrast_far"] = contrast(box(L, far))

    # 6. grain: high-pass std in the flattest 10% of 16px blocks
    hp = L - blur(L, 1.5)
    smooth = blur(L, 4)
    bs = 16
    vals = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            blk = smooth[y:y + bs, x:x + bs]
            vals.append((blk.std(), hp[y:y + bs, x:x + bs].std(), blk.mean()))
    vals = np.array(vals)
    # flat AND not pure black (grain is faded out in black)
    cand = vals[vals[:, 2] > 0.04] if (vals[:, 2] > 0.04).sum() > 20 else vals
    order = np.argsort(cand[:, 0])
    flat = cand[order[:max(5, len(order) // 10)]]
    out["grain_std"] = float(np.median(flat[:, 1]) * 255)

    # 7. detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    out["detail_lapvar"] = float(lap.var() * 1e4)

    # 8. vignette: mean of 4 corner patches / centre patch
    c = 0.12
    corners = [box(L, (0, 0, c, c)), box(L, (1 - c, 0, 1, c)), box(L, (0, 1 - c, c, 1)), box(L, (1 - c, 1 - c, 1, 1))]
    centre = box(L, (.4, .4, .6, .6))
    out["vignette_ratio"] = float(np.mean([k.mean() for k in corners]) / max(centre.mean(), 1e-6))
    out["mean_lum"] = float(L.mean())
    out["mean_rgb_hex"] = "#%02X%02X%02X" % tuple(int(round(v * 255)) for v in rgb.reshape(-1, 3).mean(0))
    return out


KEYS = ["mean_lum", "lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "pct_above_90", "pct_below_05",
        "mean_sat", "hue_shadows", "hue_mids", "hue_highs", "glow_r50_pctW", "glow_r25_pctW", "glow_r10_pctW",
        "contrast_top", "contrast_mid", "contrast_bot", "contrast_near", "contrast_far", "grain_std",
        "detail_lapvar", "vignette_ratio"]


def avg(ms, k):
    v = [m[k] for m in ms if m.get(k) is not None]
    if not v:
        return None
    if k.startswith("hue_"):
        return circ_mean_hue(np.array(v), np.ones(len(v)))
    return float(np.mean(v))


def diff(a, b, k):
    if a is None or b is None:
        return "n/a", True
    if k.startswith("hue_"):
        d = (b - a + 180) % 360 - 180
        return f"{d:+.0f}°", abs(d) <= 10
    if abs(a) < 0.02:  # near-zero quantities: absolute tolerance
        return f"{b - a:+.3f}", abs(b - a) <= 0.02
    pct = (b - a) / abs(a) * 100
    return f"{pct:+.0f}%", abs(pct) <= 10


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--compare", nargs=2, metavar=("REFS", "OUTS"))
    ap.add_argument("--width", type=int, default=898)
    ap.add_argument("--near", default="0,0.5,0.5,1")
    ap.add_argument("--far", default="0.5,0,1,0.5")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--md", action="store_true", help="markdown table output")
    a = ap.parse_args()
    near = tuple(float(v) for v in a.near.split(","))
    far = tuple(float(v) for v in a.far.split(","))
    if a.compare:
        refs = [measure(f, a.width, near, far) for f in a.compare[0].split(",")]
        outs = [measure(f, a.width, near, far) for f in a.compare[1].split(",")]
        rows = []
        for k in KEYS:
            ra, oa = avg(refs, k), avg(outs, k)
            d, ok = diff(ra, oa, k)
            rows.append((k, ra, oa, d, ok))
        fmt = lambda v: "n/a" if v is None else (f"{v:.0f}°" if False else f"{v:.4g}")
        if a.md:
            print("| measure | reference | output | diff | within ±10% |")
            print("|---|---|---|---|---|")
            for k, ra, oa, d, ok in rows:
                print(f"| {k} | {fmt(ra)} | {fmt(oa)} | {d} | {'yes' if ok else 'NO'} |")
        else:
            for k, ra, oa, d, ok in rows:
                print(f"{k:16s} ref {fmt(ra):>9s}  out {fmt(oa):>9s}  {d:>7s} {'' if ok else '  <-- off'}")
        n_ok = sum(r[4] for r in rows)
        print(f"\n{n_ok}/{len(rows)} measures within tolerance")
        if a.json:
            print(json.dumps({"refs": refs, "outs": outs}, indent=1))
    else:
        for f in a.files:
            print(json.dumps(measure(f, a.width, near, far), indent=1))


if __name__ == "__main__":
    main()
