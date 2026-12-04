#!/usr/bin/env python3
"""compare.py — side-by-side (reference | ours | difference) + look-measure table.

Usage:
  python3 scripts/compare.py REF.png OURS.png OUT.png [--exclude x0,y0,x1,y1] [--skip key,key]

OURS is resampled to the reference size first, so every measure is compared at
the same resolution. Prints each measure, the difference, and whether it is
within the target (±10% relative, hue ±10°; tiny absolute values use an
absolute floor so near-zero numbers don't explode).
"""
import argparse
import importlib.util
import math
import os

import numpy as np
from PIL import Image, ImageDraw

here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(here, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

FLOORS = {  # absolute tolerance floors for near-zero quantities
    "p1": 0.006, "p5": 0.006, "p50": 0.008, "pct_above_90": 0.3, "pct_below_5": 3.0,
    "grain": 0.0008, "grain_flat_mean_L": 0.006, "detail_lapvar_e3": 0.15,
    "vignette_corner_over_center": 0.03, "glow_r50": 0.01, "glow_r25": 0.015, "glow_r10": 0.02,
    "contrast_top": 0.02, "contrast_bot": 0.02, "contrast_border": 0.02, "mean": 0.006,
}


def verdict(k, a, b):
    if isinstance(a, float) and math.isnan(a) or isinstance(b, float) and math.isnan(b):
        return "n/a", float("nan")
    if k.startswith("hue_"):
        d = (b - a + 180) % 360 - 180
        return ("ok" if abs(d) <= 10 else "OFF"), d
    d = b - a
    tol = max(abs(a) * 0.10, FLOORS.get(k, 0.0))
    return ("ok" if abs(d) <= tol else "OFF"), d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref")
    ap.add_argument("ours")
    ap.add_argument("out")
    ap.add_argument("--exclude", action="append", default=[])
    ap.add_argument("--skip", default="")
    ap.add_argument("--label", default="")
    a = ap.parse_args()
    ex = [tuple(float(v) for v in e.split(",")) for e in a.exclude]
    skip = set(s for s in a.skip.split(",") if s)

    ref = Image.open(a.ref).convert("RGB")
    ours = Image.open(a.ours).convert("RGB").resize(ref.size, Image.LANCZOS)
    tmp = a.out + ".ours-small.png"
    ours.save(tmp)
    mr = ml.measure(a.ref, None, ex)
    mo = ml.measure(tmp, None, ex)
    os.remove(tmp)

    r = np.asarray(ref).astype(np.int16)
    o = np.asarray(ours).astype(np.int16)
    diff = np.clip(np.abs(r - o) * 3, 0, 255).astype(np.uint8)
    W, H = ref.size
    sheet = Image.new("RGB", (W * 3, H + 18), (20, 20, 20))
    sheet.paste(ref, (0, 18))
    sheet.paste(ours, (W, 18))
    sheet.paste(Image.fromarray(diff), (2 * W, 18))
    d = ImageDraw.Draw(sheet)
    d.text((4, 3), "reference " + a.label, fill=(255, 255, 255))
    d.text((W + 4, 3), "ours", fill=(255, 255, 255))
    d.text((2 * W + 4, 3), "|difference| x3", fill=(255, 255, 255))
    sheet.save(a.out)

    n_ok = n_all = 0
    print(f"{'measure':28s}{'reference':>12s}{'ours':>12s}{'diff':>12s}  verdict")
    for k in mr:
        if k in ("file", "size", "glow_center", "mean_rgb"):
            continue
        v, dd = verdict(k, mr[k], mo[k])
        if k in skip:
            v = "skip"
        elif v != "n/a":
            n_all += 1
            n_ok += v == "ok"
        print(f"{k:28s}{mr[k]:12.4f}{mo[k]:12.4f}{dd:12.4f}  {v}")
    print(f"within target: {n_ok}/{n_all}")


if __name__ == "__main__":
    main()
