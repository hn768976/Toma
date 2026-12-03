#!/usr/bin/env python3
"""Technical checks for one rendered video (step 8 A1-A5, A8).

usage: verify-video.py <video.mp4> <expected_frames> <ref_duration_s> <out_dir>

Writes <out_dir>/<name>-contact.png (one frame per second), <name>-banding.png (darkest / softest
region with levels stretched x4) and prints a JSON summary.
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

video, expected, ref_dur, out_dir = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
os.makedirs(out_dir, exist_ok=True)
name = os.path.splitext(os.path.basename(video))[0]

probe = json.loads(subprocess.check_output([
    "ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", video]))
v = [s for s in probe["streams"] if s["codec_type"] == "video"][0]
audio = [s for s in probe["streams"] if s["codec_type"] == "audio"]
dur = float(probe["format"]["duration"])
res = {
    "file": os.path.basename(video),
    "width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
    "r_frame_rate": v["r_frame_rate"], "avg_frame_rate": v["avg_frame_rate"],
    "frames": int(v["nb_read_frames"]), "audio_streams": len(audio),
    "duration": round(dur, 4), "ref_duration": ref_dur, "duration_diff": round(dur - ref_dur, 4),
}
res["specs_ok"] = (v["width"], v["height"], v["codec_name"], v["pix_fmt"], v["r_frame_rate"],
                   res["frames"], len(audio)) == (1920, 1080, "h264", "yuv420p", "30/1", expected, 0)
res["duration_ok"] = abs(dur - ref_dur) <= 1 / 30 + 1e-6

dec = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-f", "null", "-"], capture_output=True, text=True)
res["decode_errors"] = dec.stderr.strip()
res["decode_ok"] = dec.returncode == 0 and not dec.stderr.strip()

# decode every frame at 480x270 grey for the scan, plus full-res frames at 1 fps for the contact sheet
W, H = 480, 270
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={W}:{H}:flags=area",
                               "-f", "rawvideo", "-pix_fmt", "gray", "-"])
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
means = fr.mean(axis=(1, 2))
cons = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
seam = float(np.abs(fr[-1] - fr[0]).mean())
med = float(np.median(cons))
jumps = np.abs(np.diff(means))
res.update({
    "mean_luma_min": round(float(means.min()), 2), "mean_luma_max": round(float(means.max()), 2),
    "black_frames": int((means < 2.0).sum()),
    "frozen_frames": int((cons < 0.02 * max(med, 1e-6)).sum()),
    "consecutive_diff_median": round(med, 3), "consecutive_diff_max": round(float(cons.max()), 3),
    "max_mean_luma_jump": round(float(jumps.max()), 3),
    "median_mean_luma_jump": round(float(np.median(jumps)), 3),
    "loop_seam_diff_last_to_first": round(seam, 3),
})
res["frames_ok"] = res["black_frames"] == 0 and res["frozen_frames"] == 0 and \
    res["consecutive_diff_max"] < 4 * med + 0.5 and res["max_mean_luma_jump"] < 1.0
res["loop_seam_ok"] = seam < 2.0 * float(np.percentile(cons, 95)) + 0.05

# contact sheet: one frame per second
idx = list(range(0, res["frames"], 30))
tw, th = 384, 216
cols = 5
rows = (len(idx) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 16)), "black")
rgb = subprocess.check_output(["ffmpeg", "-v", "error", "-i", video, "-vf",
                               f"select='not(mod(n\\,30))',scale={tw}:{th}:flags=lanczos", "-vsync", "0",
                               "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
thumbs = np.frombuffer(rgb, np.uint8).reshape(-1, th, tw, 3)
d = ImageDraw.Draw(sheet)
for k, t in enumerate(thumbs):
    x, y = (k % cols) * tw, (k // cols) * (th + 16)
    sheet.paste(Image.fromarray(t), (x, y + 16))
    d.text((x + 4, y + 2), f"{k}s (frame {k * 30})", fill="white")
sheet.save(os.path.join(out_dir, f"{name}-contact.png"))

# banding: middle frame, full res, the smoothest 480x270 window, levels stretched x4 around its mean
mid = res["frames"] // 2
full = subprocess.check_output(["ffmpeg", "-v", "error", "-i", video, "-vf", f"select='eq(n\\,{mid})'",
                                 "-vsync", "0", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"])
img = np.frombuffer(full, np.uint8).reshape(1080, 1920, 3).astype(np.float32)
lum = img.mean(axis=2)
best, bxy = 1e9, (0, 0)
for y in range(0, 1080 - 270 + 1, 90):
    for x in range(0, 1920 - 480 + 1, 120):
        win = lum[y:y + 270, x:x + 480]
        gy, gx = np.gradient(win)
        s = float(np.abs(gx).mean() + np.abs(gy).mean()) + win.mean() * 0.002
        if s < best:
            best, bxy = s, (x, y)
x, y = bxy
crop = img[y:y + 270, x:x + 480]
stretched = np.clip((crop - crop.mean(axis=(0, 1))) * 4 + 128, 0, 255).astype(np.uint8)
Image.fromarray(stretched).resize((960, 540), Image.NEAREST).save(os.path.join(out_dir, f"{name}-banding.png"))
# count distinct-level runs: a banded gradient shows long flat runs of one value along rows
rowruns = []
for r in crop.mean(axis=2)[::10]:
    q = np.round(r)
    runs = np.diff(np.flatnonzero(np.diff(np.concatenate([[-1], q, [-1]])) != 0))
    rowruns.append(runs.max())
res["banding_window_xy"] = [int(x), int(y)]
res["banding_longest_flat_run_px"] = int(max(rowruns))

print(json.dumps(res, indent=1))
with open(os.path.join(out_dir, f"{name}-checks.json"), "w") as f:
    json.dump(res, f, indent=1)
