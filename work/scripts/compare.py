#!/usr/bin/env python3
"""compare.py REF.mp4 t1,t2,t3 ours1.png,ours2.png,ours3.png outdir names(start,mid,peak) [--table]
Writes outdir/compare-<name>.png (reference | ours | difference) and prints a look table."""
import sys, os, json, importlib.util
import numpy as np
from PIL import Image
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py")); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ref, times, ours, outdir, names = sys.argv[1], [float(x) for x in sys.argv[2].split(",")], sys.argv[3].split(","), sys.argv[4], sys.argv[5].split(",")
os.makedirs(outdir, exist_ok=True)
W, H = 960, 540
keys = ["lum_p1","lum_p5","lum_p50","lum_p95","lum_p99","pct_above_90","pct_below_5","mean_sat","hue_shadows","hue_mids","hue_highs","glow_r50","glow_r25","glow_r10","contrast_top","contrast_mid","contrast_bottom","haze_ratio_far_near","grain_std","detail_lapvar","vignette_corner_center","cell_hue","cell_pct","mean_rgb_hex"]
rows = {}
for t, o, n in zip(times, ours, names):
    a = ml.frame_from_video(ref, t).convert("RGB")
    b = Image.open(o).convert("RGB")
    ar = np.asarray(a.resize((W, H), Image.LANCZOS)).astype(float)
    br = np.asarray(b.resize((W, H), Image.LANCZOS)).astype(float)
    d = np.clip(np.abs(ar - br) * 2, 0, 255)
    canvas = np.concatenate([ar, br, d], 1).astype(np.uint8)
    Image.fromarray(canvas).save(os.path.join(outdir, f"compare-{n}.png"))
    ma, mb = ml.measure(a), ml.measure(b)
    rows[n] = (ma, mb)
print(f"{'measure':24s}" + "".join(f"{n+' ref':>12s}{n+' ours':>12s}" for n in names))
for k in keys:
    line = f"{k:24s}"
    for n in names:
        ma, mb = rows[n]
        f = lambda v: (f"{v:.3f}" if isinstance(v, float) else str(v))[:11]
        line += f"{f(ma[k]):>12s}{f(mb[k]):>12s}"
    print(line)
json.dump({n: {"ref": rows[n][0], "ours": rows[n][1]} for n in names}, open(os.path.join(outdir, "look-table.json"), "w"), indent=1)
