#!/usr/bin/env python3
"""step8-table.py — markdown table of the technical checks (specs, duration, decode, frame scan)
for the four deliverables. Reads deliverables/*.mp4, work/refs/*.mp4 and the frame-scan JSON
written by check-video.py into work/qc/scan-<name>.json."""
import json, os, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VIDS = [("01-V1-iridescent-bubble", "A-iridescent-bubble"), ("02-V2-iridescent-bubble", "A-iridescent-bubble"),
        ("03-V1-fluted-glass", "B-fluted-glass"), ("04-V2-fluted-glass", "B-fluted-glass")]


def probe(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_frames",
                          "-show_entries", "format=duration", "-of", "json", p], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


rows = ["| check | " + " | ".join(v for v, _ in VIDS) + " |", "|---|" + "---|" * len(VIDS)]
cells = {k: [] for k in ["resolution", "codec / pixel format", "fps", "frames", "duration (ref)", "audio streams",
                         "decode errors", "near-black frames", "longest frozen run", "max / p99 brightness jump (ref)"]}
for v, r in VIDS:
    p = probe(os.path.join(ROOT, "deliverables", v + ".mp4")); rp = probe(os.path.join(ROOT, "work", "refs", r + ".mp4"))
    vs = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    aud = [s for s in p["streams"] if s["codec_type"] == "audio"]
    d = float(p["format"]["duration"]); rd = float(rp["format"]["duration"])
    ok_res = vs["width"] == 1920 and vs["height"] == 1080
    cells["resolution"].append(f"{vs['width']}×{vs['height']} {'✓' if ok_res else '✗'}")
    cells["codec / pixel format"].append(f"{vs['codec_name']} / {vs['pix_fmt']} {'✓' if vs['codec_name'] == 'h264' and vs['pix_fmt'] == 'yuv420p' else '✗'}")
    cells["fps"].append(f"{vs['r_frame_rate']} {'✓' if vs['r_frame_rate'] == '30/1' else '✗'}")
    cells["frames"].append(f"{vs['nb_frames']}")
    cells["duration (ref)"].append(f"{d:.3f} s ({rd:.3f} s) {'✓' if abs(d - rd) <= 1 / 30 + 1e-6 else '✗'}")
    cells["audio streams"].append(f"{len(aud)} {'✓' if not aud else '✗'}")
    err = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, "deliverables", v + ".mp4"), "-f", "null", "-"],
                         capture_output=True, text=True).stderr.strip()
    cells["decode errors"].append(f"{len(err.splitlines()) if err else 0} {'✓' if not err else '✗'}")
    sj = os.path.join(ROOT, "work", "qc", f"scan-{v}.json")
    if os.path.exists(sj):
        s = json.load(open(sj))
        cells["near-black frames"].append(f"{len(s['near_black_frames'])} ✓" if not s["near_black_frames"] else f"{len(s['near_black_frames'])} ✗")
        cells["longest frozen run"].append(f"{s['longest_frozen_run']} {'✓' if s['longest_frozen_run'] == 0 else '✗'}")
        cells["max / p99 brightness jump (ref)"].append(
            f"{s['max_mean_jump']:.2f} / {s['p99_mean_jump']:.2f} ({s.get('ref_max_mean_jump', 0):.2f} / {s.get('ref_p99_mean_jump', 0):.2f}) "
            f"{'✓' if s['max_mean_jump'] <= s.get('ref_max_mean_jump', 1e9) else '✗'}")
    else:
        for k in ["near-black frames", "longest frozen run", "max / p99 brightness jump (ref)"]:
            cells[k].append("—")
for k, c in cells.items():
    rows.append(f"| {k} | " + " | ".join(c) + " |")
print("\n".join(rows))
