#!/usr/bin/env python3
"""look-table.py --width W --ref REF.mp4 --times t1 t2 .. --mine img1 img2 .. [--md out.md] [--skip key,key]
Runs measure-look on reference frames and on the matching frames of this build and prints a
markdown table: ref | mine | diff (% or degrees) | within ±10% (hue ±10°)."""
import argparse, importlib.util, os, sys, json
spec = importlib.util.spec_from_file_location("ml", os.path.join(os.path.dirname(os.path.abspath(__file__)), "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)
ap = argparse.ArgumentParser()
ap.add_argument("--width", type=int, required=True)
ap.add_argument("--ref", required=True)
ap.add_argument("--times", nargs="+", required=True)
ap.add_argument("--mine", nargs="+", required=True)
ap.add_argument("--md")
ap.add_argument("--json")
ap.add_argument("--skip", default="")
ap.add_argument("--title", default="")
a = ap.parse_args()
skip = set(filter(None, a.skip.split(",")))
SKIP_ALWAYS = {"glow_center", "mean_rgb_hex"}
rows = []
fails = 0; total = 0
allres = []
for t, m in zip(a.times, a.mine):
    r = ml.measure(ml.load(f"{a.ref}@{t}", a.width))
    y = ml.measure(ml.load(m, a.width))
    allres.append({"t": t, "ref": r, "mine": y})
    rows.append(f"\n**t = {t}s** ({os.path.basename(m)})\n\n| measure | reference | this build | diff | ok |\n|---|---|---|---|---|")
    for k in r:
        if k in SKIP_ALWAYS:
            rows.append(f"| {k} | {r[k]} | {y[k]} | | |"); continue
        rv, yv = r[k], y[k]
        if rv is None or yv is None:
            rows.append(f"| {k} | {rv} | {yv} | n/a | |"); continue
        if k.startswith("hue"):
            d = (yv - rv + 180) % 360 - 180; ok = abs(d) <= 10; ds = f"{d:+.1f}°"
        else:
            # absolute tolerance floor for values near zero (0.01 on 0..1 scales, 0.5 pp on %)
            floor = 0.5 if k.startswith("pct") else (0.002 if k == "grain" else (0.25 if k == "detail_lapvar" else 0.01))
            d = yv - rv; rel = d / rv * 100 if abs(rv) > 1e-9 else 0
            ok = abs(d) <= max(abs(rv) * 0.10, floor); ds = f"{rel:+.1f}%"
        if k in skip:
            rows.append(f"| {k} | {rv} | {yv} | {ds} | skipped (V2 change) |"); continue
        total += 1; fails += (not ok)
        rows.append(f"| {k} | {rv} | {yv} | {ds} | {'yes' if ok else '**no**'} |")
out = (f"### {a.title}\n" if a.title else "") + "\n".join(rows) + f"\n\nWithin target: {total-fails}/{total}\n"
print(out)
if a.md: open(a.md, "w").write(out)
if a.json: json.dump(allres, open(a.json, "w"), indent=1)
