#!/usr/bin/env python3
"""look-over-time.py ref.mp4 video.mp4 t1,t2,t3,t4,t5 out.json -> per-time measures + % diff, and frame-to-frame stability."""
import sys, json, importlib.util, os, subprocess
import numpy as np
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py")); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ref, vid, times, out = sys.argv[1], sys.argv[2], [float(x) for x in sys.argv[3].split(",")], sys.argv[4]
keys = ["lum_p1","lum_p5","lum_p50","lum_p95","lum_p99","pct_above_90","pct_below_5","mean_sat","hue_shadows","hue_mids","hue_highs","glow_r50","glow_r25","glow_r10","contrast_top","contrast_mid","contrast_bottom","haze_ratio_far_near","grain_std","detail_lapvar","vignette_corner_center"]
rows = []
for t in times:
    a = ml.measure(ml.frame_from_video(ref, t)); b = ml.measure(ml.frame_from_video(vid, t))
    rows.append({"t": t, "ref": {k: a[k] for k in keys}, "ours": {k: b[k] for k in keys}})
# averages
avg = {}
for k in keys:
    ra = np.mean([r["ref"][k] for r in rows]); oa = np.mean([r["ours"][k] for r in rows])
    d = (oa - ra) if k.startswith("hue") else ((oa - ra) / abs(ra) * 100 if abs(ra) > 1e-9 else 0.0)
    avg[k] = {"ref": float(ra), "ours": float(oa), "diff": float(d), "unit": "deg" if k.startswith("hue") else "%"}
# stability: per-frame mean luminance & grain over the whole clip (160x90)
W,H=320,180
raw = subprocess.run(["ffmpeg","-v","error","-i",vid,"-vf",f"scale={W}:{H}","-pix_fmt","gray","-f","rawvideo","-"],capture_output=True).stdout
f = np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(np.float32)
m = f.mean((1,2))
stab = {"mean_luma_min": float(m.min()), "mean_luma_max": float(m.max()), "max_frame_to_frame_luma_jump": float(np.abs(np.diff(m)).max())}
json.dump({"rows": rows, "avg": avg, "stability": stab}, open(out, "w"), indent=1)
print(json.dumps({"avg": {k: f"{v['ref']:.3f} -> {v['ours']:.3f} ({v['diff']:+.1f}{v['unit']})" for k, v in avg.items()}, "stability": stab}, indent=1))
