#!/usr/bin/env python3
"""Step 8 checks for one rendered video.

usage: verify.py <video.mp4> <reference.mp4> <outdir> [--frames 300] [--exclude x0,y0,x1,y1]
                 [--skip-look measure,...] [--v1 other.mp4]

Writes <outdir>/<name>-*.png and prints a JSON summary on the last line.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_frames",
                          "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,duration",
                          "-show_entries", "format=duration", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    num, den = map(int, s["r_frame_rate"].split("/"))
    audio = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a", "-show_entries", "stream=index",
                            "-of", "csv=p=0", path], capture_output=True, text=True).stdout.strip()
    return {"codec": s["codec_name"], "width": s["width"], "height": s["height"], "pix_fmt": s["pix_fmt"],
            "fps": num / den, "frames": int(s["nb_read_frames"]), "duration": float(d["format"]["duration"]),
            "audio_streams": len(audio.splitlines()) if audio else 0}


def decode_errors(path):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "null", "-"], capture_output=True, text=True)
    return r.stderr.strip()


def frames(path, w, h, fps=None):
    vf = f"scale={w}:{h}:flags=area"
    if fps:
        vf = f"fps={fps}," + vf
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def grab(path, idx, w, h):
    """Decode only the listed frames (0-based), at w x h."""
    sel = "+".join(f"eq(n\\,{i})" for i in idx)
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select='{sel}',scale={w}:{h}", "-vsync", "0",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3)


def sheet(fr, idx, path, cols=6):
    h, w = fr.shape[1:3]
    rows = (len(idx) + cols - 1) // cols
    out = Image.new("RGB", (cols * (w + 4), rows * (h + 18)), "white")
    d = ImageDraw.Draw(out)
    for k, i in enumerate(idx):
        x, y = (k % cols) * (w + 4), (k // cols) * (h + 18)
        out.paste(Image.fromarray(fr[i]), (x, y + 16))
        d.text((x + 2, y + 2), f"frame {i}", fill="black")
    out.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("ref"); ap.add_argument("outdir")
    ap.add_argument("--frames", type=int, default=300)
    ap.add_argument("--exclude", default=None)
    ap.add_argument("--skip-look", default="")
    ap.add_argument("--v1", default=None, help="V1 video to compare against (for a V2)")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.video))[0]
    res = {"name": name}

    # 1. Specs.
    p = probe(a.video); res["probe"] = p
    res["specs_ok"] = (p["codec"] == "h264" and p["width"] == 1920 and p["height"] == 1080 and p["pix_fmt"] == "yuv420p"
                       and abs(p["fps"] - 30) < 1e-6 and p["frames"] == a.frames
                       and abs(p["duration"] - a.frames / 30) <= 1 / 30 and p["audio_streams"] == 0)
    # 2. Full decode.
    err = decode_errors(a.video); res["decode_errors"] = err[:500]; res["decode_ok"] = err == ""

    # 3. Frame scan at 384x216.
    fr = frames(a.video, 384, 216)
    L = fr.astype(np.float32) @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    means = L.mean((1, 2))
    step = np.abs(np.diff(L, axis=0)).mean((1, 2))           # frame i -> i+1
    seam = float(np.abs(L[0] - L[-1]).mean())                 # last -> first
    black = [int(i) for i in np.where(means < 2.0)[0]]
    frozen = [int(i) for i in np.where(step < 1e-3)[0]]
    # Flicker: brightness of a frame departing from the mean of its neighbours (loop-wrapped).
    nb = (np.roll(means, 1) + np.roll(means, -1)) / 2
    dev = np.abs(means - nb)
    flicker = [int(i) for i in np.where(dev > max(1.0, 6 * np.median(dev)))[0]]
    res.update({"mean_luma_range": [float(means.min()), float(means.max())], "step_median": float(np.median(step)),
                "step_max": float(step.max()), "black_frames": black, "frozen_frames": frozen,
                "flicker_frames": flicker, "loop_seam": seam,
                "loop_ok": seam <= max(1.5 * np.median(step), np.percentile(step, 95))})
    sheet(fr, list(range(0, a.frames, a.frames // 18))[:18], os.path.join(a.outdir, f"{name}-contact.png"))
    sheet(fr, [a.frames - 3, a.frames - 2, a.frames - 1, 0, 1, 2], os.path.join(a.outdir, f"{name}-loopseam.png"))

    # 4. Look over time: 5 frames vs the reference. As in look-dev, ours goes in at full size
    # and the reference at 768x432; measure-look resizes both to 768x432 itself.
    LF = (0, 75, 150, 225, a.frames - 1)
    full5 = dict(zip(LF, grab(a.video, LF, 1920, 1080)))
    ref = frames(a.ref, 768, 432, fps=30)
    look = {}
    tmp = os.path.join(a.outdir, "_tmp"); os.makedirs(tmp, exist_ok=True)
    for f in LF:
        Image.fromarray(full5[f]).save(f"{tmp}/o.png"); Image.fromarray(ref[f]).save(f"{tmp}/r.png")
        small = np.asarray(Image.fromarray(full5[f]).resize((768, 432), Image.BILINEAR))
        cmd = ["python3", os.path.join(HERE, "measure-look.py"), "--compare", f"{tmp}/r.png", f"{tmp}/o.png",
               "--json", f"{tmp}/m.json"]
        if a.exclude: cmd += ["--exclude", a.exclude]
        if a.skip_look: cmd += ["--skip", a.skip_look]
        subprocess.run(cmd, capture_output=True)
        m = json.load(open(f"{tmp}/m.json"))
        fails = [r["measure"] for r in m["rows"] if r.get("result") == "FAIL"]
        look[f] = {"pass": m["pass"], "fails": fails, "mae": float(np.abs(small.astype(int) - ref[f].astype(int)).mean()),
                   "rows": m["rows"]}
        Image.fromarray(np.concatenate([ref[f], np.full((432, 6, 3), 255, np.uint8), small], 1)).save(
            os.path.join(a.outdir, f"{name}-pair-{f:03d}.png"))
    res["look"] = look

    # 5. Banding: levels x4 around the dark end of a mid frame.
    mid = full5[150 if a.frames > 150 else 0].astype(np.float32)
    stretched = np.clip((mid - mid.min()) * 4, 0, 255).astype(np.uint8)
    Image.fromarray(stretched).resize((960, 540), Image.NEAREST).save(os.path.join(a.outdir, f"{name}-banding-x4.png"))
    Image.fromarray(stretched[300:780, 600:1320]).save(os.path.join(a.outdir, f"{name}-banding-x4-crop.png"))
    # Longest run of identical values along rows in smooth areas: a step-free gradient has short runs.
    g = mid @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    gx = np.abs(np.diff(g, axis=1))
    res["banding_flat_runs_p99"] = float(np.percentile([np.max(np.diff(np.flatnonzero(np.r_[1, gx[r] > 0.5, 1])))
                                                        for r in range(0, 1080, 20)], 99))

    # 6. V1 vs V2 distinctness.
    if a.v1:
        v1 = frames(a.v1, 384, 216)
        dd = np.abs(v1.astype(np.int16) - fr.astype(np.int16)).mean((1, 2, 3))
        res["v1_v2_mean_abs_diff"] = {"min": float(dd.min()), "mean": float(dd.mean()), "max": float(dd.max())}
        res["v1_v2_step_ratio"] = float(dd.mean() / np.median(step))
        sheet(np.concatenate([v1[::60], fr[::60]]), list(range(10)), os.path.join(a.outdir, f"{name}-vs-v1.png"), cols=5)

    for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
    os.rmdir(tmp)
    print(json.dumps(res, default=lambda o: o.item() if hasattr(o, "item") else str(o)))


if __name__ == "__main__":
    main()
