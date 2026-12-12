#!/usr/bin/env python3
"""look-over-time.py <video.mp4> <ref.mp4> <outdir> [skip_hue]  : measure-look on 5 moments of video and ref (same times) + per-frame stability."""
import sys, subprocess, json, os, importlib.util
import numpy as np
from PIL import Image
spec = importlib.util.spec_from_file_location('ml', os.path.join(os.path.dirname(__file__), 'measure-look.py')); ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
vid, ref, out = sys.argv[1:4]; skip_hue = len(sys.argv) > 4
os.makedirs(out, exist_ok=True)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ref], capture_output=True, text=True).stdout)
times = [round(dur * f, 2) for f in (0.05, 0.27, 0.5, 0.73, 0.95)]
rows = {}
for t in times:
    for tag, f in (('ref', ref), ('mine', vid)):
        p = f'{out}/{os.path.basename(vid)}.{tag}.{t}.png'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t), '-i', f, '-frames:v', '1', p])
    r, m = ml.measure(ml.load(f'{out}/{os.path.basename(vid)}.ref.{t}.png')), ml.measure(ml.load(f'{out}/{os.path.basename(vid)}.mine.{t}.png'))
    rows[t] = (r, m)
keys = ['lum_p5', 'lum_p50', 'lum_p95', 'lum_p99', 'mean_lum', 'mean_sat', 'hue_mid', 'frac_mid', 'frac_high', 'glow_r50', 'glow_r25', 'contrast_top', 'contrast_mid', 'contrast_bot', 'grain_std', 'detail_lapvar', 'vignette_corner_over_centre']
if skip_hue: keys = [k for k in keys if not k.startswith('hue') and k != 'mean_sat']
json.dump({str(t): {'ref': {k: v[0][k] for k in keys}, 'mine': {k: v[1][k] for k in keys}} for t, v in rows.items()}, open(f'{out}/{os.path.basename(vid)}.look.json', 'w'), indent=1)
print('times', times)
print(f"{'measure':28s}" + ''.join(f'{t:>20}' for t in times))
for k in keys:
    cells = []
    for t in times:
        a, b = rows[t][0][k], rows[t][1][k]
        cells.append(f'{a:7.2f}/{b:7.2f} ({(b - a) / (abs(a) + 1e-9) * 100:+4.0f}%)' if 'hue' not in k else f'{a:6.1f}/{b:6.1f} ({ml.hue_diff(a, b):+4.0f}d)')
    print(f'{k:28s}' + ''.join(f'{c:>20}' for c in cells))
