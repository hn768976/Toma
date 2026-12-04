#!/usr/bin/env python3
"""qc-tables.py - prints the markdown tables for QC-report.md from qc/*.json"""
import json, os, glob

Q = "/home/user/Toma/qc"
VIDEOS = [("01-V1-hud-tunnel", "V1-hud-tunnel"), ("02-V2-hud-tunnel", "V2-hud-tunnel"),
          ("03-V1-ticker-table", "V1-ticker-table"), ("04-V2-ticker-table", "V2-ticker-table")]


def load(p):
    return json.load(open(p)) if os.path.exists(p) else None


def fmt(v, hue=False):
    return f"{v:+.1f}°" if hue else f"{v:+.1f}%"


print("### Look table: look-dev moments (3 stills vs. reference)\n")
for proj, f in (("hud-tunnel", "lookA-final.json"), ("ticker-table", "lookB-final.json")):
    print(f"Raw table: `qc/{f.replace('.json', '.txt')}`\n")

print("### Look table: final videos (mean of 5 frames at 0 / 2.5 / 5 / 7.5 / 9.9 s)\n")
qcs = {v: load(f"{Q}/videos/{v}-qc.json") for v, _ in VIDEOS}
keys = None
for v, d in qcs.items():
    if d: keys = list(d["look"]["summary"].keys()) if keys is None or len(d["look"]["summary"]) > len(keys) else keys
if keys:
    print("| measure | " + " | ".join(f"ref {v[:2]} | {v}" for v, _ in VIDEOS) + " |")
    print("|---|" + "---|---|" * len(VIDEOS))
    for k in keys:
        row = [k]
        for v, _ in VIDEOS:
            d = qcs[v]
            s = d["look"]["summary"].get(k) if d else None
            if s is None:
                row += ["-", "skipped"]
            else:
                hue = k.startswith("hue")
                row += [f"{s['ref']:.4g}", f"{s['ours']:.4g} ({fmt(s['diff'], hue)}){'' if s['ok'] else ' **off**'}"]
        print("| " + " | ".join(row) + " |")
    print()
    print("In range (±10 %, hue ±10°): " + ", ".join(f"{v}: {qcs[v]['look']['in_range']}/{qcs[v]['look']['measured']}" for v, _ in VIDEOS if qcs[v]))
    print()

print("### Step 8 checks\n")
print("| check | " + " | ".join(v for v, _ in VIDEOS) + " |")
print("|---|" + "---|" * len(VIDEOS))
def cell(fn):
    out = []
    for v, comp in VIDEOS:
        d = qcs[v]; proj = comp.split("-", 1)[1]; var = comp.split("-")[0]
        ld = load(f"{Q}/loopdet-{var}-{proj}.json")
        try:
            out.append(fn(d, ld))
        except Exception as e:  # noqa
            out.append("n/a")
    return out
rows = [
    ("resolution", lambda d, l: f"{d['specs']['width']}x{d['specs']['height']}"),
    ("fps", lambda d, l: f"{d['specs']['fps']:.3f}"),
    ("codec / pixel format", lambda d, l: f"{d['specs']['codec']} / {d['specs']['pix_fmt']}"),
    ("frame count", lambda d, l: str(d['specs']['frames'])),
    ("duration (ref)", lambda d, l: f"{d['specs']['frame_duration']:.4f} s ({d['specs']['ref_duration']:.4f} s)"),
    ("duration within 1 frame", lambda d, l: f"{'PASS' if d['specs']['within_one_frame'] else 'FAIL'} ({d['specs']['duration_diff_s']*1000:+.1f} ms)"),
    ("full decode", lambda d, l: "PASS (no errors)" if d['decode']['ok'] else "FAIL: " + d['decode']['errors'][:80]),
    ("black / blank frames", lambda d, l: "PASS (none)" if not d['scan']['black_frames'] else f"FAIL {d['scan']['black_frames'][:5]}"),
    ("frozen runs", lambda d, l: "PASS (none)" if not d['scan']['frozen_runs_start'] else f"FAIL {d['scan']['frozen_runs_start'][:5]}"),
    ("flicker (brightness jumps)", lambda d, l: ("PASS" if not d['scan']['flicker_frames'] else "FAIL") + f" (max jump {d['scan']['max_brightness_jump']:.2f}/255)"),
    ("mean frame-to-frame change", lambda d, l: f"{d['scan']['frame_diff_mean']:.2f}/255 (min {d['scan']['frame_diff_min']:.2f})"),
    ("loop: frame after last == frame 0", lambda d, l: ("n/a (reference does not loop; see analysis)" if not l.get('loops', True) else "PASS (identical)" if l['loop_identical'] else f"FAIL (max diff {l['loop_max_abs_diff']})")),
    ("determinism: cold == warm (middle frame)", lambda d, l: ("PASS (identical)" if l['det_identical'] else f"FAIL (max diff {l['det_max_abs_diff']})") + f"; vs MP4 {l['cold_vs_mp4_psnr_db']} dB"),
    ("look over time in range", lambda d, l: f"{d['look']['in_range']}/{d['look']['measured']}"),
    ("stability p50 / grain (std over 1 s)", lambda d, l: f"{d['look']['stability']['p50']['std']:.4f} / {d['look']['stability']['grain']['std']:.3f}"),
]
for name, fn in rows:
    print(f"| {name} | " + " | ".join(cell(fn)) + " |")
print()
