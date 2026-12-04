# Fit the panel falloff (front-face transmission) to panel-centre colours of the reference.
import numpy as np
from PIL import Image
from scipy.optimize import least_squares
P=70.5; SP=16.69; V=2*SP/60
A=np.array([0.42,0.955,1.0])*76.8; B=np.array([1.0,0.032,0.008])*100
def grid(path):
    a=np.asarray(Image.open(path).convert('RGB').resize((898,506),Image.LANCZOS)).astype(float)/255
    pts=[]
    for j in range(-3,4):
        for k in range(-6,7):
            if j==0: continue  # light row has glints
            y=int(253+P*j); x=int(448+P*k)
            pts.append((k,j,a[y-3:y+4,x-3:x+4].reshape(-1,3).mean(0)))
    return pts
data=[]
for f in [0,8,15,22,30,45]:
    for k,j,c in grid(f'REF_FRAMES/{f+1:03d}.png'): data.append((f,k,j,c))
def model(p,f,k,j):
    rho,beta,lam,core,cb=p
    x0=V*f; L=np.zeros(3)
    for i in range(-3,4):
        lx=x0+i*SP; col=A if i%2==0 else B
        d2=(k-lx)**2+j*j+rho*rho
        L+=col*((rho*rho/d2)**beta*np.exp(-np.sqrt(d2)/lam)+core*(rho*rho/d2)**cb)
    return 1-np.exp(-L)
def res(p): return np.concatenate([model(p,f,k,j)-c for f,k,j,c in data])
for lam0 in [3.0,100.0]:
    r=least_squares(res,[0.994,1.517,lam0,0.0,3.0],bounds=([0.3,0.5,0.5,0,1],[3,4,1000,50,6]))
    print('lam0',lam0,'cost',r.cost,'params rho,beta,lam,core,coreBeta',np.round(r.x,4))
r0=least_squares(res,[0.994,1.517,1000,0,3],bounds=([0.99,1.51,999,0,2.99],[0.995,1.52,1000,1e-6,3.0]))
print('current model cost',r0.cost)
r=least_squares(res,[0.85,1.3,14,50,3.44],bounds=([0.3,0.5,0.5,0,1],[3,4,1000,500,6]))
print('free',r.cost,np.round(r.x,4))
for f in [0,15]:
    print('frame',f)
    for j in (-3,-1):
        print(' ref ',' '.join('%3d'%(255*c.mean()) for ff,k,jj,c in data if ff==f and jj==j))
        print(' fit ',' '.join('%3d'%(255*model(r.x,f,k,j).mean()) for k in range(-6,7)))
        print(' cur ',' '.join('%3d'%(255*model([0.994,1.517,1e9,12,3.0],f,k,j).mean()) for k in range(-6,7)))
