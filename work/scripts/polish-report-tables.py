#!/usr/bin/env python3
import json, os
Q='/home/user/Toma/work/qc'
K=[('lum_p1','±10%'),('lum_p50','±10%'),('lum_p99','±10%'),('pct_above_90','±30%'),('cell_hue','±10°')]
def tol(k,d):
    return abs(d)<=10 if k!='pct_above_90' else abs(d)<=30
out=[]
for f in ['01-V1-robot-holotable','02-V2-robot-holotable','03-V1-microbe-drift','04-V2-microbe-drift']:
    if not os.path.exists(f'{Q}/after-polish-{f}.json'): continue
    b=json.load(open(f'{Q}/before-polish-{f}.json')); a=json.load(open(f'{Q}/after-polish-{f}.json'))
    out.append(f'\n**{f}** (before → after; diff against the reference; ✓ = within target)\n')
    out.append('| t (s) | measure | reference | before | after | target |\n|---|---|---|---|---|---|')
    for rb,ra in zip(b,a):
        for k,t in K:
            u='°' if k=='cell_hue' else '%'
            out.append(f"| {ra['t']} | {k} | {ra[k]['ref']:.3f} | {rb[k]['ours']:.3f} ({rb[k]['diff']:+.1f}{u}) {'✓' if tol(k,rb[k]['diff']) else '✗'} | {ra[k]['ours']:.3f} ({ra[k]['diff']:+.1f}{u}) {'✓' if tol(k,ra[k]['diff']) else '✗'} | {t} |")
print('\n'.join(out))
