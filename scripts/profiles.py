#!/usr/bin/env python3
"""profiles.py ref1,ref2.. ours1,ours2.. — mean luma per horizontal band (rows) and vertical band (cols),
averaged over the frames given, at 768x432."""
import sys
import numpy as np
from PIL import Image
def L(p): return np.asarray(Image.open(p).convert('L').resize((768,432), Image.LANCZOS), float)
for name, lst in (('ref', sys.argv[1]), ('ours', sys.argv[2])):
    a = np.mean([L(p) for p in lst.split(',')], 0)
    print(f"{name:5} rows", ' '.join(f"{int(a[y:y+36].mean()):3d}" for y in range(0,432,36)))
    print(f"{name:5} cols", ' '.join(f"{int(a[:,x:x+64].mean()):3d}" for x in range(0,768,64)))
