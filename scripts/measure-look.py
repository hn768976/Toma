#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measures for a frame.

Usage
  measure-look.py IMG [IMG ...]                 # print JSON measures per image
  measure-look.py IMG ... --json out.json       # also save them
  measure-look.py --compare ref.json mine.json  # table: ref | mine | diff%

Every frame is first resized (Lanczos) to a common analysis size of 898x506, so
references and 1080p/4K renders are measured on the same pixel grid. Distances
(glow falloff) are reported as a fraction of the frame width.

Measures
  lum_p1..p99      Rec.709 luminance percentiles (0..1, on sRGB-encoded values)
  pct_above_90     % of pixels with luminance > 0.90   (how much glows)
  pct_below_5      % of pixels with luminance < 0.05   (how much is dark)
  sat_mean         mean HSV saturation
  hue_shadow/mid/high  saturation-weighted circular mean hue (deg) of pixels with
                   luminance <0.25 / 0.25-0.75 / >0.75 (None if band empty)
  glow_r50/r25/r10 distance from the brightest elements (up to 5 strongest peaks of a
                   9px-blurred luminance, averaged) at which the ring-averaged
                   brightness above the frame's p5 level falls to 50/25/10 % of the peak
  haze_top/mid/bot contrast (p95-p5 luminance) in the top / middle / bottom thirds
  haze_near/far    contrast in the outer border band (near) vs the central third
                   box (far: where a centred vanishing point sits)
  grain            std of a high-pass (img - gaussian(1.5px)) in the flattest 10%
                   of 16x16 blocks, in 8-bit units
  detail           variance of the Laplacian over the whole frame (8-bit units)
  vignette         mean luminance of the four 10% corner boxes / central 20% box
"""
import json, math, sys
import numpy as np
from PIL import Image

W, H = 898, 506

def load(path):
    im = Image.open(path).convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float32) / 255.0

def _sep(a, k):
    pad = len(k) // 2
    b = np.pad(a, ((0, 0), (pad, pad)), mode="reflect")
    b = sum(k[i] * b[:, i:i + a.shape[1]] for i in range(len(k)))
    b = np.pad(b, ((pad, pad), (0, 0)), mode="reflect")
    return sum(k[i] * b[i:i + a.shape[0]] for i in range(len(k))).astype(np.float32)

def gblur(a, sigma):
    r = int(math.ceil(3 * sigma)); x = np.arange(-r, r + 1)
    k = np.exp(-x * x / (2 * sigma * sigma)); return _sep(a, k / k.sum())

def boxblur(a, r):
    k = np.ones(2 * r + 1) / (2 * r + 1); return _sep(a, k)

def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.where(d > 1e-6, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d > 1e-6, h * 60.0, 0)
    return h, s

def circ_mean_hue(h, w):
    if w.sum() < 1e-3:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    if math.hypot(x, y) < 1e-6:
        return None
    return float((math.degrees(math.atan2(y, x)) + 360) % 360)

def contrast(L):
    return float(np.percentile(L, 95) - np.percentile(L, 5))

def measure(path):
    rgb = load(path)
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    m = {}
    for p in (1, 5, 50, 95, 99):
        m[f"lum_p{p}"] = float(np.percentile(L, p))
    m["pct_above_90"] = float((L > 0.90).mean() * 100)
    m["pct_below_5"] = float((L < 0.05).mean() * 100)
    h, s = hsv(rgb)
    m["sat_mean"] = float(s.mean())
    for name, lo, hi in (("shadow", 0.0, 0.25), ("mid", 0.25, 0.75), ("high", 0.75, 1.01)):
        band = (L >= lo) & (L < hi)
        m[f"hue_{name}"] = circ_mean_hue(h[band], s[band])
    # glow falloff: averaged over the 5 strongest local maxima (>= 5% of width apart)
    Lb = gblur(L, 4.5)
    work = Lb.copy(); peaks = []
    yy, xx = np.mgrid[0:H, 0:W]
    sep = 0.05 * W
    for _ in range(5):
        cy, cx = np.unravel_index(np.argmax(work), work.shape)
        if peaks and work[cy, cx] < 0.5 * Lb[peaks[0][0], peaks[0][1]]:
            break
        peaks.append((cy, cx))
        work[np.hypot(yy - cy, xx - cx) < sep] = -1
    base = float(np.percentile(L, 5)); norms = []
    for cy, cx in peaks:
        rr = np.hypot(yy - cy, xx - cx).astype(np.int32)
        prof = np.bincount(rr.ravel(), L.ravel()) / np.maximum(np.bincount(rr.ravel()), 1)
        peak = float(prof[:3].mean())
        norms.append(((prof - base) / max(peak - base, 1e-6))[:W])
    norm = np.mean([np.pad(n, (0, W - len(n)), constant_values=n[-1]) for n in norms], axis=0)
    for lvl in (50, 25, 10):
        idx = np.where(norm < lvl / 100.0)[0]
        m[f"glow_r{lvl}"] = float((idx[0] if len(idx) else len(norm)) / W)
    m["glow_peak_xy"] = [float(peaks[0][1] / W), float(peaks[0][0] / H)]
    # haze
    t = H // 3
    m["haze_top"] = contrast(L[:t]); m["haze_mid"] = contrast(L[t:2 * t]); m["haze_bot"] = contrast(L[2 * t:])
    far = L[H // 3:2 * H // 3, W // 3:2 * W // 3]
    bw = int(0.15 * H)
    near = np.concatenate([L[:bw].ravel(), L[-bw:].ravel(), L[bw:-bw, :bw].ravel(), L[bw:-bw, -bw:].ravel()])
    m["haze_near"] = contrast(near); m["haze_far"] = contrast(far)
    # grain
    L8 = L * 255.0
    hp = L8 - gblur(L8, 1.5)
    lp = boxblur(L8, 4)
    bs = 16; stds = []; flat = []
    for y in range(0, H - bs + 1, bs):
        for x in range(0, W - bs + 1, bs):
            flat.append(lp[y:y + bs, x:x + bs].std()); stds.append(hp[y:y + bs, x:x + bs].std())
    flat = np.array(flat); stds = np.array(stds)
    sel = flat <= np.percentile(flat, 10)
    m["grain"] = float(np.median(stds[sel]))
    # detail
    lap = (-4 * L8[1:-1, 1:-1] + L8[:-2, 1:-1] + L8[2:, 1:-1] + L8[1:-1, :-2] + L8[1:-1, 2:])
    m["detail"] = float(lap.var())
    # vignette
    cw, ch = int(0.1 * W), int(0.1 * H)
    corners = np.mean([L[:ch, :cw].mean(), L[:ch, -cw:].mean(), L[-ch:, :cw].mean(), L[-ch:, -cw:].mean()])
    centre = L[int(0.4 * H):int(0.6 * H), int(0.4 * W):int(0.6 * W)].mean()
    m["vignette"] = float(corners / max(centre, 1e-6))
    return m

KEYS = ["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "pct_above_90", "pct_below_5", "sat_mean",
        "hue_shadow", "hue_mid", "hue_high", "glow_r50", "glow_r25", "glow_r10", "haze_top", "haze_mid",
        "haze_bot", "haze_near", "haze_far", "grain", "detail", "vignette"]

def fmt(v):
    if v is None: return "  —   "
    return f"{v:8.3f}" if abs(v) < 100 else f"{v:8.1f}"

def diff(k, a, b):
    if a is None or b is None: return "n/a"
    if k.startswith("hue_"):
        d = (b - a + 180) % 360 - 180
        return f"{d:+.0f}°"
    if abs(a) < 1e-3: return f"{b - a:+.3f} abs"
    return f"{(b - a) / abs(a) * 100:+.0f}%"

def compare(ref, mine):
    R = json.load(open(ref)); M = json.load(open(mine))
    print(f"{'measure':14s} {'ref':>8s} {'mine':>8s}  diff")
    for k in KEYS:
        a = np.mean([r[k] for r in R if r[k] is not None]) if any(r[k] is not None for r in R) else None
        b = np.mean([r[k] for r in M if r[k] is not None]) if any(r[k] is not None for r in M) else None
        if k.startswith("hue_"):
            a = circ_mean_hue(np.array([r[k] for r in R if r[k] is not None]), np.ones(sum(r[k] is not None for r in R))) if a is not None else None
            b = circ_mean_hue(np.array([r[k] for r in M if r[k] is not None]), np.ones(sum(r[k] is not None for r in M))) if b is not None else None
        print(f"{k:14s} {fmt(a)} {fmt(b)}  {diff(k, a, b)}")

if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "--compare":
        compare(args[1], args[2]); sys.exit(0)
    out = None
    if "--json" in args:
        i = args.index("--json"); out = args[i + 1]; args = args[:i] + args[i + 2:]
    res = []
    for p in args:
        m = measure(p); m["file"] = p; res.append(m)
        print(json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in m.items()}))
    if out:
        json.dump(res, open(out, "w"), indent=1)
