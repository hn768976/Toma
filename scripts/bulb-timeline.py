#!/usr/bin/env python3
"""bulb-timeline.py ref.mp4 out.mp4 — compare per-bulb brightness timelines (24x14 grid)
resampled to the reference frame times; prints correlation of mean brightness,
of row/column profiles and of the per-bulb grid over time."""
import subprocess, sys
import numpy as np

def grid_series(path, cols=24, rows=14, W=898, H=506):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
    fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32) / 255
    px, py = W / cols, H / rows
    G = np.zeros((fr.shape[0], rows, cols), np.float32)
    for r in range(rows):
        for c in range(cols):
            cy, cx = int((r + .5) * py), int((c + .5) * px)
            G[:, r, c] = fr[:, cy - 6:cy + 7, cx - 6:cx + 7].mean(axis=(1, 2))
    return G

def fps(path):
    n, d = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip().split("/")
    return int(n) / int(d)

ref, out = sys.argv[1], sys.argv[2]
A, B = grid_series(ref), grid_series(out)
fa, fb = fps(ref), fps(out)
idx = np.clip(np.round(np.arange(len(A)) / fa * fb).astype(int), 0, len(B) - 1)
B = B[idx]
corr = lambda x, y: float(np.corrcoef(x.ravel(), y.ravel())[0, 1])
ma, mb = A.mean(axis=(1, 2)), B.mean(axis=(1, 2))
print(f"mean brightness  ref {ma.mean():.3f}  out {mb.mean():.3f}")
print(f"corr(mean brightness over time)   {corr(ma, mb):.3f}")
print(f"corr(row profiles over time)      {corr(A.mean(2), B.mean(2)):.3f}")
print(f"corr(column profiles over time)   {corr(A.mean(1), B.mean(1)):.3f}")
print(f"corr(per-bulb grid over time)     {corr(A, B):.3f}")
# timing: best lag of mean-brightness curve (in reference frames)
lags = range(-6, 7)
best = max(lags, key=lambda L: corr(ma[max(0, L):len(ma) + min(0, L)], mb[max(0, -L):len(mb) - max(0, L)]))
print(f"best timing lag (ref frames, +=output late) {-best}")
if len(sys.argv) > 3:
    for s in range(0, len(ma), 5):
        print(f"t={s/fa:5.2f}  ref {ma[s]:.2f}  out {mb[s]:.2f}")
