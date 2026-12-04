import numpy as np, json
exec(open("/home/user/Toma/work/analysis/fit_move.py").read().split("# patch centres")[0])
mv=json.load(open("/home/user/Toma/work/analysis/camera-move.json"))
P=P0.copy(); P[0:3]+=np.array(mv["dpos"]); P[3]+=mv["dyaw"]; P[4]+=mv["dpitch"]
A=np.load("/tmp/claude-0/s/371473944383/scratchpad/A.npy").astype(int)
fr=A[125]; r,g,b=fr[...,0],fr[...,1],fr[...,2]
red=(r>215)&(g>110)&(g<r-25)&(b<g)          # red/orange core (white-yellow centre)
grn=(g>215)&(r>110)&(r<g-25)&(b<g)
YS=0.1
out={}
for name,m in (("red",red),("green",grn)):
    ys,xs=np.nonzero(m)
    pts=[]
    for u,v in zip(xs,ys):
        w=backproject(u,v,P,0.0); pts.append((w[0],w[1]/YS))
    pts=np.array(pts)
    out[name]=pts.tolist()
    # bin by chart x
    print(name,len(pts))
    for x0 in np.arange(0,18,0.5):
        s=pts[(pts[:,0]>=x0)&(pts[:,0]<x0+0.5)]
        if len(s): print(f"  x {x0:5.2f}  y range {s[:,1].min():6.1f} .. {s[:,1].max():6.1f}  median {np.median(s[:,1]):6.1f} n={len(s)}")
json.dump(out,open("/tmp/claude-0/s/371473944383/scratchpad/traced.json","w"))
