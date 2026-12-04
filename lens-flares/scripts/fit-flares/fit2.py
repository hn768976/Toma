import sys, json, numpy as np
from scipy.optimize import least_squares
sys.path.insert(0, '/tmp/claude-0/s/269853602267/scratchpad/fit')
from flaremodel import NAMES, BROAD, STREAK, render
D='/tmp/claude-0/s/269853602267/scratchpad/'
B = np.load(D+'B.npy')
fi = int(sys.argv[1]); kind = sys.argv[2]; feats = sys.argv[3] if len(sys.argv)>3 else ''
img = B[fi].astype(float)/255
img = img.reshape(168,2,298,2,3).mean((1,3)); H,W=168,298
yy,xx = np.mgrid[0:H,0:W]; u=(xx+0.5-W/2)/H; v=(yy+0.5-H/2)/H
mask = np.ones((H,W),bool); mask[92:124, 64:235] = False
diag = kind=='diag'
A0 = 0.68 if diag else 0.0; B0 = -0.68 if diag else np.pi/2
def band(ang, w=0.035):
    return np.abs(-u*np.sin(ang)+v*np.cos(ang)) < w
streakband = band(A0) | band(B0) | (np.abs(v)<0.06 if 'bars' in feats else False)
r = np.hypot(u,v)
mid = img[(r>0.2)&(r<0.3)&mask&~streakband].mean(0); dom = mid/max(mid.max(),1e-3)
edge = img[mask&(np.abs(u)>0.8)].mean(0)
init = dict(w_r=mid[0],w_g=mid[1],w_b=mid[2],w_cx=0,w_cy=0,w_sx=0.9,w_sy=0.6,w_p=1.5,
  g_r=dom[0]*.5,g_g=dom[1]*.5,g_b=dom[2]*.5,g_s=0.1,g_asp=1.4,g_p=1.2,
  c_a=3,c_r=1,c_g=1,c_b=1,c_s=0.06,c_asp=1.5,c_p=2,
  d_r=0,d_g=0,d_b=0,d_sx=0.85,d_sy=0.55,d_edge=0.05,
  f_r=edge[0]*.3,f_g=edge[1]*.3,f_b=edge[2]*.3,
  s_r=dom[0],s_g=dom[1],s_b=dom[2],
  a_a=0.2,a_ang=A0,a_w=0.006,a_len=1.0,a_hw=0.02,a_ha=0.3,a_tap=0,a_tapl=0.1,
  b_a=0.2,b_ang=B0,b_w=0.006,b_len=1.0,b_hw=0.02,b_ha=0.3,
  r_a=0,r_dy=0.01,r_len=0.1,r_w=0.004)
lo = dict(w_r=0,w_g=0,w_b=0,w_cx=-0.5,w_cy=-0.4,w_sx=0.1,w_sy=0.1,w_p=0.4,
  g_r=0,g_g=0,g_b=0,g_s=0.01,g_asp=0.4,g_p=0.4, c_a=0,c_r=0.2,c_g=0.2,c_b=0.2,c_s=0.005,c_asp=0.4,c_p=1,
  d_r=0,d_g=0,d_b=0,d_sx=0.3,d_sy=0.2,d_edge=0.005, f_r=0,f_g=0,f_b=0,
  s_r=0,s_g=0,s_b=0, a_a=0,a_ang=A0-0.25,a_w=0.0015,a_len=0.05,a_hw=0.002,a_ha=0,a_tap=0,a_tapl=0.01,
  b_a=0,b_ang=B0-0.25,b_w=0.0015,b_len=0.05,b_hw=0.002,b_ha=0, r_a=0,r_dy=0.003,r_len=0.02,r_w=0.0015)
hi = dict(w_r=3,w_g=3,w_b=3,w_cx=0.5,w_cy=0.4,w_sx=5,w_sy=5,w_p=10,
  g_r=6,g_g=6,g_b=6,g_s=0.6,g_asp=3,g_p=4, c_a=60,c_r=1,c_g=1,c_b=1,c_s=0.4,c_asp=3,c_p=6,
  d_r=1,d_g=1,d_b=1,d_sx=1.5,d_sy=1.2,d_edge=0.3, f_r=0.6,f_g=0.6,f_b=0.6,
  s_r=1.5,s_g=1.5,s_b=1.5, a_a=4,a_ang=A0+0.25,a_w=0.03,a_len=20,a_hw=0.15,a_ha=4,a_tap=20,a_tapl=1.0,
  b_a=4,b_ang=B0+0.25,b_w=0.03,b_len=20,b_hw=0.15,b_ha=4, r_a=4,r_dy=0.04,r_len=0.3,r_w=0.01)
use_disc = 'disc' in feats; use_bars='bars' in feats; use_tap='taper' in feats; no_b='nob' in feats
fixed = set()
if not use_disc: fixed |= {'d_r','d_g','d_b','d_sx','d_sy','d_edge'}
if not use_bars: fixed |= {'r_a','r_dy','r_len','r_w'}
if not use_tap: fixed |= {'a_tap','a_tapl'}
if no_b: fixed |= {'b_a','b_ang','b_w','b_len','b_hw','b_ha'}; init['b_a']=0
if use_disc: init.update(d_r=mid[0]*.3,d_g=mid[1]*.3,d_b=mid[2]*.3)
cur = dict(init)
def fit(free, sel, weight=None, nfev=1500):
    free=[n for n in free if n not in fixed]
    x0=np.array([cur[n] for n in free]); lb=np.array([lo[n] for n in free]); ub=np.array([hi[n] for n in free])
    x0=np.clip(x0,lb+1e-7,ub-1e-7)
    uu,vv,tg=u[sel],v[sel],img[sel]
    wt = None if weight is None else np.repeat(weight[sel][:,None],3,1).ravel()
    def res(x):
        d=dict(cur); d.update(zip(free,x))
        r=(render([d[n] for n in NAMES],uu,vv)-tg).ravel()
        return r if wt is None else r*wt
    rr=least_squares(res,x0,bounds=(lb,ub),x_scale='jac',max_nfev=nfev,loss='soft_l1',f_scale=0.05)
    cur.update(zip(free,rr.x))
# stage 1: broad, streaks off-band
saved = (cur['a_a'],cur['b_a'],cur['r_a']); cur['a_a']=cur['b_a']=cur['r_a']=0
fit(BROAD, mask&~streakband)
cur['a_a'],cur['b_a'],cur['r_a']=saved
# stage 2: streaks
fit(STREAK, mask)
# stage 3: joint with band weight
w = np.where(streakband, 2.0, 1.0)
fit(NAMES, mask, w, 2500)
full = render([cur[n] for n in NAMES], u, v)
rmse = float(np.sqrt(((full-img)[mask]**2).mean()))
out = {n: float(cur[n]) for n in NAMES}; out.update(rmse=rmse, frame=fi, kind=kind, feats=feats)
json.dump(out, open(D+f'fit/q{fi:03d}.json','w'), indent=1)
from PIL import Image
Image.fromarray((np.concatenate([img, full], 1)*255).astype(np.uint8)).save(D+f'fit/d{fi:03d}.png')
print(fi, 'rmse', round(rmse,4))
