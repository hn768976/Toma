#!/usr/bin/env python3
"""Joint refit of each flare's broad components (wash, glow, core, disc, floor)
across frames of its fade: display = clip(k(t) * light). Streak params stay
from the peak fit. Usage: fit_joint.py <fit_dir> <B.npy> <start> [knee]
(knee: highlight shoulder start, as in src/look.ts; omit for a hard clip)"""
import json, sys, os, numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, os.path.dirname(__file__))
import flaremodel as fm
fit_dir, Bpath, s = sys.argv[1], sys.argv[2], int(sys.argv[3])
KNEE = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
def shoulder(x):
    if KNEE >= 1.0: return np.clip(x, 0, 1)
    r = KNEE + (1 - KNEE) * (1 - np.exp(-(x - KNEE) / (1 - KNEE)))
    return np.clip(np.where(x > KNEE, r, x), 0, 1)
B = np.load(Bpath)
curves = json.load(open(os.path.join(fit_dir, 'curves.json')))
H, W = 168, 298
yy, xx = np.mgrid[0:H, 0:W]; u = (xx + 0.5 - W / 2) / H; v = (yy + 0.5 - H / 2) / H
mask = np.ones((H, W), bool); mask[92:124, 64:235] = False
# subsample pixels for speed: every pixel near centre, every 2nd elsewhere
sel = mask & ((np.hypot(u, v) < 0.3) | ((yy % 2 == 0) & (xx % 2 == 0)))
uu, vv = u[sel], v[sel]
qp = os.path.join(fit_dir, f'q{s+3:03d}.json'); q = json.load(open(qp))
mc = curves[str(s)]['main']
ks = [0, 4, 8, 12, 16, len(mc) - 5]
imgs = [B[s + 3 + k].astype(float).reshape(168, 2, 298, 2, 3).mean((1, 3))[sel] / 255 for k in ks]
free = [n for n in fm.BROAD if not (q.get('d_r', 0) == 0 and n.startswith('d_'))]
lo = dict(w_cx=-0.5, w_cy=-0.4, w_sx=0.1, w_sy=0.1, w_p=0.4, g_s=0.01, g_asp=0.4, g_p=0.4, c_a=0, c_s=0.005, c_asp=0.4, c_p=1,
          d_sx=0.3, d_sy=0.2, d_edge=0.005)
hi = dict(w_cx=0.5, w_cy=0.4, w_sx=5, w_sy=5, w_p=10, g_s=0.6, g_asp=3, g_p=4, c_a=300, c_s=0.4, c_asp=3, c_p=8,
          d_sx=1.5, d_sy=1.2, d_edge=0.3)
for n in free:
    if n not in lo:
        lo[n] = 0.0; hi[n] = 6.0 if n[0] in 'g' else (1.0 if n[0] in 'cd' else 3.0)
lb = np.array([lo[n] for n in free]); ub = np.array([hi[n] for n in free])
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
    return np.concatenate([(shoulder(L * mc[k]) - im).ravel() for k, im in zip(ks, imgs)])
b = np.sqrt(np.mean(res(x0) ** 2))
r = least_squares(res, x0, bounds=(lb, ub), x_scale='jac', max_nfev=1500, loss='soft_l1', f_scale=0.05)
q.update(zip(free, map(float, r.x)))
json.dump(q, open(qp, 'w'), indent=1)
print(s, 'joint rmse %.4f -> %.4f' % (b, np.sqrt(np.mean(r.fun ** 2))), 'nfev', r.nfev)
