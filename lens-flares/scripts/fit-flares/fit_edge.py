#!/usr/bin/env python3
"""Refit a flare's lens-disc edge (and the floor/wash levels it trades off with),
weighting the pixels around the disc rim so its edge sharpness and rim colour
match. Usage: fit_edge.py <fit_dir> <B.npy> <start>"""
import json, sys, os, numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, os.path.dirname(__file__))
import flaremodel as fm
fit_dir, Bpath, s = sys.argv[1], sys.argv[2], int(sys.argv[3])
B = np.load(Bpath)
curves = json.load(open(os.path.join(fit_dir, 'curves.json')))
H, W = 168, 298
yy, xx = np.mgrid[0:H, 0:W]; u = (xx + 0.5 - W / 2) / H; v = (yy + 0.5 - H / 2) / H
mask = np.ones((H, W), bool); mask[92:124, 64:235] = False
qp = os.path.join(fit_dir, f'q{s+3:03d}.json'); q = json.load(open(qp))
rd = np.hypot(u / q['d_sx'], v / q['d_sy'])
sel = mask & (np.hypot(u, v) > 0.25)
wt = np.where((rd[sel] > 0.8) & (rd[sel] < 1.25), 3.0, 1.0)
uu, vv = u[sel], v[sel]
mc = curves[str(s)]['main']
ks = [0, 8, 16]
imgs = [B[s + 3 + k].astype(float).reshape(168, 2, 298, 2, 3).mean((1, 3))[sel] / 255 for k in ks]
free = ['d_r', 'd_g', 'd_b', 'd_sx', 'd_sy', 'd_edge', 'f_r', 'f_g', 'f_b', 'w_r', 'w_g', 'w_b', 'w_p']
lo = dict(d_sx=0.3, d_sy=0.2, d_edge=0.005, w_p=0.4); hi = dict(d_sx=1.5, d_sy=1.2, d_edge=0.3, w_p=10)
lb = np.array([lo.get(n, 0.0) for n in free]); ub = np.array([hi.get(n, 3.0) for n in free])
x0 = np.clip(np.array([q[n] for n in free]), lb + 1e-7, ub - 1e-7)
def light(d):
    wash, glow, core, disc, sa, sb, bars = fm.parts(d, uu, vv)
    acc = np.zeros((len(uu), 3))
    for i, c in enumerate('rgb'):
        acc[:, i] = (d['w_' + c] * wash + d['g_' + c] * glow + d['c_a'] * d['c_' + c] * core + d['d_' + c] * disc
                     + d['s_' + c] * (d['a_a'] * sa + d['b_a'] * sb + d['r_a'] * bars) + d['f_' + c])
    return acc
def res(x):
    d = dict(q); d.update(zip(free, x))
    L = light(d)
    return np.concatenate([((np.clip(L * mc[k], 0, 1) - im) * wt[:, None]).ravel() for k, im in zip(ks, imgs)])
b = np.sqrt(np.mean(res(x0) ** 2))
r = least_squares(res, x0, bounds=(lb, ub), x_scale='jac', max_nfev=400)
q.update(zip(free, map(float, r.x)))
json.dump(q, open(qp, 'w'), indent=1)
print(s, 'edge rmse %.4f -> %.4f' % (b, np.sqrt(np.mean(r.fun ** 2))), {n: round(q[n], 4) for n in free})
