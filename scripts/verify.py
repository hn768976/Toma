#!/usr/bin/env python3
"""verify.py <video.mp4> <expected_frames> <outdir>
Step-8 checks: ffprobe specs, full decode, black/blank, frozen, flicker,
1-fps contact sheet, banding (levels x4) crops.  Prints JSON."""
import json, subprocess, sys, os
import numpy as np
from PIL import Image

v, nexp, od = sys.argv[1], int(sys.argv[2]), sys.argv[3]
os.makedirs(od, exist_ok=True)
pr = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", v]))
vs = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
aud = [s for s in pr["streams"] if s["codec_type"] == "audio"]
res = {
    "width": vs["width"], "height": vs["height"], "codec": vs["codec_name"], "pix_fmt": vs["pix_fmt"],
    "r_frame_rate": vs["r_frame_rate"], "nb_read_frames": int(vs["nb_read_frames"]), "expected_frames": nexp,
    "duration_s": float(pr["format"]["duration"]), "audio_streams": len(aud),
}
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", v, "-f", "null", "-"], capture_output=True, text=True)
res["decode_errors"] = dec.stderr.strip()[:500]
# frame scan at 480x270 grey
W, H = 480, 270
raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", v, "-vf", f"scale={W}:{H},format=gray", "-f", "rawvideo", "-"])
fr = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
mean = fr.mean(axis=(1, 2)); std = fr.std(axis=(1, 2))
diff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
res["black_frames"] = int((mean < 3).sum())
res["blank_frames"] = int((std < 1.0).sum())
# frozen: runs of >=3 consecutive identical-ish frames
frozen = diff < 0.05; run = best = 0
for f in frozen:
    run = run + 1 if f else 0; best = max(best, run)
res["longest_frozen_run"] = int(best)
# flicker: frame-mean jumps that reverse immediately (A-B-A) beyond 6x median jump
dm = np.diff(mean); med = np.median(np.abs(dm)) + 1e-3
flick = [i for i in range(len(dm) - 1) if abs(dm[i]) > 6 * med and abs(dm[i]) > 4 and np.sign(dm[i]) != np.sign(dm[i + 1]) and abs(dm[i + 1]) > 0.7 * abs(dm[i])]
res["flicker_events"] = len(flick); res["flicker_frames"] = flick[:20]
res["mean_luma_range"] = [round(float(mean.min()), 1), round(float(mean.max()), 1)]
# contact sheet at 1 fps
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-vf", "fps=1,scale=384:-1,tile=5x5", "-frames:v", "1", f"{od}/contact.png"], check=True)
# banding: middle frame, levels stretched x4 around the frame's dark median
mid = nexp // 2
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", v, "-vf", f"select=eq(n\\,{mid})", "-frames:v", "1", f"{od}/mid.png"], check=True)
im = np.asarray(Image.open(f"{od}/mid.png").convert("RGB")).astype(np.float32)
lo = np.percentile(im, 2)
st = np.clip((im - lo) * 4, 0, 255).astype(np.uint8)
Image.fromarray(st).save(f"{od}/banding-x4.png")
# banding metric: in smooth dark regions, fraction of 8-bit steps that form long flat runs
g = im.mean(axis=2)
gx = np.abs(np.diff(g, axis=1))
smooth = (gx < 2)
res["banding_flat_ratio"] = round(float((gx[smooth] == 0).mean()), 3)
json.dump(res, open(f"{od}/verify.json", "w"), indent=1)
print(json.dumps(res))
