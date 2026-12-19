#!/usr/bin/env python3
"""Triptych: reference frame at time t | path-traced still | raster still, labelled, equal heights.

Every panel is resized to the same height (aspect kept), so a 960x540 path-traced still, a 4K raster
still and the 898x506 reference line up. Default t = 8.0 s (= frame 240 at 30 fps).

Usage:
    python3 scripts/fixround/triptych.py --ref refs/coins_ref.mp4 --pathtraced pt-coin.png \
        --raster 03-V1-coin-growth-arrows_v2.png --out triptych-coin.png [--time 8.0 | --frame 240] \
        [--height 540] [--title "coins f240"]
  --raster may also be a video (frame taken at the same time). Overwrites --out.
"""
import argparse
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _frames as F  # noqa: E402


def load(path, t):
    if path.lower().endswith((".mp4", ".mov", ".mkv", ".webm")):
        return F.grab(path, t)
    return Image.open(path).convert("RGB")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ref", required=True, help="reference video (or a still image)")
    ap.add_argument("--pathtraced", required=True)
    ap.add_argument("--raster", required=True)
    ap.add_argument("--out", required=True)
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--time", type=float)
    g.add_argument("--frame", type=int)
    ap.add_argument("--fps", type=float, default=30.0)
    ap.add_argument("--height", type=int, default=540)
    ap.add_argument("--title")
    a = ap.parse_args()
    t = a.time if a.time is not None else (a.frame / a.fps if a.frame is not None else 8.0)

    panels = [(f"REFERENCE  t={t:.2f}s", load(a.ref, t)),
              ("PATH-TRACED (ground truth)", load(a.pathtraced, t)),
              ("RASTER (Remotion render)", load(a.raster, t))]
    H, gap, head = a.height, 8, max(30, a.height // 14)
    tiles = []
    for name, im in panels:
        w = int(round(im.width * H / im.height))
        tile = im.resize((w, H), Image.LANCZOS)
        F.tag(tile, f"{name}  [{im.width}x{im.height}]")
        tiles.append(tile)
    W = sum(t_.width for t_ in tiles) + gap * (len(tiles) - 1)
    out = Image.new("RGB", (W, head + H), (18, 18, 22))
    d = ImageDraw.Draw(out)
    title = a.title or f"{os.path.basename(a.ref)} @ {t:.2f}s  |  {os.path.basename(a.pathtraced)}  |  {os.path.basename(a.raster)}"
    d.text((8, head // 5), title, fill=(230, 230, 230), font=F.font(head // 2))
    x = 0
    for tile in tiles:
        out.paste(tile, (x, head))
        x += tile.width + gap
    F.save(out, a.out)


if __name__ == "__main__":
    main()
