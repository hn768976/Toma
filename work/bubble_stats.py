import sys,numpy as np, json
from PIL import Image
# usage: bubble_stats.py img [cx cy R at 768x432]
def stats(path,cx=384,cy=215,R=114):
    a=np.asarray(Image.open(path).convert('RGB').resize((768,432),Image.LANCZOS),float)
    yy,xx=np.mgrid[0:432,0:768]; r=np.hypot(xx-cx,yy-cy)
    wm=(yy>172)&(yy<262)&(xx>285)&(xx<485)
    inner=(r<0.75*R)&~wm; rim=(r>0.88*R)&(r<1.04*R)&~wm
    L=a@[.2126,.7152,.0722]
    prof=[round(float(L[(np.abs(r-k)<2)&~wm].mean()),1) for k in range(60,140,5)]
    return a[inner].mean(0).round(1).tolist(), a[rim].mean(0).round(1).tolist(), prof
for p in sys.argv[1:]:
    i,rm,pr=stats(p); print(p.split('/')[-1],'inner',i,'rim',rm); print('   radial L r=60..135:',pr)
