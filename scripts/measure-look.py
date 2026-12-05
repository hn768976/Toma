#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measures for a frame.

Usage:
  measure-look.py frame.png [frame2.png ...]            -> JSON per frame
  measure-look.py --compare ref.png mine.png [--skip hue]  -> table with % differences
  measure-look.py --video clip.mp4 --times 0,6,12 ...   -> measures frames at those times

Every frame is resized (Lanczos) to 768x432 before measuring, so grain and detail
values are comparable between sources of different resolution.
Requires numpy + Pillow only.
"""
import argparse, io, json, math, subprocess, sys
import numpy as np
from PIL import Image

W, H = 768, 432


def load(path_or_img):
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    im = im.convert("RGB")
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def frame_at(video, t):
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", video, "-frames:v", "1",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    return Image.open(io.BytesIO(p.stdout))


def box(a, r):
    """separable box blur, radius r, edge-clamped"""
    k = 2 * r + 1
    p = np.pad(a, ((r, r), (r, r)), mode="edge")
    c = np.cumsum(p, 0); c = np.vstack([np.zeros((1, c.shape[1])), c])
    v = (c[k:] - c[:-k]) / k
    c = np.cumsum(v, 1); c = np.hstack([np.zeros((c.shape[0], 1)), c])
    return (c[:, k:] - c[:, :-k]) / k


def gauss(a, r):
    for _ in range(3):
        a = box(a, r)
    return a


def hsv(rgb):
    mx = rgb.max(2); mn = rgb.min(2); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.where(d > 1e-9, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d > 1e-9, h * 60, 0)
    return h, s


def circ_mean(h, w):
    if w.sum() < 1e-9:
        return float("nan")
    a = np.deg2rad(h)
    return float(np.rad2deg(math.atan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)


def measure(rgb):
    lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    m = {}
    for p in (1, 5, 50, 95, 99):
        m[f"lum_p{p}"] = float(np.percentile(lum, p))
    m["pct_above_90"] = float((lum > 0.9).mean() * 100)
    m["pct_below_05"] = float((lum < 0.05).mean() * 100)
    h, s = hsv(rgb)
    m["mean_sat"] = float(s.mean())
    q1, q2 = np.percentile(lum, [33.3, 66.6])
    m["hue_shadows"] = circ_mean(h[lum <= q1], s[lum <= q1])
    m["hue_mids"] = circ_mean(h[(lum > q1) & (lum <= q2)], s[(lum > q1) & (lum <= q2)])
    m["hue_highlights"] = circ_mean(h[lum > q2], s[lum > q2])

    # glow falloff around the brightest smoothed region (distance in % of frame width)
    sm = gauss(lum, 4)
    y0, x0 = np.unravel_index(sm.argmax(), sm.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - y0, xx - x0)
    base = float(np.percentile(sm, 20)); peak = float(sm[y0, x0])
    prof = []
    for r in range(0, W):
        ring = (rr >= r) & (rr < r + 1)
        if not ring.any():
            break
        prof.append(sm[ring].mean())
    prof = np.array(prof)
    for f, name in ((0.5, "glow_r50"), (0.25, "glow_r25"), (0.1, "glow_r10")):
        thr = base + (peak - base) * f
        idx = np.argmax(prof < thr) if (prof < thr).any() else len(prof)
        m[name] = float(idx / W * 100)
    m["glow_peak"] = peak

    # haze: contrast by thirds (near = bottom, far = top)
    for i, n in enumerate(("top", "mid", "bottom")):
        band = lum[i * H // 3:(i + 1) * H // 3]
        m[f"contrast_{n}"] = float(np.percentile(band, 95) - np.percentile(band, 5))
    m["near_far_ratio"] = m["contrast_bottom"] / max(m["contrast_top"], 1e-6)

    # grain: std of a high-pass in the flattest 10% of 24px blocks
    hp = lum - box(lum, 1)
    low = gauss(lum, 6)
    gy, gx = np.gradient(low)
    flat = np.hypot(gx, gy)
    bs = 24; scores = []
    for by in range(0, H - bs + 1, bs):
        for bx in range(0, W - bs + 1, bs):
            scores.append((flat[by:by + bs, bx:bx + bs].mean() + np.abs(hp[by:by + bs, bx:bx + bs]).mean() * 0.0,
                           by, bx))
    scores.sort()
    sel = scores[:max(1, len(scores) // 10)]
    m["grain"] = float(np.mean([hp[by:by + bs, bx:bx + bs].std() for _, by, bx in sel]))

    # detail: Laplacian variance
    lap = (-4 * lum[1:-1, 1:-1] + lum[:-2, 1:-1] + lum[2:, 1:-1] + lum[1:-1, :-2] + lum[1:-1, 2:])
    m["detail_lapvar"] = float(lap.var() * 1e4)

    # vignette: corners / centre
    c = 0.1; ch, cw = int(H * c), int(W * c)
    corners = np.mean([lum[:ch, :cw].mean(), lum[:ch, -cw:].mean(), lum[-ch:, :cw].mean(), lum[-ch:, -cw:].mean()])
    centre = lum[int(H * .4):int(H * .6), int(W * .4):int(W * .6)].mean()
    m["vignette"] = float(corners / max(centre, 1e-6))
    return m


HUE = ("hue_shadows", "hue_mids", "hue_highlights")


def diff(ref, mine, key):
    a, b = ref[key], mine[key]
    if key in HUE:
        d = (b - a + 180) % 360 - 180
        return d, abs(d) <= 10
    if key in ("pct_above_90", "pct_below_05"):
        # percentages near zero: compare in absolute points with a 1-point floor
        d = b - a
        return d, abs(d) <= max(1.0, 0.1 * abs(a))
    d = (b - a) / max(abs(a), 1e-6) * 100
    return d, abs(d) <= 10


def compare(ref, mine, skip=()):
    rows = []
    for k in ref:
        if any(s in k for s in skip):
            continue
        d, ok = diff(ref, mine, k)
        rows.append((k, ref[k], mine[k], d, ok))
    return rows


def print_table(rows, out=sys.stdout):
    print(f"{'measure':16s} {'ref':>9s} {'mine':>9s} {'diff':>9s}  ok", file=out)
    for k, a, b, d, ok in rows:
        unit = "°" if k in HUE else ("pt" if k.startswith("pct") else "%")
        print(f"{k:16s} {a:9.4f} {b:9.4f} {d:8.1f}{unit:2s} {'✓' if ok else '✗'}", file=out)
    print(f"within target: {sum(r[4] for r in rows)}/{len(rows)}", file=out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--compare", nargs=2)
    ap.add_argument("--video")
    ap.add_argument("--times")
    ap.add_argument("--skip", default="")
    a = ap.parse_args()
    skip = [s for s in a.skip.split(",") if s]
    if a.compare:
        print_table(compare(measure(load(a.compare[0])), measure(load(a.compare[1])), skip))
        return
    res = {}
    if a.video:
        for t in a.times.split(","):
            res[f"{a.video}@{t}"] = measure(load(frame_at(a.video, float(t))))
    for f in a.files:
        res[f] = measure(load(f))
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
