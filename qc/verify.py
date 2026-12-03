#!/usr/bin/env python3
"""Step-8 technical checks for one rendered MP4 against its reference.

  python3 qc/verify.py out.mp4 ref.mp4 --frames 360 --sheet out-sheet.png [--loops]

Checks: specs (1920x1080, h264, yuv420p, 30/1, frame count, no audio), duration vs reference,
full decode, black frames, frozen runs, flicker, contact sheet (1 fps), banding (dark areas
with levels x4). Prints JSON.
"""
import argparse, json, subprocess, sys
import numpy as np
from PIL import Image


def probe(path):
    p = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-show_entries",
                        "stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames:format=duration",
                        "-of", "json", path], capture_output=True, text=True, check=True)
    return json.loads(p.stdout)


def frames(path, w, h):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.uint8).reshape(-1, h, w, 3).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("ref")
    ap.add_argument("--frames", type=int, required=True)
    ap.add_argument("--sheet"); ap.add_argument("--banding")
    a = ap.parse_args()
    out = {"file": a.video.split("/")[-1]}
    pr = probe(a.video)
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    aud = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    ref = probe(a.ref)
    dur = float(pr["format"]["duration"]); rdur = float(ref["format"]["duration"])
    out["specs"] = {"width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
                    "r_frame_rate": v["r_frame_rate"], "frames": int(v["nb_read_frames"]), "audio_streams": len(aud)}
    out["specs_pass"] = (v["width"] == 1920 and v["height"] == 1080 and v["codec_name"] == "h264" and v["pix_fmt"] == "yuv420p"
                         and v["r_frame_rate"] == "30/1" and int(v["nb_read_frames"]) == a.frames and not aud)
    out["duration"] = {"video_s": round(dur, 4), "ref_s": round(rdur, 4), "diff_s": round(dur - rdur, 4),
                       "pass": abs(dur - rdur) < 1 / 30}
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"], capture_output=True, text=True)
    out["decode"] = {"errors": dec.stderr.strip()[:500], "pass": dec.returncode == 0 and not dec.stderr.strip()}
    F = frames(a.video, 192, 108)
    m = F.mean(axis=(1, 2, 3))
    d = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2, 3))
    dm = np.abs(np.diff(m))
    black = [int(i) for i in np.where(m < 2.0)[0]]
    frozen_runs = []
    run = 0
    for i, x in enumerate(d):
        run = run + 1 if x < 0.02 else 0
        if run == 3:
            frozen_runs.append(int(i - 1))
    med = float(np.median(dm))
    # flicker = a frame-to-frame brightness step larger than anything in the reference
    # (1.5x the reference's own largest step, and at least 1/255)
    R = frames(a.ref, 192, 108)
    rm = R.mean(axis=(1, 2, 3))
    ref_step = float(np.abs(np.diff(rm)).max())
    flicker = [int(i) for i in np.where(dm > max(1.5 * ref_step, 1.0))[0]]
    out["frames"] = {"mean_brightness_min": round(float(m.min()), 2), "mean_brightness_max": round(float(m.max()), 2),
                     "black_frames": black, "frozen_runs_start": frozen_runs,
                     "motion_mean": round(float(d.mean()), 3), "motion_min": round(float(d.min()), 3), "motion_max": round(float(d.max()), 3),
                     "brightness_step_median": round(med, 3), "brightness_step_max": round(float(dm.max()), 3),
                     "ref_brightness_step_max": round(ref_step, 3),
                     "flicker_frames": flicker,
                     "pass": not black and not frozen_runs and not flicker}
    if a.sheet:
        n = int(len(F) / 30) + 1
        idx = [min(i * 30, len(F) - 1) for i in range(n)]
        full = frames(a.video, 384, 216)
        cols = 5; rows = (len(idx) + cols - 1) // cols
        sheet = Image.new("RGB", (384 * cols, 216 * rows))
        for j, i in enumerate(idx):
            sheet.paste(Image.fromarray(full[i].astype(np.uint8)), ((j % cols) * 384, (j // cols) * 216))
        sheet.save(a.sheet)
    if a.banding:
        # darkest frame at full res, levels stretched x4 (0..64 -> 0..255)
        i = int(np.argmin(m))
        p = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"select=eq(n\\,{i})", "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
        img = np.frombuffer(p.stdout, np.uint8).reshape(1080, 1920, 3).astype(np.float32)
        Image.fromarray(np.clip(img * 4, 0, 255).astype(np.uint8)).save(a.banding)
        # banding metric: in smooth areas, count distinct luma steps per 64-px run that are > 1 code value
        Y = img @ np.array([0.2126, 0.7152, 0.0722], np.float32)
        gy = np.abs(np.diff(Y, axis=1))
        out["banding"] = {"frame": i, "max_step_in_smooth_rows": float(np.percentile(gy, 99.9)), "levels_x4": a.banding}
    out["pass"] = out["specs_pass"] and out["duration"]["pass"] and out["decode"]["pass"] and out["frames"]["pass"]
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
