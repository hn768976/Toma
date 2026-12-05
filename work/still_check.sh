#!/bin/bash
# quick look check on V1 stills at 0/105/210/315/419 vs the reference (series-style rim/inner + measure-look glow)
cd /home/user/Toma/iridescent-bubble; S=/tmp/claude-0/s/313327781750/scratchpad
for f in 0 105 210 315 419; do npx remotion still V1-iridescent-bubble out/t/V1-$f.png --frame=$f --scale=0.5 --gl=angle >/dev/null 2>&1 || echo FAIL $f; done
python3 - <<'P'
import numpy as np, json, subprocess
from PIL import Image
S='/tmp/claude-0/s/313327781750/scratchpad'
def meas(p):
    f=np.asarray(Image.open(p).convert('RGB').resize((384,216),Image.BOX)).astype(float)
    L=f@[.2126,.7152,.0722]; m=L>12; ys,xs=np.nonzero(m); cx,cy=xs.mean(),ys.mean(); R=(np.percentile(xs,99.5)-np.percentile(xs,0.5))/2
    yy,xx=np.mgrid[0:216,0:384]; r=np.hypot(xx-cx,yy-cy)/R
    return f[r<0.75].mean(0), f[(r>0.88)&(r<1.0)].mean(0), R
tot=[]
for f in [0,105,210,315,419]:
    rn=int(round(f/30*25))+1
    a=meas(f'{S}/fa/{rn:04d}.png'); b=meas(f'out/t/V1-{f}.png')
    print(f, 'inner', a[0].round(0), b[0].round(0), 'rim', a[1].round(0), b[1].round(0), 'R %.1f %.1f'%(a[2],b[2]))
    out=subprocess.run(['python3','/home/user/Toma/scripts/measure-look.py','--compare','--size','768x432','--exclude','0.37,0.40,0.63,0.60',f'{S}/fa/{rn:04d}.png',f'out/t/V1-{f}.png','--json','/tmp/claude-0/s/313327781750/scratchpad/m.json'],capture_output=True)
    rows=json.load(open('/tmp/claude-0/s/313327781750/scratchpad/m.json'))['rows']; tot+= [r['pass'] for r in rows if not r.get('skipped')]
    print('   ', ' '.join(f"{r['measure']}:{r['rel_pct']:+.0f}%" for r in rows if r['measure'] in ('glow_r50','glow_r25','glow_r10','detail','haze_top','lum_p95','lum_p99') and r.get('rel_pct') is not None))
print('pass', sum(tot), '/', len(tot))
P
