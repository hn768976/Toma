#!/usr/bin/env python3
"""measure-look.py: objective light / atmosphere / texture numbers for a frame.

Usage
  python3 measure-look.py FRAME.png [FRAME2.png ...]          -> JSON per frame
  python3 measure-look.py --compare REF.png MINE.png [--out side.png]
        -> table of every measure (ref, mine, diff %), plus an optional
           side-by-side image: reference | mine | difference (x4).

Every frame is resized (Lanczos) to a common analysis width (default 898 px,
the width of the reference previews) so distances, grain and detail are
comparable between a 898 px reference and a 1920/3840 px render.
Needs numpy + Pillow only.
"""
import argparse
import json
import math
import sys

import numpy as np
from PIL import Image, ImageFilter

ANALYSIS_W = 898


def load(path, width=ANALYSIS_W):
    im = Image.open(path).convert("RGB")
    if im.width != width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    return np.asarray(im, dtype=np.float64) / 255.0


def luma(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def hsv(rgb):
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0.0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d < 1e-6, 0, h) * 60.0
    return h, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-9:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum()
    y = (np.sin(a) * w).sum()
    return float(np.rad2deg(math.atan2(y, x)) % 360)


def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    # float-precision gaussian via PIL on 16-bit would be nicer; 8-bit is ok
    # for structure; for grain we use a float box filter instead.
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float64) / 255.0


def box(a, k):
    # separable float box blur, kernel size k (odd)
    pad = k // 2
    p = np.pad(a, pad, mode="reflect")
    c = np.cumsum(np.cumsum(p, axis=0), axis=1)
    c = np.pad(c, ((1, 0), (1, 0)))
    H, W = a.shape
    s = c[k:k + H, k:k + W] - c[0:H, k:k + W] - c[k:k + H, 0:W] + c[0:H, 0:W]
    return s / (k * k)


def measure(rgb):
    Y = luma(rgb)
    H, W = Y.shape
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f"luma_p{p}"] = float(np.percentile(Y, p))
    out["mean_luma"] = float(Y.mean())
    out["pct_above_90"] = float((Y > 0.9).mean() * 100)
    out["pct_below_5"] = float((Y < 0.05).mean() * 100)

    h, s, v = hsv(rgb)
    out["mean_saturation"] = float(s.mean())
    # saturation of pixels that actually carry light (ignores the black void)
    lit = Y > 0.05
    out["mean_saturation_lit"] = float(s[lit].mean()) if lit.any() else 0.0
    bands = {"shadows": (0.02, 0.15), "midtones": (0.15, 0.6), "highlights": (0.6, 1.01)}
    for name, (lo, hi) in bands.items():
        m = (Y >= lo) & (Y < hi)
        out[f"hue_{name}"] = circ_mean_hue(h[m], s[m]) if m.any() else None
        out[f"pct_{name}"] = float(m.mean() * 100)

    # glow falloff around the brightest element (on a lightly blurred luma)
    Yb = blur(Y, 1.5)
    cy, cx = np.unravel_index(np.argmax(Yb), Yb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2).astype(int)
    rmax = min(80, int(rr.max()))
    prof = np.array([Y[rr == r].mean() if (rr == r).any() else 0 for r in range(rmax)])
    bg = float(np.median(Y))
    peak = prof[0] - bg
    for f in (0.5, 0.25, 0.1):
        idx = np.where(prof - bg < peak * f)[0]
        out[f"glow_r{int(f*100)}_px"] = float(idx[0]) if len(idx) else float(rmax)
    out["glow_peak"] = float(prof[0])

    # haze / depth fade: contrast per third
    for name, sl in (("top", Y[: H // 3]), ("middle", Y[H // 3: 2 * H // 3]), ("bottom", Y[2 * H // 3:])):
        out[f"contrast_{name}"] = float(np.percentile(sl, 95) - np.percentile(sl, 5))
    for name, sl in (("left", Y[:, : W // 3]), ("centre", Y[:, W // 3: 2 * W // 3]), ("right", Y[:, 2 * W // 3:])):
        out[f"contrast_{name}"] = float(np.percentile(sl, 95) - np.percentile(sl, 5))

    # grain: std of a high-pass in the flattest non-black blocks
    hp = Y - box(Y, 5)
    lo = box(Y, 9)
    bs = 24
    cands = []
    for by in range(0, H - bs, bs):
        for bx in range(0, W - bs, bs):
            blk = lo[by:by + bs, bx:bx + bs]
            mu = blk.mean()
            if 0.02 < mu < 0.9:
                cands.append((blk.std() / max(mu, 1e-3), by, bx, mu))
    cands.sort()
    if cands:
        g = [hp[by:by + bs, bx:bx + bs].std() for _, by, bx, _ in cands[:12]]
        out["grain_std"] = float(np.median(g))
    else:
        out["grain_std"] = 0.0
    # grain in the darkest areas (should be ~0 on pure black)
    dark = Y < 0.03
    out["grain_std_dark"] = float(hp[dark].std()) if dark.sum() > 100 else 0.0

    # detail: Laplacian variance
    lap = (-4 * Y[1:-1, 1:-1] + Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:])
    out["laplacian_var"] = float(lap.var() * 1e4)

    # vignette: corners vs centre
    cw, ch = W // 10, H // 10
    corners = np.concatenate([Y[:ch, :cw].ravel(), Y[:ch, -cw:].ravel(), Y[-ch:, :cw].ravel(), Y[-ch:, -cw:].ravel()])
    centre = Y[2 * H // 5: 3 * H // 5, 2 * W // 5: 3 * W // 5]
    out["vignette_ratio"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return out


def fmt(v):
    if v is None:
        return "  -   "
    return f"{v:8.4f}"


def compare(ref_p, mine_p, out_img=None, skip=()):
    a, b = load(ref_p), load(mine_p)
    ma, mb = measure(a), measure(b)
    rows = []
    for k in ma:
        va, vb = ma[k], mb[k]
        if va is None or vb is None:
            d = None
        elif k.startswith("hue_"):
            d = ((vb - va + 180) % 360) - 180
        else:
            d = (vb - va) / max(abs(va), 1e-3) * 100
        rows.append((k, va, vb, d))
    if out_img:
        h = min(a.shape[0], b.shape[0])
        a2, b2 = a[:h], b[:h]
        diff = np.clip(np.abs(a2 - b2) * 4, 0, 1)
        side = np.concatenate([a2, b2, diff], axis=1)
        Image.fromarray((side * 255).astype(np.uint8)).save(out_img)
    return ma, mb, rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="+")
    ap.add_argument("--compare", action="store_true")
    ap.add_argument("--out")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args()
    if args.compare:
        ma, mb, rows = compare(args.frames[0], args.frames[1], args.out)
        if args.json:
            print(json.dumps({"ref": ma, "mine": mb}, indent=1))
            return
        print(f"{'measure':22s} {'ref':>8s} {'mine':>8s} {'diff':>9s}")
        for k, va, vb, d in rows:
            unit = "°" if k.startswith("hue_") else "%"
            ds = "  -" if d is None else f"{d:+8.1f}{unit}"
            print(f"{k:22s} {fmt(va)} {fmt(vb)} {ds}")
        return
    res = {p: measure(load(p)) for p in args.frames}
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    sys.exit(main())
