#!/usr/bin/env python3
"""Analysis tool: turns beam_tracks.py output into src/data/choreography.json:
screen-space beam angle (deg, + = toward screen right) for the LEFT fixture of
each mirrored pair (purple, orange, blue), sampled every 2 frames. The right
fixture of the pair uses the negated angle."""
import json, sys
import numpy as np

tracks, out = sys.argv[1], sys.argv[2]
d = json.load(open(tracks))
a = np.array([d[str(c)]["a1"] for c in range(6)])
s = np.array([d[str(c)]["s1"] for c in range(6)])
T = a.shape[1]
groups = {}
for name, (p, q) in {"purple": (0, 5), "orange": (1, 4), "blue": (2, 3)}.items():
    ap, aq = a[p], -a[q]
    wp, wq = s[p] ** 2 + 1e-3, s[q] ** 2 + 1e-3
    m = (ap * wp + aq * wq) / (wp + wq)
    conf = np.maximum(s[p], s[q])
    good = conf > 0.2
    t = np.arange(T)
    m = np.interp(t, t[good], m[good])
    # gaussian smoothing, sigma = 2 samples (4 frames), edge-padded
    k = np.exp(-0.5 * (np.arange(-6, 7) / 2.0) ** 2); k /= k.sum()
    m = np.convolve(np.pad(m, 6, mode="edge"), k, mode="valid")
    groups[name] = [round(float(x), 2) for x in m]
json.dump({"sampleEveryFrames": 2, "note": "screen-space beam angle in degrees for the left fixture of each pair; 0 = straight down, + = toward screen right. Measured from the reference's beam tracks.", **groups}, open(out, "w"), indent=0)
print({k: (min(v), max(v)) for k, v in groups.items()})
