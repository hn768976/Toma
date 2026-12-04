#!/usr/bin/env python3
"""Extra smoothing of src/data/curtain-track.json, run after fit-curtain.py --refine and fit-gain.py.
Temporal smoothing (edge, amp and gain) removes frame-to-frame jitter left by the per-frame
refinement; optional spatial smoothing of each edge curve (across its control points) removes
sharp kinks, which would make the leaning rays fold over into crossing arcs.
Usage: python3 scripts/smooth-track.py [sigma_frames=1.5] [edge_sigma_points=0]"""
import json
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d

sigma = float(sys.argv[1]) if len(sys.argv) > 1 else 1.5
esig = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
p = "src/data/curtain-track.json"
d = json.load(open(p))
for lay in d["layers"]:
    for k in ("edge", "amp"):
        a = np.array(lay[k])
        if sigma > 0:
            a = gaussian_filter1d(a, sigma, axis=0, mode="nearest")
        if k == "edge" and esig > 0:
            a = gaussian_filter1d(a, esig, axis=1, mode="nearest")
        lay[k] = np.round(a, 4).tolist()
if "gain" in d and sigma > 0:
    d["gain"] = np.round(gaussian_filter1d(np.array(d["gain"]), sigma, axis=0, mode="nearest"), 3).tolist()
d["smoothed_sigma"] = d.get("smoothed_sigma", 0) or sigma
if esig > 0:
    d["edge_spatial_sigma"] = esig
json.dump(d, open(p, "w"))
print("smoothed: temporal sigma", sigma, "edge spatial sigma", esig)
