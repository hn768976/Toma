#!/usr/bin/env python3
"""Step-8 checks for one rendered video against its reference.

usage: qc-video.py VIDEO REFERENCE OUTDIR [--frames N] [--json out.json]

Writes OUTDIR/<name>-sheet.png (contact sheet), OUTDIR/<name>-band.png (levels ×4)
and prints a JSON dict of results:
  spec      ffprobe: width/height/codec/pix_fmt/fps/frame count/audio streams
  duration  video vs reference duration, difference in frames
  decode    errors from a full ffmpeg decode (empty = clean)
  scan      black frames, frozen runs, flicker spikes (luma per frame)
  banding   longest run of identical values inside smooth dark gradients (×4 stretched image)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image


def sh(*a):
    return subprocess.run(a, capture_output=True, text=True)


def probe(path):
    r = sh("ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path)
    return json.loads(r.stdout)


def frames_gray(path, w, h):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area,format=rgb24",
                        "-f", "rawvideo", "-"], capture_output=True)
    a = np.frombuffer(r.stdout, np.uint8)
    return a.reshape(-1, h, w, 3)


def main():
    video, ref, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    name = Path(video).stem
    res = {"video": Path(video).name}

    p = probe(video)
    vs = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    aud = [s for s in p["streams"] if s["codec_type"] == "audio"]
    res["spec"] = dict(width=vs["width"], height=vs["height"], codec=vs["codec_name"], pix_fmt=vs["pix_fmt"],
                       fps=vs["r_frame_rate"], avg_fps=vs["avg_frame_rate"], frames=int(vs["nb_read_frames"]),
                       audio_streams=len(aud), profile=vs.get("profile"))
    pr = probe(ref)
    rvs = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    rd, vd = float(pr["format"]["duration"]), float(p["format"]["duration"])
    res["duration"] = dict(video_s=vd, reference_s=rd, reference_frames=int(rvs["nb_read_frames"]),
                           diff_frames=round((vd - rd) * 30, 3))

    r = sh("ffmpeg", "-v", "error", "-i", video, "-f", "null", "-")
    res["decode"] = r.stderr.strip()

    fr = frames_gray(video, 320, 180).astype(np.float32)
    luma = (fr @ np.array([0.2126, 0.7152, 0.0722], np.float32)) / 255.0
    mean = luma.mean(axis=(1, 2))
    diffs = np.abs(np.diff(luma, axis=0)).mean(axis=(1, 2))
    black = [int(i) for i in np.where(luma.max(axis=(1, 2)) < 0.02)[0]]
    frozen, run = [], 0
    for i, d in enumerate(diffs):
        run = run + 1 if d < 1e-4 else 0
        if run == 2:
            frozen.append(i - 1)
    # flicker: a frame whose mean luma departs from both neighbours in the same direction
    # by much more than the typical frame-to-frame change
    dm = np.diff(mean)
    typ = np.median(np.abs(dm)) + 1e-6
    flick = [int(i + 1) for i in range(len(dm) - 1)
             if np.sign(dm[i]) != np.sign(dm[i + 1]) and min(abs(dm[i]), abs(dm[i + 1])) > 8 * typ
             and min(abs(dm[i]), abs(dm[i + 1])) > 0.01]
    # holes: near-black pixels surrounded by bright light (e.g. a NaN/overflow block smeared by bloom)
    holes = []
    for i in range(len(luma)):
        y = luma[i]
        k = 9
        pad = np.pad(y, k, mode="edge")
        c = np.cumsum(np.cumsum(pad, 0), 1)
        box = (c[2 * k:, 2 * k:] - c[:-2 * k, 2 * k:] - c[2 * k:, :-2 * k] + c[:-2 * k, :-2 * k]) / (2 * k) ** 2
        box = box[: y.shape[0], : y.shape[1]]
        bad = (y < 0.04) & (box > 0.45)
        if bad.sum() > 4:
            holes.append(int(i))
    # wrap-around step (last -> first): should look like any other step for a loop
    wrap = float(np.abs(luma[0] - luma[-1]).mean())
    res["scan"] = dict(black_frames=black, dark_hole_frames=holes, frozen_runs_start=frozen, flicker_frames=flick,
                       mean_luma_min=float(mean.min()), mean_luma_max=float(mean.max()),
                       step_median=float(np.median(diffs)), step_max=float(diffs.max()),
                       wrap_step_last_to_first=wrap)

    # contact sheet: 16 evenly spaced frames
    n = len(fr)
    idx = np.linspace(0, n - 1, 16).round().astype(int)
    full = frames_gray(video, 480, 270)
    sheet = Image.new("RGB", (480 * 4 + 12, 270 * 4 + 12), (40, 40, 40))
    for t, i in enumerate(idx):
        sheet.paste(Image.fromarray(full[i]), ((t % 4) * 484, (t // 4) * 274))
    sheet.save(out / f"{name}-sheet.png")

    # banding: full-res middle frame, stretch the darkest 25% of the range ×4
    mid = n // 2
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", video, "-vf", f"select=eq(n\\,{mid}),format=rgb24",
                        "-frames:v", "1", "-f", "rawvideo", "-"], capture_output=True)
    img = np.frombuffer(r.stdout, np.uint8).reshape(vs["height"], vs["width"], 3)
    y = img.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    st = np.clip(img.astype(np.float32) * 4, 0, 255).astype(np.uint8)
    Image.fromarray(st).save(out / f"{name}-band.png")
    # smooth, dark, non-black regions: gentle gradient, 3..64 levels
    gy, gx = np.gradient(y)
    g = np.hypot(gx, gy)
    smooth = (g < 1.0) & (y > 3) & (y < 64)
    longest, steps = 0, 0
    yi = np.round(y).astype(int)
    for row in range(0, y.shape[0], 8):
        m, v = smooth[row], yi[row]
        runlen = 0
        for x in range(1, y.shape[1]):
            if m[x] and m[x - 1] and v[x] == v[x - 1]:
                runlen += 1
                longest = max(longest, runlen)
            else:
                if m[x] and m[x - 1] and runlen > 30:
                    steps += 1
                runlen = 0
    res["banding"] = dict(frame=int(mid), smooth_dark_fraction=float(smooth.mean()),
                          longest_flat_run_px=int(longest), long_flat_runs_ending_in_step=int(steps))
    s = json.dumps(res, indent=1)
    print(s)
    if "--json" in sys.argv:
        Path(sys.argv[sys.argv.index("--json") + 1]).write_text(s)


if __name__ == "__main__":
    main()
