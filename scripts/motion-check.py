#!/usr/bin/env python3
"""motion-check.py <reference.mp4> <video.mp4> [<video.mp4> ...]

Compares the motion of videos with a reference, all sampled at 30 fps and 480x270 grey:

- drift: horizontal speed of the fine texture (rays, border lines) in three horizontal bands,
  from 1D cross-correlation of high-passed band profiles 3 frames apart, frame widths / s;
- flow: median block-matching motion in a 4x3 grid, per second; the score is the mean absolute
  difference of the x-flow from the reference's (frame widths / s), over the blocks that do
  not hold the reference's watermark;
- pops: per-frame 99.5th percentile of |second temporal difference| of the blurred frames.
  Smooth motion keeps it low; jumps, relocations and stutter make spikes (median, p90, max);
- diff: mean |frame-to-frame difference| (overall amount of change).

Prints one JSON object per video (the reference first).
"""
import json
import subprocess
import sys

import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d

W, H, N, STEP = 480, 270, 150, 3
GX, GY = 4, 3
WATERMARK = {(1, 1), (1, 2)}          # (row, col) blocks covered by the reference's watermark


def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-vf", f"fps=30,scale={W}:{H}", "-pix_fmt", "gray",
                          "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float64)[:N]


def xshift(a, b, maxs=30):
    a = a - a.mean()
    b = b - b.mean()
    cs = np.array([np.sum(a[maxs:-maxs] * np.roll(b, -s)[maxs:-maxs]) for s in range(-maxs, maxs + 1)])
    i = int(np.argmax(cs))
    d = 0.0
    if 0 < i < len(cs) - 1:
        den = cs[i - 1] - 2 * cs[i] + cs[i + 1]
        d = (cs[i - 1] - cs[i + 1]) / (2 * den) if den < 0 else 0.0
    return (i - maxs) + d, cs[i] / np.sqrt(np.sum(a * a) * np.sum(b * b) + 1e-9)


def drift(V):
    out = {}
    for y0, y1 in [(0.4, 0.6), (0.6, 0.8), (0.8, 0.97)]:
        band = V[:, int(y0 * H):int(y1 * H), :].mean(axis=1)
        hp = band - gaussian_filter1d(band, 9, axis=1)
        vs = []
        for t in range(len(V) - STEP):
            row = []
            for s0, s1 in [(0, W // 2), (W // 4, 3 * W // 4), (W // 2, W)]:
                s, c = xshift(hp[t, s0:s1], hp[t + STEP, s0:s1], 24)
                row.append(s / STEP if c > 0.3 else np.nan)
            vs.append(np.nanmedian(row) if not np.all(np.isnan(row)) else np.nan)
        out[f"{y0}-{y1}"] = round(float(np.nanmedian(vs)) * 30 / W, 3)
    return out


def match(a, b, R=8):
    h, w = a.shape
    C = np.full((2 * R + 1, 2 * R + 1), np.inf)
    for dy in range(-R, R + 1):
        for dx in range(-R, R + 1):
            C[dy + R, dx + R] = np.mean((a[R:h - R, R:w - R] - b[R + dy:h - R + dy, R + dx:w - R + dx]) ** 2)
    iy, ix = np.unravel_index(np.argmin(C), C.shape)

    def ref(cm, c0, cp):
        d = cm - 2 * c0 + cp
        return 0.0 if d <= 0 else (cm - cp) / (2 * d)
    fx = ix - R + (ref(C[iy, ix - 1], C[iy, ix], C[iy, ix + 1]) if 0 < ix < 2 * R else 0)
    fy = iy - R + (ref(C[iy - 1, ix], C[iy, ix], C[iy + 1, ix]) if 0 < iy < 2 * R else 0)
    return fx, fy


def flow(V):
    V = gaussian_filter(V, (0, 1.5, 1.5))
    bw, bh = W // GX, H // GY
    F = np.full((5, GY, GX), np.nan)
    for sec in range(5):
        for gy in range(GY):
            for gx in range(GX):
                vs = []
                for t in range(sec * 30, min(sec * 30 + 27, len(V) - STEP), 3):
                    a = V[t, gy * bh:(gy + 1) * bh, gx * bw:(gx + 1) * bw]
                    b = V[t + STEP, gy * bh:(gy + 1) * bh, gx * bw:(gx + 1) * bw]
                    if a.std() >= 2:
                        vs.append(match(a, b)[0])
                if vs:
                    F[sec, gy, gx] = np.median(vs) * 30 / STEP / W
    return F


def pops(V):
    Vb = gaussian_filter(V, (0, 3, 3))
    acc = np.abs(Vb[2:] - 2 * Vb[1:-1] + Vb[:-2])
    pk = np.percentile(acc.reshape(len(acc), -1), 99.5, axis=1)
    return {"median": round(float(np.median(pk)), 1), "p90": round(float(np.percentile(pk, 90)), 1),
            "max": round(float(pk.max()), 1), "max_at_frame": int(np.argmax(pk)) + 1}


def main():
    ref, vids = sys.argv[1], sys.argv[2:]
    Rv = load(ref)
    Rf = flow(Rv)
    mask = np.ones((GY, GX), bool)
    for r, c in WATERMARK:
        mask[r, c] = False
    for p in [ref] + vids:
        V = Rv if p == ref else load(p)
        F = Rf if p == ref else flow(V)
        d = np.abs(F - Rf)[:, mask]
        res = {
            "file": p.split("/")[-1],
            "drift_fw_per_s": drift(V),
            "flow_x_mean_abs_diff_vs_ref": None if p == ref else round(float(np.nanmean(d)), 3),
            "pops": pops(V),
            "diff_mean": round(float(np.mean(np.abs(np.diff(V, axis=0)))), 2),
        }
        print(json.dumps(res))


if __name__ == "__main__":
    main()
