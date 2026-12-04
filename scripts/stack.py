#!/usr/bin/env python3
"""stack.py out.png in1.png in2.png ... [--scale 0.66]  vertical stack of images."""
import sys
from PIL import Image
a=sys.argv[1:]; sc=1.0
if '--scale' in a:
    i=a.index('--scale'); sc=float(a[i+1]); a=a[:i]+a[i+2:]
ims=[Image.open(f).convert('RGB') for f in a[1:]]
W=max(i.width for i in ims); H=sum(i.height for i in ims)
c=Image.new('RGB',(W,H),'white'); y=0
for i in ims: c.paste(i,(0,y)); y+=i.height
if sc!=1: c=c.resize((int(W*sc),int(H*sc)),Image.LANCZOS)
c.save(a[0])
