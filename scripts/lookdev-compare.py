#!/usr/bin/env python3
"""lookdev-compare.py REF_VIDEO OUT_DIR name=t:image [name=t:image ...]

For each moment: extracts the reference frame at time t, builds
OUT_DIR/compare-<name>.png  (reference | ours | difference x3), and prints every
measure-look.py value for reference and ours with the relative difference.
"""
import importlib.util, json, os, sys
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ml', os.path.join(here, 'measure-look.py'))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)

ref, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
HUE = ('hue_shadows', 'hue_mids', 'hue_highlights')
report = {}
for arg in sys.argv[3:]:
    name, rest = arg.split('=', 1)
    t, img = rest.split(':', 1)
    a = ml.video_frame(ref, float(t))
    b = ml.load(img)
    d = np.clip(np.abs(a - b) * 3, 0, 1)
    strip = np.concatenate([a, b, d], axis=1)
    Image.fromarray((strip * 255).astype(np.uint8)).save(os.path.join(out, f'compare-{name}.png'))
    ma, mb = ml.measure(a), ml.measure(b)
    rows = []
    print(f'\n== {name} (t={t}s)')
    print('%-24s %10s %10s %10s' % ('measure', 'reference', 'ours', 'diff'))
    for k in ma:
        va, vb = ma[k], mb[k]
        if isinstance(va, str):
            print('%-24s %10s %10s' % (k, va, vb)); continue
        if k in HUE:
            dd = ((vb - va + 180) % 360) - 180
            ds = f'{dd:+.1f}deg'
        else:
            dd = (vb - va) / abs(va) * 100 if abs(va) > 1e-9 else 0
            ds = f'{dd:+.0f}%'
        flag = ''
        if (k in HUE and abs(dd) > 10) or (k not in HUE and abs(dd) > 10):
            flag = ' <'
        print('%-24s %10.3f %10.3f %10s%s' % (k, va, vb, ds, flag))
        rows.append((k, va, vb, ds))
    report[name] = {'t': float(t), 'ref': ma, 'ours': mb}
json.dump(report, open(os.path.join(out, 'lookdev-metrics.json'), 'w'), indent=1)
