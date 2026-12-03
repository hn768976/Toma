#!/usr/bin/env python3
"""Print the markdown tables for QC-report.md from the saved metrics.

qc-tables.py lookdev PROJECT_DIR           -> look-dev table (all measures, 3 moments)
qc-tables.py checks QC_DIR NAME            -> step 8 check table for one video
qc-tables.py overtime QC_DIR NAME [--v2]   -> look over time (5 frames) for one video
"""
import json, os, sys

HUE = ('hue_shadows', 'hue_mids', 'hue_highlights')
KEY = ['lum_p5', 'lum_p50', 'lum_p95', 'pct_above_90', 'mean_saturation', 'hue_mids', 'contrast_mid',
       'detail_laplacian_var', 'grain_std', 'vignette_corner_centre']


def diff(m, r, o):
    if isinstance(r, str):
        return ''
    if m in HUE:
        d = (o - r + 180) % 360 - 180
        return f'{d:+.1f}°' + (' ✗' if abs(d) > 10 else '')
    if abs(r) < 1e-6:
        return 'n/a'
    d = (o - r) / abs(r) * 100
    return f'{d:+.0f}%' + (' ✗' if abs(d) > 10 else '')


def fmt(v):
    return v if isinstance(v, str) else (f'{v:.1f}' if abs(v) >= 10 else f'{v:.3f}')


def lookdev(project):
    d = json.load(open(os.path.join(project, 'lookdev', 'lookdev-metrics.json')))
    moments = list(d)
    print('| Measure | ' + ' | '.join(f'{m} ref | {m} ours | diff' for m in moments) + ' |')
    print('|---|' + '---|---|---|' * len(moments))
    for k in d[moments[0]]['ref']:
        row = [k]
        for m in moments:
            r, o = d[m]['ref'][k], d[m]['ours'][k]
            row += [fmt(r), fmt(o), diff(k, r, o)]
        print('| ' + ' | '.join(row) + ' |')


def checks(qc, name):
    d = json.load(open(os.path.join(qc, f'{name}-verify.json')))
    print('| Check | Result | Measured |\n|---|---|---|')
    for c in d['checks']:
        print(f"| {c['check']} | {'PASS' if c['pass'] else 'FAIL'} | {c['value']} |")


def overtime(qc, name, v2=False):
    d = json.load(open(os.path.join(qc, f'{name}-verify.json')))['look_over_time']
    keys = [k for k in KEY if not (v2 and (k.startswith('hue') or k in ('mean_saturation',)))]
    print('| t (s) | ' + ' | '.join(keys) + ' |')
    print('|---|' + '---|' * len(keys))
    for e in d:
        cells = [f"{fmt(e['ref'][k])} → {fmt(e['ours'][k])} ({diff(k, e['ref'][k], e['ours'][k]).replace(' ✗', '*')})" for k in keys]
        print(f"| {e['t']} | " + ' | '.join(cells) + ' |')


if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'lookdev':
        lookdev(sys.argv[2])
    elif mode == 'checks':
        checks(sys.argv[2], sys.argv[3])
    else:
        overtime(sys.argv[2], sys.argv[3], '--v2' in sys.argv)
