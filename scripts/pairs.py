#!/usr/bin/env python3
"""pairs.py COMPARE.png... OUTDIR -> pair-N.png (reference | ours) for a look-check agent"""
import sys, os
from PIL import Image
*ins, outdir = sys.argv[1:]
os.makedirs(outdir, exist_ok=True)
for i, p in enumerate(ins):
    im = Image.open(p)
    W = (im.width - 20) // 3
    im.crop((0, 24, 2 * W + 10, im.height)).save(os.path.join(outdir, f"pair-{i}.png"))
