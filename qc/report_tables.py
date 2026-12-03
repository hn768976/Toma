#!/usr/bin/env python3
"""Markdown tables for QC-report.md from the qc/*.json files.
usage: report_tables.py look <look.json> [skip,list]   |   report_tables.py checks <verify.json>..."""
import sys, json
HUE = {"hue_shadows", "hue_mids", "hue_highlights"}


def look(path, skip=""):
    d = json.load(open(path)); skip = set(filter(None, skip.split(",")))
    ts = list(d["moments"])
    rows = {r[0]: r for t in ts for r in d["moments"][t]["rows"]}
    print("| measure | " + " | ".join(f"t={t} s ref → video (diff)" for t in ts) + " |")
    print("|---|" + "---|" * len(ts))
    keys = [k for k in d["moments"][ts[0]]["ref"] if k != "glow_peak_xy"]
    for k in keys:
        cells = []
        for t in ts:
            a, b = d["moments"][t]["ref"][k], d["moments"][t]["mine"][k]
            row = next((r for r in d["moments"][t]["rows"] if r[0] == k), None)
            if k in skip:
                cells.append(f"{a:.2f} → {b:.2f} (skipped: V2 change)")
            elif row is None:
                cells.append(f"{a:.2f} → {b:.2f}")
            else:
                cells.append(f"{a:.2f} → {b:.2f} ({row[3]}{'' if row[4] else ' ✗'})")
        print(f"| {k} | " + " | ".join(cells) + " |")
    s = d["stability"]
    print(f"\nWithin target: **{d['summary']['measures_within_target']}** (✗ = outside ±10 % / ±10° and its absolute floor). "
          f"Stability (largest step, every 3rd frame): ref {fmt(s['ref'])}; video {fmt(s['mine'])} → "
          f"**{'OK' if d['summary']['stability_ok'] else 'FLICKER'}**.")


def fmt(x):
    return ", ".join(f"{k} {v:.2f}" for k, v in x.items())


def checks(paths):
    print("| Check | " + " | ".join(json.load(open(p))["file"] for p in paths) + " |")
    print("|---|" + "---|" * len(paths))
    D = [json.load(open(p)) for p in paths]
    def row(name, f):
        print(f"| {name} | " + " | ".join(f(d) for d in D) + " |")
    ok = lambda b: "PASS" if b else "FAIL"
    row("Resolution", lambda d: f"{d['specs']['width']}×{d['specs']['height']}")
    row("Codec / pixel format", lambda d: f"{d['specs']['codec']} / {d['specs']['pix_fmt']}")
    row("Frame rate", lambda d: d["specs"]["r_frame_rate"])
    row("Frame count", lambda d: str(d["specs"]["frames"]))
    row("Audio streams", lambda d: str(d["specs"]["audio_streams"]))
    row("Specs", lambda d: ok(d["specs_pass"]))
    row("Duration (video / ref / diff)", lambda d: f"{d['duration']['video_s']} / {d['duration']['ref_s']} / {d['duration']['diff_s']} s — {ok(d['duration']['pass'])}")
    row("Full decode", lambda d: ok(d["decode"]["pass"]) + (" (no errors)" if d["decode"]["pass"] else ""))
    row("Black frames", lambda d: str(len(d["frames"]["black_frames"])))
    row("Frozen runs (≥3 still frames)", lambda d: str(len(d["frames"]["frozen_runs_start"])))
    row("Motion per frame (mean / min / max, 1/255)", lambda d: f"{d['frames']['motion_mean']} / {d['frames']['motion_min']} / {d['frames']['motion_max']}")
    row("Brightness step max (video vs ref)", lambda d: f"{d['frames']['brightness_step_max']} vs {d['frames']['ref_brightness_step_max']}")
    row("Flicker frames", lambda d: str(len(d["frames"]["flicker_frames"])))
    row("Banding: 99.9th pct luma step, darkest frame", lambda d: f"{d['banding']['max_step_in_smooth_rows']:.1f} (frame {d['banding']['frame']})")
    row("Technical checks", lambda d: ok(d["pass"]))


if __name__ == "__main__":
    if sys.argv[1] == "look":
        look(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
    else:
        checks(sys.argv[2:])
