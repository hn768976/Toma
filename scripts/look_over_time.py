#!/usr/bin/env python3
"""Step 8A.7: measure-look on 5 frames of a final video and the same moments of its reference.
Prints a markdown table (one row per measure, ref/mine/diff per time) and writes JSON.

    python3 scripts/look_over_time.py --ref refs/x.mp4 --video out.mp4 --times 0.5,2,4,7,9.9 --json out.json [--skip-hue]
"""
import argparse
import importlib.util
import json
import os
import subprocess
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("cmp", os.path.join(HERE, "compare.py"))
cmp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cmp)
ml = cmp.ml

MAIN = ["lum_p5", "lum_p50", "lum_p95", "pct_above_90", "mean_sat", "hue_shadows", "hue_mids", "hue_highs",
        "haze_contrast_near", "haze_contrast_far", "grain_std", "vignette_corner_centre", "glow_r50_pct_w", "glow_r10_pct_w"]


def grab(path, t, tmp, tag):
    f = os.path.join(tmp, f"{tag}-{t}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", path, "-frames:v", "1", f], check=True)
    return cmp.flat(ml.measure(ml.load(f, (ml.WORK_W, ml.WORK_H))))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True)
    ap.add_argument("--video", required=True)
    ap.add_argument("--times", required=True)
    ap.add_argument("--json")
    ap.add_argument("--skip-hue", action="store_true", help="Version 2 palette change: hue/sat not compared")
    a = ap.parse_args()
    times = [float(t) for t in a.times.split(",")]
    rows = {}
    with tempfile.TemporaryDirectory() as tmp:
        for t in times:
            r = grab(a.ref, t, tmp, "ref")
            m = grab(a.video, t, tmp, "mine")
            for k in MAIN:
                rows.setdefault(k, []).append((r[k], m[k], cmp.diff(r[k], m[k], k)))
    if a.json:
        json.dump({"times": times, "rows": rows}, open(a.json, "w"), indent=1)
    head = "| measure | " + " | ".join(f"{t}s ref / mine / diff" for t in times) + " |"
    print(head)
    print("|" + "---|" * (len(times) + 1))
    for k in MAIN:
        skip = a.skip_hue and (k.startswith("hue") or k == "mean_sat")
        cells = []
        for r, m, d in rows[k]:
            fmt = lambda v: "-" if v is None else f"{v:.3g}"
            unit = "°" if k.startswith("hue") else "%"
            ds = "n/a" if skip else ("-" if d is None else f"{d:+.0f}{unit}")
            cells.append(f"{fmt(r)} / {fmt(m)} / {ds}")
        print(f"| {k} | " + " | ".join(cells) + " |")


if __name__ == "__main__":
    main()
