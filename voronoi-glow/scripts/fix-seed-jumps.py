#!/usr/bin/env python3
"""Post-process src/data/cell-track.json (run after fit-cells.py).

When the fit relocates a seed (a new dark cell appears in the reference), the
smoothed track makes that seed zip across the frame in a few frames. This replaces
each such jump with: the old cell shrinking away (weight -> ~0 at its old position),
then the new cell growing in place (weight ~0 -> fitted weight at its new position).
A weight near zero makes a cell vanish smoothly in the weighted Voronoi field.
"""
import json
import sys

import numpy as np

JUMP = 0.06      # per-frame displacement that counts as a relocation
SHRINK = 8       # frames for the old cell to shrink away
GROW = 10        # frames for the new cell to grow in
WMIN = 0.03


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def main():
    path = "src/data/cell-track.json"
    d = json.load(open(path))
    S = np.array(d["seeds"])  # frames x (3K)
    F, K3 = S.shape
    K = K3 // 3
    P = S.reshape(F, K, 3).copy()
    events = []
    for k in range(K):
        v = np.linalg.norm(np.diff(P[:, k, :2], axis=0), axis=1)
        f = 0
        while f < F - 1:
            if v[f] > JUMP:
                a = f
                while f < F - 1 and v[f] > JUMP * 0.3:
                    f += 1
                b = f  # jump spans frames a..b
                events.append((k, a, b))
            f += 1
    # relocations in the last frames are caused by the reference's black end card: undo them
    late = [(k, a, b) for k, a, b in events if a >= F - 6]
    for k, a, b in late:
        P[a:, k] = P[a - 1, k]
        print(f"seed {k}: late jump at {a} ignored (held)", file=sys.stderr)
    events = [e for e in events if e not in late]
    for k, a, b in events:
        pre = max(0, a - 1)
        post = min(F - 1, b + 1)
        old = P[pre, k].copy()
        new = P[post, k].copy()
        mid = (a + b) // 2
        s0 = max(0, mid - SHRINK - GROW // 2)
        s1 = mid - GROW // 2          # old cell fully gone here; new one starts growing
        g1 = min(F - 1, s1 + GROW)    # new cell fully grown here
        for f in range(s0, max(g1, post) + 1):
            if f < s1:
                t = smooth((f - s0) / max(1, s1 - s0))
                P[f, k, :2] = P[f, k, :2] if f < pre else old[:2]
                P[f, k, 2] = old[2] + (WMIN - old[2]) * t
            else:
                t = smooth((f - s1) / max(1, g1 - s1))
                if f <= post:
                    P[f, k, :2] = new[:2]
                target = new[2] if f <= post else P[f, k, 2]
                P[f, k, 2] = WMIN + (target - WMIN) * t
        print(f"seed {k}: jump frames {a}-{b}  {old[:2].round(2)} -> {new[:2].round(2)}; shrink {s0}-{s1}, grow {s1}-{g1}", file=sys.stderr)
    # the first frames are the fit settling in: extrapolate them from frames 3..8
    # (hold instead when a seed is moving fast there)
    t = np.arange(3, 9)
    for k in range(K):
        speed = np.linalg.norm(np.polyfit(t, P[3:9, k, :2], 1)[0])
        for c in range(3):
            co = np.polyfit(t, P[3:9, k, c], 1)
            for f in range(3):
                P[f, k, c] = np.polyval(co, f) if speed < 0.04 else P[3, k, c]
    # ...and the last frames from F-12..F-6 (the reference ends on a black frame)
    t = np.arange(F - 12, F - 5)
    for k in range(K):
        for c in range(3):
            co = np.polyfit(t, P[F - 12 : F - 5, k, c], 1)
            for f in range(F - 5, F):
                P[f, k, c] = np.polyval(co, f)
    P[:, :, 2] = np.maximum(P[:, :, 2], WMIN)
    # weights only: light temporal smoothing removes steps where events overlap
    from scipy.ndimage import gaussian_filter1d
    P[:, :, 2] = np.maximum(gaussian_filter1d(P[:, :, 2], 1.5, axis=0, mode="nearest"), WMIN)
    d["seeds"] = np.round(P.reshape(F, K3), 4).tolist()
    d["about"] += " Seed relocations replaced by shrink/grow events (scripts/fix-seed-jumps.py)."
    json.dump(d, open(path, "w"))
    v = np.linalg.norm(np.diff(P[:, :, :2], axis=0), axis=2)
    print("max per-frame seed move after fix:", v.max().round(4), file=sys.stderr)


if __name__ == "__main__":
    main()
