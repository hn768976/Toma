#!/usr/bin/env python3
"""Fit the ticker-table camera to landmarks read off reference B frame 0 (898x506).
Landmarks: row boundaries along the left/right edges of the '$ price' column.
Prints camera position, target (on the table plane z=0), roll and vertical fov
in the same convention as three.js (camera.up=(0,1,0), lookAt, then rotateZ(roll))."""
import numpy as np, json, sys
W, H = 898, 506
W3 = float(sys.argv[1]) if len(sys.argv) > 1 else 3.4   # width of the price column (table units)
X0 = float(sys.argv[2]) if len(sys.argv) > 2 else 8.0   # world x of its left edge
Y0 = float(sys.argv[3]) if len(sys.argv) > 3 else -2.0  # world y of boundary 0
L = [(0,388,478),(1,405,415),(2,420,358),(3,435,302),(4,448,253),(5,462,200),(6,475,150),(7,488,103),(8,497,60),(9,503,18)]
R = [(2,667,368),(4,690,262),(6,712,155),(9,733,22)]
# row boundaries along the left edge of the % column (col1/col2 boundary)
L2 = [(6,262,145),(3,231,276),(0,194,424)]
W2 = float(sys.argv[4]) if len(sys.argv) > 4 else 2.97  # % column width + gap
pts = [((X0, Y0 + k, 0.0), (u, v)) for k, u, v in L] + [((X0 + W3, Y0 + k, 0.0), (u, v)) for k, u, v in R] + [((X0 - W2, Y0 + k, 0.0), (u, v)) for k, u, v in L2]

def project(params, P):
    cx, cy, cz, tx, ty, roll, fov, k = params
    C = np.array([cx, cy, cz]); T = np.array([tx, ty, 0.0])
    f = C - T; f /= np.linalg.norm(f)            # camera +z (looks along -z)
    up = np.array([0, 1.0, 0])
    x = np.cross(up, f); x /= np.linalg.norm(x); y = np.cross(f, x)
    cr, sr = np.cos(np.radians(roll)), np.sin(np.radians(roll))
    x, y = cr * x + sr * y, -sr * x + cr * y   # rotateZ(roll) about the view axis
    out = []
    for p in P:
        d = np.array(p) - C
        xc, yc, zc = d @ x, d @ y, d @ f
        if zc >= -1e-3: return None
        t = np.tan(np.radians(fov) / 2)
        ndx = (xc / -zc) / (t * W / H); ndy = (yc / -zc) / t
        px_, py_ = ndx * W / H, ndy                     # height units, centred
        r2 = px_ * px_ + py_ * py_
        px_, py_ = px_ * (1 + k * r2), py_ * (1 + k * r2)  # radial (barrel k<0) lens distortion
        out.append(((px_ * H / W + 1) / 2 * W, (1 - py_) / 2 * H))
    return np.array(out)

target = np.array([uv for _, uv in pts])
def err(p):
    if not (5 < p[6] < 80) or p[2] < 0.5 or abs(p[7]) > 0.5: return 1e9
    q = project(p, [P for P, _ in pts])
    return 1e9 if q is None else float(((q - target) ** 2).sum())

def nelder(fn, x0, step, iters=6000):
    n = len(x0); S = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * step[i] for i in range(n)]
    F = [fn(s) for s in S]
    for _ in range(iters):
        o = np.argsort(F); S = [S[i] for i in o]; F = [F[i] for i in o]
        c = np.mean(S[:-1], axis=0); xr = c + (c - S[-1]); fr = fn(xr)
        if fr < F[0]:
            xe = c + 2 * (c - S[-1]); fe = fn(xe)
            S[-1], F[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < F[-2]: S[-1], F[-1] = xr, fr
        else:
            xc = c + 0.5 * (S[-1] - c); fc = fn(xc)
            if fc < F[-1]: S[-1], F[-1] = xc, fc
            else:
                S = [S[0]] + [S[0] + 0.5 * (s - S[0]) for s in S[1:]]; F = [fn(s) for s in S]
    return S[0], F[0]

best = None
for start in ([X0 + 8, Y0 - 6, 6, X0, Y0 + 5, 0, 35, -0.1], [X0 + 3, Y0 - 9, 8, X0 + 1, Y0 + 4, 5, 30, -0.2], [X0 + 12, Y0 - 3, 4, X0, Y0 + 6, -5, 45, 0.0], [15, -20, 23, 7.7, 2, 14, 12, -0.15]):
    for _ in range(3):
        p, f = nelder(err, start, [2, 2, 2, 1, 1, 5, 5, 0.05]); start = p
    if best is None or f < best[1]: best = (p, f)
p, f = best
print("rms px:", round(np.sqrt(f / len(pts)), 2))
print(json.dumps({"position": [round(v, 3) for v in p[:3]], "target": [round(p[3], 3), round(p[4], 3), 0], "roll": round(p[5], 2), "fov": round(p[6], 2), "k": round(p[7], 4)}))
