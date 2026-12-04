#!/usr/bin/env python3
"""verify.py - step 8A technical checks for one rendered video against its reference.

Usage: python3 verify.py VIDEO.mp4 REFERENCE.mp4 OUTDIR [--skip-hue]

Checks: ffprobe specs, duration vs reference, full decode, per-frame scan (black
frames, frozen runs, flicker), contact sheet (1 frame/s), look over time
(measure-look on 5 frames vs the reference) and a x4 levels-stretched view of
the darkest frame regions for banding. Writes OUTDIR/<name>-verify.json and
prints a summary.
"""
import json, os, subprocess, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util
spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def gray_frames(path, w=320, h=180):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo",
                          "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.float32)


def scan(frames):
    means = frames.mean((1, 2))
    d = np.abs(np.diff(frames, axis=0)).mean((1, 2))
    return means, d


def main():
    vid, ref, outdir = sys.argv[1:4]
    skip_hue = "--skip-hue" in sys.argv
    os.makedirs(outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(vid))[0]
    res = {"file": os.path.basename(vid)}

    # 1. specs
    p = probe(vid); pr = probe(ref)
    v = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    rv = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    res["specs"] = {
        "width": v["width"], "height": v["height"], "codec": v["codec_name"], "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"], "nb_frames": int(v.get("nb_frames", 0)),
        "audio_streams": sum(1 for s in p["streams"] if s["codec_type"] == "audio"),
    }
    s = res["specs"]
    res["specs_pass"] = (s["width"] == 1920 and s["height"] == 1080 and s["codec"] == "h264" and s["pix_fmt"] == "yuv420p"
                         and s["r_frame_rate"] == "30/1" and s["nb_frames"] == 300 and s["audio_streams"] == 0)
    # 2. duration
    dur = float(p["format"]["duration"]); rdur = float(pr["format"]["duration"])
    res["duration"] = {"video": dur, "reference": rdur, "diff_s": round(dur - rdur, 4)}
    res["duration_pass"] = abs(dur - rdur) <= 1 / 30 + 1e-6
    # 3. decode
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", vid, "-f", "null", "-"], capture_output=True, text=True)
    res["decode_errors"] = dec.stderr.strip()
    res["decode_pass"] = dec.returncode == 0 and not dec.stderr.strip()
    # 4. frame scan
    f = gray_frames(vid); rf = gray_frames(ref)
    m, d = scan(f); rm, rd = scan(rf)
    black = [int(i) for i in np.where(m < 1.0)[0]]
    ref_black = bool((rm < 1.0).any())
    frozen, run = [], 0
    for i, x in enumerate(d):
        run = run + 1 if x < 0.02 else 0
        if run == 5:
            frozen.append(i - 3)
    jumps = np.abs(np.diff(m))
    # flicker: frame-to-frame mean jumps far above what the reference ever does
    lim = max(3.0, float(np.abs(np.diff(rm)).max()) * 1.5)
    flick = [int(i) for i in np.where(jumps > lim)[0]]
    res["scan"] = {
        "mean_min": round(float(m.min()), 2), "mean_max": round(float(m.max()), 2),
        "ref_mean_min": round(float(rm.min()), 2), "ref_mean_max": round(float(rm.max()), 2),
        "black_frames": black, "frozen_runs_start": frozen,
        "max_mean_jump": round(float(jumps.max()), 3), "ref_max_mean_jump": round(float(np.abs(np.diff(rm)).max()), 3),
        "flicker_frames": flick,
        "median_motion": round(float(np.median(d)), 3), "ref_median_motion": round(float(np.median(rd)), 3),
    }
    res["scan_pass"] = (not black or ref_black) and not frozen and not flick
    # contact sheet
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", vid, "-vf", "fps=1,scale=384:-1,tile=5x2", "-frames:v", "1",
                    os.path.join(outdir, f"{name}-contact.png")], check=True)
    # 7. look over time
    times = [0.5, 2.5, 5.0, 7.5, 9.5]
    look = {}
    worst = []
    keys = ["lum_p5", "lum_p50", "lum_p95", "lum_mean", "contrast_top", "contrast_mid", "contrast_bot", "detail_lapvar",
            "vignette_ratio", "sat_mean", "hue_mids", "hue_highlights"]
    for t in times:
        a = ml.measure(ml.video_frame(ref, t)); b = ml.measure(ml.video_frame(vid, t))
        row = {}
        for k in keys:
            if skip_hue and (k.startswith("hue") or k == "sat_mean"):
                continue
            r, x = a[k], b[k]
            if r is None or x is None:
                row[k] = [r, x, None]; continue
            if k.startswith("hue"):
                dd = (x - r + 180) % 360 - 180
                row[k] = [r, x, round(dd, 1)]
            else:
                dd = (x - r) / r * 100 if abs(r) > 1e-9 else 0.0
                row[k] = [r, x, round(dd, 1)]
        look[str(t)] = row
    res["look_over_time"] = look
    # 8. banding view: darkest-region crop of the middle frame, levels x4
    from PIL import Image
    im = ml.video_frame(vid, 5.0).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    st = np.clip(a * 4, 0, 255).astype(np.uint8)
    Image.fromarray(st).resize((960, 540), Image.LANCZOS).save(os.path.join(outdir, f"{name}-levels-x4.png"))
    json.dump(res, open(os.path.join(outdir, f"{name}-verify.json"), "w"), indent=1)
    print(json.dumps({k: res[k] for k in ["specs", "specs_pass", "duration", "duration_pass", "decode_pass", "scan", "scan_pass"]}, indent=1))
    print("look over time (ref, ours, diff%/deg):")
    for t, row in look.items():
        print(" ", t, {k: v[2] for k, v in row.items()})


if __name__ == "__main__":
    main()
