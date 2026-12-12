#!/usr/bin/env python3
"""measure-look.py — objective "look" measurements for a frame (numpy + Pillow only).

All images are first resized to 768x432 (the reference size) so that sharpness/grain are compared at the
same scale. Distances are reported as a fraction of frame width.

usage:
  measure-look.py img.png [img2.png ...] [--json out.json]
  measure-look.py --compare ref.png mine.png [--sbs out.png]    # table + side-by-side (ref | mine | diff)
"""
import sys, json, argparse
import numpy as np
from PIL import Image

W, H = 768, 432
# The stock-agency watermark (centre of the reference) is excluded from every measure, in reference and mine alike.
WM = (285, 170, 482, 256)  # x0, y0, x1, y1 in 768x432 space
V = np.ones((H, W), bool); V[WM[1]:WM[3], WM[0]:WM[2]] = False

def load(p):
    im = Image.open(p).convert('RGB')
    if im.size != (W, H):
        im = im.resize((W, H), Image.LANCZOS)
    return np.asarray(im, np.float64) / 255.0

def gauss(a, s):
    r = int(max(1, round(3 * s)))
    x = np.arange(-r, r + 1)
    k = np.exp(-x * x / (2 * s * s)); k /= k.sum()
    p = np.pad(a, [(r, r), (0, 0)] + [(0, 0)] * (a.ndim - 2), mode='edge')
    a = sum(k[i] * p[i:i + a.shape[0]] for i in range(len(k)))
    p = np.pad(a, [(0, 0), (r, r)] + [(0, 0)] * (a.ndim - 2), mode='edge')
    return sum(k[i] * p[:, i:i + a.shape[1]] for i in range(len(k)))

def rgb2hsv(img):
    mx = img.max(2); mn = img.min(2); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = img[..., 0], img[..., 1], img[..., 2]
    h = np.zeros_like(mx)
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, ((g - b) / dd) % 6, h)
    h = np.where(mx == g, (b - r) / dd + 2, h)
    h = np.where(mx == b, (r - g) / dd + 4, h)
    h = np.where(d < 1e-6, 0, h) * 60.0
    return h % 360, s, mx

def circ_mean_hue(h, w):
    if w.sum() < 1e-9: return float('nan')
    a = np.deg2rad(h)
    return float(np.rad2deg(np.arctan2((w * np.sin(a)).sum(), (w * np.cos(a)).sum())) % 360)

def measure(img):
    L = img @ np.array([0.2126, 0.7152, 0.0722])
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f'lum_p{p}'] = float(np.percentile(L[V], p) * 100)
    out['pct_above90'] = float((L[V] > 0.9).mean() * 100)
    out['pct_below5'] = float((L[V] < 0.05).mean() * 100)
    out['mean_lum'] = float(L[V].mean() * 100)
    h, s, v = rgb2hsv(img)
    lit = (L > 0.02) & V
    out['mean_sat'] = float(s[lit].mean() * 100) if lit.any() else 0.0
    for name, lo, hi in (('shadow', 0.02, 0.12), ('mid', 0.12, 0.35), ('high', 0.35, 1.01)):
        m = (L >= lo) & (L < hi) & V
        out[f'hue_{name}'] = circ_mean_hue(h[m], s[m] * L[m]) if m.sum() > 50 else float('nan')
        out[f'frac_{name}'] = float(m.mean() * 100)
    # glow falloff around brightest (blurred) element
    Lb = gauss(L, 1.5)
    y0, x0 = np.unravel_index(np.argmax(np.where(V, Lb, 0)), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot(yy - y0, xx - x0)
    rb = np.minimum(r.astype(int), 400)
    wv = V.ravel().astype(float)
    prof = np.bincount(rb.ravel(), L.ravel() * wv, 401) / np.maximum(np.bincount(rb.ravel(), wv, 401), 1)
    peak = Lb[y0, x0]; bg = np.percentile(L[V], 20)
    for frac in (50, 25, 10):
        thr = bg + (peak - bg) * frac / 100
        idx = np.where(prof < thr)[0]
        out[f'glow_r{frac}'] = float((idx[0] if len(idx) else 400) / W * 100)  # % of frame width
    # haze: contrast in thirds
    for nm, sl in (('top', slice(0, H // 3)), ('mid', slice(H // 3, 2 * H // 3)), ('bot', slice(2 * H // 3, H))):
        seg = L[sl][V[sl]]
        out[f'contrast_{nm}'] = float((np.percentile(seg, 95) - np.percentile(seg, 5)) * 100)
        out[f'mean_{nm}'] = float(seg.mean() * 100)
    # grain: high-pass std over the flattest nonblack blocks
    hp = L - gauss(L, 2.0); lp = gauss(L, 4.0)
    B = 16; vals = []
    for by in range(0, H - B + 1, B):
        for bx in range(0, W - B + 1, B):
            blk = lp[by:by + B, bx:bx + B]
            if blk.mean() > 0.012 and V[by:by + B, bx:bx + B].all():
                vals.append((blk.std(), hp[by:by + B, bx:bx + B].std()))
    if vals:
        vals.sort(); k = max(1, len(vals) // 5)
        out['grain_std'] = float(np.mean([v[1] for v in vals[:k]]) * 100)
    else:
        out['grain_std'] = 0.0
    out['grain_std_black'] = float(hp[(L < 0.01) & V].std() * 100) if ((L < 0.01) & V).sum() > 100 else 0.0
    # detail: laplacian variance
    lap = (-4 * L + np.roll(L, 1, 0) + np.roll(L, -1, 0) + np.roll(L, 1, 1) + np.roll(L, -1, 1))[1:-1, 1:-1]
    out['detail_lapvar'] = float(lap[V[1:-1, 1:-1]].var() * 1e4)
    # vignette
    c = 0.2
    corner = np.mean([L[:int(H * c), :int(W * c)].mean(), L[:int(H * c), -int(W * c):].mean(),
                      L[-int(H * c):, :int(W * c)].mean(), L[-int(H * c):, -int(W * c):].mean()])
    centre = L[int(H * .3):int(H * .7), int(W * .3):int(W * .7)].mean()
    out['vignette_corner_over_centre'] = float(corner / max(centre, 1e-6))
    # mean colour (for palette checks)
    out['mean_rgb'] = [float(x * 255) for x in img[V].mean(0)]
    return out

def hue_diff(a, b):
    if np.isnan(a) or np.isnan(b): return float('nan')
    d = (a - b + 180) % 360 - 180
    return float(d)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('imgs', nargs='*'); ap.add_argument('--json'); ap.add_argument('--compare', nargs=2)
    ap.add_argument('--sbs')
    a = ap.parse_args()
    if a.compare:
        r, m = load(a.compare[0]), load(a.compare[1])
        mr, mm = measure(r), measure(m)
        print(f"{'measure':28s}{'ref':>10s}{'mine':>10s}{'diff':>10s}")
        for k in mr:
            if k == 'mean_rgb': continue
            if k.startswith('hue_'):
                d = hue_diff(mr[k], mm[k]); print(f'{k:28s}{mr[k]:10.1f}{mm[k]:10.1f}{d:10.1f} deg')
            else:
                rel = (mm[k] - mr[k]) / (abs(mr[k]) + 1e-9) * 100
                print(f'{k:28s}{mr[k]:10.2f}{mm[k]:10.2f}{rel:9.1f}%')
        if a.sbs:
            d = np.clip(np.abs(r - m) * 3, 0, 1)
            sbs = np.concatenate([r, m, d], 1)
            Image.fromarray((sbs * 255).astype(np.uint8)).save(a.sbs)
        if a.json: json.dump({'ref': mr, 'mine': mm}, open(a.json, 'w'), indent=1)
        return
    res = {}
    for p in a.imgs:
        res[p] = measure(load(p))
        print(p); [print(f'  {k:28s}{v}') for k, v in res[p].items()]
    if a.json: json.dump(res, open(a.json, 'w'), indent=1)

if __name__ == '__main__':
    main()
