#!/usr/bin/env python3
"""Assemble the measured step-8 tables for QC-report.md from qc/*.json and qc/look-*.md."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QC = os.path.join(ROOT, "qc")
VIDEOS = [
    ("01-V1-cyber-alert-windows", 360, 12.0),
    ("02-V2-cyber-alert-windows", 360, 12.0),
    ("03-V1-coin-growth-arrows", 300, 10.0),
    ("04-V2-coin-growth-arrows", 300, 10.0),
]


def ok(b):
    return "pass" if b else "**FAIL**"


def main():
    print("| Check | " + " | ".join(v[0] for v in VIDEOS) + " |")
    print("|---|" + "---|" * len(VIDEOS))
    rows = {}
    for name, frames, dur in VIDEOS:
        p = os.path.join(QC, f"qc-{name}.json")
        if not os.path.exists(p):
            continue
        d = json.load(open(p))
        det = {}
        dp = os.path.join(QC, f"det-{name}.json")
        if os.path.exists(dp):
            det = json.load(open(dp))
        rows.setdefault("Resolution", []).append(f"{ok(d['width'] == 1920 and d['height'] == 1080)} {d['width']}×{d['height']}")
        rows.setdefault("Codec / pixel format", []).append(f"{ok(d['codec'] == 'h264' and d['pix_fmt'] == 'yuv420p')} {d['codec']} {d['pix_fmt']}")
        rows.setdefault("Frame rate", []).append(f"{ok(d['r_frame_rate'] == '30/1' and d['avg_frame_rate'] == '30/1')} {d['r_frame_rate']}")
        rows.setdefault("Frame count", []).append(f"{ok(d['nb_frames'] == frames and d['decoded_frames'] == frames)} {d['nb_frames']} (expected {frames})")
        rows.setdefault("Duration vs reference", []).append(f"{ok(d['duration_within_one_frame'])} {d['duration_s']:.3f} s vs {d['ref_duration_s']:.3f} s (Δ {d['duration_diff_s']:+.3f} s)")
        rows.setdefault("Audio streams", []).append(f"{ok(d['audio_streams'] == 0)} {d['audio_streams']}")
        rows.setdefault("Full decode (ffmpeg -v error)", []).append(f"{ok(d['decode_errors'] == '')} {'no errors' if not d['decode_errors'] else d['decode_errors'][:60]}")
        rows.setdefault("Black / blank frames", []).append(f"{ok(not d['black_frames'])} {len(d['black_frames'])} (min mean lum {d['mean_lum_min']})")
        rows.setdefault("Frozen runs (≥3 identical frames)", []).append(f"{ok(not d['frozen_runs'])} {len(d['frozen_runs'])}")
        jumps = d["lum_jumps_over_0.03"]
        rows.setdefault("Flicker (frame-to-frame mean-lum jump > 0.03)", []).append(
            f"{ok(not jumps)} max {d['max_lum_jump']} at f{d['max_lum_jump_frame']}" + (f" (frames {jumps})" if jumps else ""))
        if det:
            rows.setdefault("Determinism (cold frame vs warm sequence)", []).append(f"{ok(det['identical'])} frame {det['frame']}: max diff {det['max_abs_diff']}")
    for k, v in rows.items():
        print(f"| {k} | " + " | ".join(v) + " |")


if __name__ == "__main__":
    main()
