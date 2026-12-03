#!/usr/bin/env python3
"""temporal.py <frames-dir-or-video> [start] — mean |frame(i) - frame(i+k)| (luma, 0-255, at 384x216)
for several lags k, averaged over 8 start points. Characterises motion speed / decorrelation."""
import sys, os, subprocess, tempfile, glob
import numpy as np
from PIL import Image
src = sys.argv[1]
if os.path.isfile(src):
    d = tempfile.mkdtemp()
    subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-vf', 'scale=384:216', f'{d}/%04d.png'], check=True)
    src = d
files = sorted(glob.glob(f'{src}/*.png'))
n = len(files)
cache = {}
def L(i):
    if i not in cache:
        cache[i] = np.asarray(Image.open(files[i]).convert('L').resize((384, 216), Image.LANCZOS), float)
    return cache[i]
lags = [1, 3, 10, 30, 60, 120]
starts = np.linspace(0, n - 121, 8).astype(int)
print('lag  ' + ' '.join(f'{k:>7}' for k in lags))
print('diff ' + ' '.join(f'{np.mean([np.abs(L(s) - L(s + k)).mean() for s in starts]):7.2f}' for k in lags))
