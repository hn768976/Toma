#!/usr/bin/env python3
"""qc-images.py banding VIDEO FRAME OUT.png   — crop the darkest smooth gradients of one frame and
                                               show them at x4 levels (plus the plain crop)
   qc-images.py distinct V1.mp4 V2.mp4 OUT.png — 3 frames of V1 over the same 3 frames of V2"""
import subprocess, sys, tempfile, os
import numpy as np
from PIL import Image, ImageDraw


def frame(video, n):
    out = os.path.join(tempfile.mkdtemp(), "f.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"select=eq(n\\,{n})", "-vsync", "0",
                    "-frames:v", "1", out], check=True)
    return Image.open(out).convert("RGB")


def banding(video, n, out):
    im = frame(video, int(n)); a = np.asarray(im).astype(float)
    L = a.mean(-1); H, W = L.shape
    # pick the 360x320 window whose mean luminance is low but non-zero and has the most smooth gradient
    best = None
    for y in range(0, H - 320, 40):
        for x in range(0, W - 360, 40):
            w = L[y:y + 320, x:x + 360]; m = w.mean()
            if 4 < m < 70:
                g = np.abs(np.diff(w, axis=1)).mean()
                score = m * (g < 3)
                if best is None or score > best[0]: best = (score, x, y)
    _, x, y = best if best else (0, W // 2 - 180, H // 2 - 160)
    crop = a[y:y + 320, x:x + 360]
    amp = np.clip(crop * 4, 0, 255).astype(np.uint8)
    W2 = Image.new("RGB", (720, 360), (40, 40, 40))
    W2.paste(Image.fromarray(crop.astype(np.uint8)), (0, 40)); W2.paste(Image.fromarray(amp), (360, 40))
    d = ImageDraw.Draw(W2); d.text((6, 8), f"{os.path.basename(video)} frame {n} crop ({x},{y})", fill=(255, 255, 255))
    d.text((366, 24), "levels x4", fill=(255, 255, 255))
    W2.save(out)
    # longest run of identical values along rows in non-black pixels of the x4 crop (banding = long flat steps)
    c = crop.mean(-1); runs = []
    for row in c:
        r = 1
        for i in range(1, len(row)):
            if row[i] == row[i - 1] and 0 < row[i] < 250: r += 1
            else: runs.append(r); r = 1
        runs.append(r)
    print(f"window ({x},{y}) mean {c.mean():.1f}; distinct levels {len(np.unique(crop.astype(int).sum(-1)))}; "
          f"longest flat run {max(runs)} px; exact-black fraction {(crop.sum(-1) == 0).mean():.3f}")


def distinct(v1, v2, out):
    fr = [0, 210, 419]
    tiles = [[frame(v, n).resize((480, 270)) for n in fr] for v in (v1, v2)]
    W = Image.new("RGB", (40 + 3 * 490, 2 * 285 + 10), (30, 30, 30)); d = ImageDraw.Draw(W)
    for r, row in enumerate(tiles):
        d.text((6, 10 + r * 285 + 130), ["V1", "V2"][r], fill=(255, 255, 255))
        for c, t in enumerate(row):
            W.paste(t, (40 + c * 490, 10 + r * 285))
    W.save(out)


if __name__ == "__main__":
    {"banding": banding, "distinct": distinct}[sys.argv[1]](*sys.argv[2:])
