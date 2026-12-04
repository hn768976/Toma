#!/usr/bin/env python3
"""verify.py <video.mp4> <reference.mp4> <out-dir> [--skip measure1,measure2]

Step-8 technical checks for one final video:
  specs (ffprobe), duration vs reference, full decode, per-frame scan (black, frozen,
  flicker), contact sheet (1 frame/s), look over time (measure-look on 5 frames vs the
  same moments of the reference), and a levels-stretched (x4) dark-area crop for banding.
Writes <out-dir>/<name>-verify.json, -contact.png and -banding.png.
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util

spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

EXPECT_FRAMES = 152


def probe(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_frames,duration:format=duration",
         "-of", "json", path], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def frames(path, w=192, h=108):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float64)


def grab(path, t, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.4f}", "-i", path, "-frames:v", "1", out], check=True)


def main():
    vid, ref, outdir = sys.argv[1:4]
    skip = []
    if "--skip" in sys.argv:
        skip = sys.argv[sys.argv.index("--skip") + 1].split(",")
    os.makedirs(outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(vid))[0]
    res = {"file": os.path.basename(vid)}

    p = probe(vid)
    vs = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    aud = [s for s in p["streams"] if s["codec_type"] == "audio"]
    rp = probe(ref)
    ref_dur = float(rp["format"]["duration"])
    ref_v = [s for s in rp["streams"] if s["codec_type"] == "video"][0]
    nb = int(vs.get("nb_frames", 0))
    dur = float(vs.get("duration", p["format"]["duration"]))
    res["specs"] = {
        "width": vs["width"], "height": vs["height"], "codec": vs["codec_name"], "pix_fmt": vs["pix_fmt"],
        "r_frame_rate": vs["r_frame_rate"], "nb_frames": nb, "audio_streams": len(aud),
    }
    res["specs_pass"] = (vs["width"], vs["height"], vs["codec_name"], vs["pix_fmt"], vs["r_frame_rate"], nb, len(aud)) == (
        1920, 1080, "h264", "yuv420p", "30/1", EXPECT_FRAMES, 0)
    ref_video_dur = float(ref_v.get("duration", ref_dur))
    res["duration"] = {"video_s": round(dur, 4), "reference_s": round(ref_video_dur, 4), "diff_s": round(dur - ref_video_dur, 4)}
    res["duration_pass"] = abs(dur - ref_video_dur) < 1 / 30

    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-f", "null", "-"], capture_output=True, text=True)
    res["decode_errors"] = dec.stderr.strip()[:500]
    res["decode_pass"] = dec.returncode == 0 and not dec.stderr.strip()

    F = frames(vid)
    L = F @ np.array([0.2126, 0.7152, 0.0722])
    means = L.mean(axis=(1, 2))
    d = np.abs(np.diff(L, axis=0)).mean(axis=(1, 2))
    dmean = np.diff(means)
    R = frames(ref)
    RL = (R @ np.array([0.2126, 0.7152, 0.0722]))
    rmeans = RL.mean(axis=(1, 2))
    rd = np.abs(np.diff(RL, axis=0)).mean(axis=(1, 2))
    rd = rd[rd > 0.05]  # reference is 60 fps with duplicated frames
    res["scan"] = {
        "frames": int(len(L)),
        "min_mean_luma": round(float(means.min()), 2),
        "black_frames": int((means < 5).sum()),
        "frozen_frames(diff<0.02)": int((d < 0.02).sum()),
        "max_frame_diff": round(float(d.max()), 3),
        "median_frame_diff": round(float(np.median(d)), 3),
        "max_abs_mean_luma_jump": round(float(np.abs(dmean).max()), 3),
        "reference_max_mean_luma_jump_60fps(excluding end card)": round(float(np.abs(np.diff(rmeans[:-2])).max()), 3),
    }
    res["scan_pass"] = res["scan"]["black_frames"] == 0 and res["scan"]["frozen_frames(diff<0.02)"] == 0 and res["scan"]["max_abs_mean_luma_jump"] < 4.0

    # contact sheet, one frame per second (0..5 s)
    tiles = []
    for t in [0, 1, 2, 3, 4, 5]:
        fp = os.path.join(outdir, f"_{name}_{t}.png")
        grab(vid, min(t, 151 / 30), fp)
        tiles.append(Image.open(fp).convert("RGB").resize((480, 270)))
        os.remove(fp)
    sheet = Image.new("RGB", (480 * 3, 270 * 2))
    for i, im in enumerate(tiles):
        sheet.paste(im, ((i % 3) * 480, (i // 3) * 270))
    sheet.save(os.path.join(outdir, f"{name}-contact.png"))

    # look over time: 5 moments
    look = {}
    fails = {}
    for f in [0, 38, 76, 113, 150]:
        t = f / 30
        a = os.path.join(outdir, f"_{name}_v{f}.png")
        b = os.path.join(outdir, f"_{name}_r{f}.png")
        grab(vid, t, a)
        grab(ref, t, b)
        mv, mr = ml.measure(a), ml.measure(b)
        rows = ml.compare(mr, mv, skip)
        look[f] = {k: {"ref": rv, "video": tv, "diff": round(dd, 3), "ok": ok} for k, rv, tv, dd, ok in rows}
        fails[f] = [k for k, _, _, _, ok in rows if not ok]
        os.remove(a)
        os.remove(b)
    res["look_over_time"] = look
    res["look_fails_per_frame"] = fails
    # mean over the 5 moments
    keys = list(look[0].keys())
    meanrows = {}
    for k in keys:
        rv = float(np.mean([look[f][k]["ref"] for f in look]))
        tv = float(np.mean([look[f][k]["video"] for f in look]))
        if k.startswith("hue_"):
            rv = ml.circ_mean_deg(np.array([look[f][k]["ref"] for f in look]), np.ones(5))
            tv = ml.circ_mean_deg(np.array([look[f][k]["video"] for f in look]), np.ones(5))
        meanrows[k] = (rv, tv)
    mrows = ml.compare({k: v[0] for k, v in meanrows.items()}, {k: v[1] for k, v in meanrows.items()}, skip)
    res["look_mean"] = {k: {"ref": round(rv, 3), "video": round(tv, 3), "diff": round(dd, 3), "ok": ok} for k, rv, tv, dd, ok in mrows}
    res["look_mean_passed"] = f"{sum(r[4] for r in mrows)}/{len(mrows)}"

    # banding: darkest 1/4-frame region, levels stretched x4 around its mean
    fp = os.path.join(outdir, f"_{name}_band.png")
    grab(vid, 76 / 30, fp)
    im = np.asarray(Image.open(fp).convert("RGB")).astype(np.float64)
    os.remove(fp)
    Hh, Ww = im.shape[:2]
    best = None
    for y0 in range(0, Hh - Hh // 2 + 1, Hh // 4):
        for x0 in range(0, Ww - Ww // 2 + 1, Ww // 4):
            c = im[y0:y0 + Hh // 2, x0:x0 + Ww // 2]
            m = c.mean()
            if best is None or m < best[0]:
                best = (m, y0, x0)
    _, y0, x0 = best
    crop = im[y0:y0 + Hh // 2, x0:x0 + Ww // 2]
    st = np.clip((crop - crop.mean(axis=(0, 1))) * 4 + 128, 0, 255).astype(np.uint8)
    Image.fromarray(st).save(os.path.join(outdir, f"{name}-banding.png"))
    # step detector: histogram of the stretched luma should have no large empty gaps
    lum = crop @ np.array([0.2126, 0.7152, 0.0722])
    h, _ = np.histogram(lum, bins=np.arange(lum.min(), lum.max() + 1, 1))
    res["banding"] = {"crop_xy": [int(x0), int(y0)], "distinct_levels": int((h > 0).sum()), "empty_level_gaps": int((h == 0).sum())}

    json.dump(res, open(os.path.join(outdir, f"{name}-verify.json"), "w"), indent=1)
    print(json.dumps({k: res[k] for k in ["file", "specs", "specs_pass", "duration", "duration_pass", "decode_pass", "scan", "scan_pass", "look_mean_passed", "look_fails_per_frame", "banding"]}, indent=1))


if __name__ == "__main__":
    main()
