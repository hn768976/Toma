#!/usr/bin/env python3
"""look-diff.py ref.json ours.json [--skip key,key] — table of the measure-look means and per-frame
differences; flags values outside +-10% (hue: +-10 deg)."""
import json, sys
ref = json.load(open(sys.argv[1])); ours = json.load(open(sys.argv[2]))
skip = set(sys.argv[sys.argv.index('--skip') + 1].split(',')) if '--skip' in sys.argv else set()
from importlib.util import spec_from_file_location, module_from_spec
import os
spec = spec_from_file_location('m', os.path.join(os.path.dirname(__file__), 'measure-look.py'))
m = module_from_spec(spec); spec.loader.exec_module(m)
print(f"{'measure':22}{'ref':>10}{'ours':>10}{'diff':>10}{'diff%':>9}  ok")
bad = 0
for k in m.KEYS:
    if k in skip:
        continue
    a, b = ref['mean'][k], ours['mean'][k]
    if k.startswith('hue'):
        d = (b - a + 180) % 360 - 180; ok = abs(d) <= 10; pct = ''
    else:
        d = b - a; base = max(abs(a), 1e-6)
        # tiny absolute quantities (percent of pixels, near-zero) get an absolute tolerance
        ok = abs(d) <= 0.10 * base or (k.startswith('pct') and abs(d) <= 0.5) or (k == 'lum_p1' and abs(d) <= 1.5)
        pct = f"{100*d/base:8.1f}%"
    bad += not ok
    print(f"{k:22}{a:10.3f}{b:10.3f}{d:10.3f}{pct:>9}  {'ok' if ok else 'XX'}")
print(f"outside target: {bad}")
