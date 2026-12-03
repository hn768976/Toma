#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measures for a frame.

Usage:
  python3 scripts/measure-look.py frame.png [frame2.png ...] [--json out.json]
         [--res 768x432] [--mask x0,y0,x1,y1] [--grid-pitch N]

Every frame is resampled (Lanczos) to a common analysis resolution (default
768x432, the reference clips' size) so a 1080p render and a 432p reference are
measured on equal footing. --mask excludes a rectangle (in analysis pixels)
from every measure, e.g. a stock watermark baked into the reference.

Only numpy + Pillow are needed.
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image, ImageFilter


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def load(path, res):
    im = Image.open(path).convert("RGB")
    if im.size != res:
        im = im.resize(res, Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def gauss(img2d, sigma):
    """Separable Gaussian blur of a float 2D array (reflect-padded), numpy only."""
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    k /= k.sum()
    p = np.pad(img2d, ((0, 0), (r, r)), mode="reflect")
    tmp = np.zeros_like(img2d)
    for i, kv in enumerate(k):
        tmp += kv * p[:, i:i + img2d.shape[1]]
    p = np.pad(tmp, ((r, r), (0, 0)), mode="reflect")
    out = np.zeros_like(img2d)
    for i, kv in enumerate(k):
        out += kv * p[i:i + img2d.shape[0], :]
    return out


def hue_sat(rgb):
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.where(d > 1e-9, d, 1.0)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d > 1e-9, h * 60.0, np.nan)
    return h, s


def circ_mean_deg(h, w):
    ok = ~np.isnan(h)
    if ok.sum() == 0 or w[ok].sum() < 1e-9:
        return None
    a = np.deg2rad(h[ok])
    ww = w[ok]
    x = (np.cos(a) * ww).sum()
    y = (np.sin(a) * ww).sum()
    return float((math.degrees(math.atan2(y, x)) + 360) % 360)


def measure(path, res=(768, 432), mask=None):
    rgb = load(path, res)
    H, W = rgb.shape[:2]
    valid = np.ones((H, W), bool)
    if mask:
        x0, y0, x1, y1 = mask
        valid[y0:y1, x0:x1] = False
    # display-referred luminance (Rec.709 weights on sRGB code values), 0..1
    lum = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
    lv = lum[valid]
    out = {}
    p = np.percentile(lv, [1, 5, 50, 95, 99])
    out["lum_p1"], out["lum_p5"], out["lum_p50"], out["lum_p95"], out["lum_p99"] = [float(x) for x in p]
    out["lum_mean"] = float(lv.mean())
    out["pct_above_90"] = float((lv > 0.9).mean() * 100)
    out["pct_below_5"] = float((lv < 0.05).mean() * 100)

    hue, sat = hue_sat(rgb)
    out["sat_mean"] = float(sat[valid].mean())
    # shadows / mids / highlights = luminance terciles of this frame
    t1, t2 = np.percentile(lv, [33.3, 66.7])
    for name, sel in (
        ("hue_shadows", (lum <= t1)),
        ("hue_mids", (lum > t1) & (lum <= t2)),
        ("hue_highlights", (lum > t2)),
    ):
        m = sel & valid
        out[name] = circ_mean_deg(hue[m], sat[m])

    # glow falloff from the brightest element (on a smoothed luminance map)
    sm = gauss(lum, sigma=W * 0.01)
    smv = np.where(valid, sm, -1)
    cy, cx = np.unravel_index(np.argmax(smv), smv.shape)
    peak = float(sm[cy, cx])
    floor = float(np.percentile(lv, 5))
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    maxr = int(math.hypot(W, H))
    rbin = rr.astype(int)
    prof_sum = np.bincount(rbin[valid], weights=lum[valid], minlength=maxr + 1)
    prof_cnt = np.bincount(rbin[valid], minlength=maxr + 1)
    prof = np.where(prof_cnt > 0, prof_sum / np.maximum(prof_cnt, 1), np.nan)
    prof0 = np.nanmean(prof[:3])
    span = prof0 - floor
    for frac in (0.5, 0.25, 0.1):
        thr = floor + span * frac
        idx = np.where(prof[3:] <= thr)[0]
        d = (int(idx[0]) + 3) if len(idx) else maxr
        out[f"glow_r{int(frac*100)}"] = float(d / W)  # as fraction of frame width
    out["glow_peak"] = peak
    out["glow_centre"] = [float(cx / W), float(cy / H)]

    # haze: local contrast per third (top/mid/bottom) and centre vs edge
    for i, name in enumerate(("top", "mid", "bottom")):
        band = lum[i * H // 3:(i + 1) * H // 3][valid[i * H // 3:(i + 1) * H // 3]]
        q = np.percentile(band, [5, 95])
        out[f"haze_contrast_{name}"] = float(q[1] - q[0])
    ctr = np.zeros((H, W), bool)
    ctr[H // 4:3 * H // 4, W // 4:3 * W // 4] = True
    for name, sel in (("centre", ctr & valid), ("edge", ~ctr & valid)):
        q = np.percentile(lum[sel], [5, 95])
        out[f"haze_contrast_{name}"] = float(q[1] - q[0])

    # grain: std of a high-pass (lum - gaussian(1.5px)) over the flattest tiles
    hp = lum - gauss(lum, 1.5)
    low = gauss(lum, 4)
    gy, gx = np.gradient(low)
    gmag = np.sqrt(gx ** 2 + gy ** 2)
    T = 24
    tiles = []
    for y in range(0, H - T + 1, T):
        for x in range(0, W - T + 1, T):
            if not valid[y:y + T, x:x + T].all():
                continue
            tiles.append((gmag[y:y + T, x:x + T].mean(), hp[y:y + T, x:x + T].std(), lum[y:y + T, x:x + T].mean()))
    tiles.sort(key=lambda t: t[0])
    flat = tiles[: max(4, len(tiles) // 10)]
    out["grain_std"] = float(np.mean([t[1] for t in flat]))
    # grain in non-black flat areas only (grain fades out in pure black)
    lit = [t for t in tiles if t[2] > 0.08]
    lit.sort(key=lambda t: t[0])
    lit = lit[: max(4, len(lit) // 10)] if lit else []
    out["grain_std_lit"] = float(np.mean([t[1] for t in lit])) if lit else None

    # grain in mid-tones: flattest tiles among those that are neither the
    # darkest nor the brightest (grain usually lives in the coloured areas)
    lo_t, hi_t = np.percentile(lv, [15, 85])
    mid = [t for t in tiles if lo_t < t[2] < hi_t]
    mid.sort(key=lambda t: t[0])
    mid = mid[: max(4, len(mid) // 3)] if mid else []
    out["grain_std_mid"] = float(np.mean([t[1] for t in mid])) if mid else None

    # edge softness: characteristic transition width of the big shapes,
    # (p95-p5 contrast) / mean of the top-20% gradient magnitudes, in frame widths
    g = gmag[valid]
    gtop = np.sort(g)[-max(1, len(g) // 5):].mean()
    q5, q95 = np.percentile(lv, [5, 95])
    out["edge_width"] = float((q95 - q5) / max(gtop, 1e-9) / W)

    # dominant fine-texture period along x (e.g. an LED/dot grid), pixels at analysis res
    rows = hp[valid.all(1)] if valid.all(1).any() else hp
    spec = np.abs(np.fft.rfft(rows - rows.mean(1, keepdims=True), axis=1)).mean(0)
    freqs = np.fft.rfftfreq(rows.shape[1])
    band = (freqs > 1 / 40) & (freqs < 0.5)
    kk = np.argmax(np.where(band, spec, 0))
    out["texture_period_px"] = float(1 / freqs[kk])
    out["texture_peak_ratio"] = float(spec[kk] / np.median(spec[band]))

    # detail: Laplacian variance
    lap = (
        -4 * lum[1:-1, 1:-1] + lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:]
    )
    out["detail_lapvar"] = float(lap[valid[1:-1, 1:-1]].var() * 1e4)

    # vignette: mean of the four 10% corner boxes / central 20% box
    cw, ch = W // 10, H // 10
    corners = np.concatenate([
        lum[:ch, :cw].ravel(), lum[:ch, -cw:].ravel(), lum[-ch:, :cw].ravel(), lum[-ch:, -cw:].ravel()
    ])
    cbox = np.zeros((H, W), bool)
    cbox[int(H * 0.3):int(H * 0.7), int(W * 0.3):int(W * 0.7)] = True
    centre = lum[cbox & valid]
    out["vignette_ratio"] = float(corners.mean() / max(centre.mean(), 1e-6)) if centre.size else None
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--json")
    ap.add_argument("--res", default="768x432")
    ap.add_argument("--mask", help="x0,y0,x1,y1 in analysis pixels")
    a = ap.parse_args()
    res = tuple(int(v) for v in a.res.split("x"))
    mask = tuple(int(v) for v in a.mask.split(",")) if a.mask else None
    results = {f: measure(f, res, mask) for f in a.frames}
    if a.json:
        with open(a.json, "w") as fh:
            json.dump(results, fh, indent=1)
    keys = list(next(iter(results.values())).keys())
    for k in keys:
        vals = []
        for f in a.frames:
            v = results[f][k]
            if isinstance(v, list):
                vals.append("(" + ",".join(f"{x:.2f}" for x in v) + ")")
            elif v is None:
                vals.append("—")
            else:
                vals.append(f"{v:.4f}")
        print(f"{k:22s} " + "  ".join(f"{s:>12s}" for s in vals))


if __name__ == "__main__":
    sys.exit(main())
