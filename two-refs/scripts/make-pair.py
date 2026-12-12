#!/usr/bin/env python3
"""make-pair.py ref.png mine.png out.png : ref (left) | mine (right), each 1152x648, no diff panel."""
import sys
from PIL import Image
a, b, o = sys.argv[1:4]
A = Image.open(a).convert('RGB').resize((1152, 648), Image.LANCZOS)
B = Image.open(b).convert('RGB').resize((1152, 648), Image.LANCZOS)
im = Image.new('RGB', (2304 + 8, 648), (60, 60, 60)); im.paste(A, (0, 0)); im.paste(B, (1160, 0)); im.save(o)
