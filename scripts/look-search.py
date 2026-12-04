#!/usr/bin/env python3
"""Coordinate search of look parameters against the reference look numbers.
usage: look-search.py PROJECT_DIR LOOKDEV_COMP REF.mp4 FRAMES PARAMSPEC.json [iters]
PARAMSPEC: {"name": {"regex": "...(VALUE)...", "values": [..]}, ...}  VALUE is replaced in src/look.ts"""
import json, os, re, subprocess, sys, io, glob, importlib.util
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py")); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
proj, comp, ref, frames, pspec = sys.argv[1:6]
iters = int(sys.argv[6]) if len(sys.argv) > 6 else 2
frames = [int(x) for x in frames.split(",")]
P = json.load(open(pspec))
W = P.pop("_weights")
lookp = os.path.join(proj, "src/look.ts")
refm = []
for f in frames:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{f/30+0.001:.4f}", "-i", ref, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    im = Image.open(io.BytesIO(raw)).convert("RGB"); refm.append((im.size, ml.measure(im)))
def setp(name, v):
    s = open(lookp).read(); rx = P[name]["regex"]
    m = re.search(rx, s); assert m, name
    s = s[:m.start(1)] + repr(round(v, 4)) + s[m.end(1):]; open(lookp, "w").write(s)
def getp(name):
    return float(re.search(P[name]["regex"], open(lookp).read()).group(1))
def evaluate():
    out = os.path.join(proj, "lookdev/search"); subprocess.run(["rm", "-rf", out])
    subprocess.run(["npx", "remotion", "render", comp, out, "--sequence", "--image-format=png", "--scale=0.5", "--gl=angle", "--log=error"], cwd=proj, check=True, capture_output=True)
    total = 0; det = {}
    for (size, mr), op in zip(refm, sorted(glob.glob(out + "/*.png"))):
        mo = ml.measure(ml.load(op, size))
        for k, w in W.items():
            a, b = mr[k], mo[k]
            if a is None or b is None: continue
            if k.startswith("hue"): e = (((b - a + 180) % 360) - 180) / 10.0
            elif k.startswith("pct"): e = (b - a) / max(abs(a), 3.0) / 0.1
            else: e = (b - a) / max(abs(a), 1e-3) / 0.1
            e = max(-4, min(4, e)); total += w * e * e; det[k] = det.get(k, 0) + w * e * e
    return total, det
best, det = evaluate(); print("start", round(best, 2), {k: round(v, 1) for k, v in det.items()}, flush=True)
for it in range(iters):
    for name in P:
        cur = getp(name); cands = P[name]["values"]
        # values around current: multiplicative steps
        for v in [cur * c for c in cands]:
            setp(name, v); s, d = evaluate()
            if s < best - 1e-6: best, cur, det = s, v, d; print(f"  {name} -> {v:.4f}  score {s:.2f}", flush=True)
        setp(name, cur)
    print("iter", it, round(best, 2), {k: round(v, 1) for k, v in det.items()}, flush=True)
print({n: getp(n) for n in P})
