#!/usr/bin/env python3
"""qc-tables.py QC_DIR -> markdown tables (step-8 checks + look-over-time) on stdout."""
import json, sys, glob, os
d = sys.argv[1]
vids = ["01-V1-led-wave-grid", "02-V2-led-wave-grid", "03-V1-hud-planet", "04-V2-hud-planet"]
Q = {v: json.load(open(f"{d}/{v}-qc.json")) for v in vids if os.path.exists(f"{d}/{v}-qc.json")}
extra = json.load(open(f"{d}/extra.json")) if os.path.exists(f"{d}/extra.json") else {}
def pf(ok): return "PASS" if ok else "FAIL"
print("| Check | " + " | ".join(Q) + " |")
print("|---|" + "---|" * len(Q))
rows = [
    ("Resolution", lambda q: (f"{q['width']}x{q['height']}", q['width'] == 1920 and q['height'] == 1080)),
    ("Codec / pixel format", lambda q: (f"{q['codec']} / {q['pix_fmt']}", q['codec'] == 'h264' and q['pix_fmt'] == 'yuv420p')),
    ("Frame rate", lambda q: (q['r_frame_rate'], q['r_frame_rate'] == '30/1')),
    ("Frame count", lambda q: (str(q['nb_frames']), q['nb_frames'] == round(q['ref_duration'] * 30))),
    ("Duration vs reference", lambda q: (f"{q['nb_frames']/30:.3f} s vs {q['ref_duration']:.3f} s ({q['duration_diff']*1000:+.1f} ms)", abs(q['duration_diff']) < 1 / 30)),
    ("Audio streams", lambda q: (str(q['audio_streams']), q['audio_streams'] == 0)),
    ("Full decode (ffmpeg -v error)", lambda q: ("no errors" if not q['decode_errors'] else q['decode_errors'][:40], not q['decode_errors'])),
    ("Black frames (mean < 0.5)", lambda q: (str(q['black_frames']), q['black_frames'] == 0)),
    ("Longest frozen run", lambda q: (f"{q['longest_frozen_run']} frames", q['longest_frozen_run'] < 15)),
    ("Flicker: one-frame spikes > 2/255 off a local quadratic", lambda q: (str(len(q['flicker_frames'])) + (f" {q['flicker_frames'][:6]}" if q['flicker_frames'] else "") + f" (max {q['max_spike_residual']:.2f} at f{q['max_spike_at']})", len(q['flicker_frames']) == 0)),
    ("Largest frame-to-frame mean jump", lambda q: (f"{q['max_mean_jump']:.2f}/255 at f{q['max_mean_jump_at']}", True)),
]
for name, fn in rows:
    cells = []
    for v, q in Q.items():
        val, ok = fn(q); cells.append(f"{val} — {pf(ok)}")
    print(f"| {name} | " + " | ".join(cells) + " |")
for k, vals in extra.items():
    print(f"| {k} | " + " | ".join(vals.get(v, "-") for v in Q) + " |")
print()
for v, q in Q.items():
    print(f"\n**{v}: look over time** (measure-look.py at 5 frames vs the same moments of the reference)\n")
    print("| frame | t (s) | FAIL count | failing measures |")
    print("|---|---|---|---|")
    for l in q["look"]:
        print(f"| {l['frame']} | {l['t']:.2f} | {len(l['fails'])}/{len(l['rows'])} | {', '.join(l['fails'])} |")
