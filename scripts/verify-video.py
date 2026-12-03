#!/usr/bin/env python3
"""Step-8 technical checks for one rendered MP4.

verify-video.py VIDEO REF_DURATION_S EXPECTED_FRAMES CONTACT_SHEET.png [--black-bg]

Prints a JSON object: specs, duration delta, decode errors, black / frozen / flicker scan.
Needs ffmpeg + ffprobe, numpy and Pillow.
"""
import json
import subprocess
import sys

import numpy as np
from PIL import Image

video, ref_dur, want_frames, sheet = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
black_bg = "--black-bg" in sys.argv

probe = json.loads(subprocess.run(
    ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", video],
    capture_output=True, text=True, check=True).stdout)
v = [s for s in probe["streams"] if s["codec_type"] == "video"][0]
audio = [s for s in probe["streams"] if s["codec_type"] == "audio"]
frames = int(v["nb_read_frames"])
dur = frames / 30.0
res = {
    "file": video.split("/")[-1],
    "width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
    "r_frame_rate": v["r_frame_rate"], "avg_frame_rate": v["avg_frame_rate"],
    "frames": frames, "frames_expected": want_frames,
    "duration_s": round(dur, 4), "container_duration_s": float(probe["format"]["duration"]),
    "ref_duration_s": ref_dur, "duration_delta_s": round(dur - ref_dur, 4),
    "audio_streams": len(audio),
}
err = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-f", "null", "-"], capture_output=True, text=True).stderr.strip()
res["decode_errors"] = err if err else "none"

# frame scan on a 480x270 grey decode
W, H = 480, 270
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                     capture_output=True, check=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
means = F.mean(axis=(1, 2))
diffs = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2))
mean_steps = np.abs(np.diff(means))
res["mean_luma_min_max"] = [round(float(means.min()), 2), round(float(means.max()), 2)]
res["black_frames"] = int((means < 2.0).sum()) if not black_bg else int((F.max(axis=(1, 2)) < 8).sum())
res["frozen_pairs(diff<0.02)"] = int((diffs < 0.02).sum())
res["adjacent_diff_min_med_max"] = [round(float(diffs.min()), 3), round(float(np.median(diffs)), 3), round(float(diffs.max()), 3)]
res["mean_luma_step_max"] = round(float(mean_steps.max()), 3)
res["mean_luma_step_med"] = round(float(np.median(mean_steps)), 3)
res["flicker_frames(step>4*med+0.5)"] = int((mean_steps > 4 * np.median(mean_steps) + 0.5).sum())
res["wrap_diff_last_to_first"] = round(float(np.abs(F[-1] - F[0]).mean()), 3)
if black_bg:
    full = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", "select=eq(n\\,0)", "-vframes", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                          capture_output=True, check=True).stdout
    f0 = np.frombuffer(full, np.uint8).reshape(1080, 1920, 3)
    corner = f0[:60, :60]
    res["bg_corner_max_value"] = int(corner.max())

# contact sheet, one frame per second
idx = list(range(0, frames, 30))
cols = 5
rows = (len(idx) + cols - 1) // cols
tw, th = 384, 216
cs = Image.new("L", (cols * tw, rows * th))
for k, i in enumerate(idx):
    cs.paste(Image.fromarray(F[i].astype(np.uint8)).resize((tw, th)), ((k % cols) * tw, (k // cols) * th))
cs.save(sheet)
print(json.dumps(res, indent=1))
