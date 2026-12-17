#!/usr/bin/env python3
"""Technical QC for one rendered video (step 8A). Prints JSON.

    python3 scripts/qc_video.py out.mp4 --ref refs/x.mp4 --sheet sheet.png

Checks: resolution, codec, pixel format, frame rate, frame count, duration vs reference,
audio streams, full decode errors, black/blank frames, frozen runs, brightness jumps.
Writes a 1-frame-per-second contact sheet.
"""
import argparse
import json
import subprocess

import numpy as np
from PIL import Image


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def frames(path, w=320, h=180):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo",
                        "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, h, w, 3).astype(np.float32) / 255.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--ref")
    ap.add_argument("--sheet")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()
    info = probe(a.video)
    v = [s for s in info["streams"] if s["codec_type"] == "video"][0]
    audio = [s for s in info["streams"] if s["codec_type"] == "audio"]
    res = {
        "file": a.video,
        "width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"], "avg_frame_rate": v["avg_frame_rate"],
        "nb_frames": int(v.get("nb_frames", 0)), "duration_s": float(info["format"]["duration"]),
        "audio_streams": len(audio),
    }
    if a.ref:
        ri = probe(a.ref)
        rv = [s for s in ri["streams"] if s["codec_type"] == "video"][0]
        res["ref_duration_s"] = float(ri["format"]["duration"])
        res["ref_nb_frames"] = int(rv.get("nb_frames", 0))
        res["duration_diff_s"] = round(res["duration_s"] - res["ref_duration_s"], 4)
        res["duration_within_one_frame"] = abs(res["duration_diff_s"]) < 1.0 / a.fps + 1e-6
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"], capture_output=True, text=True)
    res["decode_errors"] = dec.stderr.strip()[:500]
    F = frames(a.video)
    res["decoded_frames"] = int(F.shape[0])
    lum = (0.2126 * F[..., 0] + 0.7152 * F[..., 1] + 0.0722 * F[..., 2]).mean(axis=(1, 2))
    diffs = np.abs(F[1:] - F[:-1]).mean(axis=(1, 2, 3))
    res["mean_lum_min"] = round(float(lum.min()), 4)
    res["mean_lum_max"] = round(float(lum.max()), 4)
    res["black_frames"] = [int(i) for i in np.where(lum < 0.02)[0]]
    # frozen: consecutive identical-looking frames (only flagged in runs of 3+)
    frozen = diffs < 1e-4
    runs, start = [], None
    for i, f in enumerate(frozen):
        if f and start is None:
            start = i
        if (not f or i == len(frozen) - 1) and start is not None:
            end = i if not f else i + 1
            if end - start >= 2:
                runs.append([int(start), int(end)])
            start = None
    res["frozen_runs"] = runs
    jumps = np.abs(np.diff(lum))
    res["max_lum_jump"] = round(float(jumps.max()), 4)
    res["max_lum_jump_frame"] = int(jumps.argmax()) + 1
    res["lum_jumps_over_0.03"] = [int(i) + 1 for i in np.where(jumps > 0.03)[0]]
    res["mean_frame_diff"] = round(float(diffs.mean()), 5)
    if a.sheet:
        idx = list(range(0, F.shape[0], a.fps))
        cols = 4
        rows = (len(idx) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 320, rows * 180))
        for k, i in enumerate(idx):
            sheet.paste(Image.fromarray((F[i] * 255).astype(np.uint8)), ((k % cols) * 320, (k // cols) * 180))
        sheet.save(a.sheet)
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
