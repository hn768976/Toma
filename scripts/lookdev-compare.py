#!/usr/bin/env python3
"""lookdev-compare.py REF.mp4 FRAMES(comma) OURS_DIR OUT_DIR [--names a,b,c] [--fps-ref 30]
Extracts exact reference frames (ref fps -> our 30 fps mapping by time), compares them with
our renders (element-*.png sorted), writes compare-<name>.png (ref | ours | diff x3) and
prints the measure-look table for each moment."""
import sys, subprocess, io, os, glob, argparse
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
import importlib.util
spec = importlib.util.spec_from_file_location("ml", os.path.join(os.path.dirname(__file__), "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ap = argparse.ArgumentParser()
ap.add_argument("ref"); ap.add_argument("frames"); ap.add_argument("ours"); ap.add_argument("out")
ap.add_argument("--names", default="start,middle,peak"); ap.add_argument("--skip", default=""); ap.add_argument("-v", action="store_true")
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)
frames = [int(x) for x in a.frames.split(",")]
names = a.names.split(",")
ours = sorted(glob.glob(os.path.join(a.ours, "*.png")))
fails = 0
for f, name, op in zip(frames, names, ours):
    t = f / 30.0
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t + 0.001:.4f}", "-i", a.ref, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    ref = Image.open(io.BytesIO(raw)).convert("RGB")
    our = Image.open(op).convert("RGB")
    W = 960; H = 540
    r = ref.resize((W, H), Image.LANCZOS); o = our.resize((W, H), Image.BOX)
    d = np.clip(np.abs(np.asarray(r, np.int16) - np.asarray(o, np.int16)) * 3, 0, 255).astype(np.uint8)
    sheet = Image.new("RGB", (W * 3, H)); sheet.paste(r, (0, 0)); sheet.paste(o, (W, 0)); sheet.paste(Image.fromarray(d), (2 * W, 0))
    sheet.save(os.path.join(a.out, f"compare-{name}.png"))
    m_ref = ml.measure(ref); m_our = ml.measure(ml.load(our, ref.size))
    rows = ml.compare(m_ref, m_our, tuple(s for s in a.skip.split(",") if s))
    nf = sum(1 for r_ in rows if r_[4] == "FAIL"); fails += nf
    print(f"== {name} (frame {f}, t={t:.2f}s)  FAIL {nf}/{len(rows)}")
    for k, va, vb, dd, res in rows:
        if res == "FAIL" or "-v" in sys.argv:
            ds = "-" if dd is None else (f"{dd:+.1f}deg" if k in ml.HUE_KEYS else f"{dd*100:+.1f}%")
            print(f"   {k:20s} ref {ml.fmt(va):>9s} ours {ml.fmt(vb):>9s} {ds:>9s} {res}")
print("TOTAL FAIL", fails)
