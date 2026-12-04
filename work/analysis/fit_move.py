# Fit the reference camera move: translation+yaw/pitch delta that explains tracked patch motion.
import numpy as np, json, sys
sys.path.insert(0,"/home/user/Toma/work/analysis")
W,H=900,506
cam=json.load(open("/home/user/Toma/work/analysis/camera-fit-refined.json"))
P0=np.array(cam["pos"]+[cam["yaw"],cam["pitch"],cam["roll"],cam["f_px_at_900"]])
def rot(yaw,pitch,roll):
    cy,sy=np.cos(yaw),np.sin(yaw); cp,sp=np.cos(pitch),np.sin(pitch); cr,sr=np.cos(roll),np.sin(roll)
    Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]); Rx=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]]); Rz=np.array([[cr,-sr,0],[sr,cr,0],[0,0,1]])
    return Ry@Rx@Rz
def project(p,P):
    R=rot(*P[3:6]); d=R.T@(np.array(p)-P[:3]); return np.array([W/2+P[6]*d[0]/-d[2], H/2-P[6]*d[1]/-d[2]])
def backproject(u,v,P,z=0.0):
    R=rot(*P[3:6]); ray=R@np.array([(u-W/2)/P[6],-(v-H/2)/P[6],-1.0]); t=(z-P[2])/ray[2]; return P[:3]+t*ray
# patch centres (frame 0) and displacement at a mid-hold frame (125 = 5.0 s), from the tracking table
tracks=[((65,472),(-28,-1)),((590,475),(-13,-1)),((850,475),(-6,0)),((800,25),(-9,+11)),((70,365),(-29,-6)),((120,15),(-30,10))]
pts=[(backproject(u,v,P0),np.array([u+du,v+dv])) for (u,v),(du,dv) in tracks]
def resid(q):
    P=P0.copy(); P[0:3]+=q[0:3]; P[3]+=q[3]; P[4]+=q[4]
    return np.concatenate([project(p,P)-t for p,t in pts])
q=np.zeros(5); lam=1e-2
for it in range(300):
    r=resid(q); J=np.zeros((len(r),5))
    for i in range(5):
        d=np.zeros(5); d[i]=1e-6; J[:,i]=(resid(q+d)-r)/1e-6
    A=J.T@J; st=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-12),-J.T@r)
    if (resid(q+st)**2).sum()<(r**2).sum(): q+=st; lam*=0.5
    else: lam*=4
r=resid(q).reshape(-1,2); print("resid px",np.round(r,1)); print("delta pos",q[:3],"dyaw,dpitch deg",np.degrees(q[3:5]))
json.dump({"dpos":list(q[:3]),"dyaw":q[3],"dpitch":q[4]},open("/home/user/Toma/work/analysis/camera-move.json","w"),indent=1)
