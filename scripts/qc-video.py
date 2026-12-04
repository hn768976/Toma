#!/usr/bin/env python3
"""
qc-video.py VIDEO REFERENCE OUTDIR [--skip key ...] [--name NAME]

Step 8 checks for one final video:
  1. specs (ffprobe): resolution, fps, frame count, codec, pixel format, duration vs reference
  2. full decode with no errors
  3. frame scan: black/blank frames, frozen runs, flicker (brightness jumps)
  4. contact sheet (one frame per second)
  7. look over time: measure-look.py on 5 frames vs the reference at the same moments,
     plus per-frame stability of brightness / grain over a 1 s window
  8. banding view: darkest-gradient crop with levels stretched x4
Writes OUTDIR/<name>-qc.json, <name>-contact.png, <name>-banding.png
"""
import argparse, json, os, subprocess, sys
from io import BytesIO
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
ml = __import__("measure-look")

ap = argparse.ArgumentParser()
ap.add_argument("video"); ap.add_argument("ref"); ap.add_argument("outdir")
ap.add_argument("--skip", nargs="*", default=[]); ap.add_argument("--name")
a = ap.parse_args()
name = a.name or os.path.splitext(os.path.basename(a.video))[0]
os.makedirs(a.outdir, exist_ok=True)
R = {"video": os.path.basename(a.video)}


def probe(f):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames", "-show_entries",
                          "stream=width,height,r_frame_rate,nb_read_frames,codec_name,pix_fmt:format=duration",
                          "-of", "json", f], capture_output=True, text=True, check=True).stdout
    j = json.loads(out); s = j["streams"][0]
    num, den = map(int, s["r_frame_rate"].split("/"))
    return {"width": s["width"], "height": s["height"], "fps": num / den, "frames": int(s["nb_read_frames"]),
            "codec": s["codec_name"], "pix_fmt": s["pix_fmt"], "duration": float(j["format"]["duration"])}


# 1. specs
spec = probe(a.video); ref = probe(a.ref)
spec["frame_duration"] = spec["frames"] / spec["fps"]
ref["frame_duration"] = ref["frames"] / ref["fps"]
spec["ref_duration"] = ref["frame_duration"]
spec["duration_diff_s"] = spec["frame_duration"] - ref["frame_duration"]
spec["within_one_frame"] = abs(spec["duration_diff_s"]) <= 1 / spec["fps"]
spec["ok"] = (spec["width"], spec["height"], round(spec["fps"], 3), spec["codec"], spec["pix_fmt"]) == (1920, 1080, 30.0, "h264", "yuv420p") and spec["within_one_frame"]
R["specs"] = spec

# 2. full decode
dec = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"], capture_output=True, text=True)
R["decode"] = {"errors": dec.stderr.strip()[:2000], "ok": dec.returncode == 0 and not dec.stderr.strip()}

# 3. frame scan (480x270 grey)
w, h = 480, 270
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
                     capture_output=True, check=True).stdout
fr = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)
mean = fr.mean(axis=(1, 2))
cdiff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
jumps = np.abs(np.diff(mean))
black = [int(i) for i in np.where(mean < 3)[0]]
frozen_runs, run = [], 0
for i, d in enumerate(cdiff):
    run = run + 1 if d < 0.05 else 0
    if run == 3: frozen_runs.append(i - 2)
flick_thr = max(2.0, 4 * float(np.median(jumps)) + 0.5)
flicker = [int(i) for i in np.where(jumps > flick_thr)[0]]
R["scan"] = {"frames": int(len(fr)), "mean_luma_min": float(mean.min()), "mean_luma_max": float(mean.max()),
             "black_frames": black, "frozen_runs_start": frozen_runs, "frame_diff_mean": float(cdiff.mean()),
             "frame_diff_min": float(cdiff.min()), "max_brightness_jump": float(jumps.max()), "flicker_threshold": flick_thr,
             "flicker_frames": flicker, "ok": not black and not frozen_runs and not flicker}

# 4. contact sheet: one frame per second
fps = spec["fps"]; idx = [int(round(s * fps)) for s in range(int(len(fr) / fps) + 1) if int(round(s * fps)) < len(fr)]
tw, th = 384, 216
sheet = Image.new("RGB", (tw * 4, (th + 18) * ((len(idx) + 3) // 4)), (30, 30, 30))
dr = ImageDraw.Draw(sheet)
for k, i in enumerate(idx):
    png = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"select=eq(n\\,{i}),scale={tw}:{th}", "-vsync", "0",
                          "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    x, y = (k % 4) * tw, (k // 4) * (th + 18)
    sheet.paste(Image.open(BytesIO(png)).convert("RGB"), (x, y + 18))
    dr.text((x + 4, y + 3), f"{i / fps:.0f}s  frame {i}", fill=(220, 220, 220))
sheet.save(os.path.join(a.outdir, f"{name}-contact.png"))


# 7. look over time
def frame_at(path, t):
    png = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", path, "-frames:v", "1", "-f", "image2pipe",
                          "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    return Image.open(BytesIO(png)).convert("RGB")


def m898(im):
    return ml.measure(im.resize((898, round(im.height * 898 / im.width)), Image.LANCZOS))


times = [0.0, 2.5, 5.0, 7.5, 9.9]
look = []
for t in times:
    m = m898(frame_at(a.video, t)); r = m898(frame_at(a.ref, t))
    look.append({"t": t, "ours": m, "ref": r})
keys = [k for k in ml.KEYS if k not in a.skip]
summary = {}
for k in keys:
    o = np.mean([L["ours"][k] for L in look]); r = np.mean([L["ref"][k] for L in look])
    if k.startswith("hue"):
        d = (o - r + 180) % 360 - 180; ok = abs(d) <= 10
    else:
        d = (o - r) / max(abs(r), 1e-9) * 100; ok = abs(d) <= 10
    summary[k] = {"ref": r, "ours": o, "diff": d, "ok": bool(ok)}
# stability: p50 and grain over 30 consecutive frames in the middle (no jumps)
mid = len(fr) // 2
stab = [m898(frame_at(a.video, i / fps)) for i in range(mid - 15, mid + 15, 3)]
R["look"] = {"times": times, "skipped": a.skip, "per_time": look, "summary": summary,
             "in_range": sum(v["ok"] for v in summary.values()), "measured": len(summary),
             "stability": {k: {"mean": float(np.mean([s[k] for s in stab])), "std": float(np.std([s[k] for s in stab]))}
                           for k in ("p50", "grain", "haze_mid")}}

# 8. banding view: crop the smoothest dark-ish region of the middle frame and stretch levels x4
full = np.asarray(frame_at(a.video, (len(fr) / 2) / fps), np.float32)
L = full @ [0.2126, 0.7152, 0.0722]
bs = 160; best = None
for y in range(0, L.shape[0] - bs, bs // 2):
    for x in range(0, L.shape[1] - bs, bs // 2):
        blk = L[y:y + bs, x:x + bs]
        score = blk.std() + abs(blk.mean() - 40) * 0.05
        if blk.mean() < 120 and (best is None or score < best[0]): best = (score, y, x)
_, y, x = best
crop = full[y:y + bs * 2, x:x + bs * 3]
lo = np.percentile(crop, 1); st = np.clip((crop - lo) * 4, 0, 255).astype(np.uint8)
Image.fromarray(st).resize((st.shape[1] * 2, st.shape[0] * 2), Image.NEAREST).save(os.path.join(a.outdir, f"{name}-banding.png"))
# count distinct luma steps in the stretched crop's smooth gradient (a proxy for visible stepping)
R["banding"] = {"crop_xy": [int(x), int(y)], "crop_mean_luma": float(crop.mean()), "levels_stretch": 4}

json.dump(R, open(os.path.join(a.outdir, f"{name}-qc.json"), "w"), indent=1, default=float)
print(json.dumps({"specs_ok": spec["ok"], "frames": spec["frames"], "dur_diff": round(spec["duration_diff_s"], 4),
                  "decode_ok": R["decode"]["ok"], "scan_ok": R["scan"]["ok"], "black": black, "frozen": frozen_runs,
                  "flicker": flicker, "look_in_range": f'{R["look"]["in_range"]}/{R["look"]["measured"]}'}))
for k, v in summary.items():
    print(f"  {k:10s} ref {v['ref']:9.4f} ours {v['ours']:9.4f} {v['diff']:+8.1f}{'deg' if k.startswith('hue') else '%'} {'ok' if v['ok'] else 'OFF'}")
