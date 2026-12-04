#!/usr/bin/env python3
"""measure-look.py — objective look metrics for a frame (numpy + Pillow only).

Usage:
  python3 measure-look.py frame.png [frame2.png ...] [--width 960] [--json out.json]
  python3 measure-look.py --compare ref.json ours.json      (prints a diff table)

All frames are resampled (Lanczos) to --width before measuring so that grain /
detail numbers are comparable between a low-res reference and a 4K render.
Luminance = Rec.709 weights on gamma-encoded sRGB values in 0..1.
"""
import argparse, json, math, sys
import numpy as np
from PIL import Image, ImageFilter


def lum_of(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.maximum(d, 1e-6)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, s, mx


def circ_mean_hue(h, w):
    if w.sum() < 1e-6:
        return float('nan')
    a = np.deg2rad(h)
    return float(np.rad2deg(math.atan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)


def blur(a, sigma):
    """Separable Gaussian blur (reflect edges), numpy only."""
    r = int(math.ceil(sigma * 3))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2); k /= k.sum()
    p = np.pad(a, r, mode='reflect')
    p = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(2 * r + 1))
    return sum(k[i] * p[i:i + a.shape[0], :] for i in range(2 * r + 1))


def measure(path, width=960, exclude=None):
    im = Image.open(path).convert('RGB')
    if im.width != width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    rgb = np.asarray(im, dtype=np.float64) / 255.0
    H, W = rgb.shape[:2]
    L = lum_of(rgb)
    ok = np.ones((H, W), bool)  # pixels used for the statistics (exclude = watermark area)
    if exclude:
        ok[int(exclude[1] * H):int(exclude[3] * H), int(exclude[0] * W):int(exclude[2] * W)] = False
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f'lum_p{p}'] = float(np.percentile(L[ok], p))
    out['pct_above_90'] = float((L[ok] > 0.9).mean() * 100)
    out['pct_below_5'] = float((L[ok] < 0.05).mean() * 100)
    h, s, v = hsv(rgb)
    out['mean_sat'] = float(s.mean())
    q1, q2 = np.percentile(L, [33.3, 66.6])
    for name, m in (('shadow', L <= q1), ('mid', (L > q1) & (L <= q2)), ('high', L > q2)):
        out[f'hue_{name}'] = circ_mean_hue(h[m], s[m])
    # glow falloff around the brightest element (on a blurred luminance)
    Lb = blur(L, max(1.0, W / 200))
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.sqrt((yy - cy) ** 2 + (xx - cx) ** 2)
    rmax = int(min(W, H) * 0.6)
    rb = np.clip(r.astype(int), 0, rmax)
    sums = np.bincount(rb.ravel(), L.ravel(), minlength=rmax + 1)
    cnts = np.bincount(rb.ravel(), minlength=rmax + 1)
    prof = sums / np.maximum(cnts, 1)
    peak = prof[:2].mean(); bg = out['lum_p5']
    for frac in (0.5, 0.25, 0.1):
        thr = bg + frac * (peak - bg)
        idx = np.where(prof[:rmax] <= thr)[0]
        out[f'glow_r{int(frac*100)}'] = float((idx[0] if len(idx) else rmax) / W)
    out['glow_peak'] = float(peak); out['glow_center'] = [float(cx / W), float(cy / H)]
    # haze: contrast per third and centre vs border
    for i, name in enumerate(('top', 'mid', 'bot')):
        band = L[i * H // 3:(i + 1) * H // 3][ok[i * H // 3:(i + 1) * H // 3]]
        out[f'contrast_{name}'] = float(np.percentile(band, 95) - np.percentile(band, 5))
    cm = np.zeros_like(L, bool); cm[H // 4:3 * H // 4, W // 4:3 * W // 4] = True
    out['contrast_centre'] = float(np.percentile(L[cm & ok], 95) - np.percentile(L[cm & ok], 5))
    out['contrast_border'] = float(np.percentile(L[~cm & ok], 95) - np.percentile(L[~cm & ok], 5))
    # grain: high-pass std in the flattest blocks
    hp = L - blur(L, 2.0)
    low = blur(L, 4.0)
    bs = max(16, W // 40)
    stats = []
    for y in range(0, H - bs + 1, bs):
        for x in range(0, W - bs + 1, bs):
            if exclude and exclude[0] * W <= x + bs / 2 <= exclude[2] * W and exclude[1] * H <= y + bs / 2 <= exclude[3] * H:
                continue
            stats.append((low[y:y + bs, x:x + bs].std(), hp[y:y + bs, x:x + bs].std()))
    stats.sort()
    flat = [g for _, g in stats[:max(1, len(stats) // 5)]]
    out['grain'] = float(np.median(flat))
    # detail: Laplacian variance
    lap = (-4 * L[1:-1, 1:-1] + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:])
    keep = np.ones_like(lap, bool)
    if exclude:  # e.g. a stock watermark: x0,y0,x1,y1 as fractions of the frame
        x0, y0, x1, y1 = exclude
        keep[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = False
    out['detail_lapvar'] = float(lap[keep].var() * 1e4)
    # vignette: corners / centre
    ch, cw = H // 10, W // 10
    corners = np.concatenate([L[:ch, :cw].ravel(), L[:ch, -cw:].ravel(), L[-ch:, :cw].ravel(), L[-ch:, -cw:].ravel()])
    centre = L[H // 2 - H // 10:H // 2 + H // 10, W // 2 - W // 10:W // 2 + W // 10]
    out['vignette'] = float(corners.mean() / max(centre.mean(), 1e-6))
    return out


KEYS = ['lum_p1', 'lum_p5', 'lum_p50', 'lum_p95', 'lum_p99', 'pct_above_90', 'pct_below_5', 'mean_sat',
        'hue_shadow', 'hue_mid', 'hue_high', 'glow_r50', 'glow_r25', 'glow_r10', 'contrast_top', 'contrast_mid',
        'contrast_bot', 'contrast_centre', 'contrast_border', 'grain', 'detail_lapvar', 'vignette']


def mean_dict(ds):
    o = {}
    for k in KEYS:
        vals = [d[k] for d in ds if isinstance(d.get(k), (int, float)) and not math.isnan(d[k])]
        if not vals:
            o[k] = float('nan'); continue
        if k.startswith('hue'):
            a = np.deg2rad(vals); o[k] = float(np.rad2deg(math.atan2(np.sin(a).mean(), np.cos(a).mean())) % 360)
        else:
            o[k] = float(np.mean(vals))
    return o


def compare(a, b, skip=()):
    rows = []
    for k in KEYS:
        ra, rb = a[k], b[k]
        if k.startswith('hue'):
            d = (rb - ra + 180) % 360 - 180; ok = abs(d) <= 10; ds = f'{d:+.1f} deg'
        else:
            d = (rb - ra) / ra * 100 if abs(ra) > 1e-9 else 0.0
            # absolute tolerance for tiny values (percentages of pixels, near-zero lum)
            ok = abs(d) <= 10 or abs(rb - ra) <= (0.5 if k.startswith('pct') else 0.01)
            ds = f'{d:+.1f}%'
        flag = 'skip' if k in skip else ('PASS' if ok else 'FAIL')
        rows.append((k, ra, rb, ds, flag))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('frames', nargs='*')
    ap.add_argument('--width', type=int, default=960)
    ap.add_argument('--json')
    ap.add_argument('--compare', nargs=2)
    ap.add_argument('--skip', default='')
    ap.add_argument('--exclude', default='', help='x0,y0,x1,y1 fractions excluded from grain/detail (watermark)')
    a = ap.parse_args()
    if a.compare:
        A = json.load(open(a.compare[0])); B = json.load(open(a.compare[1]))
        rows = compare(A['mean'], B['mean'], set(filter(None, a.skip.split(','))))
        print('| measure | reference | ours | diff | result |\n|---|---|---|---|---|')
        for k, ra, rb, ds, f in rows:
            print(f'| {k} | {ra:.4f} | {rb:.4f} | {ds} | {f} |')
        return
    ex = [float(v) for v in a.exclude.split(',')] if a.exclude else None
    res = {f: measure(f, a.width, ex) for f in a.frames}
    res = {'frames': res, 'mean': mean_dict(list(res.values()))}
    if a.json:
        json.dump(res, open(a.json, 'w'), indent=1)
    for k in KEYS:
        print(f'{k:16s} ' + ' '.join(f'{res["frames"][f][k]:8.4f}' for f in a.frames) + f'  | mean {res["mean"][k]:.4f}')


if __name__ == '__main__':
    main()
