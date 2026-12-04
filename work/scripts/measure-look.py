#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a frame (or frames).

Usage:
  measure-look.py frame.png [frame2.png ...]            -> table on stdout
  measure-look.py --json out.json frame.png [...]       -> also write JSON
  measure-look.py --video clip.mp4 --times 0.5,2,5 ...  -> grab frames with ffmpeg first

Every frame is resized to 960x540 (Lanczos) before measuring, so references and
renders at any resolution are comparable. Distances are fractions of frame width.
"""
import argparse, json, subprocess, sys, tempfile, os
import numpy as np
from PIL import Image, ImageFilter

W, H = 960, 540


def load(path):
    im = Image.open(path).convert("RGB").resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def luma(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d < 1e-6, 0, h) * 60.0
    return h, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    if np.hypot(x, y) / w.sum() < 0.05:
        return None  # hue not defined (neutral)
    return float(np.rad2deg(np.arctan2(y, x)) % 360)


def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float64) / 255.0


def blur_f(a, sigma):
    # separable float gaussian blur (numpy only), reflect padding
    rad = int(np.ceil(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-rad, rad + 1) / sigma) ** 2); k /= k.sum()
    p = np.pad(a, rad, mode="reflect")
    t = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(2 * rad + 1))
    t = sum(k[i] * t[i:i + a.shape[0], :] for i in range(2 * rad + 1))
    return t


def glow_falloff(L):
    sm = blur_f(L, 2)
    cy, cx = np.unravel_index(np.argmax(sm), sm.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - cy, xx - cx)
    bg = np.percentile(L, 20)
    peak = sm[cy, cx]
    out = {}
    rmax = 300
    prof = []
    for r in range(0, rmax):
        m = (rr >= r) & (rr < r + 1)
        prof.append(np.median(L[m]) if m.any() else bg)
    prof = np.array(prof)
    span = max(peak - bg, 1e-6)
    for lvl in (0.5, 0.25, 0.1):
        idx = np.where(prof - bg <= span * lvl)[0]
        out[f"glow_r{int(lvl*100)}"] = float(idx[0] / W) if len(idx) else float(rmax / W)
    out["glow_peak"] = float(peak)
    out["glow_xy"] = [float(cx / W), float(cy / H)]
    return out


def grain(L):
    hp = L - blur_f(L, 2.0)
    smooth = blur_f(L, 3.0)
    gy, gx = np.gradient(smooth)
    struct = np.hypot(gx, gy)
    vals = []
    B = 24
    for y in range(0, H - B, B):
        for x in range(0, W - B, B):
            m = smooth[y:y + B, x:x + B].mean()
            if 0.03 < m < 0.7:
                vals.append((struct[y:y + B, x:x + B].mean(), hp[y:y + B, x:x + B].std()))
    if not vals:
        return 0.0
    vals.sort(key=lambda v: v[0])
    k = max(1, len(vals) // 10)
    return float(np.median([v[1] for v in vals[:k]]))


def laplacian_var(L):
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    return float(lap.var() * 1e4)


def measure(path):
    rgb = load(path)
    L = luma(rgb)
    h, s, v = hsv(rgb)
    r = {}
    for p in (1, 5, 50, 95, 99):
        r[f"L_p{p}"] = float(np.percentile(L, p))
    r["pct_above_90"] = float((L > 0.9).mean() * 100)
    r["pct_below_5"] = float((L < 0.05).mean() * 100)
    r["mean_sat"] = float(s.mean())
    sh = L < 0.15; mid = (L >= 0.15) & (L < 0.5); hi = L >= 0.5
    r["hue_shadows"] = circ_mean_hue(h[sh], s[sh] * v[sh]) if sh.any() else None
    r["hue_mids"] = circ_mean_hue(h[mid], s[mid] * v[mid]) if mid.any() else None
    r["hue_highs"] = circ_mean_hue(h[hi], s[hi] * v[hi]) if hi.any() else None
    r.update(glow_falloff(L))
    thirds = [L[:H // 3], L[H // 3:2 * H // 3], L[2 * H // 3:]]
    for name, t in zip(("top", "mid", "bot"), thirds):
        r[f"contrast_{name}"] = float(np.percentile(t, 95) - np.percentile(t, 5))
    r["haze_near_far"] = float(r["contrast_bot"] / max(r["contrast_top"], 1e-4))
    r["grain"] = grain(L)
    r["detail_lapvar"] = laplacian_var(L)
    cw, ch = W // 10, H // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    center = L[2 * H // 5:3 * H // 5, 2 * W // 5:3 * W // 5]
    r["vignette_corner_center"] = float(corners.mean() / max(center.mean(), 1e-4))
    return r


def grab(video, t, outdir):
    p = os.path.join(outdir, f"t{t:.3f}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", p], check=True)
    return p


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames", nargs="*")
    ap.add_argument("--video")
    ap.add_argument("--times")
    ap.add_argument("--json")
    a = ap.parse_args()
    paths = list(a.frames)
    tmp = None
    if a.video:
        tmp = tempfile.mkdtemp()
        paths += [grab(a.video, float(t), tmp) for t in a.times.split(",")]
    res = {os.path.basename(p) if not a.video else p: measure(p) for p in paths}
    if a.video:
        res = {f"{a.video}@{t}": v for t, v in zip(a.times.split(","), res.values())}
    keys = list(next(iter(res.values())).keys())
    print("metric".ljust(24) + "".join(k[-18:].rjust(20) for k in res))
    for k in keys:
        row = k.ljust(24)
        for v in res.values():
            x = v[k]
            if isinstance(x, list):
                s = f"({x[0]:.2f},{x[1]:.2f})"
            elif x is None:
                s = "n/a"
            else:
                s = f"{x:.4f}"
            row += s.rjust(20)
        print(row)
    if a.json:
        with open(a.json, "w") as f:
            json.dump(res, f, indent=1)


if __name__ == "__main__":
    main()
