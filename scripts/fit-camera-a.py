#!/usr/bin/env python3
"""Fit a perspective camera to reference A (glow-line-chart) from hand-read
node centres and grid lines (coordinates in the 898x506 reference frame 1).
Same conventions as three.js: camera looks down -Z, Euler order YXZ.
Prints the fitted parameters scaled to the 3840x2160 composition."""
import json
import numpy as np
from scipy.optimize import least_squares

W, H = 898.0, 506.0
blue = [(165, 253), (180, 253), (199, 253), (220, 253), (240, 253), (262, 253), (285, 253),
        (308, 253), (333, 253), (358, 253), (385, 253), (415, 253), (444, 253), (476, 253),
        (509, 253), (543, 253), (580, 253), (620, 253), (661, 253), (704, 253), (750, 253),
        (799, 253), (850, 253)]
pink = [(22, 281), (47, 283), (73, 285), (99, 286), (128, 288), (158, 290), (190, 292),
        (226, 295), (262, 298), (303, 300), (345, 303), (393, 306), (443, 308), (498, 310),
        (559, 312), (625, 316), (698, 318), (778, 322), (868, 326)]
# vertical grid lines: (top point, bottom point)
verts = [((455, 0), (385, 506)), ((650, 0), (585, 506)), ((310, 0), (228, 506)), ((172, 0), (85, 506))]


def rot(yaw, pitch, roll):
    cy, sy = np.cos(yaw), np.sin(yaw)
    cp, sp = np.cos(pitch), np.sin(pitch)
    cr, sr = np.cos(roll), np.sin(roll)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    Rz = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
    return Ry @ Rx @ Rz


def project(P, cam):
    C, R, f = cam
    Pc = (np.atleast_2d(P) - C) @ R  # == R^T (P - C)
    z = -Pc[:, 2]
    return np.stack([W / 2 + f * Pc[:, 0] / z, H / 2 - f * Pc[:, 1] / z], 1), z


def unpack(p):
    C = p[0:3]
    R = rot(*p[3:6])
    f = p[6]
    xb0, xp0, yp, zp, zg = p[7:12]
    xg = p[12:16]
    return (C, R, f), xb0, xp0, yp, zp, zg, xg


def resid(p):
    cam, xb0, xp0, yp, zp, zg, xg = unpack(p)
    r = []
    Pb = np.array([[xb0 + i, 0, 0] for i in range(len(blue))])
    q, _ = project(Pb, cam)
    r.append((q - np.array(blue)).ravel())
    Pp = np.array([[xp0 + i, yp, zp] for i in range(len(pink))])
    q, _ = project(Pp, cam)
    r.append((q - np.array(pink)).ravel())
    for k, (t, b) in enumerate(verts):
        A, _ = project(np.array([[xg[k], -20, zg], [xg[k], 20, zg]]), cam)
        d = A[1] - A[0]
        n = np.array([-d[1], d[0]]) / np.linalg.norm(d)
        r.append(np.array([np.dot(np.array(t) - A[0], n), np.dot(np.array(b) - A[0], n)]) * 0.7)
    return np.concatenate(r)


best = None
for yaw0 in (0.6, 0.9, 1.2):
    for zc in (6, 12, 20):
        p0 = np.array([8, 0, zc, yaw0, 0.0, 0.0, 700, -10, -10, -1.5, 2.0, -2.0, 0, 6, -4, -10])
        try:
            s = least_squares(resid, p0, max_nfev=20000)
        except Exception:
            continue
        if best is None or s.cost < best.cost:
            best = s
p = best.x
cam, xb0, xp0, yp, zp, zg, xg = unpack(p)
rms = np.sqrt(np.mean(best.fun ** 2))
fov = 2 * np.degrees(np.arctan(H / 2 / p[6]))
print("rms px (898 frame):", round(float(rms), 2))
out = dict(camPos=[float(v) for v in p[0:3]], yaw=float(p[3]), pitch=float(p[4]), roll=float(p[5]),
           vfovDeg=float(fov), blueX0=float(xb0), pinkX0=float(xp0), pinkY=float(yp), pinkZ=float(zp),
           gridZ=float(zg), gridX=[float(v) for v in xg])
print(json.dumps(out, indent=1))
# depths of a few points for focus
_, zb = project(np.array([[xb0 + i, 0, 0] for i in range(len(blue))]), cam)
print("blue depths", np.round(zb, 2))
