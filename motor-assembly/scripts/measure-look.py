#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a video frame (numpy + Pillow only).

Usage
  python3 scripts/measure-look.py frame.png [frame2.png ...]          -> JSON per frame
  python3 scripts/measure-look.py --compare ref.png mine.png [-o out.png] [--label name]
        -> JSON with both measures + % differences, and a side-by-side
           (reference | yours | difference x4) image.
  python3 scripts/measure-look.py --video file.mp4 --times 0,3,6 ...   -> frames pulled with ffmpeg

Every frame is resized to the analysis size (898x506, the size of the reference clips)
with Lanczos before measuring, so a 1080p render and a 506p reference are compared at the
same scale (grain, detail and glow sizes are resolution dependent otherwise).
Distances (glow falloff) are reported as a fraction of frame height.
"""
import argparse
import json
import math
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageFilter

AW, AH = 898, 506


def load(path):
    im = Image.open(path).convert("RGB")
    if im.size != (AW, AH):
        im = im.resize((AW, AH), Image.LANCZOS)
    return im


def luminance(a):
    # a: float32 0..1 sRGB-encoded. Rec.709 luma on encoded values (what a viewer perceives)
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def rgb_to_hsv(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(-1)
    mn = a.min(-1)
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
    if w.sum() < 1e-6:
        return None
    ang = np.deg2rad(h)
    x = (np.cos(ang) * w).sum()
    y = (np.sin(ang) * w).sum()
    return float((math.degrees(math.atan2(y, x)) + 360) % 360)


def box_blur(x, r):
    if r <= 0:
        return x
    k = 2 * r + 1
    p = np.pad(x, r, mode="edge")
    c = p.cumsum(0).cumsum(1)
    c = np.pad(c, ((1, 0), (1, 0)))
    s = c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]
    return s / (k * k)


def gauss(x, r):
    # 3 box blurs ~ gaussian
    for _ in range(3):
        x = box_blur(x, r)
    return x


def measure(im):
    a = np.asarray(im).astype(np.float32) / 255.0
    L = luminance(a)
    H, W = L.shape
    out = {}
    pct = np.percentile(L, [1, 5, 50, 95, 99])
    out["lum_p1"], out["lum_p5"], out["lum_p50"], out["lum_p95"], out["lum_p99"] = [round(float(v), 4) for v in pct]
    out["pct_above_90"] = round(float((L > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((L < 0.05).mean() * 100), 3)

    h, s, v = rgb_to_hsv(a)
    out["mean_saturation"] = round(float(s.mean()), 4)
    t1, t2 = np.percentile(L, [33.3, 66.6])
    for name, m in (("shadow", L <= t1), ("mid", (L > t1) & (L <= t2)), ("highlight", L > t2)):
        hue = circ_mean_hue(h[m], s[m])
        out[f"hue_{name}"] = None if hue is None else round(hue, 1)

    # glow falloff: brightest blob (after 3px blur) -> radial profile
    Lb = gauss(L, 2)
    iy, ix = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - iy) ** 2 + (xx - ix) ** 2)
    maxr = int(min(H, W) * 0.5)
    prof = np.array([L[(rr >= r) & (rr < r + 1)].mean() if ((rr >= r) & (rr < r + 1)).any() else np.nan for r in range(maxr)])
    base = float(np.percentile(L, 50))
    peak = float(prof[0])
    res = {}
    for frac in (0.5, 0.25, 0.1):
        thr = base + frac * (peak - base)
        idx = np.where(prof <= thr)[0]
        res[frac] = (int(idx[0]) if len(idx) else maxr) / H
    out["glow_peak"] = round(peak, 4)
    out["glow_r50"] = round(res[0.5], 4)
    out["glow_r25"] = round(res[0.25], 4)
    out["glow_r10"] = round(res[0.1], 4)

    # haze: contrast per third
    for name, sl in (("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))):
        p = np.percentile(L[sl], [5, 95])
        out[f"contrast_{name}"] = round(float(p[1] - p[0]), 4)
    # near vs far: centre region vs the frame's edge band (generic depth proxy)
    cen = L[H // 4: 3 * H // 4, W // 4: 3 * W // 4]
    edge = np.concatenate([L[: H // 8].ravel(), L[-H // 8:].ravel(), L[:, : W // 8].ravel(), L[:, -W // 8:].ravel()])
    out["contrast_centre"] = round(float(np.percentile(cen, 95) - np.percentile(cen, 5)), 4)
    out["contrast_edges"] = round(float(np.percentile(edge, 95) - np.percentile(edge, 5)), 4)

    # grain: high-pass std in the flattest 10% of 16px blocks
    hp = L - gauss(L, 1)
    lp = gauss(L, 3)
    gy, gx = np.gradient(lp)
    gm = np.sqrt(gx ** 2 + gy ** 2)
    bs = 16
    stats = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            blk_mean = L[y:y + bs, x:x + bs].mean()
            if blk_mean < 0.02 or blk_mean > 0.98:
                continue
            stats.append((gm[y:y + bs, x:x + bs].mean(), hp[y:y + bs, x:x + bs].std()))
    stats.sort()
    n = max(1, len(stats) // 10)
    out["grain"] = round(float(np.median([s_[1] for s_ in stats[:n]])) * 1000, 3) if stats else None  # x1000

    # detail: Laplacian variance (x1000)
    lap = (np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1) - 4 * L)[1:-1, 1:-1]
    out["detail_lapvar"] = round(float(lap.var()) * 1000, 4)

    # vignette: corners / centre
    ch, cw = H // 10, W // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[int(H * 0.4): int(H * 0.6), int(W * 0.4): int(W * 0.6)]
    out["vignette_ratio"] = round(float(corners.mean() / max(centre.mean(), 1e-6)), 4)
    out["mean_rgb_hex"] = "#%02x%02x%02x" % tuple(int(round(c * 255)) for c in a.reshape(-1, 3).mean(0))
    return out


HUE_KEYS = {"hue_shadow", "hue_mid", "hue_highlight"}


def diff(ref, mine):
    d = {}
    for k, rv in ref.items():
        mv = mine.get(k)
        if isinstance(rv, (int, float)) and isinstance(mv, (int, float)):
            if k in HUE_KEYS:
                dd = (mv - rv + 180) % 360 - 180
                d[k] = {"ref": rv, "mine": mv, "delta_deg": round(dd, 1), "ok": abs(dd) <= 10}
            else:
                pct_ = (mv - rv) / abs(rv) * 100 if abs(rv) > 1e-9 else (0.0 if abs(mv) < 1e-9 else 999.0)
                d[k] = {"ref": rv, "mine": mv, "delta_pct": round(pct_, 1), "ok": abs(pct_) <= 10}
        else:
            d[k] = {"ref": rv, "mine": mv}
    return d


def side_by_side(ref_im, my_im, path):
    a = np.asarray(ref_im).astype(np.int16)
    b = np.asarray(my_im).astype(np.int16)
    dif = np.clip(np.abs(a - b) * 4, 0, 255).astype(np.uint8)
    out = Image.new("RGB", (AW * 3 + 20, AH), (40, 40, 40))
    out.paste(ref_im, (0, 0))
    out.paste(my_im, (AW + 10, 0))
    out.paste(Image.fromarray(dif), (2 * AW + 20, 0))
    out.save(path)


def grab(video, t, tmpdir):
    p = os.path.join(tmpdir, f"f_{t}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", p], check=True)
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="*")
    ap.add_argument("--compare", nargs=2, metavar=("REF", "MINE"))
    ap.add_argument("-o", "--out")
    ap.add_argument("--video")
    ap.add_argument("--times")
    a = ap.parse_args()
    if a.compare:
        r, m = load(a.compare[0]), load(a.compare[1])
        res = diff(measure(r), measure(m))
        if a.out:
            side_by_side(r, m, a.out)
        print(json.dumps(res, indent=1))
        return
    paths = list(a.frames)
    if a.video:
        td = tempfile.mkdtemp()
        paths += [grab(a.video, float(t), td) for t in a.times.split(",")]
    print(json.dumps({p: measure(load(p)) for p in paths}, indent=1))


if __name__ == "__main__":
    main()
