#!/usr/bin/env python3
"""Technical QC of a rendered video.

usage: qc-video.py VIDEO.mp4 --frames N --outdir DIR [--loop]

Checks:
  * ffprobe: width/height, codec, pix_fmt, r_frame_rate, frame count, duration, audio streams
  * full decode with `-xerror` (any decode error fails)
  * frame scan on a 480x270 luma proxy: black frames, blank (flat) frames, freezes, flicker
  * 1 fps contact sheet (DIR/<name>-sheet.png)
  * banding: three frames with levels x4 (DIR/<name>-levels4-<t>.png) and a banding score
    (fraction of a smooth region's 1-px steps that are exactly one code value wide plateaus)
  * loop check (first vs last frame difference) when --loop is given
Writes a JSON summary to stdout.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def decode_errors(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-xerror", "-i", path, "-f", "null", "-"], capture_output=True, text=True)
    return r.returncode, r.stderr.strip()


def luma_frames(path, w=480, h=270):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area,format=gray", "-f", "rawvideo", "-"],
                       capture_output=True, check=True)
    a = np.frombuffer(p.stdout, np.uint8)
    return a.reshape(-1, h, w).astype(np.float32) / 255.0


def frame_at(path, t, out=None):
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.4f}", "-i", path, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"],
                       capture_output=True, check=True)
    from io import BytesIO
    im = Image.open(BytesIO(p.stdout)).convert("RGB")
    if out:
        im.save(out)
    return np.asarray(im).astype(np.float32) / 255.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--frames", type=int, required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--loop", action="store_true")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.video))[0]
    res = {"file": os.path.basename(a.video)}

    pr = probe(a.video)
    v = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    aud = [s for s in pr["streams"] if s["codec_type"] == "audio"]
    res["probe"] = {
        "width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"], "nb_read_frames": int(v.get("nb_read_frames", -1)),
        "duration": float(pr["format"]["duration"]), "audio_streams": len(aud),
    }
    pb = res["probe"]
    res["spec_ok"] = (pb["width"] == 1920 and pb["height"] == 1080 and pb["codec"] == "h264" and pb["pix_fmt"] == "yuv420p"
                      and pb["r_frame_rate"] == "30/1" and pb["nb_read_frames"] == a.frames and pb["audio_streams"] == 0)
    res["duration_expected"] = round(a.frames / 30, 4)
    res["duration_ok"] = abs(pb["duration"] - a.frames / 30) <= 1 / 30 + 1e-6

    code, err = decode_errors(a.video)
    res["decode_ok"] = code == 0 and err == ""
    res["decode_stderr"] = err[:500]

    L = luma_frames(a.video)
    mean = L.mean(axis=(1, 2))
    std = L.std(axis=(1, 2))
    d = np.abs(np.diff(L, axis=0)).mean(axis=(1, 2))
    dm = np.diff(mean)
    res["frames_scanned"] = int(L.shape[0])
    res["black_frames"] = [int(i) for i in np.where(mean < 0.01)[0]]
    res["blank_frames"] = [int(i) for i in np.where(std < 0.004)[0]]
    # freeze: runs of >= 3 consecutive identical frames (mean abs diff below 1e-5)
    frz, run = [], 0
    for i, x in enumerate(d):
        run = run + 1 if x < 1e-5 else 0
        if run == 2:
            frz.append(int(i - 1))
    res["freeze_starts"] = frz
    # flicker: brightness jumps up and straight back down (or vice versa) by > 2% in consecutive frames
    fl = [int(i + 1) for i in range(len(dm) - 1) if dm[i] * dm[i + 1] < 0 and min(abs(dm[i]), abs(dm[i + 1])) > 0.02]
    res["flicker_frames"] = fl
    res["max_abs_delta_mean"] = round(float(np.abs(dm).max()), 4)
    res["median_frame_diff"] = round(float(np.median(d)), 5)
    res["scan_ok"] = not res["black_frames"] and not res["blank_frames"] and not frz and not fl

    # contact sheet, 1 fps
    sheet = os.path.join(a.outdir, f"{name}-sheet.png")
    n = int(np.ceil(a.frames / 30))
    cols = 6
    rows = int(np.ceil(n / cols))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.video, "-vf", f"fps=1,scale=320:-1,tile={cols}x{rows}:padding=4", "-frames:v", "1", sheet], check=True)
    res["contact_sheet"] = sheet

    # banding: levels x4 on three frames
    dur = a.frames / 30
    bands = {}
    for t in (dur * 0.1, dur * 0.5, dur * 0.9):
        f = frame_at(a.video, t)
        lv = np.clip(f * 4.0, 0, 1)  # levels x4: the darkest quarter stretched to full range
        Image.fromarray((lv * 255).astype(np.uint8)).save(os.path.join(a.outdir, f"{name}-levels4-{t:.1f}s.png"))
        # banding score: in smooth regions (low local gradient), fraction of rows whose 8-bit luma has
        # long flat plateaus (>= 24 px) ending in a 1-code step: a typical sign of quantisation banding
        y = (f @ np.array([0.2126, 0.7152, 0.0722])) * 255
        gx = np.abs(np.diff(y, axis=1))
        smooth = gx < 1.5
        plate = 0
        total = 0
        for row in range(0, y.shape[0], 8):
            r = np.round(y[row])
            s = smooth[row]
            runlen = 0
            for i in range(1, len(r)):
                if r[i] == r[i - 1] and s[i - 1]:
                    runlen += 1
                else:
                    if abs(r[i] - r[i - 1]) == 1 and runlen >= 24:
                        plate += 1
                    total += 1 if runlen >= 4 else 0
                    runlen = 0
        bands[f"{t:.1f}s"] = round(plate / max(total, 1), 4)
    res["banding_plateau_fraction"] = bands

    if a.loop:
        f0 = frame_at(a.video, 0)
        f1 = frame_at(a.video, dur - 1 / 30)
        res["loop_first_last_mad"] = round(float(np.abs(f0 - f1).mean()), 4)

    print(json.dumps(res, indent=1))


if __name__ == "__main__":
    main()
