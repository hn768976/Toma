#!/usr/bin/env python3
"""Step-8 technical checks for one final MP4.

usage: verify.py <video.mp4> <reference.mp4> <expected_frames> <contact_sheet.png> [--json out.json]

Checks: ffprobe specs, duration vs reference, full decode, per-frame scan (black / frozen /
flicker), and writes a 1-frame-per-second contact sheet.
"""
import json
import subprocess
import sys

import numpy as np
from PIL import Image


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", path],
        capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def frames(path, w=480, h=270):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255


def main():
    video, ref, expected, sheet = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
    res = {}
    p = probe(video)
    vs = [s for s in p["streams"] if s["codec_type"] == "video"]
    aus = [s for s in p["streams"] if s["codec_type"] == "audio"]
    v = vs[0]
    res["width"], res["height"] = v["width"], v["height"]
    res["codec"] = v["codec_name"]
    res["pix_fmt"] = v["pix_fmt"]
    res["r_frame_rate"] = v["r_frame_rate"]
    res["avg_frame_rate"] = v["avg_frame_rate"]
    res["frames"] = int(v["nb_read_frames"])
    res["audio_streams"] = len(aus)
    res["duration"] = float(p["format"]["duration"])
    rp = probe(ref)
    res["ref_duration"] = float(rp["format"]["duration"])
    res["duration_diff_frames"] = abs(res["duration"] - res["ref_duration"]) * 30
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-f", "null", "-"], capture_output=True, text=True)
    res["decode_errors"] = dec.stderr.strip()
    f = frames(video)
    lum = (f @ np.array([0.2126, 0.7152, 0.0722], np.float32))
    mean = lum.mean(axis=(1, 2))
    diffs = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2, 3))
    res["mean_luma_min"] = float(mean.min())
    res["mean_luma_max"] = float(mean.max())
    res["black_frames"] = int((mean < 0.01).sum())
    # frozen: identical consecutive frames (below grain level)
    res["frozen_pairs"] = int((diffs < 0.0005).sum())
    # longest run of frozen pairs
    run = best = 0
    for d in diffs:
        run = run + 1 if d < 0.0005 else 0
        best = max(best, run)
    res["longest_frozen_run"] = best
    jumps = np.abs(np.diff(mean))
    res["max_luma_jump"] = float(jumps.max())
    res["max_luma_jump_at"] = int(jumps.argmax())
    res["median_frame_diff"] = float(np.median(diffs))
    res["max_frame_diff"] = float(diffs.max())
    res["max_frame_diff_at"] = int(diffs.argmax())
    # loop seam: last → first vs typical neighbour step
    res["loop_seam_diff"] = float(np.abs(f[-1] - f[0]).mean())
    # contact sheet: 1 frame per second
    idx = list(range(0, len(f), 30))
    cols = 5
    rows = (len(idx) + cols - 1) // cols
    sheet_img = Image.new("RGB", (cols * 384, rows * 216))
    for k, i in enumerate(idx):
        im = Image.fromarray((f[i] * 255).astype(np.uint8)).resize((384, 216))
        sheet_img.paste(im, ((k % cols) * 384, (k // cols) * 216))
    sheet_img.save(sheet)
    res["pass_specs"] = (res["width"] == 1920 and res["height"] == 1080 and res["codec"] == "h264"
                         and res["pix_fmt"] == "yuv420p" and res["r_frame_rate"] == "30/1"
                         and res["frames"] == expected and res["audio_streams"] == 0)
    res["pass_duration"] = res["duration_diff_frames"] <= 1.0
    res["pass_decode"] = res["decode_errors"] == ""
    print(json.dumps(res, indent=1))
    if "--json" in sys.argv:
        json.dump(res, open(sys.argv[sys.argv.index("--json") + 1], "w"), indent=1)


if __name__ == "__main__":
    main()
