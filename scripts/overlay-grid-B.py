#!/usr/bin/env python3
"""overlay-grid-B.py OUT.png cx cy cz tx ty roll fov [k] - draws the projected table grid (red) on reference B frame 0."""
import sys, numpy as np
from PIL import Image, ImageDraw
sys.argv, args = sys.argv[:1], sys.argv[1:]
exec(open('/home/user/Toma/scripts/fit-camera-B.py').read().split("target = np.array")[0])
out = args[0]; prm = [float(a) for a in args[1:]] + ([0.0] if len(args) == 8 else [])
import os; im = Image.open(os.environ.get('BASE','/tmp/claude-0/s/780841852155/scratchpad/refframes/B_0.png')).resize((898,506)).convert('RGB')
d = ImageDraw.Draw(im)
COLS = [2.2, 2.35, 2.9, 3.4, 3.0]; gap = 0.07
xs = [0.0]; x = 0
for i, w in enumerate(COLS):
    if i == 4: x += 0.12
    xs.append(x); x += w + gap; xs.append(x - gap)
for X in xs:
    q = project(prm, [(X, y, 0) for y in np.linspace(-4, 22, 60)])
    if q is not None: d.line([tuple(p) for p in q], fill=(255, 0, 0), width=1)
for Y in range(-4, 22):
    q = project(prm, [(x, Y, 0) for x in np.linspace(0, 14, 60)])
    if q is not None: d.line([tuple(p) for p in q], fill=(255, 60, 0), width=1)
im.save(out)
