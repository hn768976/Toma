#!/usr/bin/env python3
"""Side-by-side look comparison: reference | attempt | difference (×3), plus a table of
measure-look values and their % difference.

Usage:
    python3 scripts/compare.py --ref-video refs/x.mp4 --time 4.0 --img mine.png --out cmp.png [--json out.json]
    python3 scripts/compare.py --ref-img ref.png --img mine.png --out cmp.png
"""
import argparse
import importlib.util
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

KEYS = ["lum_p1", "lum_p5", "lum_p50", "lum_p95", "lum_p99", "pct_above_90", "pct_below_5", "mean_sat",
        "hue_shadows", "hue_mids", "hue_highs", "haze_contrast_top", "haze_contrast_mid", "haze_contrast_bottom",
        "haze_contrast_near", "haze_contrast_far", "grain_std", "detail_laplacian_var", "vignette_corner_centre"]
GLOW = ["r50_pct_w", "r25_pct_w", "r10_pct_w"]


def flat(m):
    d = {k: m[k] for k in KEYS}
    for g in GLOW:
        d["glow_" + g] = m["glow"][g]
    return d


def diff(a, b, k):
    if a is None or b is None:
        return None
    if k.startswith("hue"):
        d = (b - a + 180) % 360 - 180
        return round(d, 1)  # degrees
    if abs(a) < 1e-4:
        return None
    return round(100.0 * (b - a) / abs(a), 1)  # percent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--ref-video")
    ap.add_argument("--time", type=float)
    ap.add_argument("--ref-img")
    ap.add_argument("--img", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--json")
    ap.add_argument("--quiet", action="store_true")
    a = ap.parse_args()
    size = (ml.WORK_W, ml.WORK_H)
    with tempfile.TemporaryDirectory() as tmp:
        ref_path = a.ref_img
        if a.ref_video:
            ref_path = os.path.join(tmp, "ref.png")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a.time), "-i", a.ref_video, "-frames:v", "1", ref_path], check=True)
        R = ml.load(ref_path, size)
        M = ml.load(a.img, size)
    D = np.clip(np.abs(R - M) * 3.0, 0, 1)
    tiles = [Image.fromarray((x * 255).astype(np.uint8)) for x in (R, M, D)]
    W, H = size
    out = Image.new("RGB", (W * 3, H + 22), (20, 20, 20))
    for i, t in enumerate(tiles):
        out.paste(t, (i * W, 22))
    dr = ImageDraw.Draw(out)
    for i, lab in enumerate(["reference", "attempt", "difference x3"]):
        dr.text((i * W + 8, 5), lab, fill=(255, 255, 0))
    out.save(a.out)
    mr, mm = flat(ml.measure(R)), flat(ml.measure(M))
    rows = [{"measure": k, "ref": mr[k], "mine": mm[k], "diff": diff(mr[k], mm[k], k)} for k in mr]
    if a.json:
        json.dump(rows, open(a.json, "w"), indent=1)
    if not a.quiet:
        for r in rows:
            unit = "°" if r["measure"].startswith("hue") else "%"
            dv = "" if r["diff"] is None else f"{r['diff']:+.1f}{unit}"
            ref = "-" if r["ref"] is None else f"{r['ref']:.4g}"
            mine = "-" if r["mine"] is None else f"{r['mine']:.4g}"
            print(f"{r['measure']:26s} {ref:>10s} {mine:>10s} {dv:>9s}")


if __name__ == "__main__":
    main()
