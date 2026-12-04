# Refit the LED look with the highlight-bleed tone curve; levels fixed (src/lookdev-levels.json).
import numpy as np, json, time
from PIL import Image
from scipy.optimize import least_squares
S=0.4; W,H=int(898*S),int(506*S)
FR=[0,150,255]
X0,PX,Y0,PY=35.0,69.0,12.0,80.1
leds=[(X0+PX*i, Y0+PY*j) for j in range(-1,8) for i in range(-1,14)]
RWIN=190.0
refs=[np.asarray(Image.open(f'REF_FRAMES/{f+1:03d}.png').convert('RGB').resize((W,H),Image.LANCZOS)).astype(np.float32)/255 for f in FR]
mask=np.ones((H,W),np.float32); mask[int(295*S):int(365*S), int(280*S):int(615*S)]=0.15
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
win=[]
for (cx,cy) in leds:
    d=np.hypot((xx+0.5)/S-cx,(yy+0.5)/S-cy); idx=np.where(d<RWIN); win.append((idx,d[idx]))
V=np.array(json.load(open('src/lookdev-levels.json'))['levels'])
R0,R1,EDGE,CP,TINT=3.5,9.2679,2.7,0.05,0.04
names=['cI','ah','sh','hp','af','sf','af2','sf2','fp','gR','gB','bleed','bk','dim']
g=np.array([3.2,8.8352,6.8095,2.4308,0.1392,23.161,0.0553,45.41,4.0,0.02,0.06,2.2,2.66,0.5])
lo=np.array([0.5,0,1,0.3,0,5,0,20,0.3,0,0,0,1,0]); hi=np.array([50,50,60,6,5,150,5,150,8,1,1,20,6,1])
def accum(p,v):
    cI,ah,sh,hp,af,sf,af2,sf2,fp,gR,gB,bl,bk,dim=p
    glowc=np.array([gR,1,gB],np.float32)
    core=np.zeros((H,W,3),np.float32); glow=np.zeros((H,W),np.float32)
    for k,(idx,d) in enumerate(win):
        vk=v[k]
        if vk<=1e-4: continue
        rc=R0+R1*vk; c=np.clip((rc+EDGE-d)/(2*EDGE),0,1); c=c*c*(3-2*c)
        t=min(max(TINT+dim*(1-vk),0),1); col=(1-t)+t*glowc
        core[idx]+= (c*cI*vk**CP)[:,None]*col[None]
        fade=np.clip((RWIN-d)/40.0,0,1)
        glow[idx]+=(ah*vk**hp*np.exp(-d/sh)+vk**fp*(af*np.exp(-d*d/(2*sf*sf))+af2*np.exp(-d*d/(2*sf2*sf2))))*fade
    L=core+glow[...,None]*glowc
    y=1-np.exp(-L); pk=y.max(-1,keepdims=True); y=np.minimum(y+bl*pk**bk,1)
    return y**(1/2.2)
def resid(p): return np.concatenate([((accum(p,V[f])-refs[f])*mask[...,None]).ravel() for f in range(3)])
t=time.time()
print('start cost',0.5*(resid(g)**2).sum())
r=least_squares(resid,g,bounds=(lo,hi),x_scale='jac',max_nfev=60); g=r.x
print('cost',r.cost,round(time.time()-t),'s')
print(json.dumps(dict(zip(names,np.round(g,4).tolist()))))
json.dump(dict(zip(names,g.tolist())),open('fit-led-look.json','w'))
