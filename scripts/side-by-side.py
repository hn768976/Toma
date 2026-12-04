#!/usr/bin/env python3
"""side-by-side.py ref.png test.png out.png [--labels] [--diff-gain 3]
Writes  reference | render | |difference| x gain  at the reference's height (Lanczos)."""
import sys

import numpy as np
from PIL import Image, ImageDraw


def main():
    a = [x for x in sys.argv[1:] if not x.startswith("--")]
    gain = 3.0
    if "--diff-gain" in sys.argv:
        gain = float(sys.argv[sys.argv.index("--diff-gain") + 1])
        a = [x for x in a if x != str(sys.argv[sys.argv.index("--diff-gain") + 1])]
    ref, test, out = a[:3]
    r = Image.open(ref).convert("RGB")
    W, H = 898, 506
    r = r.resize((W, H), Image.LANCZOS)
    t = Image.open(test).convert("RGB").resize((W, H), Image.LANCZOS)
    d = np.clip(np.abs(np.asarray(r, float) - np.asarray(t, float)) * gain, 0, 255).astype(np.uint8)
    panels = [r, t, Image.fromarray(d)]
    if "--no-diff" in sys.argv:
        panels = panels[:2]
    canvas = Image.new("RGB", (W * len(panels) + 8 * (len(panels) - 1), H + 22), (255, 255, 255))
    dr = ImageDraw.Draw(canvas)
    names = ["reference", "render", "|difference| x%g" % gain]
    for i, p in enumerate(panels):
        canvas.paste(p, (i * (W + 8), 22))
        if "--labels" in sys.argv:
            dr.text((i * (W + 8) + 4, 5), names[i], fill=(0, 0, 0))
    canvas.save(out)


if __name__ == "__main__":
    main()
