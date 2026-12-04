#!/usr/bin/env python3
"""measure-look.py - objective "look" numbers for a frame (light, atmosphere, texture).

Usage:
  measure-look.py IMAGE [IMAGE ...]                     # one or more stills
  measure-look.py VIDEO --times 0 2.5 5 7.5 9.9         # frames sampled from a video
  add --json to print machine-readable output, --width N to change the
  normalisation width (default 898 = the reference clips' width).

Every frame is resized (Lanczos) to the same width before measuring, so grain and
detail numbers are comparable between an 898 px reference and a 1920 px render.

Measures (all luminance values are Rec.709 luma of the sRGB values, 0..1):
  p1 p5 p50 p95 p99      luminance percentiles
  hi90 / lo05            % of pixels above 0.90 / below 0.05
  sat                    mean HSV saturation
  hue_sh/mid/hi          saturation-weighted circular mean hue (deg) of the darkest
                         25%, middle 50%, brightest 25% of pixels
  glow_r50/25/10         distance (fraction of frame width) from the brightest blurred
                         spot to where the radial profile falls to 50/25/10% of its
                         height above the frame's background level (p5)
  haze_top/mid/bot       contrast (p95-p5) in the top / middle / bottom thirds
  haze_left/ctr/right    contrast (p95-p5) in the left / centre / right thirds
  grain                  median std of a high-pass (img - gauss(1.5px)) inside the flattest
                         10% of 16x16 blocks (x1000)
  detail                 variance of the Laplacian over the whole frame (x1000)
  vignette               mean luma of the four corners (10% boxes) / centre (20% box)
"""
import argparse
import json
import subprocess
import sys

import numpy as np
from PIL import Image

KEYS = ["p1", "p5", "p50", "p95", "p99", "hi90", "lo05", "sat", "hue_sh", "hue_mid",
        "hue_hi", "glow_r50", "glow_r25", "glow_r10", "haze_top", "haze_mid", "haze_bot",
        "haze_left", "haze_ctr", "haze_right", "grain", "detail", "vignette"]


def load_frames(path, times, width):
    if times:
        out = []
        for t in times:
            raw = subprocess.run(
                ["ffmpeg", "-v", "error", "-ss", str(t), "-i", path, "-frames:v", "1",
                 "-f", "image2pipe", "-vcodec", "png", "-"],
                capture_output=True, check=True).stdout
            from io import BytesIO
            out.append((f"{path}@{t}s", Image.open(BytesIO(raw)).convert("RGB")))
    else:
        out = [(path, Image.open(path).convert("RGB"))]
    res = []
    for name, im in out:
        h = round(im.height * width / im.width)
        res.append((name, im.resize((width, h), Image.LANCZOS)))
    return res


def gauss(a, sigma):
    """Separable Gaussian blur of a float array (reflect padding)."""
    r = max(1, int(3 * sigma))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    p = np.pad(a, r, mode="reflect")
    p = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 1, p)
    p = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 0, p)
    return p


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return float("nan")
    a = h * 2 * np.pi
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    if abs(x) + abs(y) < 1e-9:
        return float("nan")
    return float((np.degrees(np.arctan2(y, x)) + 360) % 360)


def measure(im):
    rgb = np.asarray(im, dtype=np.float32) / 255.0
    H, W, _ = rgb.shape
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    m = {}
    for p in (1, 5, 50, 95, 99):
        m[f"p{p}"] = float(np.percentile(L, p))
    m["hi90"] = float((L > 0.9).mean() * 100)
    m["lo05"] = float((L < 0.05).mean() * 100)

    hsv = np.asarray(im.convert("HSV"), dtype=np.float32) / 255.0
    hue, sat = hsv[..., 0], hsv[..., 1]
    m["sat"] = float(sat.mean())
    q25, q75 = np.percentile(L, [25, 75])
    for key, mask in (("hue_sh", L <= q25), ("hue_mid", (L > q25) & (L < q75)), ("hue_hi", L >= q75)):
        m[key] = circ_mean_hue(hue[mask], sat[mask])

    # glow falloff around the brightest blurred spot
    sigma = max(2, W // 100)
    Lb = gauss(L, sigma)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    d = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    nb = 200
    maxd = d.max()
    bins = np.minimum((d / maxd * nb).astype(int), nb - 1)
    prof = np.bincount(bins.ravel(), Lb.ravel(), nb) / np.maximum(np.bincount(bins.ravel(), minlength=nb), 1)
    bg = m["p5"]
    peak = prof[0]
    for frac, key in ((0.5, "glow_r50"), (0.25, "glow_r25"), (0.10, "glow_r10")):
        thr = bg + (peak - bg) * frac
        idx = np.where(prof < thr)[0]
        r = (idx[0] + 0.5) / nb * maxd if len(idx) else maxd
        m[key] = float(r / W)

    def contrast(a):
        return float(np.percentile(a, 95) - np.percentile(a, 5))
    t3 = H // 3
    m["haze_top"], m["haze_mid"], m["haze_bot"] = contrast(L[:t3]), contrast(L[t3:2 * t3]), contrast(L[2 * t3:])
    w3 = W // 3
    m["haze_left"], m["haze_ctr"], m["haze_right"] = contrast(L[:, :w3]), contrast(L[:, w3:2 * w3]), contrast(L[:, 2 * w3:])

    # grain: high-pass std in the flattest blocks
    hp = L - gauss(L, 1.5)
    # flatness = no structure in the mid band (soft text, edges): rank blocks by the
    # std of a difference of Gaussians, which grain barely touches
    big = gauss(L, 4)
    mid = gauss(L, 1.2) - gauss(L, 5)
    bs = 16
    stats = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            stats.append((big[y:y + bs, x:x + bs].std() + 4 * mid[y:y + bs, x:x + bs].std(), y, x))
    stats.sort()
    sel = stats[: max(1, len(stats) // 10)]
    # median, not mean: a few "flat" blocks still hold a thin edge and would dominate a mean
    m["grain"] = float(np.median([hp[y:y + bs, x:x + bs].std() for _, y, x in sel]) * 1000)

    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    m["detail"] = float(lap.var() * 1000)

    ch, cw = max(1, H // 10), max(1, W // 10)
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    cy0, cx0 = H // 2 - H // 10, W // 2 - W // 10
    centre = L[cy0:cy0 + H // 5, cx0:cx0 + W // 5]
    m["vignette"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--times", nargs="*", type=float)
    ap.add_argument("--width", type=int, default=898)
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    rows = []
    for path in a.inputs:
        for name, im in load_frames(path, a.times, a.width):
            rows.append({"name": name, **measure(im)})
    if a.json:
        json.dump(rows, sys.stdout, indent=1)
        print()
        return
    print("measure      " + "  ".join(f"{r['name'][-22:]:>22}" for r in rows))
    for k in KEYS:
        print(f"{k:<12} " + "  ".join(f"{r[k]:>22.4f}" for r in rows))


if __name__ == "__main__":
    main()
