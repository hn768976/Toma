#!/usr/bin/env python3
"""
fit-camera-B.py REFERENCE.mp4 - solve the ticker-table V1 camera from reference B frame 0.

1. Row edges: on frame 0 (898x506) the bright top bevel of every light row is a strong
   dark->light step going down. It is detected on vertical scan lines every 8 px (median
   across 13 px to suppress text), then chained across the frame into 5 row-edge lines.
2. Column edges: hand-read points along the left edge of the price column (one per row).
3. Fit: a pinhole camera (position, target on z=0, roll, vertical fov, radial k) is fitted by
   Nelder-Mead so that the projected row lines y = const pass through the detected chains,
   and the column landmarks fall on their projected corners.
   World units: 1 = row pitch; the table lies in z = 0, rows along +x, away = +y.
4. Column widths were then read by back-projecting the visible column seams through the fitted
   camera (about 4.0 / 4.15 / 4.15 / 4.3 row heights); see COLS in ticker-table/src/config.ts.
   In the scene, y is offset by +2 rows (so light and dark rows land on the same rows as in the
   reference); x is used as is.

Prints the rms error of the rows and landmarks and the camera in three.js convention
(camera.up = +y, lookAt(target), then rotateZ(roll)).
"""
import json, subprocess, sys
import numpy as np

W, H = 898, 506
ref = sys.argv[1] if len(sys.argv) > 1 else "refs/refB.mp4"
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", ref, "-frames:v", "1", "-vf", f"scale={W}:{H}", "-f", "rawvideo",
                      "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
L = np.frombuffer(raw, np.uint8).reshape(H, W).astype(np.float32)


def medf(x, k):
    p = np.pad(x, k // 2, mode="edge")
    return np.array([np.median(p[i:i + k]) for i in range(len(x))])


def gderiv(x, s):
    r = np.arange(-int(4 * s), int(4 * s) + 1); k = -r * np.exp(-r * r / (2 * s * s)); k /= np.abs(k).sum() / 2
    return np.convolve(np.pad(x, len(r) // 2, mode="edge"), k[::-1], "valid")


# 1. detect dark->light steps (going down) on vertical scan lines
pts = []
for u in range(10, W - 10, 8):
    g = gderiv(medf(np.median(L[:, u - 6:u + 7], axis=1), 9), 2)
    for v in range(3, H - 3):
        if g[v] > 3.0 and g[v] == g[v - 3:v + 4].max():
            pts.append((u, v))
us = sorted({u for u, _ in pts}); by = {u: sorted(v for uu, v in pts if uu == u) for u in us}
chains, used = [], set()
for i, u in enumerate(us):
    for v in by[u]:
        if (u, v) in used: continue
        ch = [(u, v)]; used.add((u, v)); slope = 0.0; miss = 0; cu, cv = u, v
        for u2 in us[i + 1:]:
            pred = cv + slope * (u2 - cu)
            c = [w for w in by[u2] if abs(w - pred) < 3 and (u2, w) not in used]
            if c:
                w = min(c, key=lambda w: abs(w - pred)); ch.append((u2, w)); used.add((u2, w)); cu, cv = u2, w; miss = 0
                if len(ch) > 4: slope = np.polyfit([p[0] for p in ch[-8:]], [p[1] for p in ch[-8:]], 1)[0]
            else:
                miss += 1
                if miss > 4: break
        if len(ch) >= 30: chains.append(np.array(ch, float))
chains.sort(key=lambda c: np.polyval(np.polyfit(c[:, 0], c[:, 1], 2), 450))
# chain j (top to bottom) is the top edge of the light row whose far boundary is y = 6 - 2j
lines = [(6.0 - 2 * j, c[::2]) for j, c in enumerate(chains)]

# 2. landmarks: left edge of the price column (x = 8.06) at row boundaries y = -2 + k
LM = [(0, 388, 478), (1, 405, 415), (2, 420, 358), (3, 435, 302), (4, 448, 253), (5, 462, 200), (6, 475, 150),
      (7, 488, 103), (8, 497, 60), (9, 503, 18)]
P = np.array([(8.06, -2.0 + k, 0.0) for k, _, _ in LM]); T = np.array([(u, v) for _, u, v in LM], float)


def project(p, X):
    cx, cy, cz, tx, ty, roll, fov, k = p
    C = np.array([cx, cy, cz]); f = C - np.array([tx, ty, 0.0]); f /= np.linalg.norm(f)
    x = np.cross([0, 1.0, 0], f); x /= np.linalg.norm(x); y = np.cross(f, x)
    cr, sr = np.cos(np.radians(roll)), np.sin(np.radians(roll)); x, y = cr * x + sr * y, -sr * x + cr * y
    d = X - C; xc, yc, zc = d @ x, d @ y, d @ f
    if (zc >= -1e-3).any(): return None
    t = np.tan(np.radians(fov) / 2); px, py = (xc / -zc) / t, (yc / -zc) / t
    r2 = px * px + py * py; px, py = px * (1 + k * r2), py * (1 + k * r2)
    return np.stack([(px * H / W + 1) / 2 * W, (1 - py) / 2 * H], 1)


XS = np.linspace(-25, 45, 400)


def err(p, parts=False):
    if not (3 < p[6] < 80) or p[2] < 0.5 or abs(p[7]) > 0.5: return 1e12
    q = project(p, P)
    if q is None: return 1e12
    e1 = float(((q - T) ** 2).sum()); e2 = 0.0
    for yv, c in lines:
        q = project(p, np.stack([XS, np.full_like(XS, yv), np.zeros_like(XS)], 1))
        if q is None: return 1e12
        o = np.argsort(q[:, 0]); e2 += float(((np.interp(c[:, 0], q[o, 0], q[o, 1]) - c[:, 1]) ** 2).sum())
    return (e1, e2) if parts else e1 + e2


def nelder(fn, x0, step, iters=3000):
    n = len(x0); S = [np.array(x0, float)] + [np.array(x0, float) + np.eye(n)[i] * step[i] for i in range(n)]
    F = [fn(s) for s in S]
    for _ in range(iters):
        o = np.argsort(F); S = [S[i] for i in o]; F = [F[i] for i in o]
        c = np.mean(S[:-1], 0); xr = c + (c - S[-1]); fr = fn(xr)
        if fr < F[0]:
            xe = c + 2 * (c - S[-1]); fe = fn(xe); S[-1], F[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < F[-2]: S[-1], F[-1] = xr, fr
        else:
            xc = c + 0.5 * (S[-1] - c); fc = fn(xc)
            if fc < F[-1]: S[-1], F[-1] = xc, fc
            else: S = [S[0]] + [S[0] + 0.5 * (s - S[0]) for s in S[1:]]; F = [fn(s) for s in S]
    return S[0], F[0]


best = None
for s in ([15, -3.4, 14, 8.1, 2, 14, 30, 0], [17.6, -4.4, 16.2, 8.2, 2, 16, 26, 0], [12, -2, 11, 8.2, 2, 13, 38, 0]):
    p = np.array(s, float)
    for _ in range(4): p, f = nelder(err, p, [2, 2, 2, 1, 1, 5, 5, 0.02])
    if best is None or f < best[1]: best = (p, f)
p = best[0]; e1, e2 = err(p, True)
print(f"rows: {len(lines)} chains, rms {np.sqrt(e2 / sum(len(c) for _, c in lines)):.2f} px; landmarks rms {np.sqrt(e1 / len(T)):.2f} px")
print(json.dumps({"position": [round(v, 3) for v in p[:3]], "target": [round(p[3], 3), round(p[4], 3), 0],
                  "roll": round(p[5], 2), "fov": round(p[6], 2), "k": round(p[7], 4)}))
print("scene (y + 2):", json.dumps({"position": [round(p[0], 3), round(p[1] + 2, 3), round(p[2], 3)],
                                    "target": [round(p[3], 3), round(p[4] + 2, 3), 0]}))
