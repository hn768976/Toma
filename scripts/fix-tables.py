#!/usr/bin/env python3
"""Before/after look table for the fix report, from deliverables/qc/fix/{before,final}-<video>.json."""
import json, sys, os
D = sys.argv[1] if len(sys.argv) > 1 else "deliverables/qc/fix"
TOL = {"p1": 10, "p50": 10, "p99": 10, "pct_above_90": 30}
def cell(a, b, k):
    if a == 0:
        ok = b < 0.005
        return f"{b:.4g} ({'≈0 ✓' if ok else '✗'})"
    rel = (b - a) / a * 100
    return f"{b:.4g} ({rel:+.0f}%){' ✓' if abs(rel) <= TOL[k] else ' ✗'}"
for v in ["01-V1-server-rack", "03-V1-cpu-circuit"]:
    before = json.load(open(os.path.join(D, f"before-{v}.json")))
    final = json.load(open(os.path.join(D, f"final-{v}.json")))
    print(f"\n**{v}** (targets: p1/p50/p99 within ±10 %, % above 90 within ±30 % of the reference)\n")
    print("| Moment | Measure | Reference | Before | After |")
    print("|---|---|---|---|---|")
    for rb, rf in zip(before, final):
        for k in ["p1", "p50", "p99", "pct_above_90"]:
            a = rb["ref"][k]
            print(f"| {rb['moment']} ({rb['t']} s) | {k} | {a:.4g} | {cell(a, rb['ours'][k], k)} | {cell(a, rf['ours'][k], k)} |")
