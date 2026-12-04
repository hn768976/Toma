#!/usr/bin/env python3
"""measure-look.py: objective look measurements for one or more frames.

Usage:
  python3 measure-look.py IMAGE [IMAGE ...]            # PNG/JPG frames
  python3 measure-look.py --video FILE --times 1,5,9    # frames grabbed with ffmpeg
  add --json to print machine-readable output, --width N to change analysis width.

Every frame is resampled (Lanczos) to a common analysis size (default 898 px wide,
the width of the reference clips) so that grain/detail numbers are comparable
between a small reference and a 1080p/4K render.

Measures (luminance = Rec.709 luma of the sRGB-encoded values, 0..1):
  p1 p5 p50 p95 p99      luminance percentiles
  hi90 lo05              % of pixels with luma > 0.90 / < 0.05
  sat                    mean HSV saturation
  hue_sh hue_mid hue_hi  saturation-weighted circular-mean hue (deg) of shadows
                         (luma < p33), midtones (p33..p66), highlights (> p66)
  glow50 glow25 glow10   distance (fraction of frame height) from the brightest
                         element at which the ring-averaged luma, above the p5
                         background, falls to 50 / 25 / 10 % of its peak
  haze_top haze_mid haze_bot  contrast (p95 - p5) in the horizontal thirds
  haze_near haze_far     contrast in the centre box (middle 50%) vs. the border
  grain                  std of a high-pass (img - gauss(1.0px)) in the flattest
                         non-black 32x32 blocks (x1000)
  detail                 variance of the Laplacian over the frame (x1000)
  vignette               mean corner luma / mean centre luma
  --exclude x0,y0,x1,y1  leaves a rectangle (e.g. a stock watermark) out of every measure
"""
import argparse, json, subprocess, sys, os
import numpy as np
from PIL import Image

KEYS = ["p1", "p5", "p50", "p95", "p99", "hi90", "lo05", "sat",
        "hue_sh", "hue_mid", "hue_hi", "glow50", "glow25", "glow10",
        "haze_top", "haze_mid", "haze_bot", "haze_near", "haze_far",
        "grain", "detail", "vignette"]
HUE_KEYS = {"hue_sh", "hue_mid", "hue_hi"}


def load(img, width):
    img = img.convert("RGB")
    if img.width != width:
        h = round(img.height * width / img.width)
        img = img.resize((width, h), Image.LANCZOS)
    return np.asarray(img).astype(np.float64) / 255.0


def gauss(a, sigma):
    """Separable Gaussian blur (numpy only, reflect padding)."""
    r = max(1, int(np.ceil(3 * sigma)))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    out = a
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]; pad[axis] = (r, r)
        p = np.pad(out, pad, mode="reflect")
        acc = np.zeros_like(out)
        n = out.shape[axis]
        for i, w in enumerate(k):
            acc += w * (p[i:i + n] if axis == 0 else p[:, i:i + n])
        out = acc
    return out


def circ_mean_deg(h, w):
    if w.sum() < 1e-9:
        return float("nan")
    ang = h * 2 * np.pi
    s = (np.sin(ang) * w).sum(); c = (np.cos(ang) * w).sum()
    return float((np.degrees(np.arctan2(s, c)) + 360) % 360)


def measure(rgb, exclude=None):
    H, W, _ = rgb.shape
    ex = np.zeros((H, W), bool)
    if exclude:
        x0, y0, x1, y1 = exclude
        ex[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    L = 0.2126 * r + 0.7152 * g + 0.0722 * b
    out = {}
    K = ~ex  # pixels that count
    for p in (1, 5, 50, 95, 99):
        out[f"p{p}"] = float(np.percentile(L[K], p))
    out["hi90"] = float((L[K] > 0.9).mean() * 100)
    out["lo05"] = float((L[K] < 0.05).mean() * 100)
    mx = rgb.max(-1); mn = rgb.min(-1)
    sat = np.where(mx > 1e-6, (mx - mn) / np.maximum(mx, 1e-6), 0)
    out["sat"] = float(sat[K].mean())
    # hue 0..1
    d = np.maximum(mx - mn, 1e-9)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) / 6.0
    q33, q66 = np.percentile(L[K], [33, 66])
    wgt = sat * (mx - mn > 0.01) * K
    out["hue_sh"] = circ_mean_deg(hue[L <= q33], wgt[L <= q33])
    out["hue_mid"] = circ_mean_deg(hue[(L >= q33) & (L <= q66)], wgt[(L >= q33) & (L <= q66)])
    out["hue_hi"] = circ_mean_deg(hue[L > q66], wgt[L > q66])
    # glow falloff from brightest element
    Lb = gauss(L, H * 0.01)
    Lb[ex] = -1.0
    y0, x0 = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    dist = np.hypot(yy - y0, xx - x0) / H
    bg = out["p5"]
    bins = np.arange(0, 1.0, 0.005)
    idx = np.digitize(dist, bins)
    prof = np.array([L[(idx == i) & K].mean() if ((idx == i) & K).any() else np.nan for i in range(1, len(bins))])
    prof = prof - bg
    peak = prof[0]
    for frac, key in ((0.5, "glow50"), (0.25, "glow25"), (0.10, "glow10")):
        below = np.nonzero(prof < peak * frac)[0]
        out[key] = float(bins[below[0]]) if len(below) else 1.0
    # haze
    t = H // 3
    for name, sl in (("haze_top", slice(0, t)), ("haze_mid", slice(t, 2 * t)), ("haze_bot", slice(2 * t, H))):
        v = L[sl][K[sl]]
        out[name] = float(np.percentile(v, 95) - np.percentile(v, 5))
    cm = np.zeros_like(L, bool); cm[H // 4:3 * H // 4, W // 4:3 * W // 4] = True
    out["haze_near"] = float(np.percentile(L[cm & K], 95) - np.percentile(L[cm & K], 5))
    out["haze_far"] = float(np.percentile(L[~cm & K], 95) - np.percentile(L[~cm & K], 5))
    # grain: high-pass std in flattest non-black blocks
    hp = L - gauss(L, 1.0)
    lowf = gauss(L, 3.0)
    gy, gx = np.gradient(lowf)
    gm = np.hypot(gx, gy)
    bs = 32; cand = []
    for by in range(0, H - bs + 1, bs):
        for bx in range(0, W - bs + 1, bs):
            blk = L[by:by + bs, bx:bx + bs]
            if blk.mean() < 0.02 or ex[by:by + bs, bx:bx + bs].any():
                continue
            cand.append((gm[by:by + bs, bx:bx + bs].mean(), hp[by:by + bs, bx:bx + bs].std()))
    if cand:
        cand.sort(key=lambda c: c[0])
        k = max(1, len(cand) // 10)
        out["grain"] = float(np.median([c[1] for c in cand[:k]]) * 1000)
    else:
        out["grain"] = float(hp.std() * 1000)
    lap = (np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1) - 4 * L)[1:-1, 1:-1]
    out["detail"] = float(lap[~ex[1:-1, 1:-1]].var() * 1000)
    cs = max(4, H // 10)
    corners = np.concatenate([L[:cs, :cs].ravel(), L[:cs, -cs:].ravel(), L[-cs:, :cs].ravel(), L[-cs:, -cs:].ravel()])
    centre = L[H // 2 - cs:H // 2 + cs, W // 2 - cs:W // 2 + cs]
    out["vignette"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return out


def grab(video, t, width):
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t}", "-i", video, "-frames:v", "1",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    import io
    return Image.open(io.BytesIO(p.stdout))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="*")
    ap.add_argument("--video"); ap.add_argument("--times")
    ap.add_argument("--width", type=int, default=898)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--exclude", help="x0,y0,x1,y1 (fractions): rectangle left out of every measure, e.g. a watermark")
    a = ap.parse_args()
    items = []
    if a.video:
        for t in a.times.split(","):
            items.append((f"{os.path.basename(a.video)}@{t}s", grab(a.video, float(t), a.width)))
    for f in a.images:
        items.append((f, Image.open(f)))
    exc = [float(v) for v in a.exclude.split(",")] if a.exclude else None
    res = {name: measure(load(im, a.width), exc) for name, im in items}
    if a.json:
        print(json.dumps(res, indent=1)); return
    print("frame".ljust(28) + "".join(k.rjust(9) for k in KEYS))
    for name, m in res.items():
        print(name[-28:].ljust(28) + "".join(f"{m[k]:9.3f}" if k not in HUE_KEYS else f"{m[k]:9.1f}" for k in KEYS))


if __name__ == "__main__":
    main()
