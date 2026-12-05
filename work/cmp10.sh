#!/bin/bash
# render V1 stills at 10 reference moments; crops ref (top) vs ours (bottom); ring-mean comparison
cd /home/user/Toma/iridescent-bubble; S=/tmp/claude-0/s/313327781750/scratchpad; mkdir -p out/c10
COMP=${1:-V1}
for f in 1 40 60 90 130 175 220 260 300 330; do n=$(( (f-1)*30/25 )); npx remotion still $COMP-iridescent-bubble out/c10/$f.png --frame=$n --scale=0.5 --gl=angle >/dev/null 2>&1 || echo FAIL $f; done
python3 - <<'P'
import numpy as np
from PIL import Image
S='/tmp/claude-0/s/313327781750/scratchpad'
fr=[1,40,60,90,130,175,220,260,300,330]
W=Image.new('RGB',(10*300,600))
def rings(a):
    L=a@[.2126,.7152,.0722]; m=L>12; ys,xs=np.nonzero(m); cx,cy=xs.mean(),ys.mean(); R=(np.percentile(xs,99.5)-np.percentile(xs,0.5))/2
    yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; r=np.hypot(xx-cx,yy-cy)/R
    E=[0,0.22,0.45,0.66,0.82,0.92,1.0]
    return np.array([a[(r>=E[i])&(r<E[i+1])].mean(0) for i in range(6)]), R
RA=[];RB=[]
for i,f in enumerate(fr):
    a=np.asarray(Image.open(f'{S}/fa/{f:04d}.png').convert('RGB')).astype(float)
    b=np.asarray(Image.open(f'out/c10/{f}.png').convert('RGB').resize((768,432),Image.BOX)).astype(float)
    ra,Ra=rings(a); rb,Rb=rings(b); RA.append(ra); RB.append(rb)
    W.paste(Image.fromarray(a.astype(np.uint8)).crop((234,66,534,366)),(i*300,0)); W.paste(Image.fromarray(b.astype(np.uint8)).crop((234,66,534,366)),(i*300,300))
W.save(f'{S}/cmp10.png')
RA=np.array(RA).mean(0); RB=np.array(RB).mean(0)
for i in range(6): print('ring',i,'ref',RA[i].round(0),'ours',RB[i].round(0))
P
