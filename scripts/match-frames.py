#!/usr/bin/env python3
"""match-frames.py REF.mp4 OURS.mp4 OUTDIR TIMES  -> ref-<i>.png, ours-<i>.png (960x540) + strips"""
import sys, subprocess, io, os
from PIL import Image
ref, ours, out, times = sys.argv[1], sys.argv[2], sys.argv[3], [float(t) for t in sys.argv[4].split(",")]
os.makedirs(out, exist_ok=True)
def grab(v, t):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.4f}", "-i", v, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(raw)).convert("RGB").resize((960, 540), Image.LANCZOS)
for name, v in (("ref", ref), ("ours", ours)):
    ims = [grab(v, t) for t in times]
    for i, im in enumerate(ims): im.save(f"{out}/{name}-{i+1}.png")
    strip = Image.new("RGB", (960, 540 * len(ims)))
    for i, im in enumerate(ims): strip.paste(im, (0, 540 * i))
    strip.save(f"{out}/{name}-set.png")
