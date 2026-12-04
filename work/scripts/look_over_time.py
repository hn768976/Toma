#!/usr/bin/env python3
"""Run measure-look on 5 frames of a final video and the same moments of its reference.

usage: look_over_time.py <video.mp4> <reference.mp4> <out.md> [--skip hue_shadows,hue_mids,...]
Writes a markdown table (ref / mine / diff per moment) and prints a pass summary against the
step-4A targets: ±10 % for luminance-type measures, ±10° for hues.
"""
import importlib.util
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

TIMES = [0.5, 2.5, 5.0, 7.5, 9.5]
KEYS = ["L_p50", "L_p95", "L_p99", "pct_above_90", "pct_below_5", "mean_sat", "hue_shadows", "hue_mids",
        "hue_highs", "contrast_mid", "grain", "detail_lapvar", "vignette_corner_center"]
HUES = {"hue_shadows", "hue_mids", "hue_highs"}


def grab(video, t, d):
    p = os.path.join(d, f"{os.path.basename(video)}-{t}.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", video, "-frames:v", "1", p], check=True)
    return p


def main():
    video, ref, out = sys.argv[1:4]
    skip = set()
    if "--skip" in sys.argv:
        skip = set(sys.argv[sys.argv.index("--skip") + 1].split(","))
    rows = []
    fails = []
    with tempfile.TemporaryDirectory() as d:
        for t in TIMES:
            r = ml.measure(grab(ref, t, d))
            m = ml.measure(grab(video, t, d))
            rows.append((t, r, m))
    lines = [f"# Look over time — `{os.path.basename(video)}` vs reference", "",
             "| measure | " + " | ".join(f"{t}s ref / mine / Δ" for t in TIMES) + " | mean of 5 ref / mine / Δ |",
             "|---|" + "---|" * (len(TIMES) + 1)]
    for k in KEYS:
        cells = []
        for t, r, m in rows:
            a, b = r.get(k), m.get(k)
            if a is None or b is None or isinstance(a, str) or isinstance(b, str):
                cells.append(f"{a} / {b}")
                continue
            if k in HUES:
                dd = (b - a + 180) % 360 - 180
                delta = f"{dd:+.0f}°"
                bad = abs(dd) > 10
            else:
                rel = (b - a) / a if abs(a) > 1e-3 else 0.0
                delta = f"{rel * 100:+.0f}%"
                bad = abs(rel) > 0.10
            flag = " ⚠" if bad and k not in skip else (" (skipped)" if k in skip else "")
            if bad and k not in skip:
                fails.append((t, k))
            cells.append(f"{a:.4g} / {b:.4g} / {delta}{flag}")
        av = [r.get(k) for _, r, _ in rows], [m.get(k) for _, _, m in rows]
        if all(isinstance(x, (int, float)) for x in av[0] + av[1]):
            a, b = sum(av[0]) / len(av[0]), sum(av[1]) / len(av[1])
            if k in HUES:
                cells.append(f"**{a:.4g} / {b:.4g} / {((b - a + 180) % 360 - 180):+.0f}°**")
            else:
                cells.append(f"**{a:.4g} / {b:.4g} / {((b - a) / a * 100 if abs(a) > 1e-3 else 0):+.0f}%**")
        else:
            cells.append("")
        lines.append(f"| {k} | " + " | ".join(cells) + " |")
    lines += ["", f"Outside target (⚠): {len(fails)} of {len(KEYS) * len(TIMES)} cells."]
    open(out, "w").write("\n".join(lines) + "\n")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
