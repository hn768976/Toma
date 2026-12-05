#!/usr/bin/env python3
"""qc_tables.py: print markdown tables for QC-report.md from the measurement files.

  qc_tables.py lookdev <measures.txt>      look table (LookDev moments)
  qc_tables.py checks                      step-8 table for the four finals (qc/checks/*.json + extra.json)
  qc_tables.py overtime <check.json> [skip,keys]   measure-look on 5 frames of a final vs the reference
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDEOS = ["01-V1-frost-mist", "02-V2-frost-mist", "03-V1-data-grid", "04-V2-data-grid"]


def lookdev(path):
    T, cur = [], None
    for line in open(path):
        line = line.rstrip()
        m = re.match(r"=== (\w+) \(t=([\d.]+) s\)", line)
        if m:
            cur = [m.group(1), []]
            T.append(cur)
            continue
        p = line.split()
        if cur and len(p) == 5 and p[0] != "measure" and p[0][0].islower():
            cur[1].append(p)
        m = re.match(r"within target: (\d+/\d+)", line)
        if m and cur:
            cur.append(m.group(1))
    print("| measure | " + " | ".join(f"{t[0]} ref | {t[0]} mine | diff" for t in T) + " |")
    print("|" + " --- |" * (1 + 3 * len(T)))
    for i, r0 in enumerate(T[0][1]):
        cells = []
        for t in T:
            r = t[1][i]
            cells += [r[1], r[2], f"{r[3]} {r[4]}"]
        print(f"| `{r0[0]}` | " + " | ".join(cells) + " |")
    print("| **within target** | " + " | ".join(f" |  | **{t[2]}**" for t in T) + " |")


def checks():
    extra = json.load(open(os.path.join(ROOT, "qc/checks/extra.json")))
    rows = [
        ("Resolution", lambda d, e: (d["specs"]["size"], d["specs"]["size"] == "1920x1080")),
        ("Codec / pixel format", lambda d, e: (f'{d["specs"]["codec"]} / {d["specs"]["pix_fmt"]}',
                                                d["specs"]["codec"] == "h264" and d["specs"]["pix_fmt"] == "yuv420p")),
        ("Frame rate", lambda d, e: (d["specs"]["r_frame_rate"], d["specs"]["r_frame_rate"] == "30/1")),
        ("Frame count", lambda d, e: (f'{d["specs"]["frames"]} (ref {e["ref_frames"]})', d["specs"]["frames"] == e["ref_frames"])),
        ("Audio streams", lambda d, e: (str(d["specs"]["audio_streams"]), d["specs"]["audio_streams"] == 0)),
        ("Duration vs reference", lambda d, e: (f'{d["duration"]["mine"]:.3f} s vs {e["ref_dur"]:.3f} s ({d["duration"]["mine"] - e["ref_dur"]:+.3f} s)',
                                                 abs(d["duration"]["mine"] - e["ref_dur"]) <= 1 / 30)),
        ("Full decode (`ffmpeg -v error`)", lambda d, e: ("no errors" if d["decode_ok"] else d["decode_errors"], d["decode_ok"])),
        ("Black / blank frames", lambda d, e: (f'{d["black_segments"]} segments', d["black_segments"] == 0)),
        ("Frozen runs (≥ 0.5 s)", lambda d, e: (f'{d["freeze_segments"]} segments', d["freeze_segments"] == 0)),
        ("Flicker (max mean-luma jump; max / median frame diff vs ref)",
         lambda d, e: (f'{d["flicker"]["max_mean_luma_jump"]}; {d["flicker"]["max_frame_diff"]} / {d["flicker"]["median_frame_diff"]} '
                       f'(ref {d["flicker"]["ref_max_frame_diff"]} / {d["flicker"]["ref_median_frame_diff"]})', d["flicker"]["ok"])),
        ("Contact sheet (1 frame/s)", lambda d, e: (f'[{os.path.basename(d["contact_sheet"])}]({d["contact_sheet"]}) {e.get("contact_note", "")}', True)),
        ("Loop: frame after last = frame 0", lambda d, e: (e["loop"], e["loop_ok"])),
        ("Determinism: cold middle frame = full render", lambda d, e: (e["determinism"], e["determinism_ok"])),
        ("Look over time (5 frames)", lambda d, e: (" · ".join(f'{l["t"]} s: {l["within"]}' for l in d["look"]), None)),
        ("Banding (levels ×4)", lambda d, e: (f'[view]({d["banding"]["levels_x4"]}) {e.get("banding_note", "")}', e.get("banding_ok", True))),
    ]
    data = {v: json.load(open(os.path.join(ROOT, f"qc/checks/{v}.json"))) for v in VIDEOS}
    print("| Check | " + " | ".join(f"`{v}`" for v in VIDEOS) + " |")
    print("|" + " --- |" * (1 + len(VIDEOS)))
    for name, fn in rows:
        cells = []
        for v in VIDEOS:
            val, ok = fn(data[v], extra[v])
            mark = "" if ok is None else (" ✅" if ok else " ❌")
            cells.append(f"{val}{mark}")
        print(f"| {name} | " + " | ".join(cells) + " |")


def overtime(path, skip=""):
    d = json.load(open(path))
    sk = [s for s in skip.split(",") if s]
    keys = [k for k in d["look"][0]["rows"] if not any(s in k for s in sk)]
    print("| measure | " + " | ".join(f'{l["t"]} s ref / mine / diff' for l in d["look"]) + " |")
    print("|" + " --- |" * (1 + len(d["look"])))
    for k in keys:
        cells = []
        for l in d["look"]:
            r = l["rows"][k]
            cells.append(f'{r[0]:.4g} / {r[1]:.4g} / {r[2]:+.1f} {"✓" if r[3] else "✗"}')
        print(f"| `{k}` | " + " | ".join(cells) + " |")
    tot = []
    for l in d["look"]:
        ok = sum(1 for k in keys if l["rows"][k][3])
        tot.append(f"**{ok}/{len(keys)}**")
    print("| within target | " + " | ".join(tot) + " |")


if __name__ == "__main__":
    {"lookdev": lambda: lookdev(sys.argv[2]), "checks": checks,
     "overtime": lambda: overtime(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")}[sys.argv[1]]()
