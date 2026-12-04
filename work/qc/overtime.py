import json, sys
keys=["lum_p50","lum_p95","pct_below_5","mean_saturation","hue_shadows","hue_midtones","hue_highlights","laplacian_var","vignette_ratio","grain_std"]
d=json.load(open(sys.argv[1]))
ts=sorted({k.split("@")[1] for k in d}, key=float)
print("| measure | " + " | ".join(f"{float(t):g} s" for t in ts) + " |")
print("|---|" + "---|"*len(ts))
for k in keys:
    row=[]
    for t in ts:
        r,c=d["ref@"+t][k],d["cand@"+t][k]
        if r is None or c is None: row.append("n/a")
        elif k.startswith("hue"): row.append(f"{(c-r+180)%360-180:+.0f}°")
        elif abs(r)<1e-6: row.append(f"{r:g}→{c:g}")
        else: row.append(f"{(c-r)/r*100:+.0f}%")
    print(f"| {k} | "+" | ".join(row)+" |")
