#!/usr/bin/env python3
"""Compile QC markdown tables from deliverables/qc/*-verify.json (written by verify-video.py)."""
import json, glob, os, sys

qc = sys.argv[1] if len(sys.argv) > 1 else "deliverables/qc"
files = sorted(glob.glob(os.path.join(qc, "0*-verify.json")))
out = []
out.append("| Check | " + " | ".join(os.path.basename(f).replace("-verify.json", "") for f in files) + " |")
out.append("|---|" + "---|" * len(files))
D = [json.load(open(f)) for f in files]
exp_frames = {"server-rack": 301, "cpu-circuit": 600}
def row(name, fn):
    out.append(f"| {name} | " + " | ".join(fn(d) for d in D) + " |")
def ok(b):
    return "PASS" if b else "**FAIL**"
row("Resolution", lambda d: f"{d['width']}×{d['height']} {ok(d['width']==1920 and d['height']==1080)}")
row("Codec / pixel format", lambda d: f"{d['codec']} / {d['pix_fmt']} {ok(d['codec']=='h264' and d['pix_fmt']=='yuv420p')}")
row("Frame rate", lambda d: f"{d['r_frame_rate']} {ok(d['r_frame_rate']=='30/1')}")
row("Frames (expected)", lambda d: f"{d['frames']} ({[v for k,v in exp_frames.items() if k in d['file']][0]}) {ok(d['frames']==[v for k,v in exp_frames.items() if k in d['file']][0])}")
row("Duration vs reference", lambda d: f"{d['duration_s']} s vs {d['ref_duration_s']} s (Δ {d['duration_diff_s']} s) {ok(d['duration_diff_s'] < 1/30)}")
row("Audio streams", lambda d: f"{d['audio_streams']} {ok(d['audio_streams']==0)}")
row("Full decode errors", lambda d: ("none " + ok(True)) if not d['decode_errors'] else "**" + d['decode_errors'][:60] + "**")
row("Black frames (mean < 0.01)", lambda d: f"{d['black_frames']} {ok(d['black_frames']==0)}")
row("Longest frozen run", lambda d: f"{d['longest_frozen_run']} (min frame diff {d['min_frame_diff']}) {ok(d['longest_frozen_run']==0)}")
row("Mean luminance range", lambda d: f"{d['mean_lum_min']}–{d['mean_lum_max']}")
row("Max frame-to-frame brightness jump", lambda d: f"{d['max_brightness_jump']} (p99 {d['brightness_jump_p99']}) {ok(d['max_brightness_jump'] < 0.02)}")
row("Empty 8-bit bins in dark range 3–40 (banding)", lambda d: f"{d['dark_hist_empty_bins_3_40']} {ok(d['dark_hist_empty_bins_3_40'] <= 3)}")
print("\n".join(out))
print()
# look table over time
KEYS = ["p5", "p50", "p95", "p99", "pct_above_90", "pct_below_5", "mean_sat", "hue_shadows", "hue_mids", "hue_highs",
        "glow_r50", "glow_r10", "contrast_top", "contrast_bot", "grain", "detail_lapvar", "vignette"]
for d in D:
    print(f"\n**{d['file']}**: reference → ours at 5 moments (relative difference; hue in degrees)\n")
    ts = [L["t"] for L in d["look"]]
    print("| Measure | " + " | ".join(f"t={t}s" for t in ts) + " |")
    print("|---|" + "---|" * len(ts))
    for k in KEYS:
        cells = []
        for L in d["look"]:
            a, b = L["ref"][k], L["ours"][k]
            if a is None or b is None:
                cells.append("-"); continue
            if k.startswith("hue"):
                dd = ((b - a + 180) % 360) - 180; cells.append(f"{a:.0f}→{b:.0f} ({dd:+.0f}°)")
            else:
                rel = (b - a) / abs(a) * 100 if abs(a) > 1e-9 else 0; cells.append(f"{a:.3g}→{b:.3g} ({rel:+.0f}%)")
        print(f"| {k} | " + " | ".join(cells) + " |")
