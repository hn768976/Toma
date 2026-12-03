#!/usr/bin/env python3
"""lookdev-compare.py — reference vs. render: side-by-side image + measure table.

Usage:
  python3 scripts/lookdev-compare.py <ref.png> <ours.png> <out.png> [--mask x0,y0,x1,y1]
         [--label NAME] [--json out.json] [--skip key1,key2]

Writes <out.png> = reference | ours | |difference| x3 (each panel 960x540) and
prints every measure from measure-look.py with the relative difference
(hue: difference in degrees). Targets: +-10 % (hue +-10 deg).
"""
import argparse
import importlib.util
import json
import os

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("ml", os.path.join(HERE, "measure-look.py"))
ml = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ml)

# measures where a relative % is meaningless near zero use an absolute floor
ABS_FLOOR = {
    "lum_p1": 0.02, "lum_p5": 0.02, "lum_p50": 0.02, "pct_above_90": 1.0, "pct_below_5": 2.0,
    "grain_std": 0.002, "grain_std_lit": 0.004, "grain_std_mid": 0.002,
}


def compare(ref_m, our_m, skip=()):
    rows = []
    for k, rv in ref_m.items():
        ov = our_m.get(k)
        if k in skip or rv is None or ov is None or isinstance(rv, list):
            if isinstance(rv, list):
                rows.append((k, rv, ov, None, None))
            continue
        if k.startswith("hue_"):
            d = (ov - rv + 180) % 360 - 180
            rows.append((k, rv, ov, d, abs(d) <= 10))
        else:
            denom = max(abs(rv), ABS_FLOOR.get(k, 1e-9))
            d = (ov - rv) / denom * 100
            rows.append((k, rv, ov, d, abs(d) <= 10))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref")
    ap.add_argument("ours")
    ap.add_argument("out")
    ap.add_argument("--mask")
    ap.add_argument("--label", default="")
    ap.add_argument("--json")
    ap.add_argument("--skip", default="")
    a = ap.parse_args()
    mask = tuple(int(v) for v in a.mask.split(",")) if a.mask else None
    rm = ml.measure(a.ref, (768, 432), mask)
    om = ml.measure(a.ours, (768, 432), mask)
    rows = compare(rm, om, set(filter(None, a.skip.split(","))))

    P = (960, 540)
    r = Image.open(a.ref).convert("RGB").resize(P, Image.LANCZOS)
    o = Image.open(a.ours).convert("RGB").resize(P, Image.LANCZOS)
    d = np.clip(np.abs(np.asarray(r).astype(int) - np.asarray(o).astype(int)) * 3, 0, 255).astype(np.uint8)
    sheet = Image.new("RGB", (P[0] * 3 + 20, P[1] + 28), (40, 40, 40))
    for i, im in enumerate([r, o, Image.fromarray(d)]):
        sheet.paste(im, (i * (P[0] + 10), 28))
    dr = ImageDraw.Draw(sheet)
    for i, t in enumerate(["reference", "ours", "|difference| x3"]):
        dr.text((i * (P[0] + 10) + 8, 8), f"{a.label} {t}", fill=(230, 230, 230))
    sheet.save(a.out)

    n_ok = sum(1 for row in rows if row[4])
    n = sum(1 for row in rows if row[4] is not None)
    print(f"{a.label}: {n_ok}/{n} measures within target")
    for k, rv, ov, dv, ok in rows:
        if dv is None:
            print(f"  {k:22s} ref {rv}  ours {ov}")
            continue
        unit = "deg" if k.startswith("hue_") else "%"
        print(f"  {k:22s} ref {rv:9.4f}  ours {ov:9.4f}  diff {dv:+7.1f}{unit}  {'ok' if ok else 'MISS'}")
    if a.json:
        with open(a.json, "w") as fh:
            json.dump({"ref": rm, "ours": om, "rows": [list(r) for r in rows]}, fh, indent=1, default=str)


if __name__ == "__main__":
    main()
