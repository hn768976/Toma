import numpy as np, json
exec(open("fit_move.py").read().split("# patch centres")[0])
mv=json.load(open("camera-move.json"))
Pm=P0.copy(); Pm[0:3]+=np.array(mv["dpos"]); Pm[3]+=mv["dyaw"]; Pm[4]+=mv["dpitch"]; Pm[5]+=mv.get("droll",0)
H_FLOAT=0.3
A=np.load("/tmp/claude-0/s/371473944383/scratchpad/A.npy").astype(int)
fr=A[125]; r,g,b=fr[...,0],fr[...,1],fr[...,2]
masks={"red":(r>215)&(g>110)&(g<r-25)&(b<g),"green":(g>215)&(r>110)&(r<g-25)&(b<g)}
tips_img={"red":(803,413),"green":(787,95)}
out={}
for name,m in masks.items():
    ys,xs=np.nonzero(m)
    tip=backproject(*tips_img[name],Pm,H_FLOAT)[:2]
    pts=np.array([backproject(u,v,Pm,H_FLOAT)[:2] for u,v in zip(xs,ys)])
    # drop arrowhead region (within 0.9 world units of tip)
    pts=pts[np.hypot(*(pts-tip).T)>0.9]
    # rough polyline: x-bins
    bins=np.arange(0,pts[:,0].max()+0.2,0.2)
    poly=[]
    for x0 in bins:
        s=pts[(pts[:,0]>=x0)&(pts[:,0]<x0+0.2)]
        if len(s)>2: poly.append(np.median(s,0))
    poly=np.array(poly)
    for it in range(4):
        seg=np.diff(poly,axis=0); L=np.concatenate([[0],np.cumsum(np.hypot(*seg.T))])
        # project points onto polyline
        sv=np.zeros(len(pts))
        for i,p in enumerate(pts):
            a=poly[:-1]; d=seg; t=np.clip(((p-a)*d).sum(1)/(d*d).sum(1),0,1); q=a+d*t[:,None]
            k=np.argmin(np.hypot(*(q-p).T)); sv[i]=L[k]+t[k]*np.hypot(*d[k])
        step=0.12
        newp=[]
        for s0 in np.arange(0,L[-1],step):
            sel=pts[(sv>=s0)&(sv<s0+step)]
            if len(sel)>2: newp.append(sel.mean(0))
        newp=np.array(newp)
        # smooth (moving average 5)
        k=5; pad=np.pad(newp,((k//2,k//2),(0,0)),mode="edge")
        poly=np.array([pad[i:i+k].mean(0) for i in range(len(newp))])
    poly[0]=[0,0]  # both start exactly at the origin
    # resample to ~60 control points
    seg=np.diff(poly,axis=0); L=np.concatenate([[0],np.cumsum(np.hypot(*seg.T))])
    S=np.linspace(0,L[-1],60)
    ctrl=np.stack([np.interp(S,L,poly[:,0]),np.interp(S,L,poly[:,1])],1)
    out[name]={"points":[[round(float(x),4),round(float(y),4)] for x,y in ctrl],"tip":[round(float(tip[0]),4),round(float(tip[1]),4)]}
    print(name,"len",L[-1].round(2),"tip",tip.round(3),"last ctrl",ctrl[-1].round(3))
json.dump({"floatHeight":H_FLOAT,"units":"world (x = chart x, y = chart value * 0.1)",**out},open("line-paths.json","w"),indent=1)
