#!/usr/bin/env python3
"""Step-8 technical checks for one rendered video (numpy + Pillow + ffmpeg/ffprobe).

  python3 qc/verify.py VIDEO REF OUTDIR --name NAME --times 1.5,3,6,9,10.5 \
      [--exclude x0,y0,x1,y1] [--ref-look ref/look.json]

Writes OUTDIR/NAME-checks.json, NAME-contact.png, NAME-banding.png and
NAME-look-<t>.json. Prints a summary.
"""
import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def probe(path):
    r = sh(["ffprobe", "-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", path])
    return json.loads(r.stdout)


def gray_frames(path, w=160, h=90):
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", f"scale={w}:{h}:flags=area", "-pix_fmt", "gray", "-f", "rawvideo", "-"],
        capture_output=True,
    )
    a = np.frombuffer(r.stdout, np.uint8)
    return a.reshape(-1, h, w).astype(np.float32) / 255.0


def frame_at(path, t, size=None):
    vf = ["-vf", f"scale={size}:flags=lanczos"] if size else []
    r = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{t:.4f}", "-i", path, "-frames:v", "1", *vf, "-f", "image2pipe", "-vcodec", "png", "-"],
        capture_output=True,
    )
    from io import BytesIO

    return Image.open(BytesIO(r.stdout)).convert("RGB")


def runs(mask, fps):
    out, start = [], None
    for i, m in enumerate(list(mask) + [False]):
        if m and start is None:
            start = i
        if not m and start is not None:
            out.append([round(start / fps, 3), round(i / fps, 3), i - start])
            start = None
    return out


def scan(path, fps):
    g = gray_frames(path)
    mean = g.mean(axis=(1, 2))
    black = mean < 0.01
    d = np.abs(np.diff(g, axis=0)).mean(axis=(1, 2))
    frozen = np.concatenate([[False], (d < 0.0004) & ~black[1:]])
    dm = np.abs(np.diff(mean))
    return {
        "frames": int(len(g)),
        "black_runs_s": runs(black, fps),
        "frozen_runs_s": [r for r in runs(frozen, fps) if r[2] >= 3],
        "max_abs_dmean": float(dm.max()) if len(dm) else 0.0,
        "flicker_events_dmean_gt_0.02": int((dm > 0.02).sum()),
        "flicker_times_s": [round((i + 1) / fps, 2) for i in np.where(dm > 0.02)[0]][:40],
        "mean_luma_curve": [round(float(x), 4) for x in mean[:: max(1, int(fps // 2))]],
    }


def contact(path, dur, out, n=16, cols=4):
    ts = [dur * (i + 0.5) / n for i in range(n)]
    ims = [frame_at(path, t, "480:270") for t in ts]
    w, h = ims[0].size
    sheet = Image.new("RGB", (w * cols, h * ((n + cols - 1) // cols)))
    for i, im in enumerate(ims):
        sheet.paste(im, ((i % cols) * w, (i // cols) * h))
    sheet.save(out)


def banding(path, times, out):
    rows, stats = [], []
    for t in times:
        im = np.asarray(frame_at(path, t)).astype(np.float32)
        L = 0.2126 * im[..., 0] + 0.7152 * im[..., 1] + 0.0722 * im[..., 2]
        lo, hi = np.percentile(L, 2), np.percentile(L, 60)
        vals = np.round(L[(L >= lo) & (L <= hi)]).astype(int)
        span = np.arange(int(np.ceil(lo)), int(np.floor(hi)) + 1)
        used = np.isin(span, vals).sum()
        gaps = 1.0 - used / max(1, len(span))
        # longest identical-value run along rows inside smooth dark areas (a band edge-to-edge)
        Lr = np.round(L).astype(int)
        same = (Lr[:, 1:] == Lr[:, :-1]) & (L[:, 1:] > 3) & (L[:, 1:] < hi)
        best = 0
        for row in same[:: 8]:
            r = c = 0
            for v in row:
                c = c + 1 if v else 0
                r = max(r, c)
            best = max(best, r)
        stats.append({"t": t, "levels_gap_frac": round(float(gaps), 4), "longest_flat_run_px": int(best)})
        amp = np.clip((im - lo) * 4.0, 0, 255).astype(np.uint8)
        rows.append(Image.fromarray(amp).resize((960, 540), Image.NEAREST))
    sheet = Image.new("RGB", (960, 540 * len(rows)))
    for i, r in enumerate(rows):
        sheet.paste(r, (0, 540 * i))
    sheet.save(out)
    return stats


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("ref")
    ap.add_argument("outdir")
    ap.add_argument("--name", required=True)
    ap.add_argument("--times", required=True)
    ap.add_argument("--exclude", default=None)
    a = ap.parse_args()
    od = Path(a.outdir)
    od.mkdir(parents=True, exist_ok=True)
    times = [float(x) for x in a.times.split(",")]

    p = probe(a.video)
    v = [s for s in p["streams"] if s["codec_type"] == "video"][0]
    audio = [s for s in p["streams"] if s["codec_type"] == "audio"]
    rp = probe(a.ref)
    rv = [s for s in rp["streams"] if s["codec_type"] == "video"][0]
    ref_dur = float(rp["format"]["duration"])
    nb = int(v["nb_read_frames"])
    dur = nb / 30.0
    dec = sh(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"])
    res = {
        "name": a.name,
        "spec": {
            "width": v["width"],
            "height": v["height"],
            "codec": v["codec_name"],
            "pix_fmt": v["pix_fmt"],
            "r_frame_rate": v["r_frame_rate"],
            "frames": nb,
            "audio_streams": len(audio),
            "container_duration_s": float(p["format"]["duration"]),
        },
        "duration": {"ours_s": round(dur, 4), "ref_s": round(ref_dur, 4), "diff_s": round(abs(dur - ref_dur), 4), "one_frame_s": round(1 / 30, 4)},
        "decode_errors": dec.stderr.strip()[:500],
        "scan": scan(a.video, 30.0),
        "ref_scan": scan(a.ref, eval(rv["r_frame_rate"])),
    }
    contact(a.video, dur, od / f"{a.name}-contact.png")
    res["banding"] = banding(a.video, [times[1], times[2], times[-1]], od / f"{a.name}-banding.png")

    # look over time: same moments as the reference measures, resized to the reference size
    look = []
    size = f"{rv['width']}x{rv['height']}"
    for t in times:
        fp = od / f"{a.name}-t{t}.png"
        frame_at(a.video, t).save(fp)
        cmd = [sys.executable, str(HERE.parent / "neon-coming-soon/scripts/measure-look.py"), str(fp), "--resize", size, "--json", str(od / f"{a.name}-look-{t}.json")]
        if a.exclude:
            cmd += ["--exclude", a.exclude]
        sh(cmd)
        look.append(json.load(open(od / f"{a.name}-look-{t}.json"))[0])
    res["look"] = look
    json.dump(res, open(od / f"{a.name}-checks.json", "w"), indent=1)
    s = res["spec"]
    print(a.name, s, res["duration"], "decode_errors:", repr(res["decode_errors"]))
    print(" black:", res["scan"]["black_runs_s"], "| ref black:", res["ref_scan"]["black_runs_s"])
    print(" frozen:", res["scan"]["frozen_runs_s"], "| ref frozen:", res["ref_scan"]["frozen_runs_s"])
    print(" flicker events:", res["scan"]["flicker_events_dmean_gt_0.02"], res["scan"]["flicker_times_s"], "| ref:", res["ref_scan"]["flicker_events_dmean_gt_0.02"], res["ref_scan"]["flicker_times_s"])
    print(" banding:", res["banding"])


if __name__ == "__main__":
    main()
