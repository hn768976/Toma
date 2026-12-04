#!/usr/bin/env python3
"""Step-8 checks for one rendered video.

usage: qc_video.py VIDEO --frames N --outdir DIR [--ref REF.mp4 --measure path/to/measure-look.py]

Writes DIR/<name>-qc.json, DIR/<name>-contact.png, DIR/<name>-banding.png and,
with --ref, DIR/<name>-look-over-time.txt. Prints a one-line summary.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image


def sh(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def probe(path):
    out = sh(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path])
    j = json.loads(out.stdout)
    v = [s for s in j["streams"] if s["codec_type"] == "video"][0]
    audio = [s for s in j["streams"] if s["codec_type"] == "audio"]
    return {
        "width": v["width"],
        "height": v["height"],
        "codec": v["codec_name"],
        "pix_fmt": v["pix_fmt"],
        "r_frame_rate": v["r_frame_rate"],
        "avg_frame_rate": v["avg_frame_rate"],
        "frames": int(v["nb_read_frames"]),
        "duration_s": float(j["format"]["duration"]),
        "video_duration_s": float(v.get("duration", j["format"]["duration"])),
        "audio_streams": len(audio),
    }


def frames_small(path, w=192, h=108):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8)
    return a.reshape(-1, h, w, 3).astype(np.float32) / 255.0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--frames", type=int, required=True)
    ap.add_argument("--outdir", required=True)
    ap.add_argument("--ref")
    ap.add_argument("--measure")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.video))[0]
    res = {"file": os.path.basename(a.video), "probe": probe(a.video)}
    p = res["probe"]
    exp_dur = a.frames / 30.0
    res["checks"] = {
        "resolution_1920x1080": p["width"] == 1920 and p["height"] == 1080,
        "codec_h264": p["codec"] == "h264",
        "pix_fmt_yuv420p": p["pix_fmt"] == "yuv420p",
        "fps_30_1": p["r_frame_rate"] == "30/1",
        "frame_count": p["frames"] == a.frames,
        "no_audio": p["audio_streams"] == 0,
        "duration_within_1_frame": abs(p["video_duration_s"] - exp_dur) <= 1 / 30 + 1e-6,
    }
    dec = sh(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"])
    res["decode_errors"] = dec.stderr.strip()
    res["checks"]["full_decode_clean"] = dec.returncode == 0 and dec.stderr.strip() == ""

    fr = frames_small(a.video)
    lum = fr @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    means = lum.reshape(len(lum), -1).mean(1)
    black = [int(i) for i in np.where(means < 0.02)[0]]
    diffs = np.abs(np.diff(lum, axis=0)).reshape(len(lum) - 1, -1).mean(1) * 255
    # frozen run: consecutive frames with (almost) no change
    frozen, run, longest = [], 0, 0
    for i, d in enumerate(diffs):
        if d < 0.05:
            run += 1
            longest = max(longest, run)
        else:
            if run >= 2:
                frozen.append([i - run + 1, i])
            run = 0
    if run >= 2:
        frozen.append([len(diffs) - run + 1, len(diffs)])
    # flicker: mean-luminance jump far above its local trend
    dm = np.diff(means) * 255
    med = np.median(np.abs(dm)) + 1e-6
    flick = [int(i + 1) for i in np.where(np.abs(dm - np.convolve(dm, np.ones(5) / 5, mode="same")) > max(1.5, 6 * med))[0]]
    res["frame_scan"] = {
        "black_frames": black,
        "frozen_runs": frozen,
        "longest_static_run": longest,
        "flicker_frames": flick,
        "mean_luma_min": float(means.min()),
        "mean_luma_max": float(means.max()),
        "mean_abs_frame_diff_255": float(diffs.mean()),
        "max_abs_frame_diff_255": float(diffs.max()),
    }
    res["checks"]["no_black_frames"] = not black
    res["checks"]["no_frozen_runs"] = not frozen
    res["checks"]["no_flicker"] = not flick

    # contact sheet: 12 frames, 4x3
    n = p["frames"]
    idx = [round(i * (n - 1) / 11) for i in range(12)]
    tiles = []
    for i in idx:
        out = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"select=eq(n\\,{i}),scale=480:270", "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
        tiles.append(Image.open(__import__("io").BytesIO(out)).convert("RGB"))
    sheet = Image.new("RGB", (480 * 4, 270 * 3))
    for k, t in enumerate(tiles):
        sheet.paste(t, ((k % 4) * 480, (k // 4) * 270))
    sheet.save(os.path.join(a.outdir, f"{name}-contact.png"))

    # banding: middle frame, levels x4 around its median, plus a smooth-area histogram gap check
    mid = n // 2
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-vf", f"select=eq(n\\,{mid})", "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True).stdout
    im = np.asarray(Image.open(__import__("io").BytesIO(out)).convert("RGB")).astype(np.float32)
    m = np.median(im, axis=(0, 1))
    lev = np.clip((im - m) * 4 + 128, 0, 255).astype(np.uint8)
    Image.fromarray(lev).resize((960, 540), Image.LANCZOS).save(os.path.join(a.outdir, f"{name}-banding.png"))
    g = im.mean(2)
    # flat regions: local gradient tiny; count distinct levels vs span (gaps => banding steps)
    gy, gx = np.gradient(g)
    flat = (np.abs(gx) + np.abs(gy)) < 1.5
    vals = g[flat].round().astype(int)
    if len(vals):
        lo, hi = np.percentile(vals, 2), np.percentile(vals, 98)
        used = np.unique(vals[(vals >= lo) & (vals <= hi)])
        res["banding"] = {"flat_fraction": float(flat.mean()), "levels_used": int(len(used)), "levels_span": int(hi - lo + 1)}
        res["checks"]["no_banding_gaps"] = bool(len(used) >= 0.9 * (hi - lo + 1))

    if a.ref and a.measure:
        times = ",".join(f"{min(t, (a.frames - 1.5) / 30):.3f}" for t in np.linspace(0, exp_dur - 1 / 30, 5))
        r = sh([sys.executable, a.measure, "--video", a.ref, "--times", times])
        if r.returncode or not r.stdout.strip():
            raise SystemExit("measure failed on reference: " + r.stderr[-500:])
        mn = sh([sys.executable, a.measure, "--video", a.video, "--times", times])
        res["look_times"] = times
        with open(os.path.join(a.outdir, f"{name}-look-over-time.json"), "w") as f:
            json.dump({"ref": json.loads(r.stdout), "mine": json.loads(mn.stdout)}, f, indent=1)

    with open(os.path.join(a.outdir, f"{name}-qc.json"), "w") as f:
        json.dump(res, f, indent=1)
    ok = all(res["checks"].values())
    print(name, "ALL OK" if ok else "FAIL", {k: v for k, v in res["checks"].items() if not v})


if __name__ == "__main__":
    main()
