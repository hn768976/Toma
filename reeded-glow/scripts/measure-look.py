#!/usr/bin/env python3
"""
measure-look.py - objective "look" measurements for a single frame (numpy + Pillow only).

Usage
  python3 scripts/measure-look.py frame.png [frame2.png ...]          # JSON per frame
  python3 scripts/measure-look.py --compare ref.png mine.png          # table, diff, pass/fail
  options:
    --size WxH        resample every frame to this size before measuring (default 768x432,
                      the reference resolution, so grain/detail are comparable across sizes)
    --exclude x0,y0,x1,y1   relative box (0..1) to ignore, e.g. a stock watermark.
                      Repeatable. Applied identically to both frames in --compare.
    --skip a,b,c      measures to leave out of pass/fail in --compare (e.g. hue for a palette V2)
    --json out.json   also write the results to a file

Measures (luma Y' = Rec.709 weights on the encoded 0..1 sRGB values)
  lum_p1/p5/p50/p95/p99      luminance percentiles
  pct_above_90 / pct_below_5 % of pixels with Y' > 0.90 / Y' < 0.05
  mean_sat                   mean HSV saturation
  hue_shadows/mids/highs     saturation-weighted circular mean hue (deg) in Y' bands
                             [0,0.25) / [0.25,0.65) / [0.65,1]  (null when <0.2% of pixels)
  glow_r50/r25/r10           distance (fraction of frame height) from the brightest element
                             at which the radial luminance profile falls to 50/25/10 % of
                             (peak - p5) above p5
  haze_top/mid/bot           contrast p95-p5 in the top/middle/bottom thirds
  haze_near/far              contrast p95-p5 in the centre 50% box / outside it
  grain                      std (0..255) of a high-pass (img - gauss 1.5px) in the flattest 15% blocks
  detail                     Laplacian variance (0..255 units^2)
  vignette                   mean Y' of the four 12% corners / mean Y' of the centre 25% box
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image

# ---------------------------------------------------------------- helpers


def gauss_kernel(sigma):
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-(x * x) / (2 * sigma * sigma))
    return k / k.sum()


def blur(a, sigma):
    k = gauss_kernel(sigma)
    r = len(k) // 2
    p = np.pad(a, ((0, 0), (r, r)), mode="reflect")
    out = np.zeros_like(a)
    for i, w in enumerate(k):
        out += w * p[:, i : i + a.shape[1]]
    p = np.pad(out, ((r, r), (0, 0)), mode="reflect")
    out2 = np.zeros_like(a)
    for i, w in enumerate(k):
        out2 += w * p[i : i + a.shape[0], :]
    return out2


def load(path, size):
    im = Image.open(path).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    h = np.zeros_like(mx)
    safe = np.maximum(d, 1e-9)
    hr = ((g - b) / safe) % 6
    hg = (b - r) / safe + 2
    hb = (r - g) / safe + 4
    h = np.where(mx == r, hr, np.where(mx == g, hg, hb)) * 60.0
    h = np.where(d < 1e-6, 0.0, h)
    return h, s, mx


def circ_mean_deg(h, w):
    if w.sum() < 1e-9:
        return None
    rad = np.deg2rad(h)
    x = (np.cos(rad) * w).sum()
    y = (np.sin(rad) * w).sum()
    if abs(x) < 1e-12 and abs(y) < 1e-12:
        return None
    return float((math.degrees(math.atan2(y, x)) + 360) % 360)


def contrast(v):
    if v.size < 10:
        return None
    return float(np.percentile(v, 95) - np.percentile(v, 5))


# ---------------------------------------------------------------- measures


def measure(path, size=(768, 432), excludes=()):
    rgb = load(path, size)
    H, W, _ = rgb.shape
    Y = rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722
    valid = np.ones((H, W), bool)
    for (x0, y0, x1, y1) in excludes:
        valid[int(y0 * H) : int(y1 * H), int(x0 * W) : int(x1 * W)] = False
    Yv = Y[valid]
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(Yv, p))
    out["lum_mean"] = float(Yv.mean())
    out["pct_above_90"] = float((Yv > 0.90).mean() * 100)
    out["pct_below_5"] = float((Yv < 0.05).mean() * 100)

    h, s, v = rgb_to_hsv(rgb)
    out["mean_sat"] = float(s[valid].mean())
    bands = {"hue_shadows": (0.0, 0.25), "hue_mids": (0.25, 0.65), "hue_highs": (0.65, 1.01)}
    for name, (lo, hi) in bands.items():
        m = valid & (Y >= lo) & (Y < hi)
        if m.mean() < 0.002:
            out[name] = None
        else:
            out[name] = circ_mean_deg(h[m], s[m])
    mr = rgb[valid].mean(0)
    out["mean_rgb_hex"] = "#%02x%02x%02x" % tuple(int(round(c * 255)) for c in mr)

    # glow falloff from the brightest (blurred) element
    Yb = blur(np.where(valid, Y, np.median(Yv)), 3.0)
    cy, cx = np.unravel_index(np.argmax(Yb), Yb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    maxr = int(min(H, W) * 0.9)
    prof = np.zeros(maxr)
    db = dist.astype(int)
    sums = np.bincount(db[valid].ravel(), weights=Y[valid].ravel(), minlength=maxr + 1)[:maxr]
    cnts = np.bincount(db[valid].ravel(), minlength=maxr + 1)[:maxr]
    prof = np.where(cnts > 0, sums / np.maximum(cnts, 1), np.nan)
    # fill NaN rings by carrying previous value
    for i in range(1, maxr):
        if np.isnan(prof[i]):
            prof[i] = prof[i - 1]
    base = out["lum_p5"]
    peak = float(Yb[cy, cx])
    out["glow_peak"] = peak
    out["glow_center_xy"] = [float(cx / W), float(cy / H)]
    for frac, key in ((0.5, "glow_r50"), (0.25, "glow_r25"), (0.10, "glow_r10")):
        thr = base + (peak - base) * frac
        idx = np.argmax(prof < thr) if np.any(prof < thr) else maxr
        out[key] = float(idx / H)

    # haze / depth fade
    t = H // 3
    out["haze_top"] = contrast(Y[:t][valid[:t]])
    out["haze_mid"] = contrast(Y[t : 2 * t][valid[t : 2 * t]])
    out["haze_bot"] = contrast(Y[2 * t :][valid[2 * t :]])
    near = np.zeros((H, W), bool)
    near[H // 4 : 3 * H // 4, W // 4 : 3 * W // 4] = True
    out["haze_near"] = contrast(Y[near & valid])
    out["haze_far"] = contrast(Y[~near & valid])

    # grain: high-pass std in the flattest blocks
    Y255 = Y * 255.0
    hp = Y255 - blur(Y255, 1.5)
    lowp = blur(Y255, 4.0)
    gy, gx = np.gradient(lowp)
    grad = np.sqrt(gx * gx + gy * gy)
    B = 16
    stats = []
    for by in range(0, H - B + 1, B):
        for bx in range(0, W - B + 1, B):
            if not valid[by : by + B, bx : bx + B].all():
                continue
            stats.append((grad[by : by + B, bx : bx + B].mean(), hp[by : by + B, bx : bx + B].std()))
    stats.sort()
    n = max(1, int(len(stats) * 0.15))
    out["grain"] = float(np.mean([s_ for _, s_ in stats[:n]]))

    # detail: Laplacian variance
    lap = (
        -4 * Y255[1:-1, 1:-1]
        + Y255[:-2, 1:-1]
        + Y255[2:, 1:-1]
        + Y255[1:-1, :-2]
        + Y255[1:-1, 2:]
    )
    out["detail"] = float(lap[valid[1:-1, 1:-1]].var())

    # vignette
    c = int(min(H, W) * 0.12)
    corners = np.concatenate(
        [Y[:c, :c].ravel(), Y[:c, -c:].ravel(), Y[-c:, :c].ravel(), Y[-c:, -c:].ravel()]
    )
    cen = Y[int(H * 0.375) : int(H * 0.625), int(W * 0.375) : int(W * 0.625)]
    cm = valid[int(H * 0.375) : int(H * 0.625), int(W * 0.375) : int(W * 0.625)]
    out["vignette"] = float(corners.mean() / max(cen[cm].mean() if cm.any() else cen.mean(), 1e-6))
    return out


# ---------------------------------------------------------------- compare

HUE_KEYS = ("hue_shadows", "hue_mids", "hue_highs")
# absolute floors: a difference smaller than this passes even if the relative error is >10%
FLOORS = {
    "lum_p1": 0.01, "lum_p5": 0.01, "lum_p50": 0.015, "lum_p95": 0.02, "lum_p99": 0.02,
    "lum_mean": 0.015, "pct_above_90": 0.5, "pct_below_5": 2.0, "mean_sat": 0.03,
    "glow_r50": 0.02, "glow_r25": 0.02, "glow_r10": 0.03,
    "haze_top": 0.02, "haze_mid": 0.02, "haze_bot": 0.02, "haze_near": 0.02, "haze_far": 0.02,
    "grain": 0.25, "detail": 2.0, "vignette": 0.05,
}
ORDER = list(FLOORS.keys())[:3] + ["lum_p95", "lum_p99"]


def compare(a, b, skip=()):
    rows = []
    allpass = True
    keys = [k for k in FLOORS] + list(HUE_KEYS)
    for k in keys:
        ra, rb = a.get(k), b.get(k)
        if k in skip:
            rows.append((k, ra, rb, None, "skip"))
            continue
        if ra is None or rb is None:
            ok = ra is None and rb is None
            rows.append((k, ra, rb, None, "pass" if ok else "n/a"))
            continue
        if k in HUE_KEYS:
            d = (rb - ra + 180) % 360 - 180
            ok = abs(d) <= 10
            rows.append((k, ra, rb, f"{d:+.1f}deg", "pass" if ok else "FAIL"))
        else:
            d = rb - ra
            rel = d / ra * 100 if abs(ra) > 1e-9 else float("inf")
            ok = abs(rel) <= 10 or abs(d) <= FLOORS[k]
            rows.append((k, ra, rb, f"{rel:+.1f}%", "pass" if ok else "FAIL"))
        allpass &= ok
    return rows, allpass


def fmt(v):
    if v is None:
        return "-"
    if isinstance(v, float):
        return f"{v:.4f}" if abs(v) < 10 else f"{v:.2f}"
    return str(v)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--compare", action="store_true")
    ap.add_argument("--size", default="768x432")
    ap.add_argument("--exclude", action="append", default=[])
    ap.add_argument("--skip", default="")
    ap.add_argument("--json")
    ap.add_argument("--markdown", action="store_true")
    args = ap.parse_args()
    size = tuple(int(x) for x in args.size.lower().split("x")) if args.size != "native" else None
    ex = [tuple(float(v) for v in e.split(",")) for e in args.exclude]
    res = [measure(f, size, ex) for f in args.frames]
    if args.compare:
        if len(res) != 2:
            sys.exit("--compare needs exactly two frames: ref mine")
        rows, ok = compare(res[0], res[1], [s for s in args.skip.split(",") if s])
        if args.markdown:
            print("| measure | reference | ours | diff | result |\n|---|---|---|---|---|")
            for k, ra, rb, d, st in rows:
                print(f"| {k} | {fmt(ra)} | {fmt(rb)} | {d or '-'} | {st} |")
        else:
            print(f"{'measure':14s} {'reference':>10s} {'ours':>10s} {'diff':>10s}  result")
            for k, ra, rb, d, st in rows:
                print(f"{k:14s} {fmt(ra):>10s} {fmt(rb):>10s} {d or '-':>10s}  {st}")
            print("ALL PASS" if ok else "SOME FAIL")
        out = {"reference": res[0], "ours": res[1], "pass": ok,
               "rows": [dict(measure=r[0], reference=r[1], ours=r[2], diff=r[3], result=r[4]) for r in rows]}
    else:
        out = dict(zip(args.frames, res))
        print(json.dumps(out, indent=1))
    if args.json:
        with open(args.json, "w") as f:
            json.dump(out, f, indent=1)
    if args.compare:
        sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
