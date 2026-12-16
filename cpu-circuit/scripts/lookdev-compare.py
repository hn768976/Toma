#!/usr/bin/env python3
"""Build lookdev/compare-<moment>.png (reference | ours | difference) and print a metric table.
usage: lookdev-compare.py <ref.mp4> <ours_dir_with_test-0..2.png> <out_dir> <sec0> <sec1> <sec2> [names...]
"""
import json, subprocess, sys, os, importlib.util
import numpy as np
from PIL import Image, ImageChops
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ref, ours, out = sys.argv[1], sys.argv[2], sys.argv[3]
secs = [float(x) for x in sys.argv[4:7]]
names = sys.argv[7:10] if len(sys.argv) > 9 else ["start", "middle", "peak"]
os.makedirs(out, exist_ok=True)
KEYS = ["p1", "p5", "p50", "p95", "p99", "pct_above_90", "pct_below_5", "mean_sat", "hue_shadows", "hue_mids", "hue_highs",
        "glow_r50", "glow_r25", "glow_r10", "contrast_top", "contrast_mid", "contrast_bot", "contrast_left", "contrast_right",
        "grain", "detail_lapvar", "vignette"]
rows = []
for i, (t, n) in enumerate(zip(secs, names)):
    rp = os.path.join(out, f"ref-{n}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", ref, "-frames:v", "1", rp], check=True)
    r = Image.open(rp).convert("RGB")
    o = Image.open(os.path.join(ours, f"test-{i}.png")).convert("RGB").resize(r.size, Image.LANCZOS)
    op = os.path.join(out, f"ours-{n}.png"); o.save(op)
    d = ImageChops.difference(r, o).point(lambda v: min(255, v * 3))
    W, H = r.size
    c = Image.new("RGB", (W * 3, H)); c.paste(r, (0, 0)); c.paste(o, (W, 0)); c.paste(d, (2 * W, 0))
    c.save(os.path.join(out, f"compare-{n}.png"))
    mr = ml.measure(rp); mo = ml.measure(op)
    rows.append((n, mr, mo))
print("%-14s" % "metric" + "".join("%28s" % n for n, _, _ in rows))
bad = 0
for k in KEYS:
    line = "%-14s" % k
    for n, mr, mo in rows:
        a, b = mr[k], mo[k]
        if a is None or b is None:
            line += "%28s" % "-"; continue
        if k.startswith("hue"):
            dd = ((b - a + 180) % 360) - 180; flag = abs(dd) > 10; s = f"{a:.0f}/{b:.0f} ({dd:+.0f}°)"
        else:
            rel = (b - a) / abs(a) if abs(a) > 1e-9 else 0; flag = abs(rel) > 0.10; s = f"{a:.4g}/{b:.4g} ({rel*100:+.0f}%)"
        bad += flag
        line += "%28s" % (s + ("*" if flag else ""))
    print(line)
print("out-of-tolerance cells:", bad)
json.dump([{"moment": n, "ref": mr, "ours": mo} for n, mr, mo in rows], open(os.path.join(out, "lookdev-metrics.json"), "w"), indent=1)
