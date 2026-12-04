#!/usr/bin/env python3
"""Markdown look table: reference vs a rendered video at the same 5 moments.
  python3 qc/look_table.py REF_LOOK.json CHECKS.json [--skip k1,k2,...]
Uses the same tolerance rule as scripts/compare.py (+-10 %, hue +-10 deg, absolute floors)."""
import argparse, importlib.util, json, os
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cmp", os.path.join(here, "../neon-coming-soon/scripts/compare.py"))
cmp = importlib.util.module_from_spec(spec); spec.loader.exec_module(cmp)
KEYS = ["p5", "p50", "p95", "mean", "pct_above_90", "pct_below_5", "mean_sat", "hue_shadows", "hue_mids", "hue_highs",
        "glow_r25", "glow_r10", "contrast_top", "contrast_mid", "contrast_bot", "grain", "detail_lapvar_e3", "vignette_corner_over_center"]
ap = argparse.ArgumentParser(); ap.add_argument("ref"); ap.add_argument("checks"); ap.add_argument("--skip", default=""); ap.add_argument("--times", default="")
a = ap.parse_args()
ref = json.load(open(a.ref)); ours = json.load(open(a.checks))["look"]
times = a.times.split(",") if a.times else [str(i) for i in range(len(ref))]
skip = set(filter(None, a.skip.split(",")))
print("| measure | " + " | ".join(f"{t} s ref / ours" for t in times) + " | in target |")
print("|---|" + "---|" * (len(times) + 1))
tot = ok_tot = 0
for k in KEYS:
    if k in skip:
        print(f"| {k} | " + " | ".join("—" for _ in times) + " | skipped (V2 change) |"); continue
    cells, n = [], 0
    for r, o in zip(ref, ours):
        v, d = cmp.verdict(k, r[k], o[k])
        n += v == "ok"
        f = (lambda x: f"{x:.0f}") if k.startswith("hue") or k.startswith("pct") else (lambda x: f"{x:.3f}" if abs(x) >= 0.01 else f"{x:.4f}")
        cells.append(f"{f(r[k])} / {f(o[k])} {'✓' if v == 'ok' else '✗'}")
    tot += len(ref); ok_tot += n
    print(f"| {k} | " + " | ".join(cells) + f" | {n}/{len(ref)} |")
print(f"\n**Within target: {ok_tot}/{tot} ({100*ok_tot/max(1,tot):.0f} %)**")
