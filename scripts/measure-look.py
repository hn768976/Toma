#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a video frame (numpy + Pillow only).

Every frame is resampled to a common analysis width (default 898 px, the width of
the reference clips) before measuring, so values compare across resolutions.

Usage
  measure-look.py frame.png [frame2.png ...]            # table to stdout
  measure-look.py --video clip.mp4 --times 0,2.5,5      # grabs frames with ffmpeg
  measure-look.py ... --json out.json                   # also save numbers
  measure-look.py --compare ref.json mine.json          # diff table (±10 % / ±10° targets)

Metrics (luminance = Rec.709 luma of the sRGB-encoded pixel, 0..255)
  p1 p5 p50 p95 p99      luminance percentiles
  bright90 dark05        % of pixels above 90 % / below 5 % brightness
  sat                    mean HSV saturation (0..1)
  hue_sh hue_mid hue_hi  saturation-weighted circular mean hue (deg) of shadows /
                         midtones / highlights (luma terciles); 'nan' when grey
  glow50 glow25 glow10   distance (in % of frame width) from the brightest blob at
                         which the radial brightness excess falls to 50/25/10 %
  haze_top haze_mid haze_bot   contrast p95-p5 per horizontal third
  haze_far_near          haze_top / haze_bot (depth fade, <1 = far is hazier)
  grain                  std of a high-pass (x - blur σ=1.5) in the flattest non-black
                         blocks (0 when no such block exists)
  detail                 Laplacian variance of luminance (texture / sharpness)
  vignette               mean corner brightness / mean centre brightness
"""
import argparse
import json
import math
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

KEYS = ["p1", "p5", "p50", "p95", "p99", "bright90", "dark05", "sat", "hue_sh",
        "hue_mid", "hue_hi", "glow50", "glow25", "glow10", "haze_top", "haze_mid",
        "haze_bot", "haze_far_near", "grain", "detail", "vignette"]
HUE_KEYS = {"hue_sh", "hue_mid", "hue_hi"}


def load(path, width):
    im = Image.open(path).convert("RGB")
    if im.width != width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    return im


def blur(arr, sigma):
    """Separable Gaussian blur in numpy (edge-padded)."""
    rad = max(1, int(3 * sigma + 0.5))
    x = np.arange(-rad, rad + 1)
    k = np.exp(-x * x / (2 * sigma * sigma))
    k /= k.sum()
    a = np.pad(arr, rad, mode="edge")
    a = sum(k[i] * a[:, i:i + a.shape[1] - 2 * rad] for i in range(2 * rad + 1))
    a = sum(k[i] * a[i:i + a.shape[0] - 2 * rad, :] for i in range(2 * rad + 1))
    return a


def circ_hue(h, w):
    if w.sum() < 1e-6:
        return float("nan")
    a = h * 2 * math.pi
    x = (np.cos(a) * w).sum() / w.sum()
    y = (np.sin(a) * w).sum() / w.sum()
    if math.hypot(x, y) < 0.05:  # no dominant hue
        return float("nan")
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def measure(im):
    rgb = np.asarray(im, dtype=np.float64)
    H, W, _ = rgb.shape
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    r = {}
    for p in (1, 5, 50, 95, 99):
        r[f"p{p}"] = float(np.percentile(L, p))
    r["bright90"] = float((L > 0.9 * 255).mean() * 100)
    r["dark05"] = float((L < 0.05 * 255).mean() * 100)

    hsv = np.asarray(im.convert("HSV"), dtype=np.float64) / 255.0
    hue, sat = hsv[..., 0], hsv[..., 1]
    r["sat"] = float(sat.mean())
    t1, t2 = np.percentile(L, [33.3, 66.6])
    for k, m in (("hue_sh", L <= t1), ("hue_mid", (L > t1) & (L <= t2)), ("hue_hi", L > t2)):
        r[k] = circ_hue(hue[m], sat[m])

    # glow falloff around the brightest blob
    Lb = blur(L, 3)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.hypot(yy - cy, xx - cx)
    rmax = int(0.25 * math.hypot(W, H))
    bins = np.clip(dist.astype(int), 0, rmax)
    prof = np.bincount(bins.ravel(), L.ravel(), rmax + 1) / np.maximum(
        np.bincount(bins.ravel(), None, rmax + 1), 1)
    prof = prof[:rmax]
    peak, bg = prof[0], prof.min()
    for frac, k in ((0.5, "glow50"), (0.25, "glow25"), (0.1, "glow10")):
        thr = bg + frac * (peak - bg)
        idx = np.argmax(prof < thr) if (prof < thr).any() else rmax
        r[k] = float(idx / W * 100)

    thirds = np.array_split(L, 3, axis=0)
    for name, part in zip(("haze_top", "haze_mid", "haze_bot"), thirds):
        r[name] = float(np.percentile(part, 95) - np.percentile(part, 5))
    r["haze_far_near"] = float(r["haze_top"] / max(r["haze_bot"], 1e-6))

    hp = L - blur(L, 1.5)
    bs = max(8, W // 40)
    stats = []
    smooth = blur(L, 4)
    for y in range(0, H - bs + 1, bs):
        for x in range(0, W - bs + 1, bs):
            blk = smooth[y:y + bs, x:x + bs]
            mean = L[y:y + bs, x:x + bs].mean()
            if 6 < mean < 245:
                stats.append((blk.std(), hp[y:y + bs, x:x + bs].std()))
    if stats:
        stats.sort()
        n = max(1, len(stats) // 10)
        r["grain"] = float(np.mean([s[1] for s in stats[:n]]))
    else:
        r["grain"] = 0.0

    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    r["detail"] = float(lap.var())

    cw, ch = int(W * 0.1), int(H * 0.1)
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(),
                              L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[int(H * 0.4):int(H * 0.6), int(W * 0.4):int(W * 0.6)]
    r["vignette"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return r


def grab(video, t, tmp):
    out = os.path.join(tmp, f"f_{t:.3f}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t}", "-i", video,
                    "-frames:v", "1", out], check=True)
    return out


def fmt(v):
    if isinstance(v, float) and math.isnan(v):
        return "nan"
    return f"{v:.3f}" if abs(v) < 10 else f"{v:.1f}"


def table(rows):
    names = list(rows)
    print("metric".ljust(14) + "".join(n[-18:].rjust(20) for n in names))
    for k in KEYS:
        print(k.ljust(14) + "".join(fmt(rows[n][k]).rjust(20) for n in names))


def compare(ref, mine, tol=0.10, ignore=()):
    """Return list of (key, ref, mine, diff%, ok)."""
    out = []
    for k in KEYS:
        if k in ignore:
            continue
        a, b = ref[k], mine[k]
        if k in HUE_KEYS:
            if math.isnan(a) or math.isnan(b):
                ok = math.isnan(a) and math.isnan(b)
                out.append((k, a, b, float("nan"), ok))
                continue
            d = abs((b - a + 180) % 360 - 180)
            out.append((k, a, b, d, d <= 10))
            continue
        # relative difference, with a small absolute floor so tiny values don't explode
        floor = {"bright90": 0.5, "dark05": 0.5, "sat": 0.02, "grain": 0.3,
                 "glow50": 0.5, "glow25": 0.5, "glow10": 0.5, "p1": 3, "p5": 3}.get(k, 1e-6)
        d = abs(b - a) / max(abs(a), floor)
        out.append((k, a, b, d * 100, d <= tol))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="*")
    ap.add_argument("--video")
    ap.add_argument("--times", default="")
    ap.add_argument("--width", type=int, default=898)
    ap.add_argument("--json")
    ap.add_argument("--compare", nargs=2, metavar=("REF_JSON", "MINE_JSON"))
    a = ap.parse_args()

    if a.compare:
        ref = json.load(open(a.compare[0]))
        mine = json.load(open(a.compare[1]))
        for name in ref:
            other = name if name in mine else list(mine)[list(ref).index(name)]
            print(f"== {name} vs {other}")
            for k, x, y, d, ok in compare(ref[name], mine[other]):
                print(f"  {k:14}{fmt(x):>10}{fmt(y):>10}{fmt(d):>9}  {'ok' if ok else 'OFF'}")
        return

    rows = {}
    with tempfile.TemporaryDirectory() as tmp:
        paths = list(a.frames)
        if a.video:
            for t in [float(x) for x in a.times.split(",") if x]:
                paths.append(grab(a.video, t, tmp))
        for p in paths:
            rows[os.path.basename(p)] = measure(load(p, a.width))
    table(rows)
    if a.json:
        json.dump(rows, open(a.json, "w"), indent=1)


if __name__ == "__main__":
    sys.exit(main())
