#!/usr/bin/env python3
"""Technical checks for one rendered MP4 against its reference (step 8A).

usage: verify-video.py <video.mp4> <reference.mp4> <expected_frames> <out_dir> [--skip-hue]
Writes <out_dir>/<name>-contact.png, <name>-banding.png, <name>-verify.json and prints a summary.
"""
import json, os, subprocess, sys, importlib.util
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)

vid, ref, expected, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
skip_hue = "--skip-hue" in sys.argv
os.makedirs(out, exist_ok=True)
name = os.path.splitext(os.path.basename(vid))[0]
R = {"file": os.path.basename(vid)}

def probe(path):
    j = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path], capture_output=True, text=True).stdout)
    return j
pj = probe(vid); rj = probe(ref)
vs = [s for s in pj["streams"] if s["codec_type"] == "video"][0]
R["width"], R["height"] = vs["width"], vs["height"]
R["codec"] = vs["codec_name"]; R["pix_fmt"] = vs["pix_fmt"]; R["r_frame_rate"] = vs["r_frame_rate"]
R["audio_streams"] = sum(1 for s in pj["streams"] if s["codec_type"] == "audio")
nb = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries", "stream=nb_read_frames", "-of", "csv=p=0", vid], capture_output=True, text=True).stdout.strip()
R["frames"] = int(nb.strip(",").split(",")[0])
R["duration_s"] = round(R["frames"] / 30.0, 4)
R["ref_duration_s"] = float(rj["format"]["duration"])
R["duration_diff_s"] = round(abs(R["duration_s"] - R["ref_duration_s"]), 4)
err = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-f", "null", "-"], capture_output=True, text=True).stderr.strip()
R["decode_errors"] = err[:500]

# decode all frames small for the frame scan
W, H = 480, 270
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32) / 255
lum = (0.2126 * fr[..., 0] + 0.7152 * fr[..., 1] + 0.0722 * fr[..., 2])
means = lum.mean(axis=(1, 2))
diffs = np.abs(np.diff(lum, axis=0)).mean(axis=(1, 2))
R["mean_lum_min"], R["mean_lum_max"] = round(float(means.min()), 4), round(float(means.max()), 4)
R["black_frames"] = int((means < 0.01).sum())
# frozen: consecutive identical frames (motion expected everywhere in these clips)
frozen = diffs < 1e-4
run = best = 0
for f in frozen:
    run = run + 1 if f else 0; best = max(best, run)
R["longest_frozen_run"] = int(best)
R["min_frame_diff"] = round(float(diffs.min()), 5)
jumps = np.abs(np.diff(means))
R["max_brightness_jump"] = round(float(jumps.max()), 4)
R["brightness_jump_p99"] = round(float(np.percentile(jumps, 99)), 5)

# contact sheet, one frame per second
idx = list(range(0, len(fr), 30))
cols = 5; rows = (len(idx) + cols - 1) // cols
sheet = Image.new("RGB", (cols * 320, rows * 180))
for k, i in enumerate(idx):
    im = Image.fromarray((fr[i] * 255).astype(np.uint8)).resize((320, 180))
    sheet.paste(im, ((k % cols) * 320, (k // cols) * 180))
sheet.save(os.path.join(out, f"{name}-contact.png"))

# banding view: middle frame at full res, levels stretched x4 in the dark range
mid = len(fr) // 2
fp = os.path.join(out, f"{name}-mid.png")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-vf", f"select=eq(n\\,{mid})", "-frames:v", "1", fp], check=True)
a = np.asarray(Image.open(fp).convert("RGB")).astype(np.float32)
Image.fromarray(np.clip(a * 4, 0, 255).astype(np.uint8)).save(os.path.join(out, f"{name}-banding.png"))
# banding metric: in smooth dark areas, count distinct levels vs. expected smooth histogram gaps
g = a.mean(-1)
dark = g[(g > 2) & (g < 40)]
hist = np.bincount(dark.astype(int), minlength=41)[3:40]
R["dark_hist_empty_bins_3_40"] = int((hist == 0).sum())

# look over time: 5 frames vs reference at the same moments
ref_n = float(rj["format"]["duration"])
times = [0.0, ref_n * 0.25, ref_n * 0.5, ref_n * 0.75, ref_n - 0.1]
looks = []
for t in times:
    rp = os.path.join(out, f"{name}-ref-{t:.2f}.png"); op = os.path.join(out, f"{name}-ours-{t:.2f}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", ref, "-frames:v", "1", rp], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", vid, "-frames:v", "1", op], check=True)
    rimg = Image.open(rp); Image.open(op).resize(rimg.size, Image.LANCZOS).save(op)
    looks.append({"t": round(t, 2), "ref": ml.measure(rp), "ours": ml.measure(op)})
R["look"] = looks
KEYS = ["p5", "p50", "p95", "p99", "mean_sat", "hue_shadows", "hue_mids", "hue_highs", "grain", "detail_lapvar", "vignette"]
summ = {}
for k in KEYS:
    if skip_hue and (k.startswith("hue") or k == "mean_sat"):
        continue
    vals = []
    for L in looks:
        a_, b_ = L["ref"][k], L["ours"][k]
        if a_ is None or b_ is None:
            continue
        vals.append(((b_ - a_ + 180) % 360) - 180 if k.startswith("hue") else (b_ - a_) / max(abs(a_), 1e-9) * 100)
    summ[k] = [round(v, 1) for v in vals]
R["look_diff"] = summ
json.dump(R, open(os.path.join(out, f"{name}-verify.json"), "w"), indent=1)
print(json.dumps({k: v for k, v in R.items() if k not in ("look",)}, indent=1))
