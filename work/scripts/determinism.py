#!/usr/bin/env python3
"""Step 5/8 determinism and loop checks on qc/determinism (decoded pixels + file hash)."""
import hashlib, glob, json, os, sys
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'qc', 'determinism')

def frame(seq, n):
    c = sorted(glob.glob(os.path.join(D, seq, '*.png')))
    m = [p for p in c if p.rsplit('-', 1)[-1].split('.')[0].lstrip('0') in (str(n), '' if n == 0 else None)]
    return m[0] if m else c[n]

def cmp(a, b):
    pa, pb = np.asarray(Image.open(a).convert('RGBA')), np.asarray(Image.open(b).convert('RGBA'))
    h = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]
    diff = int(np.abs(pa.astype(int) - pb.astype(int)).max()) if pa.shape == pb.shape else -1
    return {'a': os.path.relpath(a, D), 'b': os.path.relpath(b, D), 'size': list(pa.shape),
            'pixels_identical': bool(pa.shape == pb.shape and diff == 0), 'max_abs_diff': diff,
            'file_hash_a': h(a), 'file_hash_b': h(b), 'file_identical': h(a) == h(b)}

res = {
    'A_cold_vs_full_f151': cmp(frame('A-seq', 151), os.path.join(D, 'A-cold-151.png')),
    'A_loop_after_last_vs_f0': cmp(os.path.join(D, 'A-after-last.png'), frame('A-seq', 0)),
    'B_cold_vs_full_f161': cmp(frame('B-seq', 161), os.path.join(D, 'B-cold-161.png')),
}
print(json.dumps(res, indent=1))
json.dump(res, open(os.path.join(D, '..', 'determinism.json'), 'w'), indent=1)
