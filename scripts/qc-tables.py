#!/usr/bin/env python3
"""qc-tables.py <qc-dir> : prints the markdown look table and check table for QC-report.md
from the <name>-verify.json files written by verify.py (and determinism.json / zip-test.json if present)."""
import json
import os
import sys

qc = sys.argv[1]
names = ["01-V1-aurora-streaks", "02-V2-aurora-streaks", "03-V1-voronoi-glow", "04-V2-voronoi-glow"]
V = {n: json.load(open(os.path.join(qc, f"{n}-verify.json"))) for n in names if os.path.exists(os.path.join(qc, f"{n}-verify.json"))}


def fmt(v):
    if isinstance(v, float):
        return f"{v:.3g}" if abs(v) < 10 else f"{v:.1f}"
    return str(v)


for proj, (v1, v2) in {"aurora-streaks": names[:2], "voronoi-glow": names[2:]}.items():
    if v1 not in V:
        continue
    print(f"\n#### {proj}: mean of 5 moments (frames 0, 38, 76, 113, 150)\n")
    print(f"| Measure | Reference | {v1[:5]} V1 | ok | {v2[:5]} V2 | ok |")
    print("|---|---|---|---|---|---|")
    m1 = V[v1]["look_mean"]
    m2 = V.get(v2, {}).get("look_mean", {})
    for k in m1:
        r = m1[k]
        b = m2.get(k)
        ok2 = ("✅" if b["ok"] else "❌") if b else "—"
        if b and k not in V[v2]["look_mean"]:
            ok2 = "—"
        print(f"| `{k}` | {fmt(r['ref'])} | {fmt(r['video'])} | {'✅' if r['ok'] else '❌'} | {fmt(b['video']) if b else '—'} | {ok2} |")
    print(f"\nV1: {V[v1]['look_mean_passed']} within tolerance. V2: {V.get(v2, {}).get('look_mean_passed', '—')} (measures its change affects are skipped; listed with — or included as information).")

print("\n#### Technical checks\n")
print("| Check | " + " | ".join(n[:2] for n in names) + " |")
print("|---|" + "---|" * len(names))


def row(label, fn):
    cells = []
    for n in names:
        try:
            cells.append(fn(V[n]))
        except Exception:
            cells.append("—")
    print(f"| {label} | " + " | ".join(cells) + " |")


P = lambda b: "✅ pass" if b else "❌ fail"
row("Specs (1920×1080, h264, yuv420p, 30/1, 152 fr, no audio)", lambda v: f"{P(v['specs_pass'])} {v['specs']['width']}×{v['specs']['height']} {v['specs']['codec']} {v['specs']['pix_fmt']} {v['specs']['r_frame_rate']} {v['specs']['nb_frames']} fr, {v['specs']['audio_streams']} audio")
row("Duration vs reference (≤ 1 frame)", lambda v: f"{P(v['duration_pass'])} {v['duration']['video_s']} s vs {v['duration']['reference_s']} s (Δ {v['duration']['diff_s']} s)")
row("Full decode, no errors", lambda v: P(v["decode_pass"]))
row("Black frames (mean < 5)", lambda v: f"{P(v['scan']['black_frames'] == 0)} {v['scan']['black_frames']} (min mean {v['scan']['min_mean_luma']})")
row("Frozen frames (diff < 0.02)", lambda v: f"{P(v['scan']['frozen_frames(diff<0.02)'] == 0)} {v['scan']['frozen_frames(diff<0.02)']}")
row("Flicker (max mean-luma jump < 4)", lambda v: f"{P(v['scan']['max_abs_mean_luma_jump'] < 4)} {v['scan']['max_abs_mean_luma_jump']} (ref {v['scan']['reference_max_mean_luma_jump_60fps(excluding end card)']})")
row("Frame-to-frame diff median / max", lambda v: f"{v['scan']['median_frame_diff']} / {v['scan']['max_frame_diff']}")
row("Look over time (mean of 5 frames)", lambda v: v["look_mean_passed"])
row("Banding crop: distinct levels / empty gaps", lambda v: f"{v['banding']['distinct_levels']} / {v['banding']['empty_level_gaps']}")
