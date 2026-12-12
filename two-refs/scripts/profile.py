#!/usr/bin/env python3
"""Row-profile helper for look-dev: mean luminance per 8-row band (reference pixel space 768x432), watermark excluded."""
import sys, numpy as np
from PIL import Image
def prof(p):
    im = Image.open(p).convert('RGB').resize((768, 432), Image.LANCZOS)
    L = np.asarray(im, float) @ [.2126, .7152, .0722]
    m = np.ones_like(L, bool); m[170:256, 285:482] = False
    return np.array([L[y:y+8][m[y:y+8]].mean() for y in range(96, 336, 8)])
if __name__ == '__main__':
    ps = [prof(p) for p in sys.argv[1:]]
    print('row ', *[f'{y:5d}' for y in range(96, 336, 8)])
    for p, a in zip(sys.argv[1:], ps): print(p.split('/')[-1][:12].ljust(12), *[f'{v:5.1f}' for v in a])
