#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a frame (numpy + Pillow only).

Usage:
  measure-look.py FRAME.png [--size 596x336] [--json]
  measure-look.py REF.png MINE.png [--size 596x336] [--compare-out side.png] [--skip hue,...]

Both images are resized (Lanczos) to a common analysis size (default: the
reference's size) so blur/grain/detail are comparable across resolutions.
"""
import sys, json, math, argparse
import numpy as np
from PIL import Image, ImageFilter

def load(path, size=None):
    im = Image.open(path).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return im

def luma(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722

def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    dd = np.maximum(d, 1e-6)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d < 1e-6, 0, h) * 60
    return h, s, mx

def circ_hue(h, w):
    if w.sum() < 1e-6:
        return float("nan")
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    return float(np.rad2deg(math.atan2(y, x)) % 360)

def gblur(arr, sigma):
    im = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8)) if arr.dtype != np.uint8 else Image.fromarray(arr)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(sigma)), np.float32) / 255.0

def gblur_f(arr, sigma):
    # float gaussian blur via separable kernel (keeps precision for high-pass)
    r = max(1, int(sigma * 3))
    x = np.arange(-r, r + 1); k = np.exp(-x * x / (2 * sigma * sigma)); k /= k.sum()
    p = np.pad(arr, r, mode="reflect")
    t = sum(k[i] * p[:, i:i + arr.shape[1] + 0] for i in range(2 * r + 1))[r:-r, :] if False else None
    out = np.zeros((p.shape[0], arr.shape[1]), np.float32)
    for i in range(2 * r + 1):
        out += k[i] * p[:, i:i + arr.shape[1]]
    out2 = np.zeros(arr.shape, np.float32)
    for i in range(2 * r + 1):
        out2 += k[i] * out[i:i + arr.shape[0], :]
    return out2

def measure(im):
    rgb = np.asarray(im, np.float32) / 255.0
    H, W = rgb.shape[:2]
    L = luma(rgb)
    m = {}
    for p in (1, 5, 50, 95, 99):
        m[f"lum_p{p}"] = float(np.percentile(L, p))
    m["pct_above_90"] = float((L > 0.9).mean() * 100)
    m["pct_below_5"] = float((L < 0.05).mean() * 100)
    h, s, v = hsv(rgb)
    m["mean_sat"] = float(s.mean())
    p25, p75, p90 = np.percentile(L, [25, 75, 90])
    w = s * (v > 0.02)
    m["hue_shadows"] = circ_hue(h[L <= p25], w[L <= p25])
    mid = (L > p25) & (L < p75)
    m["hue_mids"] = circ_hue(h[mid], w[mid])
    m["hue_highlights"] = circ_hue(h[L >= p90], w[L >= p90])
    # glow falloff around the brightest element
    Lb = gblur_f(L, 2.0)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    bg = float(np.percentile(L, 5)); peak = float(Lb[cy, cx])
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    maxr = int(H * 0.5)
    prof = np.array([L[(rr >= r) & (rr < r + 1)].mean() if ((rr >= r) & (rr < r + 1)).any() else np.nan for r in range(maxr)])
    norm = (prof - bg) / max(peak - bg, 1e-6)
    for lvl in (50, 25, 10):
        idx = np.where(norm <= lvl / 100)[0]
        m[f"glow_r{lvl}"] = float(idx[0] / H) if len(idx) else float(maxr / H)
    m["glow_peak"] = peak
    # haze: local contrast by thirds
    for name, sl in (("top", np.s_[: H // 3, :]), ("mid", np.s_[H // 3: 2 * H // 3, :]), ("bot", np.s_[2 * H // 3:, :]),
                     ("left", np.s_[:, : W // 3]), ("centre", np.s_[:, W // 3: 2 * W // 3]), ("right", np.s_[:, 2 * W // 3:])):
        seg = L[sl]
        m[f"contrast_{name}"] = float(np.percentile(seg, 95) - np.percentile(seg, 5))
    # grain: std of high-pass in flattest blocks
    hp = L - gblur_f(L, 1.5)
    smooth = gblur_f(L, 3.0)
    gy, gx = np.gradient(smooth)
    gm = np.hypot(gx, gy)
    B = 12; stats = []
    for y in range(0, H - B, B):
        for x in range(0, W - B, B):
            stats.append((gm[y:y + B, x:x + B].mean(), hp[y:y + B, x:x + B].std()))
    stats.sort(key=lambda t: t[0])
    flat = stats[: max(1, len(stats) // 10)]
    m["grain"] = float(np.median([t[1] for t in flat]))
    # detail: laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    m["detail_lapvar"] = float(lap.var())
    # vignette
    cw, ch = W // 10, H // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[H // 2 - ch: H // 2 + ch, W // 2 - cw: W // 2 + cw]
    m["vignette_ratio"] = float(corners.mean() / max(centre.mean(), 1e-6))
    return m

HUE_KEYS = {"hue_shadows", "hue_mids", "hue_highlights"}

def diff(a, b, k):
    if k in HUE_KEYS:
        if math.isnan(a) or math.isnan(b):
            return float("nan"), True
        d = (b - a + 180) % 360 - 180
        return d, abs(d) <= 10
    # relative diff with a small absolute floor so near-zero metrics aren't over-penalised
    floor = {"pct_above_90": 0.5, "pct_below_5": 0.5, "grain": 0.002, "detail_lapvar": 2e-5,
             "mean_sat": 0.02}.get(k, 0.02)
    d = (b - a) / max(abs(a), floor)
    return d * 100, abs(b - a) <= max(0.10 * abs(a), floor * 0.1 if k not in ("pct_above_90","pct_below_5") else 0.5)

def side_by_side(ref, mine, out):
    a = np.asarray(ref, np.int16); b = np.asarray(mine, np.int16)
    d = np.clip(np.abs(a - b) * 3, 0, 255).astype(np.uint8)
    W, H = ref.size
    canvas = Image.new("RGB", (W * 3, H))
    canvas.paste(ref, (0, 0)); canvas.paste(mine, (W, 0)); canvas.paste(Image.fromarray(d), (2 * W, 0))
    canvas.save(out)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--size", default=None)
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--compare-out")
    ap.add_argument("--skip", default="")
    a = ap.parse_args()
    first = Image.open(a.images[0])
    size = tuple(int(v) for v in a.size.split("x")) if a.size else first.size
    ims = [load(p, size) for p in a.images]
    ms = [measure(im) for im in ims]
    if a.json:
        print(json.dumps(ms if len(ms) > 1 else ms[0], indent=1)); return
    if len(ms) == 1:
        for k, v in ms[0].items():
            print(f"{k:16s} {v:10.4f}")
        return
    skip = set(x for x in a.skip.split(",") if x)
    fails = 0
    print(f"{'metric':16s} {'ref':>10s} {'mine':>10s} {'diff':>9s}  ok")
    for k in ms[0]:
        r, m_ = ms[0][k], ms[1][k]
        d, ok = diff(r, m_, k)
        tag = "skip" if k in skip or any(k.startswith(s) for s in skip) else ("ok" if ok else "XX")
        if tag == "XX": fails += 1
        unit = "deg" if k in HUE_KEYS else "%"
        print(f"{k:16s} {r:10.4f} {m_:10.4f} {d:+8.1f}{unit[0]}  {tag}")
    print(f"out-of-tolerance: {fails}")
    if a.compare_out:
        side_by_side(ims[0], ims[1], a.compare_out)

if __name__ == "__main__":
    main()
