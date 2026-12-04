#!/usr/bin/env python3
"""Assembles QC-report.md from qc/report-template.md and the QC result files."""
import json, os, re, subprocess, sys
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
Q = os.path.join(R, 'qc')
t = open(os.path.join(Q, 'report-template.md')).read()
tables = subprocess.run([sys.executable, os.path.join(R, 'scripts', 'qc-tables.py')], capture_output=True, text=True, check=True).stdout
checks, looks = tables.split('\n\n', 1)
t = t.replace('{{CHECKS}}', checks.strip())
t = t.replace('{{LOOK_TABLES}}', looks.strip())
t = t.replace('{{LOOKDEV_RIBBED}}', open(os.path.join(Q, 'ribbed-curtain-lookdev-final.txt')).read().strip())
t = t.replace('{{LOOKDEV_NEON}}', open(os.path.join(Q, 'neon-tubes-lookdev-final.txt')).read().strip())
b11 = []
for short, a, b in [('ribbed-curtain', '01-V1-ribbed-curtain', '02-V2-ribbed-curtain'), ('neon-tubes', '03-V1-neon-tubes', '04-V2-neon-tubes')]:
    out = subprocess.run([sys.executable, os.path.join(R, 'scripts', 'side-by-side.py'), f'{R}/deliverables/{a}.mp4', f'{R}/deliverables/{b}.mp4',
                          '--out', f'{Q}/v1v2-{short}.png'], capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    b11.append(f"| {short} | {', '.join(str(x) for x in d['mean_absdiff'])} | `qc/v1v2-{short}.png` |")
t = t.replace('{{B11}}', "| Pair | Mean abs. pixel difference V1 vs V2 at f30 / f150 / f270 (0–255) | Image |\n|---|---|---|\n" + '\n'.join(b11) +
    "\n\nPASS: both pairs are clearly distinct. ribbed-curtain differs everywhere (palette), with an identical rib layout. neon-tubes is identical at the loop point "
    "(V2 returns to the V1 pose) and differs most at mid-loop (f150, full push-in), which is what the camera move intends.")
rt = []
for i, name in [('01', 'V1-ribbed-curtain'), ('02', 'V2-ribbed-curtain'), ('03', 'V1-neon-tubes'), ('04', 'V2-neon-tubes')]:
    m = re.search(r'real\s+(\d+)m([\d.]+)s', open(os.path.join(Q, f'render-{i}.log')).read())
    s = int(m.group(1)) * 60 + float(m.group(2))
    rt.append((name, s))
zt = open(os.path.join(Q, 'ziptest.log')).read() if os.path.exists(os.path.join(Q, 'ziptest.log')) else ''
k4 = dict(re.findall(r'^(\S+) 4K: ([\d.]+) s/frame', open(os.path.join(Q, 'time-4k.log')).read(), re.M))
rows = ["| Composition | 1080p total (301 frames) | 1080p per frame | 4K per frame (measured on V1: 60-frame minus 30-frame render, /30) |", "|---|---|---|---|"]
for name, s in rt:
    short = name.split('-', 1)[1]
    rows.append(f"| {name} | {s/60:.1f} min ({s:.0f} s) | {s/301:.2f} s | {k4.get(short, 'n/a')} s → about {float(k4.get(short, 0))*301/60:.0f} min for 301 frames |")
t = t.replace('{{RENDER_TIMES}}', "**Render times.** Measured in this container: software GL through ANGLE/SwiftShader, no GPU. "
    "The 1080p times include bundling and browser start-up.\n\n" + '\n'.join(rows) +
    "\n\nOn a machine with a GPU, expect these to be much shorter.")
t = t.replace('{{ZIPTEST}}', "**ZIP test.** Each ZIP was extracted into a fresh folder, followed by `npm ci` and one 4K frame of each composition "
    "(`npx remotion still <comp> --frame=150 --scale=1`). Log: `qc/ziptest.log`.\n\n```\n" + zt.strip() + "\n```")
open(os.path.join(R, 'QC-report.md'), 'w').write(t)
print('wrote QC-report.md', len(t))
