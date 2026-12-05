#!/usr/bin/env python3
"""retime-24.py <reference.mp4> <track.json> <key> [<key> ...] [--smooth SIGMA]

The reference clips are 24 fps footage delivered at 60 fps (frames repeat 2,3,2,3...).
Tracks were fitted on a 30 fps sampling of that stream (60 fps frame 2i), so some source
frames appear twice and a few not at all, which makes the fitted motion step unevenly.

This collapses every per-frame array in the track to one value per real source frame
(mean of the 30 fps samples showing it), then resamples it at the true 30 fps output times
(f / 30 s) with Catmull-Rom interpolation between source frames, so the motion is smooth and
runs at the reference's real timing. Keys are dotted paths to per-frame arrays, with '*' for
list items, e.g. "layers.*.edge" or "seeds". Optional --smooth: Gaussian sigma in source
frames, applied before resampling.
"""
import json
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter1d

FRAMES = 152


def source_frames(ref):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", ref, "-vf", "scale=160:90", "-pix_fmt", "gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 90, 160).astype(np.float64)
    d = np.abs(np.diff(v, axis=0)).mean(axis=(1, 2))
    # repeated frames still differ a little (compression noise); real changes are several times
    # larger: split at the largest ratio gap between sorted differences (ignoring the end-card cut)
    srt = np.sort(d)[:-2]
    ratio = srt[1:] / np.maximum(srt[:-1], 0.02)
    ratio[srt[:-1] < 0.05] = 0
    k = int(np.argmax(ratio))
    thr = np.sqrt(srt[k] * srt[k + 1])
    uid = np.concatenate([[0], np.cumsum(d > thr)])          # source-frame id of every 60 fps frame
    starts = np.array([np.nonzero(uid == j)[0][0] for j in range(uid.max() + 1)]) / 60.0  # first shown (s)
    return uid, starts


def get(doc, path):
    parts = path.split(".")
    out = [(doc, [])]
    for p in parts:
        nxt = []
        for obj, trail in out:
            if p == "*":
                nxt += [(o, trail + [i]) for i, o in enumerate(obj)]
            else:
                nxt.append((obj[p], trail + [p]))
        out = nxt
    return out


def setp(doc, trail, value):
    obj = doc
    for p in trail[:-1]:
        obj = obj[p]
    obj[trail[-1]] = value


def catmull(P, u):
    n = len(P)
    i = int(np.clip(np.floor(u), 0, n - 2))
    t = u - i
    p0, p1, p2, p3 = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, n - 1)]
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)


def main():
    args = sys.argv[1:]
    sigma = 0.0
    if "--smooth" in args:
        k = args.index("--smooth")
        sigma = float(args[k + 1])
        args = args[:k] + args[k + 2:]
    ref, path, keys = args[0], args[1], args[2:]
    uid, starts = source_frames(ref)
    ids = uid[np.minimum(2 * np.arange(FRAMES), len(uid) - 1)]       # source frame of each 30 fps sample
    nsrc = int(ids.max()) + 1
    doc = json.load(open(path))
    for key in keys:
        for arr, trail in get(doc, key):
            A = np.array(arr, dtype=np.float64)                        # FRAMES x ...
            P = np.full((nsrc,) + A.shape[1:], np.nan)
            for j in range(nsrc):
                m = ids == j
                if m.any():
                    P[j] = A[m].mean(axis=0)
            # source frames that no 30 fps sample showed: linear between neighbours
            have = np.nonzero(~np.isnan(P.reshape(nsrc, -1)[:, 0]))[0]
            for j in range(nsrc):
                if j not in have:
                    a = have[have < j].max()
                    b = have[have > j].min()
                    P[j] = P[a] + (P[b] - P[a]) * (j - a) / (b - a)
            if sigma > 0:
                P = gaussian_filter1d(P, sigma, axis=0, mode="nearest")
            t = np.arange(FRAMES) / 30.0
            u = np.interp(t, starts[:nsrc], np.arange(nsrc))           # fractional source frame
            out = np.array([catmull(P, x) for x in u])
            setp(doc, trail, np.round(out, 4).tolist())
    doc["retimed"] = f"per-frame data resampled from the reference's {nsrc} source frames (24 fps) to 30 fps" + (
        f", smoothed sigma {sigma} source frames" if sigma else "")
    json.dump(doc, open(path, "w"))
    print(f"{path}: {nsrc} source frames, {int((np.diff(ids) == 0).sum())} duplicated and {int((np.diff(ids) > 1).sum())} skipped in the 30 fps fit; resampled {keys}")


if __name__ == "__main__":
    main()
