import numpy as np, json
exec(open("fit_move.py").read().split("# patch centres")[0])
mv=json.load(open("camera-move.json")); lp=json.load(open("line-paths.json"))
def cam(m):
    P=P0.copy(); P[0:3]+=m*np.array(mv["dpos"]); P[3]+=m*mv["dyaw"]; P[4]+=m*mv["dpitch"]; P[5]+=m*mv["droll"]; return P
def sm(x): x=np.clip(x,0,1); return x*x*x*(x*(x*6-15)+10)
def mt(t): return sm((t-0.6)/2.9) if t<5 else sm((9.6-t)/3.2)
head={"red":{0.8:127,1.0:206,1.2:245,1.4:293,1.6:353,1.8:395,2.0:493,2.2:565,2.4:631,2.6:683,2.8:735,3.0:778,3.2:809},
      "green":{0.8:132,1.0:274,1.2:397,1.4:465,1.6:552,1.8:606,2.0:648,2.2:679,2.4:731,2.6:774,2.8:787,3.0:794}}
tail={"red":{7.2:93,7.4:161,7.6:200,7.8:268,8.0:316,8.2:372,8.4:471,8.6:557,8.8:624,9.0:680,9.2:736,9.4:776},
      "green":{7.2:105,7.4:251,7.6:376,7.8:451,8.0:541,8.2:601,8.4:643,8.6:682,8.8:733,9.0:762}}
out={}
for name in ("red","green"):
    pts=np.array(lp[name]["points"]+[lp[name]["tip"]])
    seg=np.diff(pts,axis=0); L=np.concatenate([[0],np.cumsum(np.hypot(*seg.T))]); S=np.linspace(0,L[-1],1500)
    dense=np.stack([np.interp(S,L,pts[:,0]),np.interp(S,L,pts[:,1])],1)
    o={"head":[[0.0,0.0]],"tail":[]}
    for t,u in head[name].items():
        us=np.array([project([x,y,lp["floatHeight"]],cam(mt(t)))[0] for x,y in dense]); cm=np.maximum.accumulate(us)
        o["head"].append([t,round(float(np.searchsorted(cm,u-6)/1499),4)])
    for t,u in tail[name].items():
        us=np.array([project([x,y,lp["floatHeight"]],cam(mt(t)))[0] for x,y in dense]); cm=np.maximum.accumulate(us)
        o["tail"].append([t,round(float(np.searchsorted(cm,u+4)/1499),4)])
    out[name]=o; print(name,o)
json.dump(out,open("draw-timing.json","w"),indent=1)
