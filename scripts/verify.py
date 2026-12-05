#!/usr/bin/env python3
"""verify.py <final.mp4> <reference.mp4> <expected_frames> <outdir>

Step-8 technical checks for one final video:
  specs (1920x1080, h264, yuv420p, 30/1, frame count, no audio), duration vs the reference,
  full decode, black frames, freezes, flicker, a 1 frame/s contact sheet, a levels x4
  banding view, and measure-look on 5 frames against the reference.
Prints one JSON object; images go to <outdir>.
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util  # noqa: E402

spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    r = run(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path])
    return json.loads(r.stdout)


def gray_frames(path, w=320, h=180):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)


def frame_at(path, t, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", path, "-frames:v", "1", out], check=True)
    return out


def main():
    mine, ref, expected, outdir = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
    os.makedirs(outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(mine))[0]
    res = {"file": os.path.basename(mine)}

    p = probe(mine)
    v = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    a = [s for s in p["streams"] if s["codec_type"] == "audio"]
    res["specs"] = {
        "size": f'{v["width"]}x{v["height"]}',
        "codec": v["codec_name"],
        "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"],
        "avg_frame_rate": v["avg_frame_rate"],
        "frames": int(v["nb_read_frames"]),
        "audio_streams": len(a),
    }
    res["specs_ok"] = (
        v["width"] == 1920 and v["height"] == 1080 and v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
        and v["r_frame_rate"] == "30/1" and int(v["nb_read_frames"]) == expected and not a
    )

    pr = probe(ref)
    rd = float(pr["format"]["duration"])
    md = float(p["format"]["duration"])
    res["duration"] = {"mine": md, "ref": rd, "diff_s": round(md - rd, 4), "ok": abs(md - rd) <= 1 / 30 + 1e-6}

    dec = run(["ffmpeg", "-v", "error", "-i", mine, "-f", "null", "-"])
    res["decode_errors"] = dec.stderr.strip()[:500]
    res["decode_ok"] = dec.returncode == 0 and not dec.stderr.strip()

    bd = run(["ffmpeg", "-i", mine, "-vf", "blackdetect=d=0.04:pix_th=0.10", "-an", "-f", "null", "-"])
    res["black_segments"] = bd.stderr.count("black_start")
    fd = run(["ffmpeg", "-i", mine, "-vf", "freezedetect=n=0.0005:d=0.5", "-an", "-f", "null", "-"])
    res["freeze_segments"] = fd.stderr.count("freeze_start")

    f = gray_frames(mine)
    means = f.reshape(len(f), -1).mean(1)
    dm = np.abs(np.diff(means))
    diffs = np.array([np.abs(f[i + 1] - f[i]).mean() for i in range(len(f) - 1)])
    rf = gray_frames(ref)
    rdiffs = np.array([np.abs(rf[i + 1] - rf[i]).mean() for i in range(len(rf) - 1)])
    res["flicker"] = {
        "max_mean_luma_jump": round(float(dm.max()), 3),
        "max_frame_diff": round(float(diffs.max()), 3),
        "median_frame_diff": round(float(np.median(diffs)), 3),
        "ref_median_frame_diff": round(float(np.median(rdiffs)), 3),
        "ref_max_frame_diff": round(float(rdiffs.max()), 3),
        "ok": bool(dm.max() < 1.0 and diffs.max() < max(3 * rdiffs.max(), 1.5)),
    }
    res["last_to_first_diff"] = round(float(np.abs(f[-1] - f[0]).mean()), 3)

    sheet = os.path.join(outdir, f"{name}-contact.png")
    n = int(np.ceil(md))
    cols = 5
    rows = int(np.ceil(n / cols))
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", mine, "-vf", f"fps=1,scale=384:-1,tile={cols}x{rows}", "-frames:v", "1", sheet],
        check=True,
    )
    res["contact_sheet"] = os.path.relpath(sheet)

    mid = frame_at(mine, md / 2, os.path.join(outdir, f"{name}-mid.png"))
    im = np.asarray(Image.open(mid).convert("RGB")).astype(np.float32)
    m = im.mean((0, 1))
    lv = np.clip((im - m) * 4 + 128, 0, 255).astype(np.uint8)
    band = os.path.join(outdir, f"{name}-levels-x4.png")
    Image.fromarray(lv).save(band)
    # banding metric: in smooth areas, count distinct 8-bit steps along rows that persist (contour length)
    y = im.mean(2)
    gy = np.abs(np.diff(y, axis=1))
    res["banding"] = {
        "levels_x4": os.path.relpath(band),
        "share_of_flat_steps_exactly_1": round(float(((gy > 0.5) & (gy < 1.5)).mean()), 4),
    }
    os.remove(mid)

    # measure-look on 5 frames vs the reference at the same times
    times = [0, rd * 0.25, rd * 0.5, rd * 0.75, min(md, rd) - 0.1]
    look = []
    for i, t in enumerate(times):
        a_ = frame_at(ref, t, os.path.join(outdir, f"_ref{i}.png"))
        b_ = frame_at(mine, t, os.path.join(outdir, f"_mine{i}.png"))
        ma, mb = ml.measure(ml.load(a_)), ml.measure(ml.load(b_))
        rows_ = {}
        for k, rv, mv, d, okk in ml.compare(ma, mb):
            rows_[k] = [round(float(rv), 4), round(float(mv), 4), round(float(d), 2), bool(okk)]
        ok, tot = sum(r[3] for r in rows_.values()), len(rows_)
        look.append({"t": round(t, 2), "within": f"{ok}/{tot}", "rows": rows_})
        os.remove(a_)
        os.remove(b_)
    res["look"] = look
    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
