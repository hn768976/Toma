#!/usr/bin/env python3
"""track-reference.py — turn a reference clip into keyframe *tracks* of its
colour masses. No pixels are kept: each frame becomes a handful of soft
ellipses per colour family (a coarse "lighting plan").

For every frame and every hue family a small Gaussian mixture (K components)
is fitted to that family's weight map by weighted EM, warm-started from the
previous frame so components keep their identity over time. Per component:
  amp       peak value of the component (in the weight map's units, 0..1)
  cx, cy    centre, frame-width units (x 0..1, y 0..H/W)
  sxx, syy, sxy   covariance (extent + orientation)
Per family per frame also: r, g, b — the family's typical colour (weighted
mean of its strongest 30 %, sRGB 0..1).
Series are smoothed in time and keyed every --step frames into a JSON file.

Usage:
  python3 -I scripts/track-reference.py <frames_dir> <n_frames> <mode> <out.json>
         [--step 3] [--half] [--mask x0,y0,x1,y1] [--k 4] [--smooth 2] [--minstd 0.03]
  mode = "light"  (dark clip, weight = brightness, hue families cyan/blue)
         "ink"    (light clip, weight = colour distance from the ground, hue families)
         "inkmix" (light clip, one mixture; each component also stores its own
                   colour r,g,b after its 6 geometry values)
         "unmix"  (light clip, each pixel unmixed into two inks over the ground:
                   rgb = ground + a_pink*(pink-ground) + a_peri*(peri-ground);
                   one mixture per ink abundance map)
  --half  track only the first half (palindromic clip; the shader folds time)
Frames are expected as f0001.png ... (ffmpeg -i ref.mp4 dir/f%04d.png).
"""
import argparse
import json

import numpy as np
from PIL import Image

FAMILIES = {
    "light": {"cyan": (170, 214), "blue": (214, 260)},
    "ink": {"periwinkle": (225, 258), "violet": (258, 282), "pink": (282, 320)},
    # one mixture over all colour; every component carries its own colour
    "inkmix": {"ink": (0, 360)},
    # linear unmixing into two inks over the ground (violet = their overlap)
    "unmix": {"pink": (0, 360), "periwinkle": (0, 360)},  # hue range unused
}
# endmember inks for "unmix" (sRGB 0..255), just beyond the clip's extremes
ENDMEMBERS = {"pink": (239, 163, 252), "periwinkle": (178, 163, 249)}
GROUND_INK = np.array([251, 246, 252]) / 255.0
AW, AH = 96, 54
MINVAR = (0.03) ** 2  # overridden by --minstd
PADX, PADY = 24, 16  # mirror padding (analysis pixels) around the frame
TOP_PCT = 70  # family colour = weighted mean of its strongest 30 %


def hsv(rgb):
    mx = rgb.max(-1)
    mn = rgb.min(-1)
    d = mx - mn
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.where(d > 0, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    return h, s, mx


def soft_member(h, lo, hi, feather=6.0):
    a = np.clip((h - (lo - feather)) / (2 * feather), 0, 1)
    b = np.clip(((hi + feather) - h) / (2 * feather), 0, 1)
    return np.minimum(a, b)


def gauss_eval(P, mu, cov):
    d = P - mu
    inv = np.linalg.inv(cov)
    q = np.einsum("ni,ij,nj->n", d, inv, d)
    return np.exp(-0.5 * q) / (2 * np.pi * np.sqrt(np.linalg.det(cov)))


def em(P, w, comps, iters):
    """Weighted EM. comps: list of (pi, mu, cov). Returns updated comps."""
    W = w.sum()
    if W < 1e-9:
        return comps
    for _ in range(iters):
        dens = np.stack([pi * gauss_eval(P, mu, cov) for pi, mu, cov in comps], 1) + 1e-300
        resp = dens / dens.sum(1, keepdims=True)
        new = []
        for j in range(len(comps)):
            rw = resp[:, j] * w
            nj = rw.sum()
            if nj < 1e-6 * W:
                # dead component: keep it, tiny weight, so identity survives
                pi, mu, cov = comps[j]
                new.append((1e-4, mu, cov))
                continue
            mu = (rw[:, None] * P).sum(0) / nj
            d = P - mu
            cov = (rw[:, None, None] * np.einsum("ni,nj->nij", d, d)).sum(0) / nj + np.eye(2) * MINVAR
            new.append((nj / W, mu, cov))
        s = sum(c[0] for c in new)
        comps = [(pi / s, mu, cov) for pi, mu, cov in new]
    return comps


def responsibilities(P, comps):
    dens = np.stack([pi * gauss_eval(P, mu, cov) for pi, mu, cov in comps], 1) + 1e-300
    return dens / dens.sum(1, keepdims=True)


def init_comps(P, w, k, rng):
    # weighted k-means++ seeding
    idx = [rng.choice(len(P), p=w / w.sum())]
    for _ in range(k - 1):
        d2 = np.min(((P[:, None, :] - P[idx][None]) ** 2).sum(-1), 1)
        pr = w * d2
        idx.append(rng.choice(len(P), p=pr / pr.sum()))
    return [(1.0 / k, P[i].copy(), np.eye(2) * 0.08 ** 2) for i in idx]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames")
    ap.add_argument("n", type=int)
    ap.add_argument("mode", choices=list(FAMILIES))
    ap.add_argument("out")
    ap.add_argument("--step", type=int, default=3)
    ap.add_argument("--half", action="store_true")
    ap.add_argument("--mask")
    ap.add_argument("--k", type=int, default=4)
    ap.add_argument("--smooth", type=float, default=2.0, help="temporal gaussian sigma, frames")
    ap.add_argument("--minstd", type=float, default=0.03, help="minimum component std-dev (frame widths)")
    a = ap.parse_args()
    global MINVAR
    MINVAR = a.minstd ** 2

    rng = np.random.default_rng(12345)
    n_use = a.n // 2 + 1 if a.half else a.n
    yy, xx = np.mgrid[-PADY:AH + PADY, -PADX:AW + PADX]
    P = np.stack([(xx + 0.5) / AW, (yy + 0.5) / AW], -1).reshape(-1, 2)
    area_scale = (AW + 2 * PADX) * (AH + 2 * PADY) / (AW * AH)
    valid = np.ones((AH, AW), bool)
    if a.mask:  # mask given in 768x432 pixels
        x0, y0, x1, y1 = [int(v) for v in a.mask.split(",")]
        sx = 768 / AW
        valid[int(y0 / sx):int(np.ceil(y1 / sx)), int(x0 / sx):int(np.ceil(x1 / sx))] = False
    vflat = valid.reshape(-1)
    fams = FAMILIES[a.mode]
    comps = {k: None for k in fams}
    series = {k: [] for k in fams}
    for i in range(1, n_use + 1):
        im = Image.open(f"{a.frames}/f{i:04d}.png").convert("RGB").resize((AW, AH), Image.BOX)
        rgb = np.asarray(im).astype(np.float64) / 255
        h, s, v = hsv(rgb)
        if a.mode == "light":
            base = v
        elif a.mode == "unmix":
            # solve d = a_p*(E_p-G) + a_w*(E_w-G) in the red/green plane, a >= 0
            d = (rgb - GROUND_INK)[..., :2]
            M = np.array([[ENDMEMBERS[k][c] / 255 - GROUND_INK[c] for k in ("pink", "periwinkle")] for c in (0, 1)])
            ab = np.einsum("ij,hwj->hwi", np.linalg.inv(M), d)
            abund = {"pink": np.clip(ab[..., 0], 0, 1.5), "periwinkle": np.clip(ab[..., 1], 0, 1.5)}
        elif a.mode == "inkmix":
            base = np.clip(np.sqrt(((rgb - GROUND_INK) ** 2).sum(-1)) / 0.5, 0, 1)
        else:
            base = np.clip(np.sqrt(((rgb - GROUND_INK) ** 2).sum(-1)) / 0.5, 0, 1)
        for name, (lo, hi) in fams.items():
            if a.mode == "unmix":
                wmap = abund[name]
            elif a.mode == "inkmix":
                wmap = base
            else:
                wmap = base * soft_member(h, lo, hi) * (s > 0.08)
            # fill the masked (watermark) hole from its surroundings so the fit isn't biased
            if a.mask:
                fill = wmap.copy()
                for _ in range(30):
                    pad = np.pad(fill, 1, mode="edge")
                    avg = (pad[:-2, 1:-1] + pad[2:, 1:-1] + pad[1:-1, :-2] + pad[1:-1, 2:]) / 4
                    fill = np.where(valid, wmap, avg)
                wmap = fill
            # mirror-pad so light that hugs an edge is fitted by components on/past
            # that edge (an EM fit of a clipped mass pulls its centre inward)
            wpad = np.pad(wmap, ((PADY, PADY), (PADX, PADX)), mode="reflect")
            w = wpad.reshape(-1)
            mass = wmap.mean()
            if comps[name] is None:
                comps[name] = em(P, w + 1e-6, init_comps(P, w + 1e-6, a.k, rng), 60)
            else:
                comps[name] = em(P, w + 1e-6, comps[name], 6)
            row = []
            if a.mode == "inkmix":
                rgbpad = np.stack([np.pad(rgb[..., c], ((PADY, PADY), (PADX, PADX)), mode="reflect") for c in range(3)], -1).reshape(-1, 3)
                resp = responsibilities(P, comps[name]) * w[:, None]
            for j, (pi, mu, cov) in enumerate(comps[name]):
                # peak value of this component in weight-map units
                amp = mass * area_scale * pi * (AH / AW) / (2 * np.pi * np.sqrt(np.linalg.det(cov)))
                row += [amp, mu[0], mu[1], cov[0, 0], cov[1, 1], cov[0, 1]]
                if a.mode == "inkmix":
                    rw = resp[:, j]
                    row += list((rgbpad * rw[:, None]).sum(0) / max(rw.sum(), 1e-9))
            wf = wmap.reshape(-1)
            top = wf >= np.percentile(wf, TOP_PCT)
            col = (rgb.reshape(-1, 3)[top] * wf[top, None]).sum(0) / max(wf[top].sum(), 1e-9)
            row += list(col)
            series[name].append(row)

    out = {"endmembers": ENDMEMBERS if a.mode == "unmix" else None,
           "ground": [int(round(v * 255)) for v in GROUND_INK],
           "step": a.step, "half": a.half, "n_ref": a.n, "k": a.k, "families": {},
           "fields": "per component: amp,cx,cy,sxx,syy,sxy (x K), then r,g,b"}
    sig = a.smooth
    r = int(np.ceil(sig * 3))
    kern = np.exp(-0.5 * (np.arange(-r, r + 1) / sig) ** 2)
    kern /= kern.sum()
    for name, arr in series.items():
        arr = np.array(arr)
        pad = np.pad(arr, ((r, r), (0, 0)), mode="reflect")
        sm = np.stack([np.convolve(pad[:, c], kern, mode="valid") for c in range(arr.shape[1])], 1)
        out["families"][name] = [[round(float(x), 5) for x in row] for row in sm[:: a.step]]
    with open(a.out, "w") as fh:
        json.dump(out, fh, separators=(",", ":"))
    for name, arr in out["families"].items():
        arr = np.array(arr)
        print(name, "keys", len(arr), "colour mean", (arr[:, -3:].mean(0) * 255).round())


if __name__ == "__main__":
    main()
