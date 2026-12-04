#!/usr/bin/env python3
"""measure-look.py — objective light / atmosphere / texture measurements for a frame.

Usage
  python3 measure-look.py FRAME.png [FRAME2.png ...]          # JSON per frame
  python3 measure-look.py --compare REF.png TEST.png           # table ref vs test (+ % diff)
  python3 measure-look.py --side REF.png TEST.png OUT.png      # side-by-side ref | test | diff×4
  python3 measure-look.py --video FILE.mp4 --times 0,2.5,5 ... # measure frames of a video

All frames are resized (Lanczos) to a common analysis width (default 898 px, the
reference clips' width) so that grain / detail / glow numbers compare like for like.
Only numpy + Pillow are used.
"""
import argparse, json, math, subprocess, sys, io
import numpy as np
from PIL import Image, ImageFilter

ANALYSIS_W = 898


def load(path_or_img, width=ANALYSIS_W):
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    im = im.convert("RGB")
    if width and im.width != width:
        h = round(im.height * width / im.width)
        im = im.resize((width, h), Image.LANCZOS)
    return im


def luma(a):  # a: float 0..1 sRGB-encoded, Rec.709 weights on encoded values
    return 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]


def hsv(a):
    mx = a.max(-1); mn = a.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m, (mx - r) / np.maximum(d, 1e-6), 0)
    gc = np.where(m, (mx - g) / np.maximum(d, 1e-6), 0)
    bc = np.where(m, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(r == mx, bc - gc, np.where(g == mx, 2.0 + rc - bc, 4.0 + gc - rc))
    h = (h / 6.0) % 1.0
    return h * 360, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return None
    ang = np.deg2rad(h)
    x = (np.cos(ang) * w).sum(); y = (np.sin(ang) * w).sum()
    if math.hypot(x, y) / w.sum() < 0.05:  # no dominant hue
        return None
    return float(np.rad2deg(math.atan2(y, x)) % 360)


def box_blur(x, r):
    if r <= 0:
        return x
    k = 2 * r + 1
    c = np.cumsum(np.pad(x, ((r + 1, r), (0, 0)), mode="edge"), 0)
    x = (c[k:] - c[:-k]) / k
    c = np.cumsum(np.pad(x, ((0, 0), (r + 1, r)), mode="edge"), 1)
    return (c[:, k:] - c[:, :-k]) / k


def measure(img):
    im = load(img)
    a = np.asarray(im).astype(np.float64) / 255.0
    H, W = a.shape[:2]
    L = luma(a)
    out = {}
    p = np.percentile(L, [1, 5, 50, 95, 99])
    for k, v in zip(["p1", "p5", "p50", "p95", "p99"], p):
        out[f"lum_{k}"] = round(float(v) * 255, 2)
    out["lum_mean"] = round(float(L.mean()) * 255, 2)
    out["pct_above_90"] = round(float((L > 0.9).mean()) * 100, 3)
    out["pct_below_5"] = round(float((L < 0.05).mean()) * 100, 3)

    h, s, v = hsv(a)
    out["sat_mean"] = round(float(s.mean()), 4)
    q1, q2 = np.percentile(L, [33.3, 66.6])
    w = s * (v > 0.03)
    for name, m in [("shadows", L <= q1), ("mids", (L > q1) & (L <= q2)), ("highlights", L > q2)]:
        hm = circ_mean_hue(h[m], w[m])
        out[f"hue_{name}"] = None if hm is None else round(hm, 1)

    # glow falloff around the brightest element (on a 3px-blurred luma)
    Lb = box_blur(L, 3)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - cy, xx - cx).astype(int)
    maxr = int(min(W, H) * 0.5)
    prof = np.bincount(rr.ravel(), L.ravel(), minlength=maxr + 1)[: maxr + 1] / np.maximum(
        np.bincount(rr.ravel(), minlength=maxr + 1)[: maxr + 1], 1)
    bg = float(np.median(L))
    peak = float(prof[0])
    norm = (prof - bg) / max(peak - bg, 1e-6)
    for frac in (0.5, 0.25, 0.1):
        idx = np.where(norm < frac)[0]
        r = int(idx[0]) if len(idx) else maxr
        out[f"glow_r{int(frac*100)}_pctW"] = round(r / W * 100, 2)
    out["glow_peak"] = round(peak * 255, 1)
    out["glow_center_xy"] = [round(cx / W, 3), round(cy / H, 3)]

    # haze: contrast in thirds (top = usually far, bottom = near)
    for name, sl in [("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bot", slice(2 * H // 3, H))]:
        q = np.percentile(L[sl], [5, 95])
        out[f"contrast_{name}"] = round(float(q[1] - q[0]) * 255, 2)
    out["haze_far_near_ratio"] = round(out["contrast_top"] / max(out["contrast_bot"], 1e-6), 3)

    # grain: std of high-pass (L - blur2) inside the flattest 10% of 16px blocks
    hp = L - box_blur(L, 2)
    lp = box_blur(L, 2)
    bs = 16
    stats = []
    for y in range(0, H - bs, bs):
        for x in range(0, W - bs, bs):
            blk = lp[y:y + bs, x:x + bs]
            stats.append((blk.std(), hp[y:y + bs, x:x + bs].std()))
    stats.sort()
    n = max(1, len(stats) // 10)
    out["grain_std"] = round(float(np.median([s for _, s in stats[:n]])) * 255, 3)

    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    out["detail_lapvar"] = round(float(lap.var()) * 255 * 255, 2)

    # vignette: mean corner (10% boxes) / centre (20% box)
    cw, ch = W // 10, H // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[int(H * 0.4):int(H * 0.6), int(W * 0.4):int(W * 0.6)]
    out["vignette_ratio"] = round(float(corners.mean() / max(centre.mean(), 1e-6)), 3)
    return out


HUE_KEYS = {"hue_shadows", "hue_mids", "hue_highlights"}


def diff_row(k, r, t):
    if isinstance(r, list) or r is None or t is None:
        return f"{k:22s} {str(r):>16s} {str(t):>16s}"
    if k in HUE_KEYS:
        d = (t - r + 180) % 360 - 180
        ok = abs(d) <= 10
        return f"{k:22s} {r:16.2f} {t:16.2f} {d:+9.1f}°  {'OK' if ok else 'OFF'}"
    d = (t - r) / r * 100 if abs(r) > 1e-9 else (0.0 if abs(t) < 1e-9 else float('inf'))
    # absolute slack only for 0-255 luminance-scale values / tiny percentages
    small = 0.5 if (k.startswith("lum_") or k.startswith("contrast_") or k.startswith("glow_peak")) else (
        0.05 if k.startswith("pct_") else (0.15 if k.startswith("glow_r") else 0.0))
    ok = abs(d) <= 10 or abs(t - r) <= small
    return f"{k:22s} {r:16.3f} {t:16.3f} {d:+9.1f}%  {'OK' if ok else 'OFF'}"


def side_by_side(ref, test, outp):
    r = load(ref, None); t = load(test, None).resize(r.size, Image.LANCZOS)
    ra = np.asarray(r).astype(int); ta = np.asarray(t).astype(int)
    d = np.clip(np.abs(ra - ta) * 4, 0, 255).astype(np.uint8)
    W, H = r.size
    canvas = Image.new("RGB", (W * 3 + 20, H), (40, 40, 40))
    canvas.paste(r, (0, 0)); canvas.paste(t, (W + 10, 0)); canvas.paste(Image.fromarray(d), (2 * W + 20, 0))
    canvas.save(outp)


def video_frame(path, t):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", path, "-frames:v", "1", "-f", "image2pipe",
                          "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="*")
    ap.add_argument("--compare", nargs=2)
    ap.add_argument("--side", nargs=3)
    ap.add_argument("--video")
    ap.add_argument("--times", default="0,2.5,5,7.5,9.9")
    a = ap.parse_args()
    if a.side:
        side_by_side(*a.side); return
    if a.compare:
        r, t = measure(a.compare[0]), measure(a.compare[1])
        print(f"{'measure':22s} {'reference':>16s} {'test':>16s} {'diff':>10s}")
        for k in r:
            print(diff_row(k, r[k], t[k]))
        return
    if a.video:
        res = {}
        for t in a.times.split(","):
            res[t] = measure(video_frame(a.video, float(t)))
        print(json.dumps(res, indent=1)); return
    print(json.dumps({f: measure(f) for f in a.files}, indent=1))


if __name__ == "__main__":
    main()
