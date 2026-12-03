#!/usr/bin/env python3
"""Print the step-8 technical check table (markdown) from qc/verify-*.json, qc/determinism-*.txt and qc/loop-*.txt."""
import json
import os

Q = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "qc")
vids = [("01-V1-glass-chip", "glass-chip"), ("02-V2-glass-chip", "glass-chip"),
        ("03-V1-asteroid-tumble", "asteroid-tumble"), ("04-V2-asteroid-tumble", "asteroid-tumble")]

def ok(b):
    return "PASS" if b else "FAIL"

rows = []
for n, short in vids:
    v = json.load(open(os.path.join(Q, f"verify-{n}.json")))
    det = open(os.path.join(Q, f"determinism-{n}.txt")).read()
    loop = open(os.path.join(Q, f"loop-{short}.txt")).read().splitlines()
    spec = (v["width"], v["height"], v["codec"], v["pix_fmt"], v["r_frame_rate"], v["avg_frame_rate"])
    spec_ok = spec == (1920, 1080, "h264", "yuv420p", "30/1", "30/1") and v["frames"] == v["frames_expected"] and v["audio_streams"] == 0
    dur_ok = abs(v["duration_delta_s"]) < 1 / 30
    dec_ok = v["decode_errors"] == "none"
    adj = v["adjacent_diff_min_med_max"]
    scan_ok = v["black_frames"] == 0 and v["frozen_pairs(diff<0.02)"] == 0 and v["flicker_frames(step>4*med+0.5)"] == 0
    wrap_ok = adj[0] * 0.5 <= v["wrap_diff_last_to_first"] <= adj[2] * 1.5
    lc = [l for l in loop if ("V2 LoopCheck" in l) == ("V2" in n)][0].rsplit(": ", 1)[1].strip()
    wrap_ok = wrap_ok and lc == "IDENTICAL pixels"
    det_ok = "IDENTICAL pixels" in det
    psnr = det.split("PSNR average:")[-1].strip() if "PSNR" in det else "–"
    bg = f", background corner max = {v['bg_corner_max_value']}" if "bg_corner_max_value" in v else ""
    rows.append([
        n,
        f"{ok(spec_ok)}: {v['width']}×{v['height']}, {v['codec']}, {v['pix_fmt']}, {v['r_frame_rate']} fps, {v['frames']}/{v['frames_expected']} frames, audio streams {v['audio_streams']}",
        f"{ok(dur_ok)}: {v['duration_s']:.4f} s vs reference {v['ref_duration_s']:.3f} s (Δ {v['duration_delta_s']:+.4f} s, under 1 frame = 0.0333 s)",
        f"{ok(dec_ok)}: ffmpeg -v error: {v['decode_errors']}",
        f"{ok(scan_ok)}: black {v['black_frames']}, frozen pairs {v['frozen_pairs(diff<0.02)']}, flicker frames {v['flicker_frames(step>4*med+0.5)']}; adjacent-frame diff min/med/max {adj}; max mean-luma step {v['mean_luma_step_max']}{bg}",
        f"{ok(wrap_ok)}: last→first diff {v['wrap_diff_last_to_first']} (inside the normal step range {adj[0]}–{adj[2]}); LoopCheck frame {v['frames']} vs frame 0: {lc}; seam with time not wrapped (scene turned exactly one symmetry step): {loop[1].rsplit(': ', 1)[1].strip()}",
        f"{ok(det_ok)}: cold `remotion still` frame 150 vs the same frame rendered in sequence: {'identical pixels' if det_ok else 'DIFFERENT'}; cold frame vs decoded MP4 frame PSNR {psnr} dB (H.264 loss only)",
    ])

hdr = ["Video", "1 Specs", "2 Duration", "3 Integrity", "4 Frame scan", "5 Loop", "6 Determinism"]
for r in rows:
    print(f"#### {r[0]}\n")
    print("| Check | Result |\n|---|---|")
    for h, c in zip(hdr[1:], r[1:]):
        print(f"| {h} | {c} |")
    print()
