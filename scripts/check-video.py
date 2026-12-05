#!/usr/bin/env python3
"""check-video.py VIDEO [--ref REF] [--sheet OUT.png] [--black-ok]

Frame scan for QC (numpy + Pillow + ffmpeg):
  - per-frame mean luminance; flags near-black / blank frames (mean < 2) unless --black-ok
  - frozen runs: consecutive frames whose mean abs difference < 0.05 (8-bit levels)
  - flicker: frame-to-frame jumps of mean luminance, reported against the reference's
    own jumps (--ref) when given
  - contact sheet: one frame per second
Prints a JSON summary.
"""
import argparse, json, subprocess
import numpy as np
from PIL import Image


def frames(path, w=320, h=180):
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def stats(path):
    f = frames(path).astype(np.float32)
    L = f @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    means = L.mean(axis=(1, 2))
    diffs = np.abs(np.diff(L, axis=0)).mean(axis=(1, 2))
    jumps = np.abs(np.diff(means))
    frozen, run, best = [], 0, 0
    for i, d in enumerate(diffs):
        run = run + 1 if d < 0.05 else 0
        best = max(best, run)
    return f, means, diffs, jumps, best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("--ref"); ap.add_argument("--sheet"); ap.add_argument("--black-ok", action="store_true")
    ap.add_argument("--fps", type=float, default=30)
    a = ap.parse_args()
    f, means, diffs, jumps, frozen = stats(a.video)
    out = {
        "frames": int(len(f)),
        "mean_lum_min": float(means.min()), "mean_lum_max": float(means.max()), "mean_lum_avg": float(means.mean()),
        "near_black_frames": [] if a.black_ok else [int(i) for i in np.nonzero(means < 2)[0]],
        "longest_frozen_run": int(frozen),
        "median_frame_diff": float(np.median(diffs)),
        "max_mean_jump": float(jumps.max()), "p99_mean_jump": float(np.percentile(jumps, 99)),
        "max_jump_at_frame": int(np.argmax(jumps) + 1),
    }
    if a.ref:
        rf, rmeans, rdiffs, rjumps, rfrozen = stats(a.ref)
        out["ref_max_mean_jump"] = float(rjumps.max())
        out["ref_p99_mean_jump"] = float(np.percentile(rjumps, 99))
        out["ref_median_frame_diff"] = float(np.median(rdiffs))
    if a.sheet:
        idx = [int(round(s * a.fps)) for s in np.arange(0, len(f) / a.fps, 1.0)]
        idx = [min(i, len(f) - 1) for i in idx]
        cols = 5; rows = (len(idx) + cols - 1) // cols
        W = Image.new("RGB", (cols * 320, rows * 180))
        for k, i in enumerate(idx):
            W.paste(Image.fromarray(f[i].astype(np.uint8)), ((k % cols) * 320, (k // cols) * 180))
        W.save(a.sheet)
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
