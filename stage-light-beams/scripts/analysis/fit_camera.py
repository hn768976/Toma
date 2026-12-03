#!/usr/bin/env python3
"""Analysis tool: fits a pinhole camera so the 12 fixtures of a straight,
evenly spaced rig project onto the fixture positions measured in the
reference (768x432 grid). Prints values for src/config.ts."""
import numpy as np
from scipy.optimize import least_squares

MX = np.array([140, 232, 323, 415, 518, 627], float)
MY = np.array([69, 90], float)
W, H = 768, 432
FOV = 40.0     # vertical, degrees (fixed: trades off against distance)
SPACING = 1.5  # metres between fixtures
RIG_Y = 6.0    # height of the top row


def project(p, pts):
    camx, camy, camz, yaw, pitch, gap = p
    # camera looks down -z; rotate world->camera by yaw (about y) then pitch (about x)
    d = pts - np.array([camx, camy, camz])
    cy, sy = np.cos(yaw), np.sin(yaw)
    x = cy * d[:, 0] - sy * d[:, 2]
    z = sy * d[:, 0] + cy * d[:, 2]
    y = d[:, 1]
    cp, sp = np.cos(pitch), np.sin(pitch)
    y2 = cp * y + sp * z
    z2 = -sp * y + cp * z
    f = (H / 2) / np.tan(np.deg2rad(FOV) / 2)
    u = W / 2 + f * x / (-z2)
    v = H / 2 - f * y2 / (-z2)
    return u, v


def pts(gap):
    P = []
    for r, yy in enumerate([RIG_Y, RIG_Y - gap]):
        for i in range(6):
            P.append([(i - 2.5) * SPACING, yy, 0.0])
    return np.array(P)


def res(p):
    u, v = project(p, pts(p[5]))
    tu = np.concatenate([MX, MX]); tv = np.repeat(MY, 6)
    return np.concatenate([u - tu, v - tv])


p0 = [0, 1.7, 12, 0.0, 0.2, 0.4]
r = least_squares(res, p0)
print("params camx camy camz yaw pitch gap:", np.round(r.x, 4))
print("yaw deg %.2f pitch deg %.2f" % tuple(np.rad2deg(r.x[3:5])))
u, v = project(r.x, pts(r.x[5]))
print("u", np.round(u, 1)); print("v", np.round(v, 1)); print("max err px", np.abs(res(r.x)).max().round(2))
