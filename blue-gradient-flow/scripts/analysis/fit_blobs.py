#!/usr/bin/env python3
"""Analysis tool (not needed to render): fits the reference's motion with a
small procedural model so V1 follows its timing.

Model (per frame):  s(x, y) = base + sum_k a_k * exp(-0.5 * ((u/sx_k)^2 + (v/sy_k)^2))
where (u, v) is (x - cx_k, y - cy_k) rotated by theta_k, and s is the
gamma-encoded luma. The colour comes from a separate ramp (see fit_ramp).
Output: per-blob Fourier coefficients (period = loop length), written to
src/fitted-motion.json.

usage: python3 fit_blobs.py <frames_dir> <out_json> [K]
"""
import json, sys, glob
import numpy as np
from PIL import Image
from scipy.optimize import least_squares

frames_dir, out_json = sys.argv[1], sys.argv[2]
K = int(sys.argv[3]) if len(sys.argv) > 3 else 5
GW, GH = 96, 54
ASPECT = 16 / 9
files = sorted(glob.glob(frames_dir + "/*.png"))
N = len(files)
STEP = int(sys.argv[4]) if len(sys.argv) > 4 else 6
keys = list(range(0, N, STEP))

ys, xs = np.mgrid[0:GH, 0:GW]
X = (xs + 0.5) / GW * ASPECT  # x in [0, 16/9]
Y = (ys + 0.5) / GH           # y in [0, 1], top = 0
W = np.ones((GH, GW))
W[Y < 0.07] = 0; W[Y > 0.93] = 0                     # edge lines are modelled separately
W[(Y > 0.38) & (Y < 0.61) & (X > 0.62) & (X < 1.16)] = 0  # stock watermark box


def luma(path):
    im = Image.open(path).convert("RGB").resize((GW, GH), Image.BOX)
    a = np.asarray(im).astype(float) / 255
    return a @ np.array([0.2126, 0.7152, 0.0722])


def render(p):
    base = p[0]
    s = np.full_like(X, base)
    for k in range(K):
        cx, cy, lsx, lsy, th, a = p[1 + 6 * k: 7 + 6 * k]
        c, si = np.cos(th), np.sin(th)
        dx, dy = X - cx, Y - cy
        u = c * dx + si * dy
        v = -si * dx + c * dy
        s = s + a * np.exp(-0.5 * ((u / np.exp(lsx)) ** 2 + (v / np.exp(lsy)) ** 2))
    return s


def init():
    rng = np.random.default_rng(3)
    p = [0.05]
    for k in range(K):
        p += [rng.uniform(0.2, 1.6), rng.uniform(0.1, 0.9), np.log(0.3), np.log(0.2), rng.uniform(0, 3), 0.1]
    return np.array(p)


lo = [0.0] + [-0.6, -0.6, np.log(0.05), np.log(0.05), -np.inf, 0.0] * K
hi = [0.3] + [ASPECT + 0.6, 1.6, np.log(1.5), np.log(1.5), np.inf, 1.0] * K

targets = {i: luma(files[i]) for i in keys}
p = init()
# global start: fit frame 0 from several random inits, keep the best
best = None
for seed in range(6):
    rng = np.random.default_rng(seed)
    q = init(); q[1::6][:K] = rng.uniform(0.1, 1.7, K); q[2::6][:K] = rng.uniform(0.1, 0.9, K)
    r = least_squares(lambda q: ((render(q) - targets[0]) * W).ravel(), q, bounds=(lo, hi), max_nfev=400)
    if best is None or r.cost < best.cost:
        best = r
p = best.x
LAM = float(sys.argv[5]) if len(sys.argv) > 5 else 0.15  # temporal smoothness
results = {}
for pas in range(2):
    for i in keys:
        prev = p.copy()
        f = lambda q: np.concatenate([((render(q) - targets[i]) * W).ravel(), LAM * (q - prev)])
        r = least_squares(f, prev, bounds=(lo, hi), max_nfev=200)
        p = r.x
        if pas == 1:
            results[i] = p.copy()
    print("pass", pas, "done")

P = np.array([results[i] for i in keys])  # (nkeys, nparams)
rmse = [np.sqrt((((render(P[j]) - targets[i]) ** 2) * W).sum() / W.sum()) for j, i in enumerate(keys)]
print("per-key RMSE (0-1 luma): mean %.4f max %.4f" % (np.mean(rmse), np.max(rmse)))

# periodic Catmull-Rom interpolation between keys, checked at in-between frames
def cr(Pk, t):
    n = len(Pk); u = t / STEP; i = int(np.floor(u)); f = u - i
    p0, p1, p2, p3 = (Pk[(i + d) % n] for d in (-1, 0, 1, 2))
    return 0.5 * ((2 * p1) + (-p0 + p2) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (-p0 + 3 * p1 - 3 * p2 + p3) * f ** 3)
Pu = P.copy()
for j in range(K):
    col = 1 + 6 * j + 4
    Pu[:, col] = np.unwrap(P[:, col] * 2) / 2
wrapjump = np.abs(Pu[0] - Pu[-1]); steps = np.abs(np.diff(Pu, axis=0))
print("wrap jump / median step (max over params): %.2f" % np.max(wrapjump / (np.median(steps, axis=0) + 1e-4)))
mid = [i + STEP // 2 for i in keys if i + STEP // 2 < N]
rm = [np.sqrt((((render(cr(Pu, i)) - luma(files[i])) ** 2) * W).sum() / W.sum()) for i in mid]
print("catmull-rom in-between RMSE: mean %.4f max %.4f" % (np.mean(rm), np.max(rm)))
# periodic Fourier fit per parameter (theta unwrapped; its net change over the loop is snapped to k*pi)
H = 5
t = np.array(keys) / N * 2 * np.pi
A = np.column_stack([np.ones_like(t)] + [f(h * t) for h in range(1, H + 1) for f in (np.cos, np.sin)])
coefs, drift = [], []
for j in range(P.shape[1]):
    y = P[:, j].copy()
    d = 0.0
    if j > 0 and (j - 1) % 6 == 4:  # theta
        y = np.unwrap(y * 2) / 2
        tot = (y[-1] - y[0]) * len(keys) / (len(keys) - 1)
        d = np.round(tot / np.pi) * np.pi
        y = y - d * np.array(keys) / N
    c, *_ = np.linalg.lstsq(A, y, rcond=None)
    coefs.append(c.tolist()); drift.append(float(d))
C = np.array(coefs)
sm = [render(np.array([ (A[j] @ C[q]) + drift[q] * keys[j] / N for q in range(P.shape[1])])) for j in range(len(keys))]
rmse2 = [np.sqrt((((sm[j] - targets[i]) ** 2) * W).sum() / W.sum()) for j, i in enumerate(keys)]
print("after Fourier smoothing: mean %.4f max %.4f" % (np.mean(rmse2), np.max(rmse2)))
json.dump({"keys": keys, "raw": P.tolist(), "K": K, "harmonics": H, "periodFrames": N, "aspect": ASPECT,
           "paramOrder": ["base", "cx", "cy", "logSx", "logSy", "theta", "amp"],
           "coefs": C.tolist(), "drift": drift, "rmse": float(np.mean(rmse2))}, open(out_json, "w"), indent=1)
