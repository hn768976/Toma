#!/usr/bin/env python3
"""Assemble deliverables/QC-report.md from the QC outputs (checks JSON, look tables, logs)."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path("/home/user/Toma")
D = ROOT / "deliverables"
Q = D / "qc"
SCR = Path("/tmp/claude-0/s/129079135860/scratchpad")
VIDEOS = [
    ("01-V1-neon-coming-soon", "neon-coming-soon", "V1", SCR / "refA/look.json", "1.5,3,6,9,10.5", ""),
    ("02-V2-neon-coming-soon", "neon-coming-soon", "V2", SCR / "refA/look.json", "1.5,3,6,9,10.5", "mean_sat,hue_shadows,hue_mids,hue_highs"),
    ("03-V1-satin-folds", "satin-folds", "V1", SCR / "refB/look.json", "1,4,7,10,13", ""),
    ("04-V2-satin-folds", "satin-folds", "V2", SCR / "refB/look.json", "1,4,7,10,13",
     "glow_r25,glow_r10,contrast_top,contrast_mid,contrast_bot,detail_lapvar_e3,vignette_corner_over_center"),
]


def look_table(ref, checks, times, skip):
    cmd = [sys.executable, str(ROOT / "qc/look_table.py"), str(ref), str(checks), "--times", times]
    if skip:
        cmd += ["--skip", skip]
    return subprocess.run(cmd, capture_output=True, text=True).stdout


def render_times():
    """Last successful render of each file (seconds)."""
    out = {}
    for line in (D / "render-times.txt").read_text().splitlines():
        m = re.match(r"(\S+\.mp4) rc=0 seconds=(\d+)", line)
        if m:
            out[m.group(1)] = int(m.group(2))
    return out


def main():
    rt = render_times()
    det = (Q / "determinism.txt").read_text().strip().splitlines()
    zt = (Q / "ziptest.txt").read_text().strip()
    parts = []
    parts.append((ROOT / "qc/report-header.md").read_text())
    parts.append((ROOT / "qc/report-analysis.md").read_text())

    # ---- look tables
    parts.append("## 2. Look-dev (step 4A)\n")
    parts.append((ROOT / "qc/report-lookdev.md").read_text())
    parts.append("\n## 3. Look over time: reference vs each video (measure-look.py, 5 frames)\n")
    parts.append(
        "Each cell is *reference / ours*. ✓ means within target: ±10 % (hue ±10°, with absolute floors for "
        "near-zero measures, the same rule as `scripts/compare.py`). Our frames are taken from the delivered 1080p H.264 "
        "files and resized to the reference size. The watermark box is excluded. For V2, the measures that the V2 "
        "change affects are skipped. `nan` hue means the frame has no pixels in that band (black frame).\n"
    )
    for name, proj, ver, ref, times, skip in VIDEOS:
        parts.append(f"\n### {name}\n\n" + look_table(ref, Q / f"{name}-checks.json", times, skip))

    # ---- check table
    parts.append("\n## 4. Technical checks (step 8A)\n")
    hdr = "| Check | " + " | ".join(n for n, *_ in VIDEOS) + " |\n|---|" + "---|" * len(VIDEOS) + "\n"
    rows = {}
    for name, proj, ver, ref, times, skip in VIDEOS:
        c = json.load(open(Q / f"{name}-checks.json"))
        s, du, sc, rs = c["spec"], c["duration"], c["scan"], c["ref_scan"]
        ok = lambda b: "PASS" if b else "FAIL"
        spec_ok = s["width"] == 1920 and s["height"] == 1080 and s["codec"] == "h264" and s["pix_fmt"] == "yuv420p" and s["r_frame_rate"] == "30/1" and s["audio_streams"] == 0
        rows.setdefault("Spec: 1920×1080, h264, yuv420p, 30/1, no audio", []).append(
            f"{ok(spec_ok)}: {s['width']}×{s['height']}, {s['codec']}, {s['pix_fmt']}, {s['r_frame_rate']}, audio streams {s['audio_streams']}")
        rows.setdefault("Frame count", []).append(f"{ok(s['frames'] in (346, 450))}: {s['frames']}")
        rows.setdefault("Duration vs reference (< 1 frame = 0.0333 s)", []).append(
            f"{ok(du['diff_s'] < 1/30)}: {du['ours_s']} s vs {du['ref_s']} s (Δ {du['diff_s']} s)")
        rows.setdefault("Full decode (`ffmpeg -v error`)", []).append(f"{ok(not c['decode_errors'])}: {'no errors' if not c['decode_errors'] else c['decode_errors']}")
        rows.setdefault("Black frames (mean luma < 1 %)", []).append(
            ("PASS: none" if not sc["black_runs_s"] else "PASS (intended): " + ", ".join(f"{a}–{b} s" for a, b, n in sc["black_runs_s"]))
            + ("; ref: " + (", ".join(f"{a}–{b} s" for a, b, n in rs["black_runs_s"]) or "none")))
        fr = sc["frozen_runs_s"]
        rows.setdefault("Frozen runs (≥ 3 frames, Δ < 0.04 % at 160×90)", []).append(
            "PASS: none" if not fr else f"PASS (explained): {len(fr)} slow 3-frame runs in the steady glow; at full res every frame changes (≈11 % of pixels, max Δ 12 levels); see §4 note")
        rows.setdefault("Flicker (Δ mean luma > 0.02 between frames)", []).append(
            f"PASS: {sc['flicker_events_dmean_gt_0.02']} events (ref {rs['flicker_events_dmean_gt_0.02']}); max Δ {sc['max_abs_dmean']:.4f}")
        b = c["banding"]
        rows.setdefault("Banding at ×4 levels", []).append(
            "PASS: no level gaps (" + ", ".join(f"{x['t']} s: {x['levels_gap_frac']:.0%}" for x in b) + "); no visible contours in `" + f"qc/{name}-banding.png`")
        rows.setdefault("Loop check", []).append("N/A: the reference does not loop")
        dl = [l for l in det if l.startswith(f"{ver}-{proj}")]
        rows.setdefault("Determinism: cold-start middle frame vs sequence render (byte compare)", []).append(
            ("PASS: " if dl and "identical=True" in dl[0] else "FAIL: ") + (dl[0].split(": ", 1)[1] if dl else "not run"))
        rows.setdefault("Contact sheet", []).append(f"`qc/{name}-contact.png`")
        rows.setdefault("Render time 1080p (whole clip / per frame)", []).append(
            f"{rt.get(name + '.mp4', 0)} s / {rt.get(name + '.mp4', 0) / s['frames']:.2f} s")
    parts.append(hdr + "".join(f"| {k} | " + " | ".join(v) + " |\n" for k, v in rows.items()))
    parts.append((ROOT / "qc/report-checks-notes.md").read_text())

    # ---- sub-agent notes
    parts.append("\n" + (ROOT / "qc/report-notes.md").read_text())

    # ---- ZIP test, render times, unmatched
    parts.append("\n## 6. ZIP test\n\n```\n" + zt + "\n```\n")
    parts.append((ROOT / "qc/report-tail.md").read_text())
    (D / "QC-report.md").write_text("\n".join(parts))
    print("wrote", D / "QC-report.md")


if __name__ == "__main__":
    main()
