#!/usr/bin/env python3
"""Analysis tool (not needed to render). Global, loop-safe fit of the
reference's motion: K soft elliptical blobs whose parameters are periodic
Fourier series over the loop (period = clip length), fitted jointly to all
sampled frames. Smooth and seamless by construction.

Model:  s(x, y, t) = base + sum_k a_k(t) * exp(-0.5 * ((u/sx_k)^2 + (v/sy_k)^2))
(u, v) = (x - cx_k, y - cy_k) rotated by theta_k; s = gamma-encoded luma.

usage: python3 fit_global.py <frames_dir> <init_json (fit_blobs output)> <out_json> [H]
"""
import json, sys, glob
import numpy as np
from PIL import Image
from scipy.optimize import least_squares

fd, init_json, out_json = sys.argv[1:4]
H = int(sys.argv[4]) if len(sys.argv) > 4 else 3
GW, GH = 64, 36
ASPECT = 16 / 9
files = sorted(glob.glob(fd + "/*.png"))
N = len(files)
keys = list(range(0, N, 6))
ys, xs = np.mgrid[0:GH, 0:GW]
X = (xs + 0.5) / GW * ASPECT
Y = (ys + 0.5) / GH
W = np.ones((GH, GW))
W[Y < 0.07] = 0; W[Y > 0.93] = 0
W[(Y > 0.38) & (Y < 0.61) & (X > 0.62) & (X < 1.16)] = 0
mask = W.ravel() > 0


def luma(p):
    a = np.asarray(Image.open(p).convert("RGB").resize((GW, GH), Image.BOX)).astype(float) / 255
    return a @ np.array([0.2126, 0.7152, 0.0722])


T = np.stack([luma(files[i]).ravel()[mask] for i in keys])  # (F, P)
Xm, Ym = X.ravel()[mask], Y.ravel()[mask]
tt = np.array(keys) / N * 2 * np.pi
B = np.column_stack([np.ones_like(tt)] + [f(h * tt) for h in range(1, H + 1) for f in (np.cos, np.sin)])  # (F, 2H+1)
NB = B.shape[1]

ini = json.load(open(init_json))
K = ini["K"]
raw = np.array(ini["raw"])  # (nkeys_init, 1 + 6K)
kin = np.array(ini["keys"]) / N * 2 * np.pi
Bi = np.column_stack([np.ones_like(kin)] + [f(h * kin) for h in range(1, H + 1) for f in (np.cos, np.sin)])
raw_u = raw.copy()
drift = np.zeros(1 + 6 * K)
for k in range(K):
    j = 1 + 6 * k + 4
    raw_u[:, j] = np.unwrap(raw[:, j] * 2) / 2
    tot = (raw_u[-1, j] - raw_u[0, j]) * len(kin) / (len(kin) - 1)
    drift[j] = np.round(tot / np.pi) * np.pi
    raw_u[:, j] -= drift[j] * np.array(ini["keys"]) / N
C0, *_ = np.linalg.lstsq(Bi, raw_u, rcond=None)  # (NB, nparam)
C0[:, 0] = 0; C0[0, 0] = raw[:, 0].mean()        # constant base
tfrac = np.array(keys) / N


def params(C):
    P = B @ C.reshape(NB, -1)
    return P + drift[None] * tfrac[:, None]


def model(C):
    P = params(C)
    out = np.repeat(P[:, :1], len(Xm), 1)
    for k in range(K):
        cx, cy, lsx, lsy, th, a = (P[:, 1 + 6 * k + i][:, None] for i in range(6))
        c, s = np.cos(th), np.sin(th)
        dx, dy = Xm[None] - cx, Ym[None] - cy
        u = c * dx + s * dy
        v = -s * dx + c * dy
        out = out + np.abs(a) * np.exp(-0.5 * ((u / np.exp(lsx)) ** 2 + (v / np.exp(lsy)) ** 2))
    return out


def res(C):
    r = (model(C) - T).ravel()
    reg = 0.002 * C.reshape(NB, -1)[1:].ravel()  # mild preference for gentle motion
    return np.concatenate([r, reg])


r0 = np.sqrt(np.mean((model(C0.ravel()) - T) ** 2))
print("init RMSE %.4f" % r0)
sol = least_squares(res, C0.ravel(), max_nfev=60, x_scale="jac", verbose=0)
C = sol.x
rm = np.sqrt(np.mean((model(C) - T) ** 2, axis=1))
print("global fit RMSE mean %.4f max %.4f" % (rm.mean(), rm.max()))
# check in-between frames (never seen by the fit)
mids = [i + 3 for i in keys]
Tm = np.stack([luma(files[i]).ravel()[mask] for i in mids])
tfm = np.array(mids) / N
Bm = np.column_stack([np.ones(len(mids))] + [f(h * tfm * 2 * np.pi) for h in range(1, H + 1) for f in (np.cos, np.sin)])
Bsave, tsave = B, tfrac
B, tfrac = Bm, tfm
rmm = np.sqrt(np.mean((model(C) - Tm) ** 2, axis=1))
B, tfrac = Bsave, tsave
print("in-between RMSE mean %.4f max %.4f" % (rmm.mean(), rmm.max()))
json.dump({
    "K": K, "harmonics": H, "periodFrames": N, "aspect": ASPECT,
    "paramOrder": ["base", "cx", "cy", "logSx", "logSy", "theta", "amp"],
    "note": "param(t) = c0 + sum_h (c_cos[h] cos(2 pi h t/P) + c_sin[h] sin(2 pi h t/P)) + drift * t/P; amp uses abs(); x in [0, 16/9], y in [0, 1] top-down",
    "coefs": C.reshape(NB, -1).T.tolist(), "drift": drift.tolist(),
    "rmse": float(rm.mean()), "rmseInBetween": float(rmm.mean()),
}, open(out_json, "w"), indent=1)
