# Refine camera so a synthetic grid (lines every 0.5 x / 0.5 world y + frame) best matches the reference frame edges.
import numpy as np, json
from PIL import Image, ImageDraw, ImageFilter
exec(open("fit_move.py").read().split("# patch centres")[0])
A=np.load("/tmp/claude-0/s/371473944383/scratchpad/A.npy").astype(float)
ref=A[2].mean(-1)
def hp(img):
    im=Image.fromarray(np.clip(img,0,255).astype(np.uint8))
    b=np.asarray(im.filter(ImageFilter.GaussianBlur(3)),float)
    return img-b
R=hp(ref)
mask=np.zeros_like(R); mask[0:470,60:880]=1
mask[285:335,230:640]=0  # watermark
R=R*mask; R/=np.sqrt((R**2).sum())
def synth(P):
    im=Image.new("L",(900,506),0); d=ImageDraw.Draw(im)
    for k in range(0,41):
        x=k*0.5; a=project([x,0,0],P); b=project([x,16,0],P); d.line([tuple(a),tuple(b)],fill=255,width=1)
    for k in range(0,33):
        y=k*0.5; a=project([0,y,0],P); b=project([20,y,0],P); d.line([tuple(a),tuple(b)],fill=255,width=1)
    b=0.085
    for poly in ([(-b,-b),(0,-b),(0,16),(-b,16)],[(-b,-b),(20+b,-b),(20+b,0),(-b,0)],[(20,-b),(20+b,-b),(20+b,16),(20,16)]):
        d.polygon([tuple(project([x,y,0],P)) for x,y in poly],fill=255)
    s=np.asarray(im.filter(ImageFilter.GaussianBlur(0.8)),float)
    s=hp(s)*mask; return s/np.sqrt((s**2).sum()+1e-9)
def score(P): return -(synth(P)*R).sum()
# coarse-to-fine coordinate/pattern search
P=P0.copy(); steps=np.array([0.2,0.2,0.2,0.01,0.01,0.005,20.0])
best=score(P); print("start",best)
for rnd in range(6):
    improved=True
    while improved:
        improved=False
        for i in range(7):
            for sgn in (1,-1):
                Q=P.copy(); Q[i]+=sgn*steps[i]; s=score(Q)
                if s<best: best,P,improved=s,Q,True
    steps/=2; print("round",rnd,best)
print("P",P.tolist())
cam=json.load(open("camera-fit.json"))
cam.update({"pos":P[:3].tolist(),"yaw":P[3],"pitch":P[4],"roll":P[5],"f_px_at_900":P[6],"vfov_deg":2*np.degrees(np.arctan(253/P[6]))})
json.dump(cam,open("camera-fit-refined.json","w"),indent=1)
print("vfov",cam["vfov_deg"])
