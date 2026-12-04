#!/usr/bin/env python3
"""Per-moment mean luma (0-255) of look-dev stills vs reference frames."""
import sys
import numpy as np
from PIL import Image
def m(p):
    a = np.asarray(Image.open(p).convert("L").resize((898, 506)), np.float32)
    return a.mean(), (a < 13).mean() * 100
refs, mine = sys.argv[1:4], sys.argv[4:7]
for r, q in zip(refs, mine):
    (a, da), (b, db) = m(r), m(q)
    print(f"{q:24s} mean {b:6.1f} vs ref {a:6.1f}  dark% {db:4.0f} vs {da:4.0f}")
