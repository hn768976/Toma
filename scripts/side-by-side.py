#!/usr/bin/env python3
"""QC B11: V1 | V2 at the same frames, stacked, plus the mean absolute difference per frame."""
import argparse, subprocess, json
import numpy as np
from PIL import Image
ap = argparse.ArgumentParser()
ap.add_argument('v1'); ap.add_argument('v2'); ap.add_argument('--frames', default='30,150,270')
ap.add_argument('--out', required=True)
a = ap.parse_args()
rows, diffs = [], []
def fr(p, f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vf', f'select=eq(n\\,{f}),scale=640:360', '-frames:v', '1',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(360, 640, 3)
for f in [int(x) for x in a.frames.split(',')]:
    A, B = fr(a.v1, f), fr(a.v2, f)
    rows.append(np.concatenate([A, np.full((360, 8, 3), 255, np.uint8), B], axis=1))
    diffs.append(round(float(np.abs(A.astype(int) - B.astype(int)).mean()), 2))
Image.fromarray(np.concatenate(rows, axis=0)).save(a.out)
print(json.dumps(dict(frames=a.frames, mean_absdiff=diffs)))
