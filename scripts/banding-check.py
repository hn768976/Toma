#!/usr/bin/env python3
"""QC A8: banding. Extracts frames, takes the smoothest region (lowest local detail), stretches its
levels x4 around its mean and saves crops for inspection. It also counts how many distinct
luminance levels the region has and the longest run of identical values along a row ("plateau")."""
import argparse, subprocess, json
import numpy as np
from PIL import Image
ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('--frames', default='75,150,225')
ap.add_argument('--out', required=True); ap.add_argument('--json-out')
a = ap.parse_args()
res = []
tiles = []
for f in [int(x) for x in a.frames.split(',')]:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-vf', f'select=eq(n\\,{f})', '-frames:v', '1',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    img = np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3).astype(float)
    L = img @ [0.2126, 0.7152, 0.0722]
    # smoothest 320x180 window by gradient energy
    gy, gx = np.gradient(L); e = gx**2 + gy**2
    best = None
    for y in range(0, 1080 - 180, 90):
        for x in range(0, 1920 - 320, 160):
            s = e[y:y+180, x:x+320].mean()
            if best is None or s < best[0]: best = (s, x, y)
    _, x, y = best
    crop = img[y:y+180, x:x+320]
    m = crop.mean(axis=(0, 1))
    st = np.clip((crop - m) * 4 + 128, 0, 255).astype(np.uint8)
    tiles.append(np.concatenate([crop.astype(np.uint8), st], axis=1))
    Lc = L[y:y+180, x:x+320].round().astype(int)
    plateau = 0
    for row in Lc:
        run = 1
        for i in range(1, len(row)):
            run = run + 1 if row[i] == row[i-1] else 1
            plateau = max(plateau, run)
    res.append(dict(frame=f, x=x, y=y, distinct_levels=int(len(np.unique(Lc))), lum_range=int(Lc.max() - Lc.min()), longest_flat_run_px=plateau))
Image.fromarray(np.concatenate(tiles, axis=0)).resize((1280, 360 * len(tiles))).save(a.out)
print(json.dumps(res))
if a.json_out: json.dump(res, open(a.json_out, 'w'), indent=1)
