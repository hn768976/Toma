#!/usr/bin/env python3
"""measure-look.py - objective light / atmosphere / texture measurements for a frame.

Every frame is first resized (Lanczos) to a common analysis width (default 898 px,
the reference clips' width) so grain and detail numbers are comparable between a
low-res reference and a 1080p/4K render.

Usage
  measure-look.py frame1.png [frame2.png ...]           # print a table
  measure-look.py --video clip.mp4 --frames 0,60,120     # measure frames of a video
  measure-look.py ... --json out.json                    # also save numbers
  measure-look.py --compare ref.png mine.png out.png     # side-by-side | diff image

Requires numpy + Pillow only.
"""
import argparse
import json
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

ANALYSIS_W = 898


def load(path_or_img, width=ANALYSIS_W):
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    im = im.convert("RGB")
    if im.width != width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    return im


def video_frames(path, frames):
    out = []
    for n in frames:
        raw = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=eq(n\\,{n})", "-vsync", "0",
             "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
            capture_output=True, check=True).stdout
        import io
        out.append(Image.open(io.BytesIO(raw)).convert("RGB"))
    return out


def luma(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def hsv(rgb):
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.maximum(d, 1e-6)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, s


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return float("nan")
    a = np.deg2rad(h)
    return float(np.rad2deg(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)


def blur(arr, radius):
    """Separable Gaussian blur in float32 (sigma = radius), edge-padded."""
    r = int(np.ceil(radius * 3))
    x = np.arange(-r, r + 1, dtype=np.float32)
    k = np.exp(-0.5 * (x / radius) ** 2)
    k /= k.sum()
    a = np.pad(arr.astype(np.float32), ((r, r), (r, r)), mode="edge")
    a = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 1, a)
    a = np.apply_along_axis(lambda v: np.convolve(v, k, mode="valid"), 0, a)
    return a


def measure(img):
    im = load(img)
    rgb = np.asarray(im, dtype=np.float32) / 255.0
    L = luma(rgb)
    H, W = L.shape
    m = {}
    p = np.percentile(L, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], p):
        m[k] = float(v)
    m["mean"] = float(L.mean())
    m["pct_above_90"] = float((L > 0.9).mean() * 100)
    m["pct_below_05"] = float((L < 0.05).mean() * 100)

    hue, sat = hsv(rgb)
    m["mean_sat"] = float(sat.mean())
    lit = L > 0.05  # saturation of visible pixels only (near-black codec tint excluded)
    m["mean_sat_lit"] = float(sat[lit].mean()) if lit.any() else float("nan")
    q1, q2 = np.percentile(L, [33, 66])
    wsat = sat * (L > 0.02)
    m["hue_shadows"] = circ_mean_hue(hue[L <= q1], wsat[L <= q1])
    m["hue_mids"] = circ_mean_hue(hue[(L > q1) & (L <= q2)], wsat[(L > q1) & (L <= q2)])
    m["hue_highs"] = circ_mean_hue(hue[L > q2], wsat[L > q2])

    # glow falloff: radial profile around the brightest blurred blob
    Lb = blur(L, 6)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    rmax = int(min(W, H) * 0.5)
    prof = np.array([L[(rr >= r) & (rr < r + 2)].mean() if ((rr >= r) & (rr < r + 2)).any() else np.nan
                     for r in range(0, rmax, 2)])
    base = float(np.percentile(L, 5))
    peak = float(np.nanmax(prof[:3]))
    norm = (prof - base) / max(peak - base, 1e-6)
    for lvl in (0.5, 0.25, 0.1):
        idx = np.where(norm < lvl)[0]
        m[f"glow_r{int(lvl*100)}"] = float(idx[0] * 2 / W * 100) if len(idx) else float(rmax / W * 100)
    # (radii are % of frame width)

    # haze: contrast per third and near (border) vs far (centre)
    for name, sl in (("top", L[: H // 3]), ("mid", L[H // 3: 2 * H // 3]), ("bot", L[2 * H // 3:])):
        a, b = np.percentile(sl, [5, 95])
        m[f"contrast_{name}"] = float(b - a)
    centre = L[H // 3: 2 * H // 3, W // 3: 2 * W // 3]
    border = np.concatenate([L[: H // 6].ravel(), L[-H // 6:].ravel(), L[:, : W // 6].ravel(), L[:, -W // 6:].ravel()])
    m["contrast_far_centre"] = float(np.subtract(*np.percentile(centre, [95, 5])))
    m["contrast_near_border"] = float(np.subtract(*np.percentile(border, [95, 5])))

    # grain: std of high-pass in the flattest (non-black) blocks
    hp = L - blur(L, 1.5)
    lo = blur(L, 4)
    bs = 24
    stats = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            blk = lo[y:y + bs, x:x + bs]
            if blk.mean() < 0.06 or blk.mean() > 0.94:
                continue
            stats.append((blk.std(), hp[y:y + bs, x:x + bs].std()))
    if stats:
        stats.sort()
        n = max(1, len(stats) // 10)
        m["grain"] = float(np.median([s[1] for s in stats[:n]]) * 1000)  # x1000
    else:
        m["grain"] = 0.0

    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    m["detail_lapvar"] = float(lap.var() * 1000)  # x1000

    # vignette: corners vs centre
    c = int(min(H, W) * 0.15)
    corners = np.concatenate([L[:c, :c].ravel(), L[:c, -c:].ravel(), L[-c:, :c].ravel(), L[-c:, -c:].ravel()])
    m["vignette_ratio"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return m


KEYS = ["p1", "p5", "p50", "p95", "p99", "mean", "pct_above_90", "pct_below_05", "mean_sat", "mean_sat_lit",
        "hue_shadows", "hue_mids", "hue_highs", "glow_r50", "glow_r25", "glow_r10",
        "contrast_top", "contrast_mid", "contrast_bot", "contrast_far_centre", "contrast_near_border",
        "grain", "detail_lapvar", "vignette_ratio"]


def table(results, labels):
    w = max(len(k) for k in KEYS) + 2
    out = "measure".ljust(w) + "".join(l[:12].rjust(13) for l in labels) + "\n"
    for k in KEYS:
        out += k.ljust(w) + "".join(f"{r[k]:13.3f}" for r in results) + "\n"
    return out


def compare(ref, mine, outpath):
    a = load(ref, 898)
    b = load(mine, 898).resize(a.size, Image.LANCZOS)
    A = np.asarray(a, dtype=np.float32)
    B = np.asarray(b, dtype=np.float32)
    d = np.clip(np.abs(A - B) * 2, 0, 255).astype(np.uint8)
    canvas = Image.new("RGB", (a.width * 3 + 20, a.height), (40, 40, 40))
    canvas.paste(a, (0, 0))
    canvas.paste(b, (a.width + 10, 0))
    canvas.paste(Image.fromarray(d), (2 * a.width + 20, 0))
    canvas.save(outpath)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="*")
    ap.add_argument("--video")
    ap.add_argument("--frames", help="comma separated frame numbers (with --video)")
    ap.add_argument("--json")
    ap.add_argument("--compare", nargs=3, metavar=("REF", "MINE", "OUT"))
    args = ap.parse_args()
    if args.compare:
        compare(*args.compare)
        print("wrote", args.compare[2])
        return
    if args.video:
        fr = [int(x) for x in args.frames.split(",")]
        imgs = video_frames(args.video, fr)
        labels = [f"f{n}" for n in fr]
    else:
        imgs = args.images
        labels = [p.split("/")[-1] for p in args.images]
    if not imgs:
        ap.print_help()
        sys.exit(1)
    res = [measure(i) for i in imgs]
    mean = {k: float(np.nanmean([r[k] for r in res])) for k in KEYS}
    print(table(res + [mean], labels + ["MEAN"]))
    if args.json:
        with open(args.json, "w") as f:
            json.dump({"labels": labels, "frames": res, "mean": mean}, f, indent=1)


if __name__ == "__main__":
    main()
