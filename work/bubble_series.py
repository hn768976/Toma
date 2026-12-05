#!/usr/bin/env python3
"""bubble_series.py VIDEO FPS — per-frame interior (r<0.75R) and rim (0.88..1.0R) mean RGB of the bubble,
averaged in 1 s bins. The bubble is located per frame from the lit mask."""
import sys, subprocess, numpy as np
v, fps = sys.argv[1], float(sys.argv[2]); W, H = 384, 216
raw = subprocess.run(["ffmpeg","-v","error","-i",v,"-vf",f"scale={W}:{H}:flags=area","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True,check=True).stdout
F = np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(float)
yy, xx = np.mgrid[0:H,0:W]
out = []
for f in F:
    L = f @ [.2126,.7152,.0722]; m = L > 12
    if m.sum() < 50: out.append((np.zeros(3), np.zeros(3))); continue
    ys, xs = np.nonzero(m); cx, cy = xs.mean(), ys.mean(); R = (np.percentile(xs,99.5)-np.percentile(xs,0.5))/2
    r = np.hypot(xx-cx, yy-cy)/R
    out.append((f[r<0.75].mean(0), f[(r>0.88)&(r<1.0)].mean(0)))
n = len(out); per = int(round(fps))
for s in range(0, n, per):
    seg = out[s:s+per]
    print("%5.1fs inner %s rim %s" % (s/fps, np.mean([a for a,b in seg],0).round(0), np.mean([b for a,b in seg],0).round(0)))
print("ALL  inner", np.mean([a for a,b in out],0).round(1), "rim", np.mean([b for a,b in out],0).round(1))
