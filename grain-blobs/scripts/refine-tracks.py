#!/usr/bin/env python3
"""refine-tracks.py — fit the tracked blobs to what the reference LOOKS like.

track-reference.py (EM) fits each ink's *mass distribution*; a weak, wide haze
and a strong, compact blob can then end up with the wrong balance. This step
refines every keyframe by least squares (Levenberg–Marquardt, numeric Jacobian)
so that the shader's own model — sum of envelopes exp(-0.5*q^power), then the
plateau coverage curve — reproduces the reference's unmixed ink coverage map.

Usage (ink clip, "unmix" tracks):
  python3 scripts/refine-tracks.py <frames-dir> <tracks-in.json> <tracks-out.json>
      --ground R,G,B --ink-a R,G,B --ink-b R,G,B
      --power 1.65 --plateau 1.5 --ink 0.85 --amp 0.85 [--mask x0,y0,x1,y1]
Usage (dark clip, "light" tracks): the target per family is the tracker's own
weight map (brightness x hue-family membership) and the model is the plain sum
of envelopes (no coverage curve):
  python3 scripts/refine-tracks.py <frames-dir> <tracks-in.json> <tracks-out.json>
      --mode light --power 0.8 --amp 1.12 --size 0.93 [--mask ...]

<frames-dir> holds the reference frames as f0001.png ... (1-based). Colours are
the V1 palette (sRGB 0..255); the look values must match src/look.ts.
Only numpy + Pillow are needed.
"""
import argparse
import importlib.util
import json
import os

import numpy as np
from PIL import Image

AW, AH = 96, 54


def unmix(path, G, A, B):
    im = np.asarray(Image.open(path).convert("RGB").resize((AW, AH), Image.BOX)).astype(np.float64) / 255
    d = (im - G).reshape(-1, 3)
    M = np.stack([A - G, B - G], 1)  # 3x2, least squares over all three channels
    ab, *_ = np.linalg.lstsq(M, d.T, rcond=None)
    return np.clip(ab.T, 0, 1)  # (N, 2)


def light_maps(path, names):
    """The tracker's 'light' weights: value x soft hue-family membership."""
    here = os.path.dirname(os.path.abspath(__file__))
    spec = importlib.util.spec_from_file_location("tr", os.path.join(here, "track-reference.py"))
    tr = importlib.util.module_from_spec(spec); spec.loader.exec_module(tr)
    rgb = np.asarray(Image.open(path).convert("RGB").resize((AW, AH), Image.BOX)).astype(np.float64) / 255
    h, s, v = tr.hsv(rgb)
    fam = tr.FAMILIES["light"]
    return np.stack([(v * tr.soft_member(h, *fam[n]) * (s > 0.08)).reshape(-1) for n in names], 1)


def to_params(row, k):
    p = []
    for j in range(k):
        amp, cx, cy, sxx, syy, sxy = row[j * 6:j * 6 + 6]
        sx, sy = np.sqrt(max(sxx, 1e-6)), np.sqrt(max(syy, 1e-6))
        rho = np.clip(sxy / (sx * sy), -0.95, 0.95)
        p += [np.sqrt(max(amp, 1e-6)), cx, cy, np.log(sx), np.log(sy), np.arctanh(rho)]
    return np.array(p)


LS_MIN, LS_MAX = np.log(0.02), np.log(1.2)  # component std-dev bounds (frame widths)


def unpack(p, j):
    sa, cx, cy, lsx, lsy, ar = p[j * 6:j * 6 + 6]
    sx, sy = np.exp(np.clip(lsx, LS_MIN, LS_MAX)), np.exp(np.clip(lsy, LS_MIN, LS_MAX))
    return min(abs(sa), 3.0), float(np.clip(cx, -0.6, 1.6)), float(np.clip(cy, -0.6, 1.2)), sx, sy, np.tanh(np.clip(ar, -2.5, 2.5))


def from_params(p, k):
    row = []
    for j in range(k):
        sa, cx, cy, sx, sy, rho = unpack(p, j)
        row += [sa * sa, cx, cy, sx * sx, sy * sy, rho * sx * sy]
    return row


SIZE = 1.0  # the shader's sizeScale (set from --size)


def density(p, k, P, power):
    v = np.zeros(len(P))
    for j in range(k):
        sa, cx, cy, sx, sy, rho = unpack(p, j)
        sx, sy = sx * SIZE, sy * SIZE
        dx, dy = (P[:, 0] - cx) / sx, (P[:, 1] - cy) / sy
        q = (dx * dx - 2 * rho * dx * dy + dy * dy) / (1 - rho * rho)
        v += sa * sa * np.exp(-0.5 * np.power(np.maximum(q, 0), power))
    return v


def coverage(v, plateau, ink, amp):
    if plateau is None:  # light mode: the shader sums envelopes directly
        return v * amp
    if plateau > 0:
        c = (1 - np.exp(-plateau * v * amp * ink)) / (1 - np.exp(-plateau))
    else:
        c = v * amp * ink
    return np.clip(c, 0, 1)


def lm(p0, k, P, target, wts, prior, lam_prior, a, iters):
    p = p0.copy()
    lam = 1e-2

    def resid(pp):
        r = (coverage(density(pp, k, P, a.power), a.plateau, a.ink, a.amp) - target) * wts
        return np.concatenate([r, (pp - prior) * lam_prior])

    r = resid(p)
    cost = r @ r
    for _ in range(iters):
        J = np.empty((len(r), len(p)))
        for i in range(len(p)):
            h = 1e-4 * max(1.0, abs(p[i]))
            pp = p.copy(); pp[i] += h
            J[:, i] = (resid(pp) - r) / h
        g = J.T @ r
        H = J.T @ J
        while True:
            step = np.linalg.solve(H + lam * np.diag(np.diag(H) + 1e-9), -g)
            pn = p + step
            rn = resid(pn)
            cn = rn @ rn
            if cn < cost:
                p, r, cost = pn, rn, cn
                lam = max(lam / 3, 1e-6)
                break
            lam *= 4
            if lam > 1e6:
                return p, cost
    return p, cost


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames"); ap.add_argument("tracks_in"); ap.add_argument("tracks_out")
    ap.add_argument("--mode", choices=["unmix", "light"], default="unmix")
    ap.add_argument("--ground"); ap.add_argument("--ink-a"); ap.add_argument("--ink-b")
    ap.add_argument("--size", type=float, default=1.0, help="the shader's sizeScale")
    ap.add_argument("--power", type=float, default=1.65)
    ap.add_argument("--plateau", type=float, default=1.5)
    ap.add_argument("--ink", type=float, default=0.85)
    ap.add_argument("--amp", type=float, default=0.85)
    ap.add_argument("--mask")
    ap.add_argument("--iters", type=int, default=12)
    ap.add_argument("--prior", type=float, default=0.02, help="pull toward the previous key (temporal coherence)")
    ap.add_argument("--smooth", type=float, default=1.0, help="gaussian sigma across keys after refining")
    a = ap.parse_args()
    global SIZE
    SIZE = a.size
    if a.mode == "light":
        a.plateau = None
    else:
        col = lambda s: np.array([float(v) for v in s.split(",")]) / 255
        G, A, B = col(a.ground), col(a.ink_a), col(a.ink_b)

    t = json.load(open(a.tracks_in))
    k, step = t["k"], t["step"]
    names = list(t["families"].keys())  # ink A first, ink B second
    yy, xx = np.mgrid[0:AH, 0:AW]
    P = np.stack([(xx + 0.5) / AW, (yy + 0.5) / AW], -1).reshape(-1, 2)
    wts = np.ones((AH, AW))
    if a.mask:
        x0, y0, x1, y1 = [int(v) for v in a.mask.split(",")]
        sx = 768 / AW
        wts[int(y0 / sx):int(np.ceil(y1 / sx)), int(x0 / sx):int(np.ceil(x1 / sx))] = 0
    wts = wts.reshape(-1)

    nkeys = len(t["families"][names[0]])
    out_rows = {n: [] for n in names}
    prev = {n: None for n in names}
    before = after = 0.0
    for i in range(nkeys):
        fpath = f"{a.frames}/f{i * step + 1:04d}.png"
        ab = light_maps(fpath, names) if a.mode == "light" else unmix(fpath, G, A, B)
        for c, n in enumerate(names):
            row = t["families"][n][i]
            p0 = to_params(row, k) if prev[n] is None else prev[n]
            prior = p0.copy()
            r0 = (coverage(density(to_params(row, k), k, P, a.power), a.plateau, a.ink, a.amp) - ab[:, c]) * wts
            p, cost = lm(p0, k, P, ab[:, c], wts, prior, a.prior if prev[n] is not None else 0.0, a, a.iters if i else 60)
            before += r0 @ r0
            after += cost
            prev[n] = p
            out_rows[n].append(from_params(p, k) + list(row[k * 6:]))
        if i % 25 == 0:
            print(f"key {i}/{nkeys}  rms before {np.sqrt(before / ((i + 1) * len(names) * len(P))):.4f}"
                  f"  after {np.sqrt(after / ((i + 1) * len(names) * len(P))):.4f}", flush=True)

    sig = a.smooth
    for n in names:
        arr = np.array(out_rows[n])
        if sig > 0:
            r = int(np.ceil(sig * 3))
            kern = np.exp(-0.5 * (np.arange(-r, r + 1) / sig) ** 2); kern /= kern.sum()
            pad = np.pad(arr, ((r, r), (0, 0)), mode="reflect")
            arr = np.stack([np.convolve(pad[:, c], kern, mode="valid") for c in range(arr.shape[1])], 1)
        t["families"][n] = [[round(float(x), 5) for x in row] for row in arr]
    t["refined"] = {"mode": a.mode, "ground": a.ground, "ink_a": a.ink_a, "ink_b": a.ink_b, "power": a.power,
                    "plateau": a.plateau, "ink": a.ink, "amp": a.amp, "size": a.size}
    with open(a.tracks_out, "w") as fh:
        json.dump(t, fh, separators=(",", ":"))
    print("rms coverage error: EM", np.sqrt(before / (nkeys * len(names) * len(P))).round(4),
          "-> refined", np.sqrt(after / (nkeys * len(names) * len(P))).round(4))


if __name__ == "__main__":
    main()
