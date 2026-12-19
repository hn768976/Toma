#!/usr/bin/env python3
"""Contact sheet: reference | v2 side by side, one row per second (1 fps), time-stamped.

The v2 side can be a rendered mp4 OR a folder of per-second stills from render_stills_1fps.sh
(f0000.png, f0030.png, ...; seconds without a still are drawn as a red "not rendered" tile).
Both sides are resized to the same tile size (default 640x360) so they compare 1:1.

Usage:
    python3 scripts/fixround/sheet.py --ref refs/coins_ref.mp4 --v2 out/V1-coin_v2.mp4 --out sheet.png
    python3 scripts/fixround/sheet.py --ref refs/cyber_ref.mp4 --v2 stills/cyber/ --out sheet.png \
        [--tile-width 640] [--seconds 12] [--offset 0] [--fps 30] [--title "V1 cyber v2"] [--cols 1]

  --seconds  number of rows (default: whole seconds in the reference, e.g. 10 -> t=0..9)
  --offset   added to the time on the v2 side (if v2 starts later/earlier than the ref)
  --cols     put several ref|v2 pairs per row (e.g. 2 halves the sheet height)
Overwrites --out (idempotent).
"""
import argparse
import math
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _frames as F  # noqa: E402


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--ref", required=True, help="reference mp4")
    ap.add_argument("--v2", required=True, help="v2 mp4 or folder of per-second stills")
    ap.add_argument("--out", required=True)
    ap.add_argument("--tile-width", type=int, default=640)
    ap.add_argument("--seconds", type=int)
    ap.add_argument("--offset", type=float, default=0.0)
    ap.add_argument("--fps", type=float, default=30.0, help="fps of the stills folder (frame number -> time)")
    ap.add_argument("--cols", type=int, default=1)
    ap.add_argument("--title")
    ap.add_argument("--ref-label", default="REFERENCE")
    ap.add_argument("--v2-label", default="V2")
    a = ap.parse_args()

    ref = F.Source(a.ref)
    v2 = F.Source(a.v2, a.fps)
    n = a.seconds or int(math.floor(ref.duration + 1e-6))
    W = a.tile_width
    H = int(round(W * 9 / 16 / 2) * 2)
    gap, lab = 6, 70  # gap between tiles, width of the time column
    head = max(28, W // 14)
    pair_w = lab + 2 * W + gap
    cols = max(1, a.cols)
    rows = math.ceil(n / cols)
    sheet = Image.new("RGB", (cols * pair_w + (cols - 1) * gap * 3, head + rows * (H + gap)), (18, 18, 22))
    d = ImageDraw.Draw(sheet)
    fh = F.font(head // 2)
    title = a.title or f"{os.path.basename(a.ref)}  |  {os.path.basename(a.v2.rstrip('/'))}"
    d.text((8, head // 4), title, fill=(230, 230, 230), font=fh)
    ft = F.font(max(14, H // 12))
    for i in range(n):
        t = float(i)
        r, c = divmod(i, cols)
        x0 = c * (pair_w + gap * 3)
        y = head + r * (H + gap)
        ri = ref.at(t)
        vi = v2.at(t + a.offset)
        rt = F.fit(ri, W, H) if ri else F.placeholder(W, H, "no ref frame")
        vt = F.fit(vi, W, H) if vi else F.placeholder(W, H, "not rendered")
        F.tag(rt, f"{a.ref_label}  t={t:.0f}s")
        vlabel = f"{a.v2_label}  t={v2.time_of(t + a.offset):.2f}s" if vi else a.v2_label
        F.tag(vt, vlabel)
        sheet.paste(rt, (x0 + lab, y))
        sheet.paste(vt, (x0 + lab + W + gap, y))
        d.text((x0 + 8, y + H // 2 - H // 24), f"{t:02.0f}s", fill=(255, 255, 255), font=ft)
    F.save(sheet, a.out)


if __name__ == "__main__":
    main()
