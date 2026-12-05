#!/usr/bin/env python3
"""measure-look.py - objective light / atmosphere / texture measurements for a frame.

Only numpy + Pillow.

Usage
  measure-look.py IMG [IMG ...]                      -> JSON per image
  measure-look.py --compare REF MINE [--label name]  -> table REF vs MINE with diff + pass/fail
Options
  --size WxH        resize (Lanczos) before measuring (use the reference size, e.g. 768x432,
                    so resolution-dependent measures - grain, detail - are comparable)
  --exclude x0,y0,x1,y1   fractional rectangle ignored by every measure (e.g. a stock
                    watermark). Applied identically to both images. Repeatable.
  --skip a,b        (compare) measures to leave out of pass/fail (e.g. hue for a palette V2)
  --json OUT        (compare) also write the result as JSON

Measures (luminance = Rec.709 on gamma-encoded sRGB, scale 0..255)
  lum_p1..p99        luminance percentiles
  pct_above_90       % pixels with luminance > 90% (229.5)
  pct_below_5        % pixels with luminance < 5% (12.75)
  sat_mean           mean HSV saturation (0..1) of pixels with luminance > 5%
  hue_shadow/mid/high  saturation-weighted circular mean hue (deg) of pixels in
                     luminance bands 5-33% / 33-66% / >66%
  glow_r50/r25/r10   distance (fraction of frame width) from the brightest blurred
                     point at which the radial mean luminance falls to 50/25/10% of
                     (peak - floor) above floor (floor = p1). NaN if never reached.
  haze_top/mid/bot   contrast p95-p5 of luminance in the top / middle / bottom thirds
  haze_near/far      contrast in the central 50% box ("near") vs the outer border ("far")
  grain              median std-dev of a high-pass (img - gauss(1.5px)) over the flattest
                     10% of 16x16 blocks with mean luminance > 5% (0 if none)
  grain_black        same, over blocks with mean luminance <= 5% (pure black should be 0)
  detail             Laplacian variance of luminance
  vignette           mean luminance of the four corner boxes / centre box
"""
import argparse, json, math, sys
import numpy as np
from PIL import Image

MEASURES = ["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "pct_above_90", "pct_below_5",
            "sat_mean", "hue_shadow", "hue_mid", "hue_high", "glow_r50", "glow_r25", "glow_r10",
            "haze_top", "haze_mid", "haze_bot", "haze_near", "haze_far", "grain", "grain_black",
            "detail", "vignette"]
HUES = {"hue_shadow", "hue_mid", "hue_high"}
# absolute floors so that "10%" is meaningful for values near 0
ABS_FLOOR = {"lum_p1": 3, "lum_p5": 3, "lum_p50": 3, "pct_above_90": 0.5, "pct_below_5": 1.0,
             "sat_mean": 0.03, "glow_r50": 0.01, "glow_r25": 0.01, "glow_r10": 0.01,
             "grain": 0.3, "grain_black": 0.3, "detail": 2.0, "vignette": 0.05,
             "haze_top": 3, "haze_mid": 3, "haze_bot": 3, "haze_near": 3, "haze_far": 3}


def gauss1d(sigma):
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    return k / k.sum()


def blur(a, sigma):
    k = gauss1d(sigma)
    r = len(k) // 2
    p = np.pad(a, ((0, 0), (r, r)), mode="edge")
    a = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(len(k)))
    p = np.pad(a, ((r, r), (0, 0)), mode="edge")
    return sum(k[i] * p[i:i + a.shape[0], :] for i in range(len(k)))


def load(path, size=None):
    im = Image.open(path).convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im, dtype=np.float64)


def measure(rgb, excludes=()):
    h, w, _ = rgb.shape
    valid = np.ones((h, w), bool)
    for x0, y0, x1, y1 in excludes:
        valid[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = False
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    Lv = L[valid]
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(Lv, p))
    out["pct_above_90"] = float((Lv > 229.5).mean() * 100)
    out["pct_below_5"] = float((Lv < 12.75).mean() * 100)
    mx = rgb.max(axis=2); mn = rgb.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    # hue in degrees
    d = np.maximum(mx - mn, 1e-6)
    hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    lit = valid & (L > 12.75)
    out["sat_mean"] = float(sat[lit].mean()) if lit.any() else 0.0
    for name, lo, hi in (("hue_shadow", 12.75, 84.15), ("hue_mid", 84.15, 168.3), ("hue_high", 168.3, 256)):
        m = valid & (L >= lo) & (L < hi)
        wgt = sat[m]
        if m.sum() < 50 or wgt.sum() < 1e-3:
            out[name] = float("nan"); continue
        hr = np.deg2rad(hue[m])
        out[name] = float(np.rad2deg(math.atan2((np.sin(hr) * wgt).sum(), (np.cos(hr) * wgt).sum())) % 360)
    # glow falloff
    Lb = blur(np.where(valid, L, 0), max(1.0, w * 0.006))
    py, px = np.unravel_index(np.argmax(np.where(valid, Lb, -1)), Lb.shape)
    yy, xx = np.mgrid[0:h, 0:w]
    rad = np.sqrt((yy - py) ** 2 + (xx - px) ** 2)
    nb = int(min(w, h) * 0.75)
    ri = np.clip(rad.astype(int), 0, nb)
    sums = np.bincount(ri[valid], weights=L[valid], minlength=nb + 1)
    cnts = np.bincount(ri[valid], minlength=nb + 1)
    prof = sums / np.maximum(cnts, 1)
    prof = np.convolve(prof, np.ones(3) / 3, mode="same")
    peak = prof[:3].max(); floor = out["lum_p1"]
    for frac, key in ((0.5, "glow_r50"), (0.25, "glow_r25"), (0.10, "glow_r10")):
        tgt = floor + (peak - floor) * frac
        idx = np.nonzero(prof[1:] < tgt)[0]
        out[key] = float((idx[0] + 1) / w) if len(idx) else float("nan")

    def contrast(mask):
        v = L[mask & valid]
        return float(np.percentile(v, 95) - np.percentile(v, 5)) if v.size > 50 else float("nan")
    t3 = np.zeros((h, w), bool)
    out["haze_top"] = contrast(np.pad(np.ones((h // 3, w), bool), ((0, h - h // 3), (0, 0))))
    out["haze_mid"] = contrast(np.pad(np.ones((h // 3, w), bool), ((h // 3, h - 2 * (h // 3)), (0, 0))))
    out["haze_bot"] = contrast(np.pad(np.ones((h - 2 * (h // 3), w), bool), ((2 * (h // 3), 0), (0, 0))))
    near = t3.copy(); near[h // 4:3 * h // 4, w // 4:3 * w // 4] = True
    out["haze_near"] = contrast(near)
    out["haze_far"] = contrast(~near)
    # grain
    hp = L - blur(L, 1.5)
    lo = blur(L, 4.0)
    gy, gx = np.gradient(lo)
    gmag = np.sqrt(gx ** 2 + gy ** 2)
    bs = 16
    stats = []
    for y in range(0, h - bs + 1, bs):
        for x in range(0, w - bs + 1, bs):
            if not valid[y:y + bs, x:x + bs].all():
                continue
            stats.append((gmag[y:y + bs, x:x + bs].mean(), hp[y:y + bs, x:x + bs].std(), L[y:y + bs, x:x + bs].mean()))
    stats = np.array(stats)

    def flat_grain(sel):
        s = stats[sel]
        if len(s) == 0:
            return 0.0
        s = s[np.argsort(s[:, 0])][:max(1, len(s) // 10)]
        return float(np.median(s[:, 1]))
    out["grain"] = flat_grain(stats[:, 2] > 12.75)
    out["grain_black"] = flat_grain(stats[:, 2] <= 12.75)
    lap = L[1:-1, 1:-1] * -4 + L[:-2, 1:-1] + L[2:, 1:-1] + L[1:-1, :-2] + L[1:-1, 2:]
    out["detail"] = float(lap[valid[1:-1, 1:-1]].var())
    cb = max(4, int(min(h, w) * 0.10))
    corners = np.concatenate([L[:cb, :cb].ravel(), L[:cb, -cb:].ravel(), L[-cb:, :cb].ravel(), L[-cb:, -cb:].ravel()])
    # centre box (20% of the frame); grows to 40% if an --exclude covers most of it
    for frac in (0.1, 0.2, 0.3):
        ch, cw = int(h * frac), int(w * frac)
        cm = np.zeros((h, w), bool); cm[h // 2 - ch:h // 2 + ch, w // 2 - cw:w // 2 + cw] = True
        cm &= valid
        if cm.sum() > 0.25 * (2 * ch) * (2 * cw):
            break
    out["vignette"] = float(corners.mean() / max(L[cm].mean(), 1e-6))
    out["_peak_xy"] = [float(px / w), float(py / h)]
    return out


def compare(a, b, skip=()):
    rows = []
    for k in MEASURES:
        ra, rb = a[k], b[k]
        if k in HUES:
            if math.isnan(ra) or math.isnan(rb):
                diff, ok = float("nan"), (math.isnan(ra) and math.isnan(rb))
            else:
                diff = ((rb - ra + 180) % 360) - 180
                ok = abs(diff) <= 10
            rel = None
        else:
            if math.isnan(ra) or math.isnan(rb):
                diff, rel, ok = float("nan"), None, (math.isnan(ra) and math.isnan(rb))
            else:
                diff = rb - ra
                tol = max(abs(ra) * 0.10, ABS_FLOOR.get(k, 0))
                rel = diff / ra * 100 if abs(ra) > 1e-9 else None
                ok = abs(diff) <= tol
        rows.append({"measure": k, "ref": ra, "mine": rb, "diff": diff, "rel_pct": rel,
                     "pass": ok, "skipped": k in skip})
    return rows


def fmt(v):
    if v is None or (isinstance(v, float) and math.isnan(v)):
        return "n/a"
    return f"{v:.3f}" if abs(v) < 10 else f"{v:.1f}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--compare", action="store_true")
    ap.add_argument("--size")
    ap.add_argument("--exclude", action="append", default=[])
    ap.add_argument("--skip", default="")
    ap.add_argument("--label", default="")
    ap.add_argument("--json")
    a = ap.parse_args()
    size = tuple(int(v) for v in a.size.split("x")) if a.size else None
    ex = [tuple(float(v) for v in e.split(",")) for e in a.exclude]
    if a.compare:
        ref, mine = (measure(load(p, size), ex) for p in a.images[:2])
        skip = set(s for s in a.skip.split(",") if s)
        rows = compare(ref, mine, skip)
        print(f"### {a.label or a.images[1]}")
        print("| measure | ref | mine | diff | pass |\n|---|---|---|---|---|")
        for r in rows:
            p = "skip" if r["skipped"] else ("PASS" if r["pass"] else "FAIL")
            rel = f" ({r['rel_pct']:+.0f}%)" if r["rel_pct"] is not None else ""
            print(f"| {r['measure']} | {fmt(r['ref'])} | {fmt(r['mine'])} | {fmt(r['diff'])}{rel} | {p} |")
        npass = sum(r["pass"] for r in rows if not r["skipped"]); ntot = sum(not r["skipped"] for r in rows)
        print(f"\n{npass}/{ntot} within tolerance")
        if a.json:
            json.dump({"label": a.label, "ref": ref, "mine": mine, "rows": rows}, open(a.json, "w"), indent=1)
    else:
        res = {p: measure(load(p, size), ex) for p in a.images}
        json.dump(res, sys.stdout, indent=1)
        print()


if __name__ == "__main__":
    main()
