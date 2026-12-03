"""Fit PALETTE_V2.keyScale so the V2 palette looks as bright as Version 1.
usage: python3 scripts/fit-palette-scale.py out/V1-magenta-stage-glow.mp4
Decodes V1 frames to linear light, writes every pixel as a mix of the V1 key colours, maps it to
the V2 keys with a per-key scale, and solves for the scales that match perceived lightness: CIELAB
L* plus the Fairchild-Pirrotta Helmholtz-Kohlrausch term (saturated colours look brighter). Also
prints the luma p50 of both. Keep FROM/TO in sync with PALETTE_V1/PALETTE_V2 in src/config.ts.
"""
import subprocess, sys, numpy as np
from scipy.optimize import least_squares
def hex2lin(h):
    c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)])
    return np.where(c<=0.04045,c/12.92,((c+0.055)/1.055)**2.4)
def enc(c):
    c=np.maximum(c,0); return np.where(c<=0.0031308,c*12.92,1.055*np.power(c,1/2.4)-0.055)
dec=lambda s: np.where(s<=0.04045,s/12.92,((s+0.055)/1.055)**2.4)
M=np.array([[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]); WP=np.array([0.95047,1.0,1.08883])
def f(t): return np.where(t>(6/29)**3,np.cbrt(t),t/(3*(6/29)**2)+4/29)
def lstar_hk(lin):
    X=(lin@M.T)/WP; fx,fy,fz=f(X[:,0]),f(X[:,1]),f(X[:,2])
    L=116*fy-16; a=500*(fx-fy); b=200*(fy-fz); C=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))
    return L+(2.5-0.025*L)*(0.116*np.abs(np.sin(np.radians((h-90)/2)))+0.085)*C
FROM=np.stack([hex2lin(h) for h in ["#FF0090","#7A3CFF","#1A0060"]],1)
TO=np.stack([hex2lin(h) for h in ["#00E0B0","#3FA8FF","#00204A"]],1)
p=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-vf","select=not(mod(n\\,30)),scale=384:216:flags=area","-vsync","0","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True)
L=dec(np.frombuffer(p.stdout,np.uint8).reshape(-1,3).astype(np.float64)/255)
coef=L@np.linalg.inv(FROM).T
t=lstar_hk(L); W=np.array([0.2126,0.7152,0.0722])
res=lambda s: lstar_hk(np.maximum(coef@(TO*s).T,0))-t
r=least_squares(res,np.ones(3)*0.4,bounds=(1e-3,10))
out=np.maximum(coef@(TO*r.x).T,0)
print("scales",r.x.round(4),"rms L** err %.2f"%np.sqrt(np.mean(r.fun**2)))
print("luma p50 V1 %.1f V2 %.1f"%(np.percentile(enc(L)@W,50)*255,np.percentile(enc(out)@W,50)*255))
