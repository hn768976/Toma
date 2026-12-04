#!/usr/bin/env python3
"""measure-look.py - objective light / atmosphere / texture measures for a frame.

Usage:
  measure-look.py FRAME.png [--size WxH] [--json]
  measure-look.py --compare REF.png OURS.png [--size WxH] [--skip hue,sat]
  measure-look.py --video FILE.mp4 --times 1,5,9 [--size WxH]

Frames are resampled (area filter) to --size before measuring so that a
1080p render can be compared with a low-resolution reference; by default the
compare mode resamples OURS to REF's size.  Only numpy + Pillow are needed.
"""
import argparse, json, math, subprocess, sys, io
import numpy as np
from PIL import Image, ImageFilter

def load(path_or_img, size=None):
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    im = im.convert("RGB")
    if size and im.size != tuple(size):
        im = im.resize(tuple(size), Image.BOX if im.size[0] > size[0] else Image.LANCZOS)
    return im

def blur(arr, sigma):
    """Separable Gaussian blur in numpy (reflect padding)."""
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float32)
    k = np.exp(-0.5 * (x / sigma) ** 2); k /= k.sum()
    a = np.pad(arr.astype(np.float32), ((r, r), (r, r)), mode="reflect")
    a = sum(k[i] * a[:, i:i + a.shape[1] - 2 * r] for i in range(2 * r + 1))
    a = sum(k[i] * a[i:i + a.shape[0] - 2 * r, :] for i in range(2 * r + 1))
    return a

def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-6)) % 6, 0)
    gc = np.where(m & (mx == g) & (mx != r), (b - r) / np.maximum(d, 1e-6) + 2, 0)
    bc = np.where(m & (mx == b) & (mx != r) & (mx != g), (r - g) / np.maximum(d, 1e-6) + 4, 0)
    h = (rc + gc + bc) * 60.0
    return h, s, mx

def circ_mean_hue(h, w):
    if w.sum() < 1e-6: return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    if abs(x) + abs(y) < 1e-9: return None
    return float(np.rad2deg(math.atan2(y, x)) % 360)

def measure(im):
    rgb = np.asarray(im, dtype=np.float32) / 255.0
    H, W = rgb.shape[:2]
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {}
    p = np.percentile(L, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], p): out["lum_" + k] = float(v)
    out["lum_mean"] = float(L.mean())
    out["pct_above_90"] = float((L > 0.9).mean() * 100)
    out["pct_below_5"] = float((L < 0.05).mean() * 100)
    h, s, v = hsv(rgb)
    out["sat_mean"] = float(s.mean())
    lit = L >= 0.02
    out["sat_mean_lit"] = float(s[lit].mean()) if lit.any() else 0.0
    for name, lo, hi in (("shadows", 0.02, 0.2), ("midtones", 0.2, 0.6), ("highlights", 0.6, 1.01)):
        m = (L >= lo) & (L < hi)
        out["hue_" + name] = circ_mean_hue(h[m], s[m]) if m.any() else None
        out["frac_" + name] = float(m.mean())
    # glow falloff around brightest element (blurred to find the element, not one pixel)
    sig = max(1.0, W / 200.0)
    Lb = blur(L, sig)
    y0, x0 = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt((yy - y0) ** 2 + (xx - x0) ** 2)
    rmax = int(min(W, H) * 0.5)
    rb = r.astype(np.int32)
    prof = np.bincount(rb.ravel(), L.ravel(), minlength=rmax + 1)[: rmax + 1] / np.maximum(
        np.bincount(rb.ravel(), minlength=rmax + 1)[: rmax + 1], 1)
    base = float(np.percentile(L, 5)); peak = float(prof[0])
    for frac in (0.5, 0.25, 0.1):
        thr = base + (peak - base) * frac
        idx = np.argmax(prof < thr) if (prof < thr).any() else rmax
        out[f"glow_r{int(frac*100)}"] = float(idx / W)  # fraction of frame width
    out["glow_peak"] = peak
    # haze: contrast per horizontal third, and centre (near) vs border (far)
    for name, sl in (("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))):
        q = np.percentile(L[sl], [5, 95]); out["contrast_" + name] = float(q[1] - q[0])
    cm = np.zeros_like(L, bool); cm[H // 4: 3 * H // 4, W // 4: 3 * W // 4] = True
    q = np.percentile(L[cm], [5, 95]); out["contrast_centre"] = float(q[1] - q[0])
    q = np.percentile(L[~cm], [5, 95]); out["contrast_border"] = float(q[1] - q[0])
    # grain: std of high-pass in the flattest non-black blocks
    hp = L - blur(L, 2.0)
    bs = max(8, W // 48)
    stats = []
    lowpass = blur(L, 3.0)
    for by in range(0, H - bs + 1, bs):
        for bx in range(0, W - bs + 1, bs):
            blk = lowpass[by:by + bs, bx:bx + bs]
            stats.append((float(blk.std()), float(blk.mean()), float(hp[by:by + bs, bx:bx + bs].std())))
    st = np.array(stats)
    nb = st[st[:, 1] > 0.03]
    if len(nb) < 4: nb = st
    flat = nb[np.argsort(nb[:, 0])[: max(3, len(nb) // 10)]]
    out["grain"] = float(flat[:, 2].mean())
    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    out["detail_lapvar"] = float(lap.var() * 1000)
    # vignette: corner / centre brightness
    cw, ch = W // 10, H // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[H // 2 - ch: H // 2 + ch, W // 2 - cw: W // 2 + cw]
    out["vignette_ratio"] = float(corners.mean() / max(centre.mean(), 1e-4))
    out["size"] = f"{W}x{H}"
    return out

HUE_KEYS = {"hue_shadows", "hue_midtones", "hue_highlights"}

def compare(a, b, skip=()):
    rows = []
    for k in a:
        if k == "size" or any(k.startswith(s) for s in skip): continue
        va, vb = a[k], b.get(k)
        if va is None or vb is None:
            rows.append((k, va, vb, None, "n/a")); continue
        if k in HUE_KEYS:
            d = (vb - va + 180) % 360 - 180; ok = abs(d) <= 10
            rows.append((k, va, vb, d, "PASS" if ok else "FAIL")); continue
        d = vb - va
        rel = d / abs(va) if abs(va) > 1e-6 else (0 if abs(d) < 1e-6 else float("inf"))
        # tiny absolute values (e.g. 0.3% of pixels) use an absolute tolerance
        ok = abs(rel) <= 0.10 or abs(d) <= {"pct": 0.5, "lum": 0.01, "glo": 0.005, "gra": 0.002, "vig": 0.01, "con": 0.02, "sat": 0.02, "fra": 0.01, "det": 0.05}.get(k[:3], 0.01)
        rows.append((k, va, vb, rel, "PASS" if ok else "FAIL"))
    return rows

def fmt(v):
    if v is None: return "-"
    if isinstance(v, str): return v
    return f"{v:.4f}" if abs(v) < 100 else f"{v:.1f}"

def grab(video, t, size=None):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", video, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
                         capture_output=True, check=True).stdout
    return load(Image.open(io.BytesIO(raw)), size)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frame", nargs="?")
    ap.add_argument("--compare", nargs=2)
    ap.add_argument("--video"); ap.add_argument("--times")
    ap.add_argument("--size"); ap.add_argument("--skip", default="")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args()
    size = tuple(map(int, a.size.split("x"))) if a.size else None
    skip = tuple(s for s in a.skip.split(",") if s)
    if a.compare:
        ref = load(a.compare[0], size); ours = load(a.compare[1], ref.size)
        ma, mb = measure(ref), measure(ours)
        rows = compare(ma, mb, skip)
        if a.json:
            print(json.dumps({"ref": ma, "ours": mb, "rows": rows})); return
        print(f"{'measure':22s} {'reference':>10s} {'ours':>10s} {'diff':>9s}  result")
        for k, va, vb, d, r in rows:
            ds = "-" if d is None else (f"{d:+.1f}deg" if k in HUE_KEYS else f"{d*100:+.1f}%")
            print(f"{k:22s} {fmt(va):>10s} {fmt(vb):>10s} {ds:>9s}  {r}")
        n = sum(1 for r in rows if r[4] == "FAIL"); print(f"FAIL count: {n}/{len(rows)}")
        return
    if a.video:
        res = {t: measure(grab(a.video, float(t), size)) for t in a.times.split(",")}
        print(json.dumps(res, indent=1)); return
    m = measure(load(a.frame, size))
    print(json.dumps(m, indent=1) if a.json else "\n".join(f"{k:22s} {fmt(v)}" for k, v in m.items()))

if __name__ == "__main__":
    main()
