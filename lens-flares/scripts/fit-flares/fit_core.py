#!/usr/bin/env python3
"""Refit the hot-core amplitude/size of each flare across its fade, so the
clipped white core shrinks like the reference (the peak frame alone cannot
see how far above white the core is). Updates q<frame>.json in place."""
import json, sys, os, numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, os.path.dirname(__file__))
from flaremodel import NAMES, render
fit_dir = sys.argv[1]; Bpath = sys.argv[2]
B = np.load(Bpath)
curves = json.load(open(os.path.join(fit_dir, 'curves.json')))
H, W = 168, 298
yy, xx = np.mgrid[0:H, 0:W]; u = (xx + 0.5 - W / 2) / H; v = (yy + 0.5 - H / 2) / H
mask = np.ones((H, W), bool); mask[92:124, 64:235] = False
near = mask & (np.hypot(u, v) < 0.35)
for s in [3, 43, 88, 131, 171, 211]:
    qp = os.path.join(fit_dir, f'q{s+3:03d}.json'); q = json.load(open(qp))
    mc = curves[str(s)]['main']
    ks = [0, 5, 10, 15, len(mc) - 6]
    imgs = [B[s + 3 + k].astype(float).reshape(168, 2, 298, 2, 3).mean((1, 3)) / 255 for k in ks]
    free = ['c_a', 'c_s', 'c_p', 'c_asp']
    def res(x):
        d = dict(q); d.update(zip(free, x))
        P = [d[n] for n in NAMES]
        out = []
        for k, im in zip(ks, imgs):
            # intensity scales the summed (unclipped) light, then clip
            from flaremodel import parts
            Pk = np.array(P, float)
            m = render(P, u[near], v[near])  # clipped at k=1; recompute unclipped below
            dd = dict(zip(NAMES, P))
            import flaremodel as fm
            wash, glow, core, disc, sa, sb, bars = fm.parts(dd, u[near], v[near])
            acc = np.zeros((near.sum(), 3))
            for i, c in enumerate('rgb'):
                acc[:, i] = (dd['w_' + c] * wash + dd['g_' + c] * glow + dd['c_a'] * dd['c_' + c] * core + dd['d_' + c] * disc
                             + dd['s_' + c] * (dd['a_a'] * sa + dd['b_a'] * sb + dd['r_a'] * bars) + dd['f_' + c])
            out.append((np.clip(acc * mc[k], 0, 1) - im[near]).ravel())
        return np.concatenate(out)
    x0 = np.array([max(q['c_a'], 0.5), q['c_s'], q['c_p'], q['c_asp']])
    lb = [0, 0.005, 1, 0.4]; ub = [200, 0.4, 8, 3]
    r = least_squares(res, np.clip(x0, np.array(lb) + 1e-6, np.array(ub) - 1e-6), bounds=(lb, ub), x_scale='jac', max_nfev=300)
    before = np.sqrt(np.mean(res(x0) ** 2)); after = np.sqrt(np.mean(r.fun ** 2))
    q.update(zip(free, map(float, r.x)))
    json.dump(q, open(qp, 'w'), indent=1)
    print(s, 'core', dict(zip(free, np.round(r.x, 4))), 'rmse %.4f -> %.4f' % (before, after))
