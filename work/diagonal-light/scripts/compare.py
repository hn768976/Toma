#!/usr/bin/env python3
"""Side-by-side: reference | ours | abs difference (x4), all at the reference's size.
usage: compare.py ref.png ours.png out.png"""
import sys, numpy as np
from PIL import Image
r = Image.open(sys.argv[1]).convert('RGB')
o = Image.open(sys.argv[2]).convert('RGB').resize(r.size, Image.LANCZOS)
d = np.clip(np.abs(np.asarray(r, float) - np.asarray(o, float)) * 4, 0, 255).astype(np.uint8)
W, H = r.size
out = Image.new('RGB', (W * 3 + 20, H), (255, 255, 255))
out.paste(r, (0, 0)); out.paste(o, (W + 10, 0)); out.paste(Image.fromarray(d), (2 * W + 20, 0))
out.save(sys.argv[3])
