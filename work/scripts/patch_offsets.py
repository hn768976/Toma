#!/usr/bin/env python3
"""patch_offsets.py ref.png mine.png — per-patch (dx,dy) of mine relative to ref, at 900x506."""
import sys, numpy as np
from PIL import Image
W,H=900,506
def load(p): return np.asarray(Image.open(p).convert("L").resize((W,H),Image.LANCZOS),float)
r=load(sys.argv[1]); m=load(sys.argv[2])
patches={"lbl0":(40,90,450,495),"lbl70":(90,150,0,30),"lbl20x":(820,880,455,495),"lbl10y":(40,100,345,385),"lbl10x":(560,620,455,495),"lbl5x":(370,410,455,495),"corner":(70,130,410,470),"rborder":(820,890,380,470)}
def match(f,ref,box,R=30):
    x0,x1,y0,y1=box; t=ref[y0:y1,x0:x1]; t=t-t.mean(); best=(-9,0,0)
    for dy in range(-R,R+1):
        for dx in range(-R,R+1):
            ya,yb,xa,xb=y0+dy,y1+dy,x0+dx,x1+dx
            if ya<0 or xa<0 or yb>H or xb>W: continue
            p=f[ya:yb,xa:xb]; p=p-p.mean(); s=(p*t).sum()/np.sqrt((p*p).sum()*(t*t).sum()+1e-9)
            if s>best[0]: best=(s,dx,dy)
    return best
for k,b in patches.items():
    s,dx,dy=match(m,r,b); print(f"{k:8s} dx {dx:+3d} dy {dy:+3d}  corr {s:.2f}")
