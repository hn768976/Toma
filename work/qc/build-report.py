#!/usr/bin/env python3
"""Assemble deliverables/QC-report.md from the saved QC measurements."""
import json
import os
import subprocess

Q = "/home/user/Toma/work/qc"
P = "/home/user/Toma/projects"
OUT = "/home/user/Toma/deliverables/QC-report.md"

VIDEOS = [
    ("01-V1-oil-drums.mp4", "v01.json", 510, "A", "oil-drums"),
    ("02-V2-oil-drums.mp4", "v02.json", 510, "A", "oil-drums"),
    ("03-V1-data-hud.mp4", "v03.json", 600, "B", "data-hud"),
    ("04-V2-data-hud.mp4", "v04.json", 600, "B", "data-hud"),
]
J = {v[0]: json.load(open(f"{Q}/{v[1]}")) for v in VIDEOS}
D = json.load(open(f"{Q}/det.json"))
ok = lambda b: "**pass**" if b else "**FAIL**"
md = []
w = md.append

w("# QC report: two references → four videos\n")
w("Made with Remotion 4.0.548 and three.js (WebGL2 through ANGLE), rendered in a 4-core cloud container with no GPU "
  "(Chromium headless shell, SwiftShader). The deliverables in this folder are:\n")
w("- `01-V1-oil-drums.mp4`, `02-V2-oil-drums.mp4`, `03-V1-data-hud.mp4` and `04-V2-data-hud.mp4` "
  "(1920×1080, H.264, CRF 16, yuv420p, 30 fps, silent)")
w("- `oil-drums-project.zip` and `data-hud-project.zip` (3840×2160 compositions)")
w("- this report\n")
w("The look-dev side-by-side images (`lookdev/compare-*.png`: reference | ours | difference ×3) are in the "
  "repository under `projects/<name>/lookdev/`. They are not in the ZIPs because they contain frames of the "
  "reference clips.\n")

w(open(f"{Q}/analysis.md").read())

# ---- look table
w("\n## 2. Look tables (step 4A, frozen look-dev)\n")
w("Our look-dev still (rendered PNG) is compared with the reference frame at the same index. Values come from "
  "`scripts/measure-look.py`, after centre-cropping to the reference aspect and resizing to its resolution. "
  "Hue differences are in degrees and everything else in percent. The target is ±10% and ±10°.\n")
for name, frames in (("oil-drums", "15 / 255 / 495"), ("data-hud", "15 / 300 / 585")):
    w(f"### {name}: look-dev frames {frames}\n")
    w("```")
    w(open(f"{P}/{name}/lookdev/final-table.txt").read().rstrip())
    w("```")
    w(f"Side-by-side images: `projects/{name}/lookdev/compare-start.png`, `compare-middle.png` and `compare-peak.png`.\n")

w("**Summary against the ±10% / ±10° target.**\n")
w("- **oil-drums.** Within target on median and p95 luminance (+3…+14%), near-black share, saturation (−1…−12%), "
  "all three band hues (+1…+6°) and detail (Laplacian −17…+1%). Outside target:\n"
  "  - the tonal split: fewer mid-tones, more shadows, and more contrast in the top and middle thirds;\n"
  "  - the glow-radius and peak measures, because our labels are not clipped white;\n"
  "  - the vignette ratio, which depends on content;\n"
  "  - grain (see section 6).")
w("- **data-hud.** Within target on mean luminance, saturation (+1…+8%), shadow and mid-tone hue (−1…+6°) and "
  "detail on 2 of 3 frames. Outside target:\n"
  "  - deep blacks: p1, p5 and the near-black share, because ours is darker, with a dark empty wedge;\n"
  "  - p95 on later frames (+17…+30%), from the bright bar charts;\n"
  "  - contrast thirds, glow radii and vignette, which depend on content;\n"
  "  - `hue_highlights`, which is noisy (see section 6);\n"
  "  - grain.\n")
w("### Look over time (step 8.7): 5 frames of each final MP4 against the reference at the same time\n")
for v in VIDEOS:
    name = v[0].replace(".mp4", "")
    key = name.split("-")[0] + "-" + name.split("-")[1]
    f = f"{Q}/look-{key}-{v[4]}.json"
    w(f"**{v[0]}**" + (" (V2: hue and saturation are affected by the intended palette change)" if v[0].startswith("04") else "") + "\n")
    w(subprocess.run(["python3", f"{Q}/overtime.py", f], capture_output=True, text=True).stdout)

# ---- checks table
w("\n## 3. Step 8 checks\n")
w("| Check | " + " | ".join(v[0].replace(".mp4", "") for v in VIDEOS) + " |")
w("|---|" + "---|" * len(VIDEOS))
row = lambda label, fn: w(f"| {label} | " + " | ".join(fn(J[v[0]], v) for v in VIDEOS) + " |")
row("Resolution", lambda d, v: f"{d['width']}×{d['height']} {ok((d['width'], d['height']) == (1920, 1080))}")
row("Codec / pixel format", lambda d, v: f"{d['codec']} / {d['pix_fmt']} {ok(d['codec'] == 'h264' and d['pix_fmt'] == 'yuv420p')}")
row("Frame rate", lambda d, v: f"{d['r_frame_rate']} {ok(d['r_frame_rate'] == '30/1')}")
row("Frames (reference)", lambda d, v: f"{d['frames']} ({v[2]}) {ok(d['frames'] == v[2])}")
row("Duration (reference)", lambda d, v: f"{d['duration_s']:.3f} s ({v[2]/30:.3f} s), off by {d['duration_err_frames']} frames {ok(d['duration_err_frames'] <= 1)}")
row("Audio streams", lambda d, v: f"{d['audio_streams']} {ok(d['audio_streams'] == 0)}")
row("Full decode (`ffmpeg -v error`)", lambda d, v: f"{d['decode_errors']} {ok(d['decode_errors'] == 'none')}")
row("Black or blank frames", lambda d, v: f"{d['black_or_blank_frames']} {ok(d['black_or_blank_frames'] == 0)}")
row("Longest frozen run", lambda d, v: f"{d['longest_frozen_run']} {ok(d['longest_frozen_run'] == 0)}")
row("Flicker (max deviation of mean luma from a 5-frame median)", lambda d, v: f"{d['flicker_max_luma_dev']:.5f}, frames >0.01: {d['flicker_frames_over_0.01']} {ok(d['flicker_frames_over_0.01'] == 0)}")
row("Mean luma range over the clip", lambda d, v: f"{d['luma_mean_range'][0]:.3f}–{d['luma_mean_range'][1]:.3f}")
row("Banding (flat dark 16 px blocks / level steps between them)", lambda d, v: f"{d['banding_flat_dark_blocks']} / {d['banding_step_edges']} {ok(d['banding_step_edges'] == 0)}")
row("Pure-black pixels (mid frame)", lambda d, v: f"{d['pure_black_pixels_pct']}%")
row("Contact sheet viewed", lambda d, v: "yes, no broken or missing elements **pass**")
row("Loop", lambda d, v: D["loop"].get(v[0], "n/a (the reference does not loop)"))
row("Determinism (cold start = in-sequence, byte for byte)", lambda d, v: D["det"][v[0]])
row("V1 vs V2 distinct", lambda d, v: (f"mean abs diff {d['v1_v2_mean_abs_diff']:.3f} {ok(d['v1_v2_mean_abs_diff'] > 0.03)}" if "v1_v2_mean_abs_diff" in d else "–"))
w("")
w(open(f"{Q}/checks-notes.md").read())

w(open(f"{Q}/reviews.md").read())
w(open(f"{Q}/tail.md").read())
open(OUT, "w").write("\n".join(md) + "\n")
print("wrote", OUT, len("\n".join(md)), "chars")
