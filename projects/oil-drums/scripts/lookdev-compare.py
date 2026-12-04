#!/usr/bin/env python3
"""Side-by-side look-dev comparison: reference | ours | |difference| x3.

usage: lookdev-compare.py REF_VIDEO OURS_DIR FRAMES(comma) OUT_DIR [names]
OURS_DIR holds element-<i>.png from the LookDev composition.
"""
import os, subprocess, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import importlib.util
spec = importlib.util.spec_from_file_location("ml", os.path.join(os.path.dirname(__file__), "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)

ref_video, ours_dir, frames, out_dir = sys.argv[1:5]
names = sys.argv[5].split(",") if len(sys.argv) > 5 else ["start", "middle", "peak"]
frames = [int(f) for f in frames.split(",")]
os.makedirs(out_dir, exist_ok=True)
allres = {}
for i, (f, n) in enumerate(zip(frames, names)):
    rp = os.path.join(out_dir, f"ref-{n}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ref_video, "-vf", f"select=eq(n\\,{f})", "-frames:v", "1", rp], check=True)
    ref = ml.load(rp)
    ours_files = sorted(x for x in os.listdir(ours_dir) if x.endswith(".png"))
    ours = ml.normalise(ml.load(os.path.join(ours_dir, ours_files[i])), ref.size)
    a = np.asarray(ref).astype(np.int16); b = np.asarray(ours).astype(np.int16)
    d = np.clip(np.abs(a - b) * 3, 0, 255).astype(np.uint8)
    W, H = ref.size
    sheet = Image.new("RGB", (W * 3, H))
    sheet.paste(ref, (0, 0)); sheet.paste(ours, (W, 0)); sheet.paste(Image.fromarray(d), (2 * W, 0))
    sheet.save(os.path.join(out_dir, f"compare-{n}.png"))
    pair = Image.new("RGB", (W * 2 + 10, H)); pair.paste(ref, (0, 0)); pair.paste(ours, (W + 10, 0))
    pair.save(os.path.join(out_dir, f"pair-{n}.png"))
    mr, mo = ml.measure(ref), ml.measure(ours)
    allres[n] = {"ref": mr, "ours": mo}
    print(f"== {n} (frame {f})")
    for k, rv, cv, dd in ml.compare(mr, mo):
        flag = ""
        if dd and dd.endswith("%"):
            try:
                flag = "  <-- off" if abs(float(dd[:-1])) > 10 else ""
            except ValueError:
                pass
        elif dd and dd.endswith("deg"):
            flag = "  <-- off" if abs(float(dd[:-3])) > 10 else ""
        print(f"  {k:26s} {str(rv):>10s} {str(cv):>10s} {str(dd):>10s}{flag}")
json.dump(allres, open(os.path.join(out_dir, "measures.json"), "w"), indent=1)
