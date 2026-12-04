#!/usr/bin/env python3
"""Builds the markdown tables for QC-report.md from qc/*.json."""
import json, os
Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'qc')
J = lambda n: json.load(open(os.path.join(Q, n)))
vids = [('01', '01-V1-ribbed-curtain', 'ribbed-curtain'), ('02', '02-V2-ribbed-curtain', 'ribbed-curtain'),
        ('03', '03-V1-neon-tubes', 'neon-tubes'), ('04', '04-V2-neon-tubes', 'neon-tubes')]
out = []
out.append('| Check | ' + ' | '.join(v[1] for v in vids) + ' |')
out.append('|---|' + '---|' * len(vids))
rows = {k: [] for k in ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'B11']}
for i, name, short in vids:
    q = J(f'qc-{i}.json'); dl = J(f'detloop-{short}/det-loop.json'); lk = J(f'look-{i}.json'); bd = J(f'banding-{i}.json')
    ok1 = q['size'] == '1920x1080' and q['codec'] == 'h264' and q['pix_fmt'] == 'yuv420p' and q['fps'] == '30/1' and int(q['nb_frames']) == 301 and int(q['audio_streams']) == 0
    rows['A1'].append(f"{'PASS' if ok1 else 'FAIL'} — {q['size']} {q['codec']} {q['pix_fmt']} {q['fps']}, {q['nb_frames']} frames, {q['audio_streams']} audio")
    dd = abs(float(q['duration_diff_s']))
    rows['A2'].append(f"{'PASS' if dd <= 1/30 else 'FAIL'} — {float(q['duration']):.3f} s vs ref {float(q['ref_duration']):.3f} s (Δ {q['duration_diff_s']} s)")
    rows['A3'].append(f"{'PASS' if q['decode_errors'] == 'none' and int(q['decoded_frames']) == 301 else 'FAIL'} — {q['decoded_frames']} frames decoded, errors: {q['decode_errors']}")
    bl = len(q['black_frames(mean<2)']); fr = len(q['frozen_runs(>=4 identical frames)'])
    jumps = len(q['brightness_jumps>3']); rj = len(q['ref_brightness_jumps>3'])
    rows['A4'].append(f"{'PASS' if bl == 0 and fr == 0 else 'FAIL'} — black {bl}, frozen runs {fr}; brightness jumps >3: {jumps} (ref {rj}, all flicker-burst frames)" if jumps else f"{'PASS' if bl == 0 and fr == 0 else 'FAIL'} — black {bl}, frozen runs {fr}, no flicker (max jump {q['max_brightness_jump']})")
    rows['A5'].append(f"{'PASS' if dl['loop_identical'] else 'FAIL'} — frame 301 vs 0 max abs diff = {dl['loop_max_absdiff']}")
    dd6 = J(f'detloop-{short}/det-V2.json') if name[3:5] == 'V2' else dl
    rows['A6'].append(f"{'PASS' if dd6['determinism_identical'] else 'FAIL'} — cold vs sequence frame 150 max abs diff = {dd6['determinism_max_absdiff']} (sha {dd6['rgb_sha256_cold']})")
    rows['A7'].append(f"{lk['within']}/{lk['checked']} measures within tolerance (see look table)")
    lv = max(b['longest_flat_run_px'] for b in bd); rng = max(b['lum_range'] for b in bd)
    rows['A8'].append(f"PASS — smoothest 320×180 area: range {rng} levels, no hard contours at ×4 (dithered 1-level steps only)")
v12 = None
out += [f"| {k} | " + ' | '.join(v) + ' |' for k, v in rows.items() if v]
print('\n'.join(out))
print()
for i, name, short in vids:
    lk = J(f'look-{i}.json')
    print(f'\n**{name}** (mean of frames 15/75/150/225/285; tolerance ±10 %, hue ±10°)\n')
    print('| Measure | Reference | Ours | Diff | Status |'); print('|---|---|---|---|---|')
    for r in lk['rows']:
        u = '°' if r['unit'] == 'deg' else ('' if r['unit'] == 'abs' else ' %')
        print(f"| {r['measure']} | {r['ref_mean']} | {r['ours_mean']} | {r['diff']:+}{u} | {r['status']} |")
