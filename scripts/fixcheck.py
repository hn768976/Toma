#!/usr/bin/env python3
"""p1 / p50 / p99 luminance and % of pixels above 90 % at 3 matching moments (start, middle, end)
of a video and its reference. Frames are compared at the reference resolution.
usage: fixcheck.py <ref.mp4> <video.mp4> [--json out.json]"""
import json, os, subprocess, sys, tempfile, importlib.util
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ref, vid = sys.argv[1], sys.argv[2]
D = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ref], capture_output=True, text=True).stdout)
T = tempfile.mkdtemp()
rows = []
for name, t in (("start", 0.0), ("middle", D / 2), ("end", D - 0.15)):
    rp, vp = os.path.join(T, f"r{name}.png"), os.path.join(T, f"v{name}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", ref, "-frames:v", "1", rp], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", vid, "-frames:v", "1", vp], check=True)
    r = ml.measure(rp); Image.open(vp).resize(tuple(r["size"]), Image.LANCZOS).save(vp); v = ml.measure(vp)
    rows.append({"moment": name, "t": round(t, 2), "ref": {k: r[k] for k in ("p1", "p50", "p99", "pct_above_90")}, "ours": {k: v[k] for k in ("p1", "p50", "p99", "pct_above_90")}})
for row in rows:
    cells = []
    for k, tol in (("p1", 10), ("p50", 10), ("p99", 10), ("pct_above_90", 30)):
        a, b = row["ref"][k], row["ours"][k]
        rel = (b - a) / a * 100 if a else (0 if b == 0 else float("inf"))
        ok = abs(rel) <= tol or (a == 0 and b < 0.005)
        cells.append(f"{k} {a:.4g}→{b:.4g} ({rel:+.0f}%){'' if ok else ' ✗'}")
    print(f"{row['moment']:>6} t={row['t']:>5}: " + " | ".join(cells))
if "--json" in sys.argv:
    json.dump(rows, open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)
