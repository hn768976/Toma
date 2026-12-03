#!/usr/bin/env python3
"""Analysis tool: smooth beam-angle tracks from beam_angles.py output (Viterbi
through angle-vs-time energy). Two tracks per column (top + bottom fixture);
the second is found after suppressing the first. Also logs a per-column beam
strength and a global 'flare' measure (light along the truss line).

usage: python3 beam_tracks.py <prefix> <frames_dir>
"""
import sys, glob, json
import numpy as np
from PIL import Image

pre, fd = sys.argv[1], sys.argv[2]
R = np.load(pre + ".npy")  # (T, 6, A)
T, C, A = R.shape
ANG = np.linspace(-85, 85, A)
MAXJ = 4  # max bins per sample (2 frames): 10 deg/2 frames


def viterbi(E):
    T, A = E.shape
    cost = np.zeros((T, A)); back = np.zeros((T, A), int)
    cost[0] = -E[0]
    pen = 0.02 * (np.arange(A)[:, None] - np.arange(A)[None]) ** 2
    pen[np.abs(np.arange(A)[:, None] - np.arange(A)[None]) > MAXJ] = 1e9
    for t in range(1, T):
        tot = cost[t - 1][None, :] + pen  # [to, from]
        back[t] = tot.argmin(1)
        cost[t] = tot.min(1) - E[t]
    path = [int(cost[-1].argmin())]
    for t in range(T - 1, 0, -1):
        path.append(int(back[t, path[-1]]))
    return np.array(path[::-1])


out = {}
for c in range(C):
    E = R[:, c] / (R[:, c].max() + 1e-9)
    p1 = viterbi(E)
    E2 = E.copy()
    for t in range(T):
        E2[t, max(0, p1[t] - 6):p1[t] + 7] *= 0.05
    p2 = viterbi(E2)
    out[c] = {"a1": ANG[p1].tolist(), "a2": ANG[p2].tolist(),
              "s1": [float(E[t, p1[t]]) for t in range(T)], "s2": [float(E[t, p2[t]]) for t in range(T)]}

files = sorted(glob.glob(fd + "/*.png"))[::2]
flare = []
for f in files:
    a = np.asarray(Image.open(f).convert("L")).astype(float) / 255
    flare.append(float(a[95:140, :].mean()))  # glow just below truss: high when aimed at camera
out["flare"] = flare
json.dump(out, open(pre + "_tracks.json", "w"))

# overlay plot
for c in range(C):
    E = R[:, c] / (R[:, c].max() + 1e-9)
    im = np.stack([E.T] * 3, -1) * 200
    for t in range(T):
        im[np.searchsorted(ANG, out[c]["a1"][t]), t] = [255, 60, 60]
        im[np.searchsorted(ANG, out[c]["a2"][t]), t] = [60, 255, 60]
    Image.fromarray(im.astype(np.uint8)).resize((T * 2, A * 3), Image.NEAREST).save(f"{pre}_trk{c}.png")
