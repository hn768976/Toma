#!/usr/bin/env python3
"""lookdiff.py REF.json MINE.json [--skip key,key] - table of reference vs ours, % difference and pass/fail (+-10%, hue +-10 deg)."""
import json, sys, math
r = json.load(open(sys.argv[1])); m = json.load(open(sys.argv[2]))
skip = set(sys.argv[sys.argv.index("--skip") + 1].split(",")) if "--skip" in sys.argv else set()
keys = [k for k in r[0] if k != "name"]
def avg(rows, k):
    v = [x[k] for x in rows if not (isinstance(x[k], float) and math.isnan(x[k]))]
    if k.startswith("hue"):
        if not v: return float("nan")
        s = sum(math.sin(math.radians(a)) for a in v); c = sum(math.cos(math.radians(a)) for a in v)
        return (math.degrees(math.atan2(s, c)) + 360) % 360
    return sum(v) / len(v) if v else float("nan")
fails = 0
print(f"{'measure':<11}{'reference':>11}{'ours':>11}{'diff':>10}  result")
for k in keys:
    a, b = avg(r, k), avg(m, k)
    if k.startswith("hue"):
        d = ((b - a + 180) % 360) - 180; ds = f"{d:+.1f}deg"; ok = abs(d) <= 10
    else:
        d = (b - a) / a * 100 if abs(a) > 1e-9 else float("inf"); ds = f"{d:+.1f}%"; ok = abs(d) <= 10
    res = "skip" if k in skip else ("ok" if ok else "OFF")
    if res == "OFF": fails += 1
    print(f"{k:<11}{a:>11.4f}{b:>11.4f}{ds:>10}  {res}")
print("out of range:", fails)
