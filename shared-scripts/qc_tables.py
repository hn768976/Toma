#!/usr/bin/env python3
"""Markdown tables for QC-report.md from deliverables/qc/*.json and determinism/results.jsonl.

usage: qc_tables.py <qc dir>
"""
import json, os, sys

qc = sys.argv[1]
VIDEOS = ["01-V1-reeded-glow", "02-V2-reeded-glow", "03-V1-glass-orb", "04-V2-glass-orb"]
data = {v: json.load(open(os.path.join(qc, v[:2] + ".json"))) for v in VIDEOS}
det = {}
for line in open(os.path.join(qc, "determinism", "results.jsonl")):
    d = json.loads(line)
    det[d["id"]] = d
pf = lambda ok: "PASS" if ok else "FAIL"

print("### Step 8 checks\n")
print("| Check | " + " | ".join(f"`{v}`" for v in VIDEOS) + " |")
print("|---|" + "---|" * len(VIDEOS))


def row(name, fn):
    print(f"| {name} | " + " | ".join(fn(v, data[v]) for v in VIDEOS) + " |")


row("Specs (h264, 1920×1080, yuv420p, 30 fps, no audio)", lambda v, d: f"{pf(d['specs_ok'])}: {d['probe']['codec']} {d['probe']['width']}×{d['probe']['height']} {d['probe']['pix_fmt']} {d['probe']['fps']:.0f} fps, {d['probe']['audio_streams']} audio")
row("Frames / duration (300 / 10.000 s ± 1 frame)", lambda v, d: f"{pf(d['probe']['frames'] == 300 and abs(d['probe']['duration'] - 10) <= 1 / 30)}: {d['probe']['frames']} / {d['probe']['duration']:.3f} s")
row("Full decode, no errors", lambda v, d: f"{pf(d['decode_ok'])}")
row("Black frames (mean luma < 2)", lambda v, d: f"{pf(not d['black_frames'])}: {len(d['black_frames'])} (mean luma {d['mean_luma_range'][0]:.1f}–{d['mean_luma_range'][1]:.1f})")
row("Frozen frames (step < 0.001)", lambda v, d: f"{pf(not d['frozen_frames'])}: {len(d['frozen_frames'])} (median step {d['step_median']:.2f})")
row("Flicker frames", lambda v, d: f"{pf(not d['flicker_frames'])}: {len(d['flicker_frames'])}")
row("Loop seam (last→first vs normal step)", lambda v, d: f"{pf(d['loop_ok'])}: {d['loop_seam']:.2f} vs median {d['step_median']:.2f}, max {d['step_max']:.2f}")


def dt(v, d):
    r = det.get(v[3:5] + "-" + v[6:])
    if not r:
        return "n/a"
    return f"{pf(r['deterministic'])}: frame {r['frame']}, cold ×2 = in-sequence (SHA-256 {r['cold_a'][:10]}…)"


def lp(v, d):
    r = det.get(v[3:5] + "-" + v[6:])
    return f"{pf(r['loop_exact'])}: frame 300 ≡ frame 0" if r else "n/a"


row("Determinism (cold start = full render, byte for byte)", dt)
row("Loop exact (frame 300 = frame 0)", lp)
row("Look over time (5 frames): frames passing all measures", lambda v, d: " ".join(f"f{k}:{'✓' if x['pass'] else '✗'}" for k, x in d["look"].items()))
row("Mean abs diff vs reference (0–255), 5 frames", lambda v, d: " / ".join(f"{x['mae']:.1f}" for x in d["look"].values()))
row("Banding: longest flat run p99 (px, 1080p row)", lambda v, d: f"{d['banding_flat_runs_p99']:.0f}")
row("V2 distinct from V1 (mean abs diff; × frame step)", lambda v, d: (f"{pf(d['v1_v2_step_ratio'] > 3)}: {d['v1_v2_mean_abs_diff']['mean']:.1f} ({d['v1_v2_step_ratio']:.1f}×)" if "v1_v2_mean_abs_diff" in d else "—"))

print("\n### Look over time (failing measures per frame)\n")
print("| Video | " + " | ".join(f"f{k}" for k in data[VIDEOS[0]]["look"]) + " |")
print("|---|" + "---|" * 5)
for v in VIDEOS:
    cells = []
    for k, x in data[v]["look"].items():
        f = [r for r in x["rows"] if r["result"] == "FAIL"]
        cells.append(", ".join(f"{r['measure']} {r['diff']}" for r in f) or "all pass")
    print(f"| `{v}` | " + " | ".join(cells) + " |")

fmt = lambda x: "-" if x is None else (f"{x:.3f}" if isinstance(x, float) else str(x))
for proj, (v1, v2) in {"reeded-glow": VIDEOS[:2], "glass-orb": VIDEOS[2:]}.items():
    print(f"\n### Look table, `{proj}`, frame 150 of the finals (reference → ours, difference)\n")
    print(f"| measure | reference | `{v1}` | `{v2}` |")
    print("|---|---|---|---|")
    r1 = data[v1]["look"]["150"]["rows"]; r2 = data[v2]["look"]["150"]["rows"]
    for a, b in zip(r1, r2):
        mark = lambda r: {"pass": "✓", "FAIL": "✗"}.get(r["result"], r["result"])
        print(f"| {a['measure']} | {fmt(a['reference'])} | {fmt(a['ours'])} ({a['diff'] or '-'}) {mark(a)} | {fmt(b['ours'])} ({b['diff'] or '-'}) {mark(b)} |")
