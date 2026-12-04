#!/usr/bin/env python3
"""lookdev.py — render the LookDev stills of a project, compare them with reference frames.

  lookdev.py --project DIR --comp LookDev-x --ref REF.mp4 --frames 0,50,104 --names start,mid,peak
             [--exclude x0,y0,x1,y1] [--out DIR] [--no-render]

Writes OUT/compare-<name>.png (reference | ours | x4 abs difference) and OUT/metrics.json,
and prints a table of every measure with its relative difference.
"""
import argparse, json, os, subprocess, sys, importlib.util
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ml', os.path.join(HERE, 'measure-look.py'))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
BX = os.environ.get('REMOTION_BROWSER', '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell')

KEYS = ['lum_p1', 'lum_p5', 'lum_p50', 'lum_p95', 'lum_p99', 'pct_above_90', 'pct_below_5', 'mean_sat',
        'hue_shadows', 'hue_mids', 'hue_highlights', 'glow_r50', 'glow_r25', 'glow_r10', 'contrast_top',
        'contrast_mid', 'contrast_bot', 'contrast_centre', 'contrast_edges', 'grain_std', 'laplacian_var',
        'vignette_ratio']

def rel(a, b, k):
    if a is None or b is None or (isinstance(a, float) and np.isnan(a)) or (isinstance(b, float) and np.isnan(b)):
        return 'n/a'
    if k.startswith('hue'):
        d = (b - a + 180) % 360 - 180; return f'{d:+.1f}deg'
    if abs(a) < 1e-6: return f'{b - a:+.3f}'
    return f'{(b - a) / abs(a) * 100:+.1f}%'

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--project'); ap.add_argument('--comp'); ap.add_argument('--ref')
    ap.add_argument('--frames'); ap.add_argument('--names'); ap.add_argument('--exclude')
    ap.add_argument('--out', default='lookdev'); ap.add_argument('--no-render', action='store_true')
    ap.add_argument('--scale', default='0.5')
    a = ap.parse_args()
    frames = [int(x) for x in a.frames.split(',')]; names = a.names.split(',')
    ex = [float(v) for v in a.exclude.split(',')] if a.exclude else None
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    res = {}
    for k, (fr, nm) in enumerate(zip(frames, names)):
        ours = os.path.join(out, f'ours-{nm}.png')
        if not a.no_render:
            subprocess.run(['npx', 'remotion', 'still', a.comp, ours, f'--frame={k}', f'--scale={a.scale}',
                            '--gl=angle', f'--browser-executable={BX}', '--log=error'], cwd=a.project, check=True)
        ref = ml.video_frame(a.ref, fr).convert('RGB')
        mine = Image.open(ours).convert('RGB')
        mr = ml.measure(ref, 336, ex); mo = ml.measure(mine, 336, ex)
        res[nm] = {'ref': mr, 'ours': mo}
        W, H = 960, 540
        r2 = ref.resize((W, H), Image.LANCZOS); o2 = mine.resize((W, H), Image.LANCZOS)
        d = np.clip(np.abs(np.asarray(r2, float) - np.asarray(o2, float)) * 4, 0, 255).astype(np.uint8)
        c = Image.new('RGB', (W * 3, H)); c.paste(r2, (0, 0)); c.paste(o2, (W, 0)); c.paste(Image.fromarray(d), (2 * W, 0))
        c.save(os.path.join(out, f'compare-{nm}.png'))
    json.dump(res, open(os.path.join(out, 'metrics.json'), 'w'), indent=1)
    print(f"{'measure':16s}" + ''.join(f'| {nm:>8s} ref {"ours":>8s} {"diff":>9s} ' for nm in names))
    for k in KEYS:
        row = f'{k:16s}'
        for nm in names:
            r, o = res[nm]['ref'][k], res[nm]['ours'][k]
            row += f'| {r:12.3f} {o:8.3f} {rel(r, o, k):>9s} '
        print(row)
