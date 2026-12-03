#!/usr/bin/env python3
"""Build a markdown look table: reference vs one or more videos (5 matching frames each).

look-table.py REF.json label1=video1.json [label2=video2.json ...] [--ignore k1,k2]

Each JSON is the output of `measure-look.py --video X --times ... --json out.json`.
For every measure it prints the mean over the 5 frames, the mean difference in percent (hue: degrees),
and how many of the 5 frames are inside the step-4A tolerance (±10 %, hue ±10°).
"""
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util

spec = importlib.util.spec_from_file_location("ml", os.path.join(os.path.dirname(os.path.abspath(__file__)), "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

args = [a for a in sys.argv[1:] if not a.startswith("--")]
ignore = set()
if "--ignore" in sys.argv:
    ignore = set(sys.argv[sys.argv.index("--ignore") + 1].split(","))
    args = [a for a in args if a != sys.argv[sys.argv.index("--ignore") + 1]]
ref = json.load(open(args[0]))
vids = [(a.split("=")[0], json.load(open(a.split("=")[1]))) for a in args[1:]]

def fmt(v):
    if isinstance(v, float) and math.isnan(v):
        return "–"
    return f"{v:.3g}" if abs(v) < 100 else f"{v:.0f}"

hdr = "| measure | reference |" + "".join(f" {l} | diff | in tol |" for l, _ in vids)
print(hdr)
print("|" + "---|" * (2 + 3 * len(vids)))
for k in ml.KEYS:
    rv = [ref[n][k] for n in ref]
    rmean = float("nan") if all(math.isnan(x) for x in rv) else sum(x for x in rv if not math.isnan(x)) / max(1, sum(1 for x in rv if not math.isnan(x)))
    row = f"| {k} | {fmt(rmean)} |"
    for l, v in vids:
        names = list(v)
        if k in ignore:
            row += " (skipped: V2 change) | | |"
            continue
        res = [ml.compare(ref[rn], v[names[i]])[ml.KEYS.index(k)] for i, rn in enumerate(ref)]
        vals = [r[2] for r in res]
        vm = float("nan") if all(math.isnan(x) for x in vals) else sum(x for x in vals if not math.isnan(x)) / max(1, sum(1 for x in vals if not math.isnan(x)))
        ds = [r[3] for r in res if not math.isnan(r[3])]
        dm = sum(ds) / len(ds) if ds else float("nan")
        unit = "°" if k in ml.HUE_KEYS else "%"
        okn = sum(1 for r in res if r[4])
        row += f" {fmt(vm)} | {fmt(dm)}{unit if ds else ''} | {okn}/5 |"
    print(row)
