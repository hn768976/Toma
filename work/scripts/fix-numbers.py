#!/usr/bin/env python3
"""fix-numbers.py ref.mp4 video.mp4 t1,t2,t3 -> JSON of p1/p50/p99/pct_above_90/cell_hue at 3 moments + diffs"""
import sys, json, importlib.util, os
here=os.path.dirname(os.path.abspath(__file__))
spec=importlib.util.spec_from_file_location("ml",os.path.join(here,"measure-look.py")); ml=importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ref,vid,ts=sys.argv[1],sys.argv[2],[float(x) for x in sys.argv[3].split(",")]
K=['lum_p1','lum_p50','lum_p99','pct_above_90','cell_hue']
out=[]
for t in ts:
    a=ml.measure(ml.frame_from_video(ref,t)); b=ml.measure(ml.frame_from_video(vid,t))
    row={'t':t}
    for k in K:
        d=(b[k]-a[k]) if k=='cell_hue' else (b[k]-a[k])/a[k]*100
        row[k]={'ref':a[k],'ours':b[k],'diff':d}
    out.append(row)
print(json.dumps(out))
