"""Step 8 checks for one rendered video against its reference.
usage: python3 qc.py <video.mp4> <reference.mp4> <outdir> <label>
Prints a JSON summary; writes a contact sheet and a banding (levels x4) image."""
import json, subprocess, sys, os
import numpy as np
from PIL import Image

vid, ref, out, label = sys.argv[1:5]
os.makedirs(out, exist_ok=True)

def probe(p):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries",
        "stream=codec_name,width,height,r_frame_rate,pix_fmt,nb_read_frames,duration:format=duration",
        "-of", "json", p], capture_output=True, text=True).stdout)
    s = j["streams"][0]
    return {"codec": s["codec_name"], "size": f'{s["width"]}x{s["height"]}', "fps": s["r_frame_rate"], "pix_fmt": s["pix_fmt"],
            "frames": int(s["nb_read_frames"]), "duration": float(j["format"]["duration"]), "stream_duration": float(s.get("duration", 0))}

res = {"label": label, "video": probe(vid), "reference": probe(ref)}
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-f", "null", "-"], capture_output=True, text=True)
res["decode_errors"] = dec.stderr.strip()[:500]

# frame scan at 480x270 grey
w, h = 480, 270
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
means = fr.mean(axis=(1, 2))
diffs = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
rraw = subprocess.run(["ffmpeg", "-v", "error", "-i", ref, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True).stdout
rf = np.frombuffer(rraw, np.uint8).reshape(-1, h, w).astype(np.float32)
rmeans = rf.mean(axis=(1, 2))
rdiffs = np.abs(np.diff(rf, axis=0)).mean(axis=(1, 2))
res["black_frames"] = int((means < 4).sum())
res["frozen_pairs"] = int((diffs < 0.02).sum())
jumps = np.abs(np.diff(means))
res["mean_luma"] = [round(float(means.min()), 2), round(float(means.max()), 2)]
res["max_luma_jump"] = round(float(jumps.max()), 2)
res["ref_max_luma_jump"] = round(float(np.abs(np.diff(rmeans)).max()), 2)
res["median_frame_diff"] = round(float(np.median(diffs)), 3)
res["ref_median_frame_diff"] = round(float(np.median(rdiffs)), 3)

# contact sheet: 12 frames
n = len(fr)
idx = np.linspace(0, n - 1, 12).round().astype(int)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-vf",
    "select='" + "+".join(f"eq(n\\,{i})" for i in idx) + "',scale=480:270,tile=4x3", "-frames:v", "1", "-vsync", "0",
    f"{out}/contact-{label}.png"])

# banding: the smoothest dark-gradient region of the middle frame, levels stretched x4 around its mean
mid = n // 2
rgb = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"select=eq(n\\,{mid})", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
img = np.frombuffer(rgb, np.uint8).reshape(1080, 1920, 3).astype(np.float32)
m = img.mean(axis=2, keepdims=True)
med = np.median(img.reshape(-1, 3), axis=0)
stretched = np.clip((img - med) * 4 + 128, 0, 255).astype(np.uint8)  # levels x4 around the dominant (median) tone
Image.fromarray(stretched).resize((960, 540), Image.LANCZOS).save(f"{out}/banding-x4-{label}.png")
# quantitative: in smooth 32px blocks, count runs of identical value along rows (long flat runs = banding)
g = img.mean(axis=2)
blocks = []
for y in range(0, 1080 - 32, 32):
    for x in range(0, 1920 - 32, 32):
        b = g[y:y + 32, x:x + 32]
        if b.std() < 2.0 and 8 < b.mean() < 245:
            row_runs = (np.diff(np.round(b), axis=1) == 0).mean()
            blocks.append(row_runs)
res["smooth_blocks"] = len(blocks)
res["smooth_flat_run_ratio"] = round(float(np.mean(blocks)), 3) if blocks else None
print(json.dumps(res))
