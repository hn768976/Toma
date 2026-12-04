#!/usr/bin/env python3
"""Mean luminance every N frames for a render vs the reference (brightness beats)."""
import subprocess, sys
import numpy as np
def means(f, step):
    raw = subprocess.run(['ffmpeg','-v','error','-i',f,'-vf','scale=320:180','-f','rawvideo','-pix_fmt','gray','-'],capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1,180,320).astype(np.float32)
    return a.mean((1,2))[::step], (a < 13).mean((1,2))[::step]*100
step = int(sys.argv[3]) if len(sys.argv) > 3 else 10
m1, d1 = means(sys.argv[1], step); m2, d2 = means(sys.argv[2], step)
print('frame  ' + ' '.join(f'{i*step:5d}' for i in range(len(m1))))
print('mine   ' + ' '.join(f'{v:5.1f}' for v in m1))
print('ref    ' + ' '.join(f'{v:5.1f}' for v in m2))
print('dark%m ' + ' '.join(f'{v:5.0f}' for v in d1))
print('dark%r ' + ' '.join(f'{v:5.0f}' for v in d2))
print(f'corr {np.corrcoef(m1[:len(m2)], m2[:len(m1)])[0,1]:.2f}')
