#!/usr/bin/env python3
"""Print the markdown tables for QC-report.md from qc/*.json (run after verify.py on all 4 videos)."""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QC = os.path.join(ROOT, 'qc')
VIDS = [('01-V1-diagonal-light', 'A', 302), ('02-V2-diagonal-light', 'A', 302),
        ('03-V1-data-globe', 'B', 322), ('04-V2-data-globe', 'B', 322)]
ORDER = ['lum_p1', 'lum_p5', 'lum_p50', 'lum_p95', 'lum_p99', 'pct_above_90', 'pct_below_5', 'mean_sat',
         'hue_shadow', 'hue_mid', 'hue_high', 'glow_r50', 'glow_r25', 'glow_r10', 'contrast_top', 'contrast_mid',
         'contrast_bot', 'contrast_centre', 'contrast_border', 'grain', 'detail_lapvar', 'vignette']


def load(name):
    return json.load(open(os.path.join(QC, name)))


def fmt(v):
    return f'{v:.4f}' if abs(v) < 10 else f'{v:.1f}'


def look_table(proj):
    vids = [v for v in VIDS if v[1] == proj]
    ref = load(f'{vids[0][0]}-ref-look.json')['mean']
    ours = [load(f'{v[0]}-look.json')['mean'] for v in vids]
    tables = {v[0]: open(os.path.join(QC, f'{v[0]}-look-table.md')).read() for v in vids}
    res = {}
    for v in vids:
        for line in tables[v[0]].splitlines()[2:]:
            c = [x.strip() for x in line.strip('|').split('|')]
            res[(v[0], c[0])] = (c[3], c[4])
    hdr = '| measure | reference | ' + ' | '.join(f'{v[0][:5]} | diff | result' for v in vids) + ' |'
    out = [hdr, '|' + '---|' * (2 + 3 * len(vids))]
    for k in ORDER:
        row = [k, fmt(ref[k])]
        for v, o in zip(vids, ours):
            d, r = res.get((v[0], k), ('-', 'skipped'))
            row += [fmt(o[k]), d, r]
        out.append('| ' + ' | '.join(row) + ' |')
    return '\n'.join(out)


def checks_table():
    out = ['| check | ' + ' | '.join(v[0] for v in VIDS) + ' |', '|---|' + '---|' * len(VIDS)]
    C = [load(f'{v[0]}-checks.json') for v in VIDS]
    def row(name, f):
        out.append(f'| {name} | ' + ' | '.join(f(c, v) for c, v in zip(C, VIDS)) + ' |')
    pf = lambda b: 'PASS' if b else 'FAIL'
    row('1 Specs', lambda c, v: f"{pf(c['check1_specs'])}: {c['specs']['width']}×{c['specs']['height']}, {c['specs']['codec']}, {c['specs']['pix_fmt']}, {c['specs']['r_frame_rate']}, {c['specs']['frames']} fr (exp. {v[2]}), audio {c['specs']['audio_streams']}")
    row('2 Duration', lambda c, v: f"{pf(c['check2_duration'])}: {c['specs']['frames']/30:.4f} s vs ref {c['ref']['duration']:.4f} s ({c['specs']['frames']/30 - c['ref']['duration']:+.4f} s)")
    row('3 Integrity', lambda c, v: f"{pf(c['check3_integrity'])}: {'no decode errors' if c['check3_integrity'] else c['decode_errors'][:80]}")
    row('4 Frames', lambda c, v: f"{pf(c['check4_frames'])}: black {len(c['frame_scan']['black_frames'])}, identical-consecutive {len(c['frame_scan']['identical_consecutive'])}, max mean-lum jump {c['frame_scan']['max_mean_jump']:.4f} (median {c['frame_scan']['median_mean_jump']:.4f}), motion/frame {c['frame_scan']['min_motion']:.4f}–{c['frame_scan']['max_motion']:.4f}")
    row('7 Look (5-frame mean)', lambda c, v: ('PASS' if not c['look_fails'] else 'PARTIAL: out of ±10%: ' + ', '.join(c['look_fails'])))
    row('7 Look (per frame)', lambda c, v: ' / '.join(str(len(x)) for x in c['look_fails_per_frame']) + ' measures outside ±10% at t=0, 25, 50, 75, 97%')
    return '\n'.join(out)


if __name__ == '__main__':
    print('### Check table (step 8 A)\n')
    print(checks_table())
    print('\n### Look over time — diagonal-light (5 frames: 0, 25, 50, 75, 97 %)\n')
    print(look_table('A'))
    print('\n### Look over time — data-globe (5 frames: 0, 25, 50, 75, 97 %)\n')
    print(look_table('B'))
