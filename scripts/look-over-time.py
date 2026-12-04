#!/usr/bin/env python3
"""QC A7: look over time. Runs measure-look on the same 5 frames of a final video and the
reference, and prints per-frame and mean differences. Measures named in --skip (the ones a V2's
intentional change affects) are reported but marked as skipped."""
import argparse, json, subprocess, sys, os
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('--ref', required=True)
ap.add_argument('--frames', default='15,75,150,225,285')
ap.add_argument('--exclude'); ap.add_argument('--skip', default='')
ap.add_argument('--json-out')
a = ap.parse_args()
def run(path, ex):
    cmd = [sys.executable, os.path.join(HERE, 'measure-look.py'), '--video', path, '--frames', a.frames, '--json']
    if ex: cmd += ['--exclude', ex]
    return list(json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout).values())
R = run(a.ref, a.exclude)
# the watermark only exists in the reference, but exclude the same box in ours so both measure the same area
O = run(a.video, a.exclude)
skip = set(s for s in a.skip.split(',') if s)
keys = [k for k in R[0] if isinstance(R[0][k], (int, float))]
rows = []
for k in keys:
    r = np.array([f[k] for f in R], float); o = np.array([f[k] for f in O], float)
    if k.startswith('hue'):
        d = ((o - r + 180) % 360) - 180; md = float(np.mean(d)); unit = 'deg'
        ok = abs(md) <= 10
    elif k.startswith('pct'):
        d = o - r; md = float(np.mean(d)); unit = 'abs'; ok = abs(md) <= 1.0
    else:
        d = (o - r) / np.maximum(np.abs(r), 1e-6) * 100; md = float((o.mean() - r.mean()) / max(abs(r.mean()), 1e-6) * 100); unit = '%'
        ok = abs(md) <= 10
    status = 'skip' if k in skip else ('ok' if ok else 'off')
    rows.append(dict(measure=k, ref_mean=round(float(r.mean()), 3), ours_mean=round(float(o.mean()), 3),
                     diff=round(md, 1), unit=unit, status=status, per_frame=[round(float(x), 1) for x in d]))
print(f"{'measure':16s} {'ref':>9s} {'ours':>9s} {'diff':>9s}  status  per-frame")
for r in rows:
    print(f"{r['measure']:16s} {r['ref_mean']:9.3f} {r['ours_mean']:9.3f} {r['diff']:+8.1f}{'°' if r['unit']=='deg' else ('' if r['unit']=='abs' else '%')}  {r['status']:5s}  {r['per_frame']}")
n_ok = sum(r['status'] == 'ok' for r in rows); n_chk = sum(r['status'] != 'skip' for r in rows)
print(f"within tolerance: {n_ok}/{n_chk}")
if a.json_out: json.dump(dict(rows=rows, within=n_ok, checked=n_chk), open(a.json_out, 'w'), indent=1)
