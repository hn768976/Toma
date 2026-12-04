#!/usr/bin/env python3
"""measure-look.py - objective "look" measurements of a frame.

Usage:
  python3 measure-look.py IMAGE [IMAGE ...] [--width 896] [--json out.json]
  python3 measure-look.py VIDEO.mp4@SECONDS ...      (frame grabbed with ffmpeg)

All measures are computed on a copy resized to --width (default: keep size) so
that a low-resolution reference and a 1080p render can be compared fairly.
Luminance = Rec.709 luma of the sRGB-encoded values, 0..1.
"""
import argparse, json, subprocess, sys, io, math
import numpy as np
from PIL import Image


def load(spec, width):
    if "@" in spec and spec.split("@")[0].lower().endswith((".mp4", ".mov", ".webm", ".mkv")):
        path, t = spec.rsplit("@", 1)
        png = subprocess.run(["ffmpeg", "-v", "error", "-ss", t, "-i", path, "-frames:v", "1",
                              "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
        im = Image.open(io.BytesIO(png)).convert("RGB")
    else:
        im = Image.open(spec).convert("RGB")
    if width and im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def gauss1d(sigma):
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    return k / k.sum()


def blur(a, sigma):
    k = gauss1d(sigma)
    r = len(k) // 2
    p = np.pad(a, ((r, r), (0, 0)), mode="edge")
    a = sum(k[i] * p[i:i + a.shape[0]] for i in range(len(k)))
    p = np.pad(a, ((0, 0), (r, r)), mode="edge")
    return sum(k[i] * p[:, i:i + a.shape[1]] for i in range(len(k)))


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m, (mx - r) / np.maximum(d, 1e-6), 0)
    gc = np.where(m, (mx - g) / np.maximum(d, 1e-6), 0)
    bc = np.where(m, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(r == mx, bc - gc, np.where(g == mx, 2 + rc - bc, 4 + gc - rc))
    h = (h / 6.0) % 1.0
    return h * 360, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-9:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    return round(float(np.rad2deg(math.atan2(y, x)) % 360), 1)


def measure(img):
    H, W, _ = img.shape
    L = 0.2126 * img[..., 0] + 0.7152 * img[..., 1] + 0.0722 * img[..., 2]
    out = {}
    pc = np.percentile(L, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], pc):
        out[f"lum_{k}"] = round(float(v), 4)
    out["pct_above_90"] = round(float((L > 0.9).mean() * 100), 3)
    out["pct_below_5"] = round(float((L < 0.05).mean() * 100), 3)
    h, s, v = rgb_to_hsv(img)
    out["sat_mean"] = round(float(s.mean()), 4)
    q25, q75, q90 = np.percentile(L, [25, 75, 90])
    for name, m in [("shadows", L <= q25), ("mids", (L > q25) & (L < q75)), ("highlights", L >= q90)]:
        out[f"hue_{name}"] = circ_mean_hue(h[m], s[m])
    # glow falloff around the brightest (blurred) element
    Lb = blur(L, max(1.0, W / 200))
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    bg = float(np.percentile(L, 50))
    peak = float(Lb[cy, cx])
    maxr = int(W * 0.25)
    prof = np.array([L[(rr >= r) & (rr < r + 1)].mean() if ((rr >= r) & (rr < r + 1)).any() else bg for r in range(maxr)])
    prof = (prof - bg) / max(peak - bg, 1e-6)
    for f in [0.5, 0.25, 0.1]:
        idx = np.argmax(prof < f) if (prof < f).any() else maxr
        out[f"glow_r{int(f*100)}"] = round(float(idx) / W, 4)  # fraction of frame width
    out["glow_center"] = [round(cx / W, 3), round(cy / H, 3)]
    # haze: contrast by thirds and near (centre) vs far (border)
    for name, sl in [("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))]:
        a = L[sl]
        out[f"contrast_{name}"] = round(float(np.percentile(a, 95) - np.percentile(a, 5)), 4)
    c = L[H // 4:3 * H // 4, W // 4:3 * W // 4]
    border = np.concatenate([L[: H // 8].ravel(), L[-H // 8:].ravel(), L[:, : W // 8].ravel(), L[:, -W // 8:].ravel()])
    out["contrast_near"] = round(float(np.percentile(c, 95) - np.percentile(c, 5)), 4)
    out["contrast_far"] = round(float(np.percentile(border, 95) - np.percentile(border, 5)), 4)
    # grain: high-pass std in the flattest non-black block
    hp = L - blur(L, 2.0)
    low = blur(L, 4.0)
    bs = max(16, W // 24)
    best = None
    for y in range(0, H - bs, bs // 2):
        for x in range(0, W - bs, bs // 2):
            blk = low[y:y + bs, x:x + bs]
            if blk.mean() < 0.03:
                continue
            sc = blk.std()
            if best is None or sc < best[0]:
                best = (sc, y, x)
    if best is None:
        out["grain"] = round(float(hp.std()), 5)
    else:
        _, y, x = best
        out["grain"] = round(float(hp[y:y + bs, x:x + bs].std()), 5)
    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    out["detail_lapvar"] = round(float(lap.var() * 1000), 4)
    # vignette: corners / centre
    cw, ch = W // 10, H // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[H // 2 - H // 10:H // 2 + H // 10, W // 2 - W // 10:W // 2 + W // 10]
    out["vignette_ratio"] = round(float(corners.mean() / max(centre.mean(), 1e-6)), 4)
    out["mean_rgb_hex"] = "#%02x%02x%02x" % tuple(int(round(v * 255)) for v in img.reshape(-1, 3).mean(0))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inputs", nargs="+")
    ap.add_argument("--width", type=int, default=0)
    ap.add_argument("--json")
    a = ap.parse_args()
    res = {}
    for spec in a.inputs:
        res[spec] = measure(load(spec, a.width))
    txt = json.dumps(res, indent=1)
    if a.json:
        open(a.json, "w").write(txt)
    print(txt)


if __name__ == "__main__":
    main()
