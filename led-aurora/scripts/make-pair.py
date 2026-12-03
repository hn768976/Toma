#!/usr/bin/env python3
"""make-pair.py <left.png> <right.png> <out.png> — two panels side by side (960x540 each)."""
import sys
from PIL import Image
P = (960, 540)
l = Image.open(sys.argv[1]).convert("RGB").resize(P, Image.LANCZOS)
r = Image.open(sys.argv[2]).convert("RGB").resize(P, Image.LANCZOS)
out = Image.new("RGB", (P[0] * 2 + 12, P[1]), (128, 128, 128))
out.paste(l, (0, 0)); out.paste(r, (P[0] + 12, 0)); out.save(sys.argv[3])
