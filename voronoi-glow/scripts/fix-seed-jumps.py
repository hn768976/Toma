#!/usr/bin/env python3
"""fix-seed-jumps.py [track.json]   (default src/data/cell-track.json)

Post-process the cell track (run after fit-cells.py and scripts/retime-24.py).

When the fit relocates a seed (a new dark cell appears in the reference), the
smoothed track makes that seed zip across the frame in a few frames. This replaces
each such jump with: the old cell shrinking away (weight -> ~0 at its old position),
then the new cell growing in place (weight ~0 -> fitted weight at its new position).
A weight near zero makes a cell vanish smoothly in the weighted Voronoi field. The seed
moves only during a short hold at that minimum weight, so the move itself is never seen.
Run it on the retimed (30 fps) track so the event lengths are true output frames.
"""
import json
import sys

import numpy as np

JUMP = 0.06      # per-frame displacement that counts as a relocation
SHRINK = 16      # frames for the old cell to shrink away
GROW = 20        # frames for the new cell to grow in
HOLD = 2         # frames held at WMIN while the seed moves (hidden)
WMIN = 0.03


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def merge_close(P, d_full=0.06, d_free=0.18):
    """The fit sometimes parks a seed (almost) on top of another. Two near-coincident seeds
    draw a false border between them that sweeps across the cell whenever their weights
    cross, which reads as a pop. For each such pair, fade the weaker seed (lower mean weight
    while close) out smoothly as the two approach, and give the stronger one the larger
    weight, which is what a single merged cell looks like."""
    F, K, _ = P.shape
    keep = np.ones((F, K))
    boost = P[:, :, 2].copy()
    for a in range(K):
        for b in range(a + 1, K):
            dist = np.hypot(P[:, a, 0] - P[:, b, 0], P[:, a, 1] - P[:, b, 1])
            close = dist < d_free
            if close.sum() < 8:      # a brief pass (e.g. during a relocation) needs no merge
                continue
            weak, strong = (a, b) if P[close, a, 2].mean() < P[close, b, 2].mean() else (b, a)
            t = smooth((dist - d_full) / (d_free - d_full))       # 0 = merged, 1 = independent
            keep[:, weak] *= t
            boost[:, strong] = np.maximum(boost[:, strong], P[:, strong, 2] + (np.maximum(P[:, strong, 2], P[:, weak, 2]) - P[:, strong, 2]) * (1 - t))
            print(f"seeds {strong}+{weak}: merged while closer than {d_free} (frames {np.nonzero(close)[0].min()}-{np.nonzero(close)[0].max()})", file=sys.stderr)
    P[:, :, 2] = WMIN + (boost - WMIN) * keep


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "src/data/cell-track.json"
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
    # relocations in the first frames are the fit settling in (the reference has those cells
    # from the start): hold the settled seed back to frame 0 instead of a shrink/grow
    early = [(k, a, b) for k, a, b in events if a < 10]
    for k, a, b in early:
        post = min(F - 1, b + 1)
        P[:post, k] = P[post, k]
        print(f"seed {k}: early jump {a}-{b} = fit settling, held from frame {post} back", file=sys.stderr)
    events = [e for e in events if e not in early]
    hidden = []
    for k, a, b in events:
        pre = max(0, a - 1)
        post = min(F - 1, b + 1)
        old = P[pre, k].copy()
        new = P[post, k].copy()
        mid = (a + b) // 2
        s1 = mid - HOLD // 2           # old cell fully gone here
        s0 = max(0, s1 - SHRINK)
        g0 = s1 + HOLD                 # new cell starts growing here (seed moved in between)
        g1 = min(F - 1, g0 + GROW)     # new cell fully grown here
        hidden.append((k, s1, g0))
        for f in range(s0, max(g1, post) + 1):
            if f < s1:
                t = smooth((f - s0) / max(1, s1 - s0))
                if f >= pre:
                    P[f, k] = old
                P[f, k, 2] = P[f, k, 2] + (WMIN - P[f, k, 2]) * t
            elif f < g0:
                P[f, k, :2] = old[:2] if f < (s1 + g0) / 2 else new[:2]
                P[f, k, 2] = WMIN
            else:
                t = smooth((f - g0) / max(1, g1 - g0))
                if f <= post:
                    P[f, k, :2] = new[:2]
                target = new[2] if f <= post else P[f, k, 2]
                P[f, k, 2] = WMIN + (target - WMIN) * t
        print(f"seed {k}: jump frames {a}-{b}  {old[:2].round(2)} -> {new[:2].round(2)}; shrink {s0}-{s1}, moved hidden {s1}-{g0}, grow {g0}-{g1}", file=sys.stderr)
    # the first frames are the fit settling in: extrapolate them from frames 3..8
    # (hold instead when a seed is moving fast there)
    t = np.arange(3, 9)
    for k in range(K):
        speed = np.linalg.norm(np.polyfit(t, P[3:9, k, :2], 1)[0])
        for c in range(3):
            co = np.polyfit(t, P[3:9, k, c], 1)
            for f in range(3):
                P[f, k, c] = np.polyval(co, f) if speed < 0.08 else P[3, k, c]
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
    sm = np.maximum(gaussian_filter1d(P[:, :, 2], 1.5, axis=0, mode="nearest"), WMIN)
    # ...but keep every seed at the minimum while it moves, or the move would show
    for k, s1, g0 in hidden:
        for f in range(max(0, s1 - 1), min(F, g0 + 1)):
            sm[f, k] = min(sm[f, k], WMIN + (P[f, k, 2] - WMIN) * 0.5)
    P[:, :, 2] = sm
    merge_close(P)
    d["seeds"] = np.round(P.reshape(F, K3), 4).tolist()
    d["about"] += " Seed relocations replaced by shrink/grow events (scripts/fix-seed-jumps.py)."
    json.dump(d, open(path, "w"))
    v = np.linalg.norm(np.diff(P[:, :, :2], axis=0), axis=2)
    print("max per-frame seed move after fix:", v.max().round(4), file=sys.stderr)


if __name__ == "__main__":
    main()
