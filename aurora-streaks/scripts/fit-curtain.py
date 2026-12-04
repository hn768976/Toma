#!/usr/bin/env python3
"""Fit the aurora curtain's motion to a reference clip (analysis tool, run once).

Model (low-frequency luminance, rays averaged out):
    L(x, y) = bg(y) + amp(x) * P(edge(x) - y)
    P(d) = exp(-(d - PEAK) / UP)          for d >= PEAK (glow rising above the bright edge)
           exp(-((d - PEAK) / DOWN)^2)    for d <  PEAK (soft falloff below the edge)
Two curtain layers are summed (a main curtain and a fainter second one).
edge(x) and amp(x) are Catmull-Rom curves through N control points spanning x in
[-0.1, 1.1]. Each frame (30 fps) is fitted with least squares, warm-started from the
previous frame, with spatial + temporal smoothness penalties; the result is then
smoothed over time and written to src/data/curtain-track.json.

Usage: python3 scripts/fit-curtain.py refs/<reference>.mp4
       python3 scripts/fit-curtain.py refs/<reference>.mp4 --refine <earlier-track.json>   (parallel refinement)
"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.optimize import least_squares
from scipy.ndimage import uniform_filter1d, gaussian_filter1d

W, H = 112, 63
N = 10
UP, DOWN, PEAK = 0.30, 0.07, 0.05
LAYERS = 2
FRAMES = 152


def load(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"fps=30,scale={W}:{H}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
        capture_output=True, check=True,
    ).stdout
    d = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float64) / 255
    return d[:FRAMES]


def catmull(cp, xs):
    # cp: N values at positions linspace(-0.1, 1.1, N)
    pos = (xs + 0.1) / 1.2 * (N - 1)
    i = np.clip(np.floor(pos).astype(int), 0, N - 2)
    t = pos - i
    p0 = cp[np.clip(i - 1, 0, N - 1)]
    p1 = cp[i]
    p2 = cp[i + 1]
    p3 = cp[np.clip(i + 2, 0, N - 1)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)


xs = (np.arange(W) + 0.5) / W
ys = (np.arange(H) + 0.5) / H


def profile(d, up=None, down=None, peak=None):
    up = UP if up is None else up
    down = DOWN if down is None else down
    peak = PEAK if peak is None else peak
    q = d - peak
    return np.where(q >= 0, np.exp(-np.maximum(q, 0) / up), np.exp(-(np.minimum(q, 0) / down) ** 2))


EDGE_SMOOTH = float(os.environ.get("FIT_EDGE_SMOOTH", "0.05"))
EDGE_MIN = float(os.environ.get("FIT_EDGE_MIN", "0.1"))   # highest an edge may sit (0 = top of frame)
TILT = 0.8  # rays lean toward the side where the edge rises (same as the shader)


def model(params, bg, up=None, down=None, peak=None):
    out = bg[:, None] + 0 * xs[None, :]
    X = np.broadcast_to(xs[None, :], (H, W))
    Y = np.broadcast_to(ys[:, None], (H, W))
    for l in range(LAYERS):
        ecp = params[2 * l * N : (2 * l + 1) * N]
        acp = params[(2 * l + 1) * N : (2 * l + 2) * N]
        e = catmull(ecp, xs)
        slope = (catmull(ecp, xs + 0.15) - catmull(ecp, xs - 0.15)) / 0.3
        slope = 1.2 * np.tanh(slope / 1.2)
        h = e[None, :] - Y
        hh = 0.5 * (1 - np.exp(-np.maximum(h, 0) / 0.5))
        x0 = X + TILT * slope[None, :] * hh          # foot of the ray through this pixel
        e0 = catmull(ecp, x0)
        a0 = catmull(acp, x0)
        out = out + a0 * profile(e0 - Y, up, down, peak)
    return out


def refine_one(args):
    f, target, init, bg, shape = args
    up, down, peak = shape
    lo = np.tile(np.concatenate([np.full(N, EDGE_MIN), np.zeros(N)]), LAYERS)
    hi = np.tile(np.concatenate([np.full(N, 1.6), np.full(N, 1.5)]), LAYERS)

    def res(p):
        r = (model(p, bg, up, down, peak) - target).ravel()
        pen = [float(os.environ.get("FIT_ANCHOR", "0.03")) * (p - init)]
        for k in range(2 * LAYERS):
            # edges (even k) get a much stronger smoothness penalty: a curtain's lower edge is a
            # gentle curve; a zig-zag edge renders as crossing arcs
            w2 = EDGE_SMOOTH if k % 2 == 0 else 0.05
            pen.append(w2 * np.diff(p[k * N : (k + 1) * N], 2))
            if k % 2 == 0:
                pen.append(0.3 * w2 * np.diff(p[k * N : (k + 1) * N], 1))
        return np.concatenate([r] + pen)

    s = np.clip(init, lo + 1e-3, hi - 1e-3)
    r = least_squares(res, s, bounds=(lo, hi), max_nfev=100)
    return f, r.x


def refine(path, prev_json):
    """Refit every frame (in parallel) starting from an earlier fit, profile shape fixed."""
    from multiprocessing import Pool

    v = load(path)
    L = v @ np.array([0.2126, 0.7152, 0.0722])
    Lx = uniform_filter1d(L, size=9, axis=2, mode="nearest")
    d = json.load(open(prev_json))
    bg = np.array(d["bg"])
    shape = (d["up"], d["down"], d["peak"])
    global UP, DOWN, PEAK
    UP, DOWN, PEAK = shape
    P = np.array([np.concatenate([np.array(d["layers"][l][k][f]) for l in range(LAYERS) for k in ("edge", "amp")]) for f in range(len(Lx))])
    if EDGE_SMOOTH > 0.05:
        # start from spatially smoothed, clipped edges
        for l in range(LAYERS):
            sl = slice(2 * l * N, (2 * l + 1) * N)
            P[:, sl] = np.clip(gaussian_filter1d(P[:, sl], 1.2, axis=1, mode="nearest"), EDGE_MIN + 0.01, 1.59)
    jobs = [(f, Lx[f], P[f], bg, shape) for f in range(len(Lx)) if L[f].mean() >= 0.03]
    out = P.copy()
    with Pool(int(os.environ.get("FIT_PROCS", "3"))) as pool:
        for f, x in pool.imap_unordered(refine_one, jobs):
            out[f] = x
            print(f"frame {f:3d} rms {np.sqrt(np.mean((model(x, bg) - Lx[f]) ** 2)) * 255:5.2f}", file=sys.stderr)
    out = gaussian_filter1d(out, 1.0, axis=0, mode="nearest")
    write(out, bg, Lx, L, d.get("about", ""))


def write(out, bg, Lx, L, about):
    layers = []
    for l in range(LAYERS):
        layers.append({
            "edge": [[round(float(x), 4) for x in r[2 * l * N : (2 * l + 1) * N]] for r in out],
            "amp": [[round(float(x), 4) for x in r[(2 * l + 1) * N : (2 * l + 2) * N]] for r in out],
        })
    ok = [f for f in range(len(Lx)) if L[f].mean() >= 0.03]
    rms_all = [float(np.sqrt(np.mean((model(out[f], bg) - Lx[f]) ** 2)) * 255) for f in ok]
    doc = {
        "about": "Fitted from the reference by scripts/fit-curtain.py: per-frame (30 fps) control points "
        "for each curtain layer's lower edge (y from top, 0..1, >1 = below frame) and brightness, at x = linspace(-0.1, 1.1, n). "
        "Rays lean by tilt * edge slope (same geometry in the shader).",
        "n": N, "tilt": TILT, "up": UP, "down": DOWN, "peak": PEAK, "fit_rms_255": round(float(np.mean(rms_all)), 2),
        "bg": [round(float(b), 4) for b in bg],
        "layers": layers,
    }
    json.dump(doc, open("src/data/curtain-track.json", "w"))
    print("mean rms", np.mean(rms_all), "wrote src/data/curtain-track.json", file=sys.stderr)


def main():
    if len(sys.argv) > 3 and sys.argv[2] == "--refine":
        return refine(sys.argv[1], sys.argv[3])
    v = load(sys.argv[1])
    L = v @ np.array([0.2126, 0.7152, 0.0722])
    Lx = uniform_filter1d(L, size=9, axis=2, mode="nearest")  # remove rays
    bg = np.percentile(L[L.mean(axis=(1, 2)) >= 0.03], 3, axis=(0, 2))  # per-row background
    lo = np.tile(np.concatenate([np.full(N, 0.1), np.zeros(N)]), LAYERS)
    hi = np.tile(np.concatenate([np.full(N, 1.6), np.full(N, 1.5)]), LAYERS)
    init = np.concatenate([np.full(N, 0.9), np.full(N, 0.3), np.full(N, 0.5), np.full(N, 0.02)])

    def fit_frame(target, prev, up, down, peak, nfev=200):
        def res(p):
            r = (model(p, bg, up, down, peak) - target).ravel()
            pen = [0.03 * (p - prev)]
            for k in range(2 * LAYERS):
                pen.append(0.05 * np.diff(p[k * N : (k + 1) * N], 2))
            return np.concatenate([r] + pen)
        best = None
        for sh in (0.0, 0.15, -0.15):
            st = prev.copy()
            st[:N] += sh
            st = np.clip(st, lo + 1e-3, hi - 1e-3)
            r = least_squares(res, st, bounds=(lo, hi), max_nfev=nfev)
            if best is None or r.cost < best.cost:
                best = r
        return best.x

    # 1) grid search the profile shape on a few frames (independent fits)
    global UP, DOWN, PEAK
    best_shape, best_err = None, 1e9
    for up in (0.3, 0.42, 0.56):
        for down in (0.06, 0.11):
            for peak in (0.03, 0.08):
                err = 0
                for f in (20, 80, 125):
                    p = fit_frame(Lx[f], init, up, down, peak, nfev=60)
                    err += np.mean((model(p, bg, up, down, peak) - Lx[f]) ** 2)
                if err < best_err:
                    best_err, best_shape = err, (up, down, peak)
    UP, DOWN, PEAK = best_shape
    print("profile shape", best_shape, "rms", np.sqrt(best_err / 3) * 255, file=sys.stderr)

    # 2) sequential fit with warm start
    out = []
    prev = init
    for f in range(len(Lx)):
        if L[f].mean() < 0.03:  # black end card of the reference: hold the last fit
            out.append(prev)
            print(f"frame {f:3d} black in reference, held", file=sys.stderr)
            continue
        prev = fit_frame(Lx[f], prev, UP, DOWN, PEAK)
        out.append(prev)
        rms = np.sqrt(np.mean((model(prev, bg) - Lx[f]) ** 2)) * 255
        print(f"frame {f:3d} rms {rms:5.2f}", file=sys.stderr)
    out = gaussian_filter1d(np.array(out), 1.5, axis=0, mode="nearest")
    layers = []
    for l in range(LAYERS):
        layers.append({
            "edge": [[round(float(x), 4) for x in r[2 * l * N : (2 * l + 1) * N]] for r in out],
            "amp": [[round(float(x), 4) for x in r[(2 * l + 1) * N : (2 * l + 2) * N]] for r in out],
        })
    rms_all = [float(np.sqrt(np.mean((model(out[f], bg) - Lx[f]) ** 2)) * 255) for f in range(len(Lx)) if L[f].mean() >= 0.03]
    doc = {
        "about": "Fitted from the reference by scripts/fit-curtain.py: per-frame (30 fps) control points "
        "for each curtain layer's lower edge (y from top, 0..1, >1 = below frame) and brightness, at x = linspace(-0.1, 1.1, n).",
        "n": N, "tilt": TILT, "up": UP, "down": DOWN, "peak": PEAK, "fit_rms_255": round(float(np.mean(rms_all)), 2),
        "bg": [round(float(b), 4) for b in bg],
        "layers": layers,
    }
    json.dump(doc, open("src/data/curtain-track.json", "w"))
    print("mean rms", np.mean(rms_all), file=sys.stderr)
    print("wrote src/data/curtain-track.json", file=sys.stderr)


if __name__ == "__main__":
    main()
