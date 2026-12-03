#!/usr/bin/env python3
"""measure-look.py - objective look metrics for a frame (PNG/JPG) or a video frame.

Usage:
  measure-look.py IMAGE [IMAGE ...]            -> prints a table, one column per image
  measure-look.py --video FILE --t 0,2.5,5     -> samples frames at those times (seconds)
  add --json OUT.json to save the numbers.
All images are resized to 768x432 before measuring, so numbers are comparable across
reference (768x432), 1080p finals and 4K stills.
"""
import argparse, json, subprocess, sys
import numpy as np
from PIL import Image

W, H = 768, 432

def load(path):
    im = Image.open(path).convert('RGB').resize((W, H), Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0

def video_frame(path, t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t}', '-i', path, '-frames:v', '1',
                          '-vf', f'scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(H, W, 3).astype(np.float64) / 255.0

def lum(img):
    return img @ np.array([0.2126, 0.7152, 0.0722])

def hsv(img):
    mx = img.max(-1); mn = img.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m & (mx == r), ((g - b) / np.maximum(d, 1e-6)) % 6, 0)
    gc = np.where(m & (mx == g) & (mx != r), (b - r) / np.maximum(d, 1e-6) + 2, 0)
    bc = np.where(m & (mx == b) & (mx != r) & (mx != g), (r - g) / np.maximum(d, 1e-6) + 4, 0)
    h = (rc + gc + bc) * 60.0
    return h, s, mx

def circ_mean_hue(h, w):
    if w.sum() < 1e-9:
        return float('nan')
    a = np.deg2rad(h)
    return float(np.rad2deg(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)

def box_blur(x, r):
    # separable box blur via cumulative sums (edge padded)
    k = 2 * r + 1
    p = np.pad(x, ((r, r), (r, r)), mode='edge')
    c = np.cumsum(np.cumsum(p, 0), 1)
    c = np.pad(c, ((1, 0), (1, 0)))
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)

def glow_falloff(L):
    # brightest element (smoothed), radial profile outward
    sm = box_blur(L, 2)
    y, x = np.unravel_index(np.argmax(sm), sm.shape)
    peak = sm[y, x]
    yy, xx = np.indices(L.shape)
    rr = np.sqrt((yy - y) ** 2 + (xx - x) ** 2).astype(int)
    prof = np.bincount(rr.ravel(), L.ravel()) / np.maximum(np.bincount(rr.ravel()), 1)
    base = np.percentile(L, 50)
    out = {}
    for frac in (0.5, 0.25, 0.10):
        thr = base + (prof[0] - base) * frac
        idx = np.where(prof[:200] < thr)[0]
        out[f'glow_r{int(frac*100)}_px'] = float(idx[0]) if len(idx) else 200.0
    return out, float(peak)

def flattest_patch(L, size=24):
    best, bv = None, 1e9
    for y in range(0, L.shape[0] - size, size // 2):
        for x in range(0, L.shape[1] - size, size // 2):
            p = L[y:y + size, x:x + size]
            v = box_blur(p, 3).std()  # low-frequency variation
            if v < bv:
                bv, best = v, p
    return best

def measure(img):
    L = lum(img)
    r = {}
    for p in (1, 5, 50, 95, 99):
        r[f'lum_p{p}'] = float(np.percentile(L, p))
    r['pct_above_90'] = float((L > 0.9).mean() * 100)
    r['pct_below_5'] = float((L < 0.05).mean() * 100)
    h, s, v = hsv(img)
    r['mean_saturation'] = float(s.mean())
    q1, q2 = np.percentile(L, [33, 66])
    w = s * (v > 0.02)
    r['hue_shadows'] = circ_mean_hue(h[L <= q1], w[L <= q1])
    r['hue_mids'] = circ_mean_hue(h[(L > q1) & (L <= q2)], w[(L > q1) & (L <= q2)])
    r['hue_highlights'] = circ_mean_hue(h[L > q2], w[L > q2])
    g, peak = glow_falloff(L)
    r.update(g)
    thirds = np.array_split(L, 3, axis=0)
    for name, t in zip(('top', 'mid', 'bottom'), thirds):
        r[f'contrast_{name}'] = float(np.percentile(t, 95) - np.percentile(t, 5))
    # near/far: sharpness-weighted. "far" = region with least Laplacian energy is a proxy
    lap = np.abs(4 * L[1:-1, 1:-1] - L[:-2, 1:-1] - L[2:, 1:-1] - L[1:-1, :-2] - L[1:-1, 2:])
    r['detail_laplacian_var'] = float(lap.var() * 1e4)
    hp = L - box_blur(L, 3)
    patch = flattest_patch(L)
    r['grain_std'] = float((patch - box_blur(patch, 3)).std() * 255)
    r['highfreq_energy'] = float((hp ** 2).mean() * 1e4)
    hh, ww = L.shape
    cs = 40
    corners = np.mean([L[:cs, :cs].mean(), L[:cs, -cs:].mean(), L[-cs:, :cs].mean(), L[-cs:, -cs:].mean()])
    centre = L[hh // 2 - cs:hh // 2 + cs, ww // 2 - cs:ww // 2 + cs].mean()
    r['vignette_corner_centre'] = float(corners / max(centre, 1e-6))
    r['mean_rgb_hex'] = '#%02x%02x%02x' % tuple(int(round(c * 255)) for c in img.reshape(-1, 3).mean(0))
    return r

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('images', nargs='*')
    ap.add_argument('--video')
    ap.add_argument('--t', default='')
    ap.add_argument('--json')
    a = ap.parse_args()
    cols = []
    if a.video:
        for t in [float(x) for x in a.t.split(',') if x]:
            cols.append((f't={t:g}', measure(video_frame(a.video, t))))
    for p in a.images:
        cols.append((p.split('/')[-1][:18], measure(load(p))))
    keys = list(cols[0][1].keys())
    print('%-24s' % 'measure' + ''.join('%20s' % c[0] for c in cols))
    for k in keys:
        row = '%-24s' % k
        for _, m in cols:
            v = m[k]
            row += '%20s' % (v if isinstance(v, str) else f'{v:.3f}')
        print(row)
    if a.json:
        json.dump({c[0]: c[1] for c in cols}, open(a.json, 'w'), indent=1)

if __name__ == '__main__':
    main()
