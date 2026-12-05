#!/usr/bin/env python3
"""side-by-side.py REF MINE OUT [--size 768x432] [--gain 3]
Writes  reference | mine | |difference| x gain  (all at --size)."""
import sys, argparse
import numpy as np
from PIL import Image, ImageDraw
ap = argparse.ArgumentParser(); ap.add_argument("ref"); ap.add_argument("mine"); ap.add_argument("out")
ap.add_argument("--size", default="768x432"); ap.add_argument("--gain", type=float, default=3.0)
a = ap.parse_args()
size = tuple(int(v) for v in a.size.split("x"))
r = Image.open(a.ref).convert("RGB").resize(size, Image.LANCZOS)
m = Image.open(a.mine).convert("RGB").resize(size, Image.LANCZOS)
d = np.clip(np.abs(np.asarray(r, float) - np.asarray(m, float)) * a.gain, 0, 255).astype(np.uint8)
W = Image.new("RGB", (size[0] * 3 + 16, size[1] + 22), (40, 40, 40))
for i, im in enumerate((r, m, Image.fromarray(d))):
    W.paste(im, (i * (size[0] + 8), 22))
dr = ImageDraw.Draw(W)
for i, t in enumerate(("reference", "mine", f"|difference| x{a.gain:g}")):
    dr.text((i * (size[0] + 8) + 6, 5), t, fill=(230, 230, 230))
W.save(a.out)
