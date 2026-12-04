#!/usr/bin/env python3
"""Second pass after fit-curtain.py: per-column brightness gain (analysis tool).

The curtain model has 10 control points across the frame, which cannot express the
reference's medium-scale ray clusters. For every frame this measures, per column,
(reference emission) / (model emission), where emission = luminance - background,
summed over the column; smooths it a little in x and t; and stores 56 values per
frame in src/data/curtain-track.json ("gain"). The shader multiplies the curtain
brightness by the interpolated gain.

Usage: python3 scripts/fit-gain.py refs/<reference>.mp4
"""
import importlib.util
import json
import os
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("fc", os.path.join(here, "fit-curtain.py"))
fc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fc)

NG = 56


def main():
    d = json.load(open("src/data/curtain-track.json"))
    fc.UP, fc.DOWN, fc.PEAK = d["up"], d["down"], d["peak"]
    v = fc.load(sys.argv[1])
    L = v @ np.array([0.2126, 0.7152, 0.0722])
    L = uniform_filter1d(L, size=3, axis=2, mode="nearest")
    bg = np.array(d["bg"])
    G = []
    for f in range(len(L)):
        if L[f].mean() < 0.03:  # black end card: hold
            G.append(G[-1])
            continue
        p = np.concatenate([np.array(d["layers"][l][k][f]) for l in range(2) for k in ("edge", "amp")])
        m = fc.model(p, bg) - bg[:, None]
        r = np.maximum(L[f] - bg[:, None], 0)
        g = (r.sum(0) + 0.3) / (m.sum(0) + 0.3)
        G.append(g)
    G = np.array(G)
    G = gaussian_filter1d(G, 1.0, axis=1, mode="nearest")
    G = gaussian_filter1d(G, 1.2, axis=0, mode="nearest")
    G = np.clip(G, 0.25, 3.0)
    # resample 112 columns -> NG
    x112 = (np.arange(fc.W) + 0.5) / fc.W
    xg = (np.arange(NG) + 0.5) / NG
    Gn = np.array([np.interp(xg, x112, row) for row in G])
    d["gain"] = np.round(Gn, 3).tolist()
    d["gain_n"] = NG
    json.dump(d, open("src/data/curtain-track.json", "w"))
    print("gain range", Gn.min(), Gn.max(), "mean", Gn.mean(), file=sys.stderr)


if __name__ == "__main__":
    main()
