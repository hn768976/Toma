# Fit a pinhole camera to the reference chart grid (ref A frame 2, 900x506).
import numpy as np, json
W,H=900,506
YS=0.1  # world units per chart y-unit (cells square: 0.5 x-unit == 5 y-units)
obs=[]  # (kind, known value, u, v)
row430=[92,129,162,194,224,253,282,308,335,359,384,406,429,450,471,491,511,530,548,565,582,599]
for k,u in enumerate(row430): obs.append(("x",k*0.5,u,430))
row200=[122,156,186,216,244,270,296,321,344,367,389,411,431,451,470,488,506,523,540,556,572,587,602,616,630,643,656,669,681]
for k,u in enumerate(row200): obs.append(("x",k*0.5,u,200))
for u,v in [(142,5),(129,100),(115,200),(102,300),(93,400),(91,435)]: obs.append(("x",0.0,u,v))
for u,v in [(798,5),(812,100),(827,200),(841,300),(856,400),(861,435)]: obs.append(("x",20.0,u,v))
c150=[408,376,345,315,285,256,227,199,171,144,117,90,64,39,14]
for k,v in enumerate(c150): obs.append(("y",5*(k+1),150,v))
c300=[414,386,358,330,303,277,251,226,200,176,152,128,105,81,59,37,15]
for k,v in enumerate(c300): obs.append(("y",5*(k+1),300,v))
c500=[423,398,375,351,328,306,284,262,240,219,198,178,158,138,119,100,81,63,45,27]
for k,v in enumerate(c500): obs.append(("y",5*(k+1),500,v))
for u,v in [(100,441),(300,446),(500,445),(700,450),(850,455)]: obs.append(("y",0.0,u,v))

def rot(yaw,pitch,roll):
    cy,sy=np.cos(yaw),np.sin(yaw); cp,sp=np.cos(pitch),np.sin(pitch); cr,sr=np.cos(roll),np.sin(roll)
    Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Rx=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]]); Rz=np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]])
    return Ry@Rx@Rz  # camera-to-world
def project(p,P):
    cx,cy,cz,yaw,pitch,roll,f=P
    R=rot(yaw,pitch,roll); d=R.T@(np.array(p)-np.array([cx,cy,cz]))
    # three.js camera looks down -Z
    return np.array([W/2+f*d[0]/-d[2], H/2-f*d[1]/-d[2]])
def resid(P):
    r=[]
    for kind,val,u,v in obs:
        if kind=="x": a=project([val,0,0],P); b=project([val,100*YS,0],P)
        else: a=project([0,val*YS,0],P); b=project([20,val*YS,0],P)
        d=b-a; n=np.array([-d[1],d[0]])/np.linalg.norm(d)
        r.append(np.dot(np.array([u,v])-a,n))
    return np.array(r)
P=np.array([2.0,2.0,14.0,-0.6,0.1,0.0,900.0])
lam=1e-2
for it in range(400):
    r=resid(P); J=np.zeros((len(r),len(P)))
    for i in range(len(P)):
        dp=np.zeros(len(P)); dp[i]=1e-5*max(1,abs(P[i])); J[:,i]=(resid(P+dp)-r)/dp[i]
    A=J.T@J; g=J.T@r
    step=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-g)
    if (resid(P+step)**2).sum()<(r**2).sum(): P=P+step; lam*=0.5
    else: lam*=4
r=resid(P)
print("rms px",np.sqrt((r**2).mean()),"max",np.abs(r).max())
cx,cy,cz,yaw,pitch,roll,f=P
fov=2*np.degrees(np.arctan(H/2/f))
print("cam pos",P[:3],"yaw,pitch,roll deg",np.degrees(P[3:6]),"f",f,"vfov",fov)
R=rot(yaw,pitch,roll); fwd=R@np.array([0,0,-1]); up=R@np.array([0,1,0])
print("forward",fwd,"up",up)
for name,p in [("origin",[0,0,0]),("x20",[20,0,0]),("y70",[0,7,0]),("x20y70",[20,7,0]),("x10y60",[10,6,0])]: print(name,project(p,P))
# where does the frame top hit at x=0 and x=20? find chart y with v=0
for x in (0,10,20):
    for yv in np.arange(0,200,0.5):
        if project([x,yv*YS,0],P)[1]<0: print("frame top at x",x,"chart y",yv); break
json.dump({"pos":list(P[:3]),"yaw":P[3],"pitch":P[4],"roll":P[5],"f_px_at_900":P[6],"vfov_deg":fov,"forward":list(fwd),"up":list(up)},open("/home/user/Toma/work/analysis/camera-fit.json","w"),indent=1)
