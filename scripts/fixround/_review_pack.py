#!/usr/bin/env python3
"""Worker for review_pack.sh (reads the JSON manifest it writes). Not meant to be run by hand.

Per clip: 6 evenly spaced ref | v2 pairs (each side 960 px wide), 100% crops of the 4K still
(given --crop boxes, else: centre 1920x1080, the most detailed 1280x720 window = hero, and the
brightest-emissive 1280x720 window = glow check), an overview of the still with the crop boxes,
copies of extra files; then REVIEW_BRIEF.md for the whole folder.
"""
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _frames as F  # noqa: E402

PAIR_W = 960


def best_window(score, cw, ch, step):
    """Top-left (x, y) of the cw x ch window with the largest summed score (score at 1/step res)."""
    s = np.pad(score.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    w, h = cw // step, ch // step
    tot = s[h:, w:] - s[:-h, w:] - s[h:, :-w] + s[:-h, :-w]
    y, x = np.unravel_index(np.argmax(tot), tot.shape)
    return int(x * step), int(y * step)


def auto_crops(img):
    """centre 1920x1080; hero-detail = most edge detail, weighted towards the frame centre (the hero
    object, not peripheral code text); glow-hotspot = most bright saturated (emissive) pixels, same centre weighting.
    For anything else pass explicit --crop boxes."""
    step = 8
    cw, ch = min(1280, img.width), min(720, img.height)
    rgb = np.asarray(img.resize((img.width // step, img.height // step), Image.BILINEAR), np.float32) / 255.0
    small = rgb @ np.array([0.2126, 0.7152, 0.0722], np.float32)
    lap = np.abs(4 * small[1:-1, 1:-1] - small[:-2, 1:-1] - small[2:, 1:-1] - small[1:-1, :-2] - small[1:-1, 2:])
    lap = np.pad(lap, 1)
    hh, ww = small.shape
    yy, xx = np.mgrid[0:hh, 0:ww]
    centre_w = np.exp(-(((xx - ww / 2) / (0.3 * ww)) ** 2 + ((yy - hh / 2) / (0.3 * hh)) ** 2))
    lap *= centre_w
    fw, fh = min(1920, img.width), min(1080, img.height)
    crops = [("centre", ((img.width - fw) // 2, (img.height - fh) // 2, fw, fh))]
    x, y = best_window(lap, cw, ch, step)
    crops.append(("hero-detail", (x, y, cw, ch)))
    v, mn = rgb.max(axis=2), rgb.min(axis=2)
    sat = (v - mn) / np.maximum(v, 1e-6)
    emis = v ** 8 * sat  # near-clipped AND saturated = emissive core (not bright blue background)
    bright = np.clip(emis - float(np.percentile(emis, 99.0)), 0, None) * centre_w  # top 1 % emissive
    if bright.sum() > 0:
        x, y = best_window(bright, cw, ch, step)
        crops.append(("glow-hotspot", (x, y, cw, ch)))
    return crops


def clip(c, out, notes):
    name = c["name"]
    ref = F.Source(c["ref"])
    v2 = F.Source(c["v2"], c.get("fps", 30.0))
    dur = min(ref.duration, v2.duration)
    files = {"pairs": [], "crops": [], "extra": []}
    H = int(round(PAIR_W * 9 / 16))
    seen = set()
    for i in range(6):
        t = dur * (i + 0.5) / 6
        tv = v2.time_of(t)          # stills folder: nearest rendered second; ref uses the same time
        if tv in seen:              # too few stills for 6 distinct times
            continue
        seen.add(tv)
        a, b = ref.at(tv), v2.at(tv, tol=1e9)
        pa = F.tag(F.fit(a, PAIR_W, H), f"REFERENCE  t={tv:.2f}s")
        pb = F.tag(F.fit(b, PAIR_W, H), f"V2  t={tv:.2f}s")
        im = Image.new("RGB", (2 * PAIR_W + 8, H), (18, 18, 22))
        im.paste(pa, (0, 0)); im.paste(pb, (PAIR_W + 8, 0))
        fn = f"{name}_pair{len(seen)}_t{tv:05.2f}s.png"
        im.save(os.path.join(out, fn)); files["pairs"].append(fn)
    if c.get("still"):
        st = Image.open(c["still"]).convert("RGB")
        crops = [(f"crop{k + 1}", tuple(b)) for k, b in enumerate(c.get("crops", []))] or auto_crops(st)
        ov = st.copy()
        d = ImageDraw.Draw(ov)
        for k, (label, (x, y, w, h)) in enumerate(crops):
            w, h = min(w, st.width), min(h, st.height)
            x, y = max(0, min(x, st.width - w)), max(0, min(y, st.height - h))
            fn = f"{name}_still_crop-{label}_{x}_{y}_{w}x{h}.png"
            st.crop((x, y, x + w, y + h)).save(os.path.join(out, fn))
            files["crops"].append(fn)
            d.rectangle([x, y, x + w, y + h], outline=(255, 60, 60), width=max(3, st.width // 640))
            d.text((x + 12, y + 8 + k * st.height // 26), label, fill=(255, 60, 60), font=F.font(st.height // 30))
        ov = ov.resize((1920, int(round(1920 * st.height / st.width))), Image.LANCZOS)
        fn = f"{name}_still_overview.png"
        ov.save(os.path.join(out, fn)); files["overview"] = fn
        files["still"] = os.path.basename(c["still"])
        files["still_path"] = os.path.abspath(c["still"])
        files["still_size"] = f"{st.width}x{st.height}"
    for e in c.get("extra", []):
        dst = os.path.join(out, f"{name}_{os.path.basename(e)}")
        shutil.copy2(e, dst); files["extra"].append(os.path.basename(dst))
    notes.append((c, files, dur))


CHECKLIST = """\
Judge as a strict Shutterstock / Adobe Stock video reviewer who rejects anything that looks cheap. For EACH
clip, compare V2 against the reference look (the refs are watermarked stock previews: ignore the watermark,
and flag it if any watermark-like text appears in V2). Check every item; "fine" is a valid finding only if
you looked.

1. **Material realism** - metal (coins: cool blue-silver, not chalk white or grey plastic; crisp rim/edge
   highlights; reeded edges read as reeds, not noise; faces show soft environment reflections) and glass
   (cyber: panels read as thin glass slabs: transmission, refraction of the code behind, bright fresnel rim;
   not flat tinted rectangles or frosted plastic).
2. **Lighting match** - key direction, softbox shapes in reflections, rim strips, blue bounce: same mood
   and direction as the reference; no flat/ambient-only look; contact shadows / dark gaps where objects meet.
3. **Contrast** - black depth and highlight roll-off vs the reference; no milky lifted blacks, no clipped
   highlight blobs; background gradient/haze depth like the reference.
4. **Glow tight, no wash** - emissive cores (arrows, warning icons, edge lines) have a tight bright core
   and a controlled halo; no veil of bloom over the frame, no pink/red wash, no glow bleeding over objects.
5. **Depth order** - correct occlusion (stack-top arrows behind/above their stacks, only the front-centre
   arrow in front; cyber panels spread over depth layers, hero in front); nothing intersecting.
6. **Broken shapes** - clipped/torn geometry, missing faces, z-fighting, aliasing stair-steps, broken or
   blobby triangles/icons (defocused icons must stay triangle-shaped), coins poking through each other.
7. **Smeary blur** - DOF/motion blur must look like lens bokeh; flag smudged, doubled, ghosted or
   low-res-looking regions, especially on text/code and icon edges.
8. **Banding** - gradients in background, glow halos, vignette and reflections: look for steps/contours
   in the 4K crops (8-bit stills); flag any visible banding or blocky compression.
9. **Cheap / AI-made look** - plasticky CG, generic glow-everything, inconsistent detail, mushy textures,
   uncanny symmetry, anything that would make a stock reviewer reject it as low-effort or AI-generated.
10. **Technical** (from the still and previews) - noise/fireflies, flicker hints between pairs, stray pixels,
   edge artefacts at frame borders, wrong aspect, letterboxing.
"""

FORMAT = """\
## Required answer format

Write `review.md` with this structure, nothing else:

```
# Review: <clip name>
Verdict: ACCEPT | REJECT (would a strict stock reviewer accept it as is?)
Overall match to reference look: <0-10>

## Issues
1. [BLOCKER|MAJOR|MINOR] <short title>
   - Where: <file name> + location (e.g. "pair3, left third, front coin stack rim" / "crop hero-detail, top-right")
   - What: <what is wrong, compared with the reference>
   - Fix: <one concrete, actionable change: material/light/post parameter with a value, geometry change, etc.>
2. ...

## Checklist
1 material realism: <ok | issue #n> ... 10 technical: <ok | issue #n>
```

Rules: number every issue; one problem per issue; order by severity (BLOCKER = would be rejected,
MAJOR = clearly visible / hurts sales, MINOR = polish). Every issue needs a location you can point at
in the files and a concrete fix (e.g. "rim strip Lightformer intensity 5 -> 3", "bloom luminanceThreshold
0.8 -> 1.0", "add 1/255 dither to background gradient"), not "improve lighting". Do not praise; do not
restate the brief. If you cannot see something, say so instead of guessing.
"""


def brief(out, notes):
    L = ["# REVIEW BRIEF - stock-footage look review (fix round, _v2 clips)", "",
         "You are a fresh, strict Shutterstock / Adobe Stock reviewer. You did not make these clips. "
         "Your job is to find everything that would get them rejected or make them look cheap next to "
         "the reference clips, and to say exactly how to fix it.", "",
         "Everything you need is in this folder. Open every image at 100%.", "",
         "## Material per clip", ""]
    for c, files, dur in notes:
        L.append(f"### {c['name']}")
        if c.get("desc"):
            L.append(c["desc"])
        L.append(f"- Reference: `{os.path.basename(c['ref'])}`; V2 source: `{os.path.basename(c['v2'].rstrip('/'))}`; "
                 f"compared span {dur:.1f} s")
        L.append("- ref | v2 pairs (left = reference, right = V2, 960 px each, evenly spaced): " +
                 ", ".join(f"`{f}`" for f in files["pairs"]))
        if files.get("still"):
            L.append(f"- 4K still `{files['still']}` ({files['still_size']}), full file: `{files['still_path']}`")
            L.append(f"- Overview with crop boxes: `{files['overview']}`")
            L.append("- 100% crops of the 4K still (judge material, edges, banding, glow here): " +
                     ", ".join(f"`{f}`" for f in files["crops"]))
        if files["extra"]:
            L.append("- Extra: " + ", ".join(f"`{f}`" for f in files["extra"]) +
                     " (contact sheet = ref | v2 at 1 fps; triptych = ref | path-traced ground truth | raster)")
        L.append("")
    L += ["## Checklist (strict)", "", CHECKLIST, FORMAT]
    p = os.path.join(out, "REVIEW_BRIEF.md")
    open(p, "w").write("\n".join(L))
    print(f"wrote {p}")


def main():
    m = json.load(open(sys.argv[1]))
    out = m["out"]
    os.makedirs(out, exist_ok=True)
    notes = []
    for c in m["clips"]:
        clip(c, out, notes)
        print(f"clip {c['name']}: done")
    brief(out, notes)


if __name__ == "__main__":
    main()
