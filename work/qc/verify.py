#!/usr/bin/env python3
"""QC for one delivered MP4: specs, decode, frame scan, contact sheet, banding.

usage: verify.py video.mp4 expected_frames outdir [--v1 other.mp4]
Prints a JSON summary.
"""
import json
import subprocess
import sys
import os
import numpy as np

video, expected, outdir = sys.argv[1], int(sys.argv[2]), sys.argv[3]
v1 = sys.argv[sys.argv.index("--v1") + 1] if "--v1" in sys.argv else None
os.makedirs(outdir, exist_ok=True)
name = os.path.splitext(os.path.basename(video))[0]
res = {"file": os.path.basename(video)}

pr = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", video], capture_output=True, text=True, check=True).stdout)
vs = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
res["width"], res["height"] = vs["width"], vs["height"]
res["codec"] = vs["codec_name"]
res["pix_fmt"] = vs["pix_fmt"]
res["r_frame_rate"] = vs["r_frame_rate"]
res["frames"] = int(vs["nb_read_frames"])
res["expected_frames"] = expected
res["duration_s"] = float(pr["format"]["duration"])
res["expected_duration_s"] = expected / 30
res["duration_err_frames"] = round(abs(res["duration_s"] - expected / 30) * 30, 3)
res["audio_streams"] = sum(1 for s in pr["streams"] if s["codec_type"] == "audio")
res["size_MB"] = round(int(pr["format"]["size"]) / 1e6, 2)
res["bitrate_Mbps"] = round(int(pr["format"]["bit_rate"]) / 1e6, 2)

dec = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-f", "null", "-"], capture_output=True, text=True)
res["decode_errors"] = dec.stderr.strip()[:500] or "none"


def frames(path, w=240, h=135):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255


F = frames(video)
Y = F @ np.array([0.2126, 0.7152, 0.0722], np.float32)
mean = Y.mean((1, 2))
std = Y.std((1, 2))
res["black_or_blank_frames"] = int(((mean < 0.004) | (std < 0.002)).sum())
d = np.abs(np.diff(Y, axis=0)).mean((1, 2))
frozen = d < 1e-4
run = best = 0
for f in frozen:
    run = run + 1 if f else 0
    best = max(best, run)
res["longest_frozen_run"] = best
res["frame_diff_mean"] = round(float(d.mean()), 5)
res["frame_diff_max"] = round(float(d.max()), 5)
# flicker: luma mean deviation from 5-frame moving median
k = 2
med = np.array([np.median(mean[max(0, i - k):i + k + 1]) for i in range(len(mean))])
flick = np.abs(mean - med)
res["flicker_max_luma_dev"] = round(float(flick.max()), 5)
res["flicker_frames_over_0.01"] = int((flick > 0.01).sum())
res["luma_mean_range"] = [round(float(mean.min()), 4), round(float(mean.max()), 4)]

# contact sheet: 12 frames
n = res["frames"]
sel = "+".join(f"eq(n\\,{int(i)})" for i in np.linspace(0, n - 1, 12).round())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"select='{sel}',scale=480:-1,tile=4x3:padding=4", "-frames:v", "1", "-fps_mode", "passthrough", f"{outdir}/{name}-contact.png"], check=True)

# banding: middle frame, levels x4 (shadow detail stretched)
mid = n // 2
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"select='eq(n\\,{mid})',lutrgb=r='clip(val*4,0,255)':g='clip(val*4,0,255)':b='clip(val*4,0,255)'", "-frames:v", "1", "-fps_mode", "passthrough", f"{outdir}/{name}-levels4.png"], check=True)
full = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"select='eq(n\\,{mid})'", "-frames:v", "1", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
img = np.frombuffer(full.stdout, np.uint8).reshape(res["height"], res["width"], 3)
lum = (img.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722])).astype(np.int32)
# banding metric: in smooth dark areas (local range <= 3), fraction of 16x16 blocks that are a single flat level
# next to a neighbour flat block of a different level (visible step).
H, W = lum.shape
bs = 16
lv = []
for y0 in range(0, H - bs, bs):
    row = []
    for x0 in range(0, W - bs, bs):
        b = lum[y0:y0 + bs, x0:x0 + bs]
        row.append(int(b[0, 0]) if (b.max() == b.min() and 3 < b[0, 0] < 60) else -1)
    lv.append(row)
lv = np.array(lv)
steps = ((lv[:, 1:] >= 0) & (lv[:, :-1] >= 0) & (lv[:, 1:] != lv[:, :-1])).sum() + ((lv[1:] >= 0) & (lv[:-1] >= 0) & (lv[1:] != lv[:-1])).sum()
res["banding_flat_dark_blocks"] = int((lv >= 0).sum())
res["banding_step_edges"] = int(steps)
res["pure_black_pixels_pct"] = round(float((img.max(-1) == 0).mean() * 100), 2)

if v1:
    G = frames(v1)
    m = min(len(F), len(G))
    res["v1_v2_mean_abs_diff"] = round(float(np.abs(F[:m] - G[:m]).mean()), 4)
    fh = lambda X: (X.reshape(-1, 3).mean(0) * 255).round(1).tolist()
    res["avg_rgb_this"] = fh(F)
    res["avg_rgb_v1"] = fh(G)

print(json.dumps(res, indent=1))
