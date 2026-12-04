#!/usr/bin/env python3
"""qc.py - step-8 technical checks for one rendered video against its reference.

usage: qc.py VIDEO.mp4 REF.mp4 OUT_DIR [--skip hue,sat] [--frames N]
Writes OUT_DIR/<name>-qc.json, a 1 fps contact sheet and a levels-x4 banding view.
Needs ffmpeg/ffprobe, numpy and Pillow.
"""
import argparse, json, os, subprocess, sys, importlib.util
import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)

def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-count_frames", "-of", "json", path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)

def frames(path, w, h):
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n: break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("ref"); ap.add_argument("out")
    ap.add_argument("--skip", default=""); ap.add_argument("--expect-frames", type=int)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.video))[0]
    R = {"video": os.path.basename(a.video)}
    pv = probe(a.video); pr = probe(a.ref)
    vs = [s for s in pv["streams"] if s["codec_type"] == "video"][0]
    rs = [s for s in pr["streams"] if s["codec_type"] == "video"][0]
    R["width"], R["height"] = vs["width"], vs["height"]
    R["codec"], R["pix_fmt"], R["r_frame_rate"] = vs["codec_name"], vs["pix_fmt"], vs["r_frame_rate"]
    R["nb_frames"] = int(vs["nb_read_frames"])
    R["audio_streams"] = sum(1 for s in pv["streams"] if s["codec_type"] == "audio")
    R["duration"] = float(pv["format"]["duration"])
    R["ref_duration"] = float(pr["format"]["duration"])
    R["ref_fps"] = rs["r_frame_rate"]
    R["duration_diff"] = R["nb_frames"] / 30.0 - R["ref_duration"]
    dec = subprocess.run(["ffmpeg", "-v", "error", "-i", a.video, "-f", "null", "-"], capture_output=True, text=True)
    R["decode_errors"] = dec.stderr.strip()
    # frame scan
    W, H = R["width"], R["height"]
    means, diffs, prev, sheet = [], [], None, []
    for i, fr in enumerate(frames(a.video, W, H)):
        small = np.asarray(Image.fromarray(fr).resize((240, 135), Image.BOX), np.float32)
        means.append(float(small.mean()))
        if prev is not None: diffs.append(float(np.abs(small - prev).mean()))
        prev = small
        if i % 30 == 0: sheet.append(Image.fromarray(fr).resize((384, 216), Image.BOX))
        if i == R["nb_frames"] // 2:
            mid = fr.copy()
    means = np.array(means); diffs = np.array(diffs)
    R["mean_min"], R["mean_max"] = float(means.min()), float(means.max())
    R["black_frames"] = int((means < 0.5).sum())
    # frozen runs: identical consecutive frames (after the 240x135 box filter)
    frozen = diffs < 0.02
    runs, cur = [], 0
    for f in frozen:
        cur = cur + 1 if f else 0
        runs.append(cur)
    R["longest_frozen_run"] = int(max(runs) if runs else 0)
    jumps = np.abs(np.diff(means))
    R["max_mean_jump"] = float(jumps.max()) if len(jumps) else 0.0
    R["max_mean_jump_at"] = int(jumps.argmax() + 1) if len(jumps) else 0
    # flicker: a single-frame spike. Each frame's mean is compared with a quadratic
    # fitted through its two neighbours on each side; a smooth brightness pulse (a
    # wave crest passing) fits the curve, a one-frame flash or drop does not.
    X = np.array([-2, -1, 1, 2], float)
    A = np.vstack([X * X, X, np.ones(4)]).T
    pinv = np.linalg.pinv(A)
    resid = np.zeros(len(means))
    for i in range(2, len(means) - 2):
        y = means[[i - 2, i - 1, i + 1, i + 2]]
        resid[i] = means[i] - (pinv @ y)[2]
    R["flicker_frames"] = [int(i) for i in np.where(np.abs(resid) > 2.0)[0]][:20]
    R["max_spike_residual"] = float(np.abs(resid).max())
    R["max_spike_at"] = int(np.abs(resid).argmax())
    np.save(os.path.join(a.out, f"{name}-means.npy"), means)
    # contact sheet (1 fps)
    cols = 6; rows = (len(sheet) + cols - 1) // cols
    cs = Image.new("RGB", (cols * 384, rows * 216))
    for i, im in enumerate(sheet): cs.paste(im, ((i % cols) * 384, (i // cols) * 216))
    cs.save(os.path.join(a.out, f"{name}-contact.jpg"), quality=88)
    # banding view: levels x4 of the middle frame (dark areas stretched)
    band = np.clip(mid.astype(np.float32) * 4, 0, 255).astype(np.uint8)
    Image.fromarray(band).resize((960, 540), Image.BOX).save(os.path.join(a.out, f"{name}-levels4.png"))
    Image.fromarray(band[H // 2 - 135:H // 2 + 135, W // 2 - 240:W // 2 + 240]).save(os.path.join(a.out, f"{name}-levels4-crop.png"))
    # look over time: 5 frames
    skip = tuple(s for s in a.skip.split(",") if s)
    n = R["nb_frames"]
    look = []
    for f in [int(n * k) for k in (0.1, 0.3, 0.5, 0.7, 0.9)]:
        t = f / 30 + 0.001
        ref = ml.grab(a.ref, t); ours = ml.grab(a.video, t, ref.size)
        rows_ = ml.compare(ml.measure(ref), ml.measure(ours), skip)
        look.append({"frame": f, "t": round(t, 3), "fails": [r[0] for r in rows_ if r[4] == "FAIL"],
                     "rows": [[r[0], r[1], r[2], r[3], r[4]] for r in rows_]})
    R["look"] = look
    json.dump(R, open(os.path.join(a.out, f"{name}-qc.json"), "w"), indent=1, default=float)
    print(json.dumps({k: v for k, v in R.items() if k != "look"}, indent=1, default=float))
    for l in look: print("look f", l["frame"], "fails", len(l["fails"]), l["fails"])

if __name__ == "__main__":
    main()
