#!/usr/bin/env python3
"""QC for one final render against its reference clip.

usage: qc/verify.py <final.mp4> <reference.mp4> <out-dir> [--measure path/to/measure-look.py]

Checks: ffprobe specs, duration vs reference, full decode, frame scan (black frames,
frozen runs, flicker vs the reference), 1-fps contact sheet, banding stretch (x4) and
measure-look over 5 frames. Prints a JSON summary and writes images to <out-dir>.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path])
    return json.loads(r.stdout)


def gray_frames(path, w=480, h=270):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)


def scan(frames):
    means = frames.mean((1, 2))
    p99 = np.percentile(frames.reshape(len(frames), -1), 99, axis=1)
    black = [int(i) for i in np.where((means < 1.0) & (p99 < 8))[0]]
    mad = np.abs(np.diff(frames, axis=0)).mean((1, 2))
    frozen = [int(i) for i in np.where(mad < 0.02)[0]]  # frame i == frame i+1
    flick = np.abs(means[1:-1] - 0.5 * (means[:-2] + means[2:]))
    return {
        "black_frames": black,
        "frozen_pairs": frozen,
        "min_consecutive_mad": float(mad.min()),
        "median_consecutive_mad": float(np.median(mad)),
        "flicker_max": float(flick.max()),
        "flicker_p99": float(np.percentile(flick, 99)),
    }


def main():
    final, ref, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    measure = sys.argv[sys.argv.index("--measure") + 1] if "--measure" in sys.argv else None
    out.mkdir(parents=True, exist_ok=True)
    stem = Path(final).stem
    res = {"file": Path(final).name}

    # 1. specs
    p = probe(final)
    v = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    res["specs"] = {
        "width": v["width"],
        "height": v["height"],
        "codec": v["codec_name"],
        "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"],
        "avg_frame_rate": v["avg_frame_rate"],
        "frames": int(v["nb_read_frames"]),
        "audio_streams": sum(1 for s in p["streams"] if s["codec_type"] == "audio"),
        "duration_s": float(p["format"]["duration"]),
    }
    s = res["specs"]
    pr = probe(ref)
    rv = [x for x in pr["streams"] if x["codec_type"] == "video"][0]
    res["reference_frames"] = int(rv["nb_read_frames"])
    res["specs_ok"] = (
        s["width"] == 1920 and s["height"] == 1080 and s["codec"] == "h264" and s["pix_fmt"] == "yuv420p"
        and s["r_frame_rate"] == "30/1" and s["avg_frame_rate"] == "30/1" and s["audio_streams"] == 0
    )
    res["duration_ok"] = abs(s["frames"] - res["reference_frames"]) <= 1

    # 2. full decode
    d = run(["ffmpeg", "-v", "error", "-i", final, "-f", "null", "-"])
    res["decode_errors"] = d.stderr.strip()
    res["decode_ok"] = d.returncode == 0 and not d.stderr.strip()

    # 3. frame scan, mine vs reference
    fm, fr = gray_frames(final), gray_frames(ref)
    res["scan"] = scan(fm)
    res["scan_reference"] = scan(fr)
    res["scan_ok"] = (
        not res["scan"]["black_frames"]
        and not res["scan"]["frozen_pairs"]
        and res["scan"]["flicker_max"] <= max(2.0 * res["scan_reference"]["flicker_max"], 3.0)
    )

    # 4. contact sheet at 1 fps (one frame per second, tiled)
    n = s["frames"] // 30
    cols = 5 if n % 5 == 0 else 4
    rows = -(-n // cols)
    run(["ffmpeg", "-v", "error", "-y", "-i", final, "-vf", f"fps=1,scale=384:-1,tile={cols}x{rows}:padding=4:color=0x404040",
         "-frames:v", "1", str(out / f"{stem}-contact.png")])

    # 5. banding: middle frame, levels stretched x4 around its own shadows
    mid = s["frames"] // 2
    run(["ffmpeg", "-v", "error", "-y", "-i", final, "-vf", f"select=eq(n\\,{mid})", "-frames:v", "1", str(out / f"{stem}-mid.png")])
    im = np.asarray(Image.open(out / f"{stem}-mid.png").convert("RGB"), np.float32)
    lum = im.mean(2)
    lo = np.percentile(lum, 5)
    st = np.clip((im - lo) * 4, 0, 255).astype(np.uint8)
    Image.fromarray(st).save(out / f"{stem}-banding-x4.png")
    # count hard steps inside smooth gradients: 1-level jumps that are long flat runs
    gy = np.abs(np.diff(lum, axis=1))
    smooth = gy < 2
    res["banding_smooth_share"] = float(smooth.mean())

    # 6. look over time: 5 frames vs the reference
    if measure:
        fr5 = ",".join(str(int(i * (s["frames"] - 1) / 4)) for i in range(5))
        rf5 = ",".join(str(int(i * (res["reference_frames"] - 1) / 4)) for i in range(5))
        run([sys.executable, measure, "--video", final, "--frames", fr5, "--json", str(out / f"{stem}-look.json")])
        run([sys.executable, measure, "--video", ref, "--frames", rf5, "--json", str(out / f"{stem}-look-ref.json")])
        a = json.load(open(out / f"{stem}-look.json"))["mean"]
        b = json.load(open(out / f"{stem}-look-ref.json"))["mean"]
        res["look"] = {k: {"ref": b[k], "mine": a[k]} for k in b}

    print(json.dumps(res, indent=1))
    json.dump(res, open(out / f"{stem}-qc.json", "w"), indent=1)


if __name__ == "__main__":
    main()
