#!/usr/bin/env python3
"""settle-ends.py [track.json] [head] [tail]   (defaults: src/data/curtain-track.json 8 144)

Run after scripts/retime-24.py. The first frames of the curtain fit are the fit settling in
(the reference shows a steady scene there), and the last frames are pulled by the black end
card the reference cuts to. Both make the curtain jump. This replaces frames < head with a
straight-line continuation of frames head..head+8, and frames > tail with one of
tail-8..tail, blended in over 4 frames, for every per-frame array (edges, amplitudes, gain).
"""
import json
import sys

import numpy as np

path = sys.argv[1] if len(sys.argv) > 1 else "src/data/curtain-track.json"
HEAD = int(sys.argv[2]) if len(sys.argv) > 2 else 8
TAIL = int(sys.argv[3]) if len(sys.argv) > 3 else 144
SPAN, BLEND = 8, 4


def settle(A):
    A = np.array(A, dtype=np.float64)
    F = len(A)
    out = A.copy()
    for lo, hi, frames in [(HEAD, HEAD + SPAN, range(0, HEAD + BLEND)), (TAIL - SPAN, TAIL, range(TAIL - BLEND + 1, F))]:
        t = np.arange(lo, hi + 1)
        co = np.polyfit(t, A[lo:hi + 1].reshape(len(t), -1), 1)      # 2 x elements
        for f in frames:
            line = (co[0] * f + co[1]).reshape(A.shape[1:])
            # 0 = keep the fit, 1 = use the line; smooth step across the blend frames
            if lo == HEAD:
                w = np.clip((HEAD + BLEND - f) / BLEND, 0, 1)
            else:
                w = np.clip((f - (TAIL - BLEND)) / BLEND, 0, 1)
            w = w * w * (3 - 2 * w)
            out[f] = A[f] + (line - A[f]) * w
    return out


d = json.load(open(path))
for L in d["layers"]:
    L["edge"] = np.round(settle(L["edge"]), 4).tolist()
    L["amp"] = np.round(np.maximum(settle(L["amp"]), 0.0), 4).tolist()
d["gain"] = np.round(np.maximum(settle(d["gain"]), 0.0), 4).tolist()
d["settled_ends"] = f"frames < {HEAD} and > {TAIL} continued linearly (scripts/settle-ends.py)"
json.dump(d, open(path, "w"))
print(f"{path}: settled frames 0-{HEAD + BLEND - 1} and {TAIL - BLEND + 1}-end")
