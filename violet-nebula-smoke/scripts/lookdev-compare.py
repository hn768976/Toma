#!/usr/bin/env python3
"""lookdev-compare.py — side-by-side (reference | render | |difference| x4) and look-measure table.

  python3 scripts/lookdev-compare.py --ref refs/ref.mp4 --frames 0,180,27 --fps-ref 29.97 \
      --mine lookdev/element-0.png,lookdev/element-1.png,lookdev/element-2.png \
      --names start,middle,peak --outdir lookdev

Reference frame index n is extracted exactly (select=eq(n,N)). Writes compare-<name>.png and
look.json ({"ref": {...}, "mine": {...}}), then prints the per-measure comparison.
"""
import argparse, io, json, os, subprocess, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import importlib.util
spec = importlib.util.spec_from_file_location("ml", os.path.join(os.path.dirname(os.path.abspath(__file__)), "measure-look.py"))
ml = importlib.util.module_from_spec(spec); spec.loader.exec_module(ml)


def ref_frame(path, n):
    p = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vf", f"select=eq(n\\,{n})", "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    return Image.open(io.BytesIO(p.stdout)).convert("RGB")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref", required=True)
    ap.add_argument("--frames", required=True)
    ap.add_argument("--mine", required=True)
    ap.add_argument("--names", required=True)
    ap.add_argument("--outdir", default="lookdev")
    ap.add_argument("--skip", default="")
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    frames = [int(x) for x in a.frames.split(",")]
    mines = a.mine.split(",")
    names = a.names.split(",")
    res = {"ref": {}, "mine": {}}
    for n, m, name in zip(frames, mines, names):
        r = ref_frame(a.ref, n)
        W, H = r.size
        mi = Image.open(m).convert("RGB").resize((W, H), Image.LANCZOS)
        ra = np.asarray(r).astype(float); ma = np.asarray(mi).astype(float)
        diff = np.clip(np.abs(ra - ma) * 4, 0, 255).astype(np.uint8)
        sheet = Image.new("RGB", (W * 3, H))
        sheet.paste(r, (0, 0)); sheet.paste(mi, (W, 0)); sheet.paste(Image.fromarray(diff), (2 * W, 0))
        sheet.save(os.path.join(a.outdir, f"compare-{name}.png"))
        res["ref"][name] = ml.measure(ra / 255.0, ml.DEFAULT_MASK)
        res["mine"][name] = ml.measure(ma / 255.0, ml.DEFAULT_MASK)
        print(f"{name}: mean abs diff {np.abs(ra - ma).mean():.2f}")
    json.dump(res, open(os.path.join(a.outdir, "look.json"), "w"), indent=1)
    skip = set(filter(None, a.skip.split(",")))
    allok = True
    for name in names:
        print(f"== {name}")
        for k, ra_, rb_, d, ok in ml.compare(res["ref"][name], res["mine"][name], skip):
            allok &= ok
            print(f"  {k:16s} ref {ra_:9.3f}  mine {rb_:9.3f}  {d:>9s}  {'OK' if ok else 'OFF'}")
    print("ALL WITHIN TARGET" if allok else "SOME OFF TARGET")


if __name__ == "__main__":
    main()
