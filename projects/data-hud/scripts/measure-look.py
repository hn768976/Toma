#!/usr/bin/env python3
"""measure-look.py - objective light / atmosphere / texture measures for a frame.

Usage:
  python3 scripts/measure-look.py frame.png [frame2.png ...] [--ref ref.png] [--json]
  python3 scripts/measure-look.py --video clip.mp4 --times 0,4,8 [--ref-video ref.mp4]

Every image is first brought to a common analysis size: if --ref / --ref-video is
given, candidates are centre-cropped to the reference aspect and resized to the
reference resolution, so grain / detail numbers are comparable.  Otherwise images
are resized to 900 px wide.

Only numpy + Pillow are used.
"""
import argparse
import json
import subprocess
import sys
import tempfile
import os

import numpy as np
from PIL import Image, ImageFilter

ANALYSIS_W = 900


def load(path):
    return Image.open(path).convert("RGB")


def crop_to_aspect(img, aspect):
    w, h = img.size
    cur = w / h
    if abs(cur - aspect) < 1e-3:
        return img
    if cur > aspect:  # too wide -> crop sides
        nw = int(round(h * aspect))
        x0 = (w - nw) // 2
        return img.crop((x0, 0, x0 + nw, h))
    nh = int(round(w / aspect))
    y0 = (h - nh) // 2
    return img.crop((0, y0, w, y0 + nh))


def normalise(img, ref_size=None):
    if ref_size is not None:
        rw, rh = ref_size
        img = crop_to_aspect(img, rw / rh)
        return img.resize((rw, rh), Image.LANCZOS)
    w, h = img.size
    return img.resize((ANALYSIS_W, int(round(h * ANALYSIS_W / w))), Image.LANCZOS)


def srgb_to_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def circ_mean_hue(h, wgt):
    """h in degrees, weights -> circular mean in degrees (None if no weight)."""
    if wgt.sum() < 1e-6:
        return None
    a = np.deg2rad(h)
    s = (np.sin(a) * wgt).sum()
    c = (np.cos(a) * wgt).sum()
    return float((np.rad2deg(np.arctan2(s, c)) + 360) % 360)


def measure(img):
    rgb = np.asarray(img).astype(np.float64) / 255.0
    H, W, _ = rgb.shape
    # Rec.709 luma on gamma-encoded values (perceptual brightness 0..1)
    Y = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {}
    p = np.percentile(Y, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], p):
        out["lum_" + k] = round(float(v), 4)
    out["lum_mean"] = round(float(Y.mean()), 4)
    out["pct_above_90"] = round(float((Y > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((Y < 0.05).mean() * 100), 2)

    # saturation / hue (HSV)
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    delta = mx - mn
    sat = np.where(mx > 1e-6, delta / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    hue = np.zeros_like(mx)
    d = np.maximum(delta, 1e-9)
    hue = np.where(mx == r, ((g - b) / d) % 6, hue)
    hue = np.where(mx == g, (b - r) / d + 2, hue)
    hue = np.where(mx == b, (r - g) / d + 4, hue)
    hue = hue * 60.0
    visible = Y > 0.02  # ignore pure black for saturation stats
    out["mean_saturation"] = round(float(sat[visible].mean()) if visible.any() else 0.0, 4)
    bands = {"shadows": (0.02, 0.15), "midtones": (0.15, 0.5), "highlights": (0.5, 1.01)}
    for name, (lo, hi) in bands.items():
        m = (Y >= lo) & (Y < hi)
        hv = circ_mean_hue(hue[m], (sat * delta)[m]) if m.any() else None
        out["hue_" + name] = None if hv is None else round(hv, 1)
        out["pct_" + name] = round(float(m.mean() * 100), 2)

    # glow falloff around brightest element (on a blurred luma)
    Yimg = Image.fromarray((Y * 255).astype(np.uint8))
    Yb = np.asarray(Yimg.filter(ImageFilter.GaussianBlur(radius=max(2, W / 300)))).astype(np.float64) / 255
    cy, cx = np.unravel_index(np.argmax(Yb), Yb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    maxr = int(min(W, H) * 0.35)
    prof = np.array([Y[(dist >= rr) & (dist < rr + 1)].mean() for rr in range(maxr)])
    bg = float(np.percentile(Y, 10))
    peak = prof[0]
    for frac in (0.5, 0.25, 0.1):
        thr = bg + (peak - bg) * frac
        idx = np.where(prof < thr)[0]
        out[f"glow_r{int(frac*100)}"] = round(float(idx[0] / W) if len(idx) else float(maxr / W), 4)
    out["glow_peak"] = round(float(peak), 4)

    # haze: contrast per third (top = far, bottom = near for both our scenes)
    for name, (a, bb) in {"top": (0, H // 3), "mid": (H // 3, 2 * H // 3), "bot": (2 * H // 3, H)}.items():
        seg = Y[a:bb]
        out["contrast_" + name] = round(float(np.percentile(seg, 95) - np.percentile(seg, 5)), 4)
    out["far_near_contrast_ratio"] = round(out["contrast_top"] / max(out["contrast_bot"], 1e-4), 3)

    # grain: std of high-pass in the flattest, non-black blocks
    Yb2 = np.asarray(Yimg.filter(ImageFilter.GaussianBlur(radius=2))).astype(np.float64) / 255
    hp = Y - Yb2
    bs = 16
    stats = []
    for y0 in range(0, H - bs, bs):
        for x0 in range(0, W - bs, bs):
            blk = Yb2[y0:y0 + bs, x0:x0 + bs]
            if blk.mean() < 0.03 or blk.mean() > 0.6:
                continue
            stats.append((blk.std(), hp[y0:y0 + bs, x0:x0 + bs].std()))
    if stats:
        stats.sort(key=lambda t: t[0])
        n = max(1, len(stats) // 10)
        # median of the flattest 10 % (robust to the odd edge block)
        out["grain_std"] = round(float(np.median([s[1] for s in stats[:n]]) * 255), 3)
    else:
        out["grain_std"] = 0.0

    # detail: Laplacian variance (in 0..255 units)
    Y255 = Y * 255
    lap = (-4 * Y255[1:-1, 1:-1] + Y255[:-2, 1:-1] + Y255[2:, 1:-1] + Y255[1:-1, :-2] + Y255[1:-1, 2:])
    out["laplacian_var"] = round(float(lap.var()), 2)

    # vignette: corners / centre
    ch, cw = int(H * 0.15), int(W * 0.15)
    corners = np.concatenate([Y[:ch, :cw].ravel(), Y[:ch, -cw:].ravel(), Y[-ch:, :cw].ravel(), Y[-ch:, -cw:].ravel()])
    centre = Y[H // 2 - ch // 2:H // 2 + ch // 2, W // 2 - cw // 2:W // 2 + cw // 2]
    out["vignette_ratio"] = round(float(corners.mean() / max(centre.mean(), 1e-4)), 3)
    return out


def grab(video, t, tmpdir):
    p = os.path.join(tmpdir, f"f_{os.path.basename(video)}_{t}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", p], check=True)
    return p


def compare(ref, cand):
    rows = []
    for k, rv in ref.items():
        cv = cand.get(k)
        if rv is None or cv is None:
            rows.append((k, rv, cv, None))
            continue
        if k.startswith("hue_"):
            dd = (cv - rv + 180) % 360 - 180
            rows.append((k, rv, cv, f"{dd:+.1f}deg"))
        else:
            rel = (cv - rv) / rv * 100 if abs(rv) > 1e-6 else float("nan")
            rows.append((k, rv, cv, f"{rel:+.1f}%"))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="*")
    ap.add_argument("--ref")
    ap.add_argument("--video")
    ap.add_argument("--ref-video")
    ap.add_argument("--times", default="")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()

    tmp = tempfile.mkdtemp()
    results = {}
    if a.video:
        times = [float(t) for t in a.times.split(",") if t]
        for t in times:
            ref_size = None
            if a.ref_video:
                rimg = load(grab(a.ref_video, t, tmp))
                ref_size = rimg.size
                results[f"ref@{t}"] = measure(rimg)
            results[f"cand@{t}"] = measure(normalise(load(grab(a.video, t, tmp)), ref_size))
    else:
        ref_size = None
        if a.ref:
            rimg = load(a.ref)
            ref_size = rimg.size
            results["ref"] = measure(rimg)
        for pth in a.images:
            results[pth] = measure(normalise(load(pth), ref_size))
    if a.json:
        print(json.dumps(results, indent=1))
        return
    keys = list(next(iter(results.values())).keys())
    names = list(results.keys())
    print("measure".ljust(26) + "".join(n[-22:].rjust(24) for n in names))
    for k in keys:
        print(k.ljust(26) + "".join(str(results[n][k]).rjust(24) for n in names))


if __name__ == "__main__":
    sys.exit(main())
