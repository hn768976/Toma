#!/usr/bin/env python3
"""
compare-images.py - side-by-side image: reference | ours | difference.

Usage: python3 scripts/compare-images.py ref.png ours.png out.png [--size 768x432] [--gain 3]
Both inputs are resampled to --size (Lanczos). The difference panel is
|ref - ours| per channel times --gain (default 3).
"""
import argparse

import numpy as np
from PIL import Image, ImageDraw


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("ref")
    ap.add_argument("ours")
    ap.add_argument("out")
    ap.add_argument("--size", default="768x432")
    ap.add_argument("--gain", type=float, default=3.0)
    ap.add_argument("--labels", default="reference,ours,|difference| x{gain}")
    a = ap.parse_args()
    w, h = (int(v) for v in a.size.split("x"))
    r = np.asarray(Image.open(a.ref).convert("RGB").resize((w, h), Image.LANCZOS)).astype(float)
    o = np.asarray(Image.open(a.ours).convert("RGB").resize((w, h), Image.LANCZOS)).astype(float)
    d = np.clip(np.abs(r - o) * a.gain, 0, 255)
    gap = np.full((h, 6, 3), 255.0)
    img = Image.fromarray(np.concatenate([r, gap, o, gap, d], 1).astype(np.uint8))
    draw = ImageDraw.Draw(img)
    for i, lab in enumerate(a.labels.format(gain=a.gain).split(",")):
        x = i * (w + 6) + 8
        draw.rectangle([x - 3, 5, x + 7 * len(lab) + 3, 19], fill=(0, 0, 0))
        draw.text((x, 6), lab, fill=(255, 255, 255))
    img.save(a.out)
    mae = np.abs(r - o).mean()
    print(f"{a.out}: mean abs diff {mae:.2f} (0-255)")


if __name__ == "__main__":
    main()
