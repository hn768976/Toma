#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measurements for a frame.

Usage
  python3 measure-look.py frame.png [frame2.png ...]            -> prints JSON per frame
  python3 measure-look.py --json out.json frame.png ...          -> also writes JSON
  python3 measure-look.py --compare ref.json test.json [--skip hue_shadows,...]
                                                                  -> table with diffs + pass/fail

All frames are resampled to a common analysis size (898x506, the reference
resolution) with Lanczos so grain / detail / glow numbers are comparable between a
low-res reference and a 1080p or 4K render. A fixed central box (where the stock
watermark sits in the references) is excluded from grain and detail measures
for every image, reference and render alike.

Needs only numpy + Pillow.
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image

AW, AH = 898, 506  # analysis size
# watermark box in analysis coordinates (x0, y0, x1, y1)
WM = (270, 290, 630, 370)


def load(path):
    im = Image.open(path).convert("RGB")
    if im.size != (AW, AH):
        im = im.resize((AW, AH), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def gauss_kernel(sigma):
    r = max(1, int(math.ceil(3 * sigma)))
    x = np.arange(-r, r + 1)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    return k / k.sum()


def blur(img, sigma):
    k = gauss_kernel(sigma)
    r = len(k) // 2
    p = np.pad(img, ((r, r), (0, 0)), mode="reflect")
    out = np.zeros_like(img)
    for i, w in enumerate(k):
        out += w * p[i : i + img.shape[0], :]
    p = np.pad(out, ((0, 0), (r, r)), mode="reflect")
    out2 = np.zeros_like(img)
    for i, w in enumerate(k):
        out2 += w * p[:, i : i + img.shape[1]]
    return out2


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
    h = np.where(m, h, 0.0)
    return h * 360.0, s, mx


def circ_mean_deg(h, w):
    if w.sum() < 1e-9:
        return float("nan")
    a = np.deg2rad(h)
    return float(np.rad2deg(math.atan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)


def measure(path):
    rgb = load(path)
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {}
    pct = np.percentile(L, [1, 5, 50, 95, 99]) * 255
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], pct):
        out["lum_" + k] = round(float(v), 2)
    out["pct_above_90"] = round(float((L > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((L < 0.05).mean() * 100), 3)

    h, s, v = rgb_to_hsv(rgb)
    out["sat_mean"] = round(float(s.mean()), 4)
    q1, q2 = np.percentile(L, [33.3, 66.6])
    for name, msk in [("shadows", L <= q1), ("mids", (L > q1) & (L <= q2)), ("highlights", L > q2)]:
        out["hue_" + name] = round(circ_mean_deg(h[msk], s[msk]), 1)
    # mean colour of each band, as hex (useful for the report)
    for name, msk in [("shadows", L <= q1), ("highlights", L > np.percentile(L, 98))]:
        c = (rgb[msk].mean(0) * 255).round().astype(int)
        out["hex_" + name] = "#%02x%02x%02x" % tuple(c)

    # glow falloff from the brightest (smoothed) element
    Lb = blur(L, 4.0)
    y0, x0 = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:AH, 0:AW]
    rr = np.sqrt((yy - y0) ** 2 + (xx - x0) ** 2)
    peak = Lb[y0, x0]
    bg = np.percentile(L, 5)
    prof = []
    for r in range(0, 400):
        m = (rr >= r) & (rr < r + 1)
        if not m.any():
            break
        prof.append(L[m].mean())
    prof = np.array(prof)
    norm = (prof - bg) / max(peak - bg, 1e-6)
    for t in (50, 25, 10):
        idx = np.where(norm < t / 100.0)[0]
        out["glow_r%d_pct_h" % t] = round(float(idx[0] / AH * 100) if len(idx) else 100.0, 2)
    out["glow_peak"] = round(float(peak * 255), 2)

    # haze: contrast per third and centre vs border
    for name, sl in [("top", slice(0, AH // 3)), ("mid", slice(AH // 3, 2 * AH // 3)), ("bot", slice(2 * AH // 3, AH))]:
        p = np.percentile(L[sl], [5, 95]) * 255
        out["contrast_" + name] = round(float(p[1] - p[0]), 2)
    cm = np.zeros_like(L, bool)
    cm[AH // 4 : 3 * AH // 4, AW // 4 : 3 * AW // 4] = True
    pc = np.percentile(L[cm], [5, 95]) * 255
    pb = np.percentile(L[~cm], [5, 95]) * 255
    out["contrast_centre"] = round(float(pc[1] - pc[0]), 2)
    out["contrast_border"] = round(float(pb[1] - pb[0]), 2)

    valid = np.ones_like(L, bool)
    valid[WM[1] : WM[3], WM[0] : WM[2]] = False

    # grain: std of high-pass in the flattest 20% of 16x16 blocks
    hp = L - blur(L, 1.5)
    lo = blur(L, 6.0)
    gy, gx = np.gradient(lo)
    gm = np.sqrt(gx * gx + gy * gy)
    blocks = []
    B = 16
    for by in range(0, AH - B, B):
        for bx in range(0, AW - B, B):
            if not valid[by : by + B, bx : bx + B].all():
                continue
            blocks.append((gm[by : by + B, bx : bx + B].mean(), hp[by : by + B, bx : bx + B].std()))
    blocks.sort()
    n = max(1, len(blocks) // 5)
    out["grain_std"] = round(float(np.mean([b[1] for b in blocks[:n]]) * 255), 3)

    # detail: laplacian variance
    lap = (
        -4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:]
    )
    out["detail_lapvar"] = round(float(lap[valid[1:-1, 1:-1]].var() * 255 * 255), 3)

    # vignette
    c = int(0.1 * AH)
    corners = np.concatenate([L[:c, :c].ravel(), L[:c, -c:].ravel(), L[-c:, :c].ravel(), L[-c:, -c:].ravel()])
    centre = L[int(0.4 * AH) : int(0.6 * AH), int(0.4 * AW) : int(0.6 * AW)]
    out["vignette_ratio"] = round(float(corners.mean() / max(centre.mean(), 1e-6)), 3)
    out["mean_lum"] = round(float(L.mean() * 255), 2)
    return out


# tolerance: pass if |diff| <= max(rel * |ref|, abs_floor)
TOL = {
    "lum_p1": (0.10, 2.0), "lum_p5": (0.10, 2.0), "lum_p50": (0.10, 2.0), "lum_p95": (0.10, 2.0),
    "lum_p99": (0.10, 2.0), "pct_above_90": (0.10, 0.5), "pct_below_5": (0.10, 0.5),
    "sat_mean": (0.10, 0.01), "glow_r50_pct_h": (0.10, 2.0), "glow_r25_pct_h": (0.10, 2.0),
    "glow_r10_pct_h": (0.10, 2.0), "glow_peak": (0.10, 2.0), "contrast_top": (0.10, 2.0),
    "contrast_mid": (0.10, 2.0), "contrast_bot": (0.10, 2.0), "contrast_centre": (0.10, 2.0),
    "contrast_border": (0.10, 2.0), "grain_std": (0.10, 0.15), "detail_lapvar": (0.10, 0.5),
    "vignette_ratio": (0.10, 0.02), "mean_lum": (0.10, 2.0),
}
HUES = ["hue_shadows", "hue_mids", "hue_highlights"]


def compare(ref, test, skip=()):
    rows = []
    for k, rv in ref.items():
        if k in skip or k not in test or isinstance(rv, str):
            continue
        tv = test[k]
        if k in HUES:
            d = ((tv - rv + 180) % 360) - 180
            ok = abs(d) <= 10
        else:
            d = tv - rv
            rel, fl = TOL.get(k, (0.10, 0.0))
            ok = abs(d) <= max(rel * abs(rv), fl)
        rows.append((k, rv, tv, d, ok))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--json")
    ap.add_argument("--compare", nargs=2)
    ap.add_argument("--skip", default="")
    a = ap.parse_args()
    if a.compare:
        r = json.load(open(a.compare[0]))
        t = json.load(open(a.compare[1]))
        skip = [s for s in a.skip.split(",") if s]
        if isinstance(r, dict) and "frames" in r:
            r, t = r["mean"], t["mean"]
        rows = compare(r, t, skip)
        print("%-18s %10s %10s %9s  %s" % ("measure", "ref", "test", "diff", "ok"))
        for k, rv, tv, d, ok in rows:
            print("%-18s %10.3f %10.3f %+9.3f  %s" % (k, rv, tv, d, "PASS" if ok else "FAIL"))
        print("passed %d/%d" % (sum(r[4] for r in rows), len(rows)))
        return
    res = {f: measure(f) for f in a.files}
    keys = [k for k in next(iter(res.values())) if not isinstance(next(iter(res.values()))[k], str)]
    mean = {}
    for k in keys:
        vals = [res[f][k] for f in res]
        if k in HUES:
            mean[k] = round(circ_mean_deg(np.array(vals), np.ones(len(vals))), 1)
        else:
            mean[k] = round(float(np.mean(vals)), 3)
    doc = {"frames": res, "mean": mean}
    s = json.dumps(doc, indent=1)
    print(s)
    if a.json:
        open(a.json, "w").write(s)


if __name__ == "__main__":
    main()
