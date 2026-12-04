#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a frame (numpy + Pillow).

Usage:
  measure-look.py IMAGE [IMAGE ...] [--height 336] [--json]
  measure-look.py --video FILE --frames 0,75,150,225,300 [--height 336] [--json]
  --exclude x0,y0,x1,y1   ignore a box (fractions of width/height), e.g. a watermark

All frames are resized (Lanczos) to a common analysis height (default 336 px) so that
a low-res reference and a 1080p render are measured on equal terms. Distances are
reported as a fraction of frame height.
"""
import argparse, json, subprocess, sys, io
import numpy as np
from PIL import Image

def luma(rgb):  # rgb float 0..255 (sRGB encoded) -> Rec.709 luma 0..255
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]

def hsv(rgb):
    r, g, b = [rgb[..., i] / 255.0 for i in range(3)]
    mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m, (mx - r) / np.maximum(d, 1e-6), 0)
    gc = np.where(m, (mx - g) / np.maximum(d, 1e-6), 0)
    bc = np.where(m, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(r == mx, bc - gc, np.where(g == mx, 2.0 + rc - bc, 4.0 + gc - rc))
    h = (h / 6.0) % 1.0
    return h * 360.0, s, mx

def circ_mean_deg(h, w):
    if w.sum() <= 1e-9: return float('nan')
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    return float(np.rad2deg(np.arctan2(y, x)) % 360)

def blur(arr, r):
    """Separable Gaussian blur (sigma = r px), reflect padding."""
    k = int(3 * r + 0.5); x = np.arange(-k, k + 1); g = np.exp(-x * x / (2 * r * r)); g /= g.sum()
    a = np.pad(arr, ((0, 0), (k, k)), mode='reflect')
    a = sum(g[i] * a[:, i:i + arr.shape[1]] for i in range(2 * k + 1))
    a = np.pad(a, ((k, k), (0, 0)), mode='reflect')
    return sum(g[i] * a[i:i + arr.shape[0], :] for i in range(2 * k + 1))

def measure(img: Image.Image, height=336, exclude=None):
    img = img.convert('RGB')
    w = round(img.width * height / img.height)
    img = img.resize((w, height), Image.LANCZOS)
    rgb = np.asarray(img).astype(np.float64)
    L = luma(rgb)
    H, W = L.shape
    out = {}
    # optional exclusion box (fractions x0,y0,x1,y1), e.g. a stock watermark: stats ignore it
    M = np.ones((H, W), bool)
    if exclude:
        x0, y0, x1, y1 = exclude
        M[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    p = np.percentile(L[M], [1, 5, 50, 95, 99])
    for k, v in zip(['p1', 'p5', 'p50', 'p95', 'p99'], p): out['lum_' + k] = round(float(v), 2)
    out['pct_above_90'] = round(float((L[M] > 0.9 * 255).mean() * 100), 3)
    out['pct_below_5'] = round(float((L[M] < 0.05 * 255).mean() * 100), 3)
    h, s, v = hsv(rgb)
    out['mean_sat'] = round(float(s[M].mean()), 4)
    q1, q2 = np.percentile(L[M], [33.3, 66.7])
    for name, m in [('shadows', M & (L <= q1)), ('mids', M & (L > q1) & (L <= q2)), ('highlights', M & (L > q2))]:
        out['hue_' + name] = round(circ_mean_deg(h[m], s[m]), 1)
    # glow falloff around the brightest element (radial ring mean, normalised to frame height)
    Lb = blur(L, 2)
    cy, cx = np.unravel_index(np.argmax(np.where(M, Lb, -1)), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2).astype(int)
    prof = np.bincount(rr[M], L[M], minlength=rr.max()+1) / np.maximum(np.bincount(rr[M], minlength=rr.max()+1), 1)
    base = float(np.percentile(L[M], 50)); peak = float(prof[0])
    for frac in (0.5, 0.25, 0.1):
        thr = base + (peak - base) * frac
        idx = np.where(prof < thr)[0]
        out[f'glow_r{int(frac*100)}'] = round(float(idx[0] / H) if len(idx) else float('nan'), 4)
    # haze: contrast per third and near(centre) vs far(edges)
    for name, sl in [('top', slice(0, H // 3)), ('mid', slice(H // 3, 2 * H // 3)), ('bot', slice(2 * H // 3, H))]:
        a, b = np.percentile(L[sl][M[sl]], [5, 95]); out['contrast_' + name] = round(float(b - a), 2)
    c = L[H // 4:3 * H // 4, W // 4:3 * W // 4][M[H // 4:3 * H // 4, W // 4:3 * W // 4]]
    edge = np.concatenate([L[:, :W // 8].ravel(), L[:, -W // 8:].ravel()])
    out['contrast_centre'] = round(float(np.subtract(*np.percentile(c, [95, 5]))), 2)
    out['contrast_edges'] = round(float(np.subtract(*np.percentile(edge, [95, 5]))), 2)
    # grain: std of high-pass in the flattest 32x32 block
    hp = L - blur(L, 2)
    lo = blur(L, 4)
    gy, gx = np.gradient(lo)
    gm = np.hypot(gx, gy)
    best = None; bs = 32
    for y0 in range(0, H - bs, bs // 2):
        for x0 in range(0, W - bs, bs // 2):
            if not M[y0:y0 + bs, x0:x0 + bs].all(): continue
            g = gm[y0:y0 + bs, x0:x0 + bs].mean()
            if best is None or g < best[0]: best = (g, y0, x0)
    _, y0, x0 = best
    out['grain_std'] = round(float(hp[y0:y0 + bs, x0:x0 + bs].std()), 3)
    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    out['laplacian_var'] = round(float(lap[M[1:-1, 1:-1]].var()), 2)
    # vignette: mean of 4 corner patches / centre patch
    ph, pw = H // 10, W // 10
    corners = np.mean([L[:ph, :pw].mean(), L[:ph, -pw:].mean(), L[-ph:, :pw].mean(), L[-ph:, -pw:].mean()])
    centre = L[H // 2 - ph // 2:H // 2 + ph // 2, W // 2 - pw // 2:W // 2 + pw // 2].mean()
    out['vignette_ratio'] = round(float(corners / max(centre, 1e-6)), 4)
    out['mean_rgb_hex'] = '#%02x%02x%02x' % tuple(int(round(x)) for x in rgb[M].mean(0))
    return out

def video_frame(path, n):
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-vf', f"select='eq(n\\,{n})'", '-vsync', '0',
           '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-']
    data = subprocess.run(cmd, capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data))

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('images', nargs='*')
    ap.add_argument('--video'); ap.add_argument('--frames', default='0,75,150,225,300')
    ap.add_argument('--height', type=int, default=336)
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--exclude', help='x0,y0,x1,y1 fractions of a box to ignore (e.g. watermark)')
    a = ap.parse_args()
    res = {}
    ex = [float(v) for v in a.exclude.split(',')] if a.exclude else None
    if a.video:
        for n in [int(x) for x in a.frames.split(',')]:
            res[f'{a.video}#{n}'] = measure(video_frame(a.video, n), a.height, ex)
    for f in a.images:
        res[f] = measure(Image.open(f), a.height, ex)
    if a.json:
        print(json.dumps(res, indent=1))
    else:
        for k, v in res.items():
            print(k); print('  ' + '  '.join(f'{kk}={vv}' for kk, vv in v.items()))
