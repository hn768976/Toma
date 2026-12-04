#!/usr/bin/env python3
"""Loop seam in the encoded video: |last - first| vs the typical frame-to-frame change (mean abs, 0-255)."""
import subprocess, sys, json
import numpy as np
v = sys.argv[1]
W, H = 480, 270
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo',
                      '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
f = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3).astype(np.float32)
steps = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2, 3))
seam = float(np.abs(f[0] - f[-1]).mean())
r = {'frames': len(f), 'seam_last_to_first': round(seam, 4), 'median_step': round(float(np.median(steps)), 4),
     'max_step': round(float(steps.max()), 4), 'seamless': bool(seam <= steps.max())}
print(json.dumps(r))
