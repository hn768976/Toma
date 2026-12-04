#!/usr/bin/env python3
"""Fit the cell field's motion to a reference clip (analysis tool, run once).

Model (luminance, frame coords: x in 0..ASPECT, y in 0..1):
    d_i   = |(p - s_i) * (1/AX, 1)| / w_i  anisotropic, weighted distance to seed i
                                         (weights give cells different sizes and
                                         curved, arc-like borders)
    F1,F2 = nearest and second-nearest distance
    L     = LO + (HI - LO) * (1 - exp(-(F1 / S)^2)) + RIDGE * exp(-((F2 - F1) / WR)^2)
Global shape parameters (AX, S, WR, RIDGE, LO, HI) are fitted on a few frames, then
seed positions are fitted frame by frame (30 fps), warm-started from the previous
frame. Seeds that leave the frame are allowed to re-enter where the reference shows a
new dark cell centre. The result is smoothed in time and written to
src/data/cell-track.json.

Usage: python3 scripts/fit-cells.py refs/<reference>.mp4
"""
import json
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d, minimum_filter
from scipy.optimize import least_squares

W, H = 112, 63
ASPECT = 16 / 9
FRAMES = 152
K = 10
REPEL = 0.22  # seeds closer than this (frame heights) are pushed apart


def load(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,scale={W}:{H}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    ).stdout
    d = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float64) / 255
    d = d[:FRAMES]
    return d


gx = (np.arange(W) + 0.5) / W * ASPECT
gy = (np.arange(H) + 0.5) / H
PX, PY = np.meshgrid(gx, gy)


def model(seeds, g):
    AX, S, WR, RIDGE, LO, HI = g
    sx = seeds[0::3]
    sy = seeds[1::3]
    sw = seeds[2::3]
    d = np.sqrt(((PX[None] - sx[:, None, None]) / AX) ** 2 + (PY[None] - sy[:, None, None]) ** 2) / sw[:, None, None]
    d = np.partition(d, 1, axis=0)
    F1, F2 = d[0], d[1]
    return LO + (HI - LO) * (1 - np.exp(-((F1 / S) ** 2))) + RIDGE * np.exp(-(((F2 - F1) / WR) ** 2))


def minima(Lf):
    l = gaussian_filter(Lf, 2.0)
    m = minimum_filter(l, size=15, mode="nearest") == l
    ys, xs = np.nonzero(m)
    return [((x + 0.5) / W * ASPECT, (y + 0.5) / H, l[y, x]) for y, x in zip(ys, xs)]


def init_seeds(Lf):
    pts = [(x, y) for x, y, _ in minima(Lf)]
    # ring of seeds outside the frame
    ring = []
    for t in np.linspace(0, 2 * np.pi, 16, endpoint=False):
        ring.append((ASPECT / 2 + np.cos(t) * ASPECT * 0.75, 0.5 + np.sin(t) * 0.8))
    for p in ring:
        if len(pts) >= K:
            break
        pts.append(p)
    return np.array([(x, y, 1.0) for x, y in pts[:K]]).ravel()


LO_B = np.tile([-0.6, -0.6, 0.6], K)
HI_B = np.tile([ASPECT + 0.6, 1.6, 1.6], K)


def repel(p):
    xy = np.stack([p[0::3], p[1::3]], 1)
    dd = np.sqrt(((xy[:, None] - xy[None]) ** 2).sum(-1))
    iu = np.triu_indices(K, 1)
    return 0.5 * np.maximum(0, REPEL - dd[iu])


def fit_seeds(target, start, g, prev=None, nfev=150, lam=0.05):
    def res(p):
        r = (model(p, g) - target).ravel()
        if prev is not None:
            return np.concatenate([r, lam * (p - prev), repel(p)])
        return np.concatenate([r, repel(p)])

    s = np.clip(start, LO_B + 1e-3, HI_B - 1e-3)
    r = least_squares(res, s, bounds=(LO_B, HI_B), max_nfev=nfev, diff_step=1e-3)
    return r.x, r.cost


def main():
    v = load(sys.argv[1])
    L = v @ np.array([0.2126, 0.7152, 0.0722])

    # 1) global shape: alternate seeds / shape on a few frames
    g = np.array([1.5, 0.35, 0.03, 0.05, 0.06, 0.55])
    sample = [0, 40, 80, 120, 150]
    seeds = {f: init_seeds(L[f]) for f in sample}
    for it in range(0 if "--tail" in sys.argv else 3):
        for f in sample:
            seeds[f], _ = fit_seeds(L[f], seeds[f], g)

        def gres(gg):
            return np.concatenate([(model(seeds[f], gg) - L[f]).ravel() for f in sample])

        gl = np.array([0.8, 0.1, 0.005, 0.0, 0.0, 0.2])
        gh = np.array([3.0, 1.2, 0.2, 0.4, 0.3, 1.0])
        g = least_squares(gres, np.clip(g, gl + 1e-4, gh - 1e-4), bounds=(gl, gh), max_nfev=100).x
        err = np.sqrt(np.mean(gres(g) ** 2)) * 255
        print("shape iter", it, [round(x, 4) for x in g], "rms", round(err, 2), file=sys.stderr)

    # 2) sequential seed fit
    out = []
    prev = init_seeds(L[0])
    prev, _ = fit_seeds(L[0], prev, g, nfev=400)
    first = 0
    if "--tail" in sys.argv:
        # refit only frames >= F, continuing from an earlier fit's (unsmoothed) frames < F
        i = sys.argv.index("--tail")
        first = int(sys.argv[i + 1])
        old = json.load(open(sys.argv[i + 2]))
        g = np.array([old["shape"][k] for k in ["ax", "s", "wr", "ridge", "lo", "hi"]])
        out = [np.array(r) for r in old["seeds"][:first]]
        prev = out[-1]
    for f in range(first, len(L)):
        if L[f].mean() < 0.03:  # black end card in the reference: hold
            out.append(prev)
            print(f"frame {f:3d} black in reference, held", file=sys.stderr)
            continue
        p, cost = fit_seeds(L[f], prev, g, prev=prev)
        # a dark cell centre in the reference that the model misses -> bring in the
        # least useful seed (one that changes the image least when removed)
        resid = gaussian_filter(model(p, g) - L[f], 2.0)
        tgt = None
        if resid.max() > 0.06:
            yy, xx = np.unravel_index(np.argmax(resid), resid.shape)
            tgt = np.array([(xx + 0.5) / W * ASPECT, (yy + 0.5) / H])
        else:
            # a clear dark cell centre in the reference with no seed near it
            seeds_xy = np.stack([p[0::3], p[1::3]], 1)
            cand = [(x, y, l) for x, y, l in minima(L[f]) if l < 0.2 and 0.03 < y < 0.97]
            far = [(np.min(np.hypot(seeds_xy[:, 0] - x, seeds_xy[:, 1] - y)), x, y) for x, y, _ in cand]
            far = [c for c in far if c[0] > 0.28]
            if far:
                _, x, y = max(far)
                tgt = np.array([x, y])
        if tgt is not None:
            base = np.sum((model(p, g) - L[f]) ** 2)
            usefulness = []
            for k in range(K):
                q = p.copy()
                q[3 * k] = -0.59
                q[3 * k + 1] = -0.59
                usefulness.append(np.sum((model(q, g) - L[f]) ** 2) - base)
            k = int(np.argmin(usefulness))
            q = p.copy()
            q[3 * k : 3 * k + 2] = tgt
            q[3 * k + 2] = 1.0
            q2, cost2 = fit_seeds(L[f], q, g, prev=None)
            c1 = np.sum((model(p, g) - L[f]) ** 2)
            c2 = np.sum((model(q2, g) - L[f]) ** 2)
            if c2 < c1 * (0.97 if resid.max() <= 0.06 else 0.9):
                print(f"frame {f}: moved seed {k} to {tgt.round(2)} ({c1:.2f}->{c2:.2f})", file=sys.stderr)
                p = q2
        prev = p
        out.append(p)
        rms = np.sqrt(np.mean((model(p, g) - L[f]) ** 2)) * 255
        print(f"frame {f:3d} rms {rms:5.2f}", file=sys.stderr)
    out = np.array(out)
    sm = gaussian_filter1d(out, 1.2, axis=0, mode="nearest")
    rms_all = [float(np.sqrt(np.mean((model(sm[f], g) - L[f]) ** 2)) * 255) for f in range(len(L)) if L[f].mean() >= 0.03]
    doc = {
        "about": "Fitted from the reference by scripts/fit-cells.py: per-frame (30 fps) seed positions "
        "[x0,y0,w0,x1,y1,w1,...] in frame units (x 0..16/9, y 0..1 from top) and the brightness model's shape.",
        "k": K, "aspect": ASPECT,
        "shape": dict(zip(["ax", "s", "wr", "ridge", "lo", "hi"], [round(float(x), 5) for x in g])),
        "fit_rms_255": round(float(np.mean(rms_all)), 2),
        "seeds": [[round(float(x), 4) for x in r] for r in sm],
        "per_seed": "x, y, weight",
    }
    json.dump(doc, open("src/data/cell-track.json", "w"))
    print("mean rms", np.mean(rms_all), "wrote src/data/cell-track.json", file=sys.stderr)


if __name__ == "__main__":
    main()
