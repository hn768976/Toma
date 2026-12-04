#!/usr/bin/env python3
"""Markdown look-over-time table from qc_video.py's <name>-look-over-time.json files.

usage: look_table.py REF_LABEL file1.json [file2.json ...]
Prints, per measure, the reference value averaged over the five sample times and
each video's average with its difference (% for levels, degrees for hues), plus
the worst per-time difference.
"""
import json, os, sys

HUES = {"hue_shadow", "hue_mid", "hue_highlight"}
MEASURES = ["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "mean_saturation", "hue_shadow", "hue_mid",
            "hue_highlight", "glow_peak", "glow_r25", "contrast_mid", "contrast_edges", "grain", "detail_lapvar",
            "vignette_ratio"]


def d(ref, mine, k):
    if k in HUES:
        return ((mine - ref + 180) % 360) - 180
    return (mine - ref) / ref * 100 if ref else 0.0


files = sys.argv[1:]
data = [json.load(open(f)) for f in files]
names = [os.path.basename(f).replace("-look-over-time.json", "") for f in files]
ref = list(data[0]["ref"].values())
hdr = "| Measure | Reference (avg of 5) | " + " | ".join(f"{n} avg (Δ avg / worst Δ)" for n in names) + " |"
print(hdr)
print("|" + "---|" * (2 + len(names)))
for k in MEASURES:
    rv = sum(r[k] for r in ref) / len(ref)
    cells = []
    for dd in data:
        mine = list(dd["mine"].values())
        refs = list(dd["ref"].values())
        mv = sum(m[k] for m in mine) / len(mine)
        per = [d(r[k], m[k], k) for r, m in zip(refs, mine)]
        worst = max(per, key=abs)
        unit = "°" if k in HUES else "%"
        cells.append(f"{mv:.4g} ({d(rv, mv, k):+.1f}{unit} / {worst:+.1f}{unit})")
    print(f"| {k} | {rv:.4g} | " + " | ".join(cells) + " |")
