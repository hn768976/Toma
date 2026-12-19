# REVIEW BRIEF - stock-footage look review (fix round, _v2 clips)

You are a fresh, strict Shutterstock / Adobe Stock reviewer. You did not make these clips. Your job is to find everything that would get them rejected or make them look cheap next to the reference clips, and to say exactly how to fix it.

Everything you need is in this folder. Open every image at 100%.

## Material per clip

### cyber-warning-windows_v2-V2
Clip B, cyber-warning-windows (12 s): thin rounded glass panels (transmission, cyan rim) over dense cyan code columns in depth layers; red warning triangles with tight glow; fly-in then slow drift.
- Reference: `cyber_ref.mp4`; V2 source: `02-V2-cyber-alert-windows_v2.mp4`; compared span 12.0 s
- ref | v2 pairs (left = reference, right = V2, 960 px each, evenly spaced): `cyber-warning-windows_v2-V2_pair1_t01.00s.png`, `cyber-warning-windows_v2-V2_pair2_t03.00s.png`, `cyber-warning-windows_v2-V2_pair3_t05.00s.png`, `cyber-warning-windows_v2-V2_pair4_t07.00s.png`, `cyber-warning-windows_v2-V2_pair5_t09.00s.png`, `cyber-warning-windows_v2-V2_pair6_t11.00s.png`
- 4K still `02-V2-cyber-alert-windows_v2.png` (3840x2160), full file: `/home/user/Toma/deliverables/fixround/02-V2-cyber-alert-windows_v2.png`
- Overview with crop boxes: `cyber-warning-windows_v2-V2_still_overview.png`
- 100% crops of the 4K still (judge material, edges, banding, glow here): `cyber-warning-windows_v2-V2_still_crop-centre_960_540_1920x1080.png`, `cyber-warning-windows_v2-V2_still_crop-hero-detail_1128_800_1280x720.png`, `cyber-warning-windows_v2-V2_still_crop-glow-hotspot_832_848_1280x720.png`
- Extra: `cyber-warning-windows_v2-V2_01-V1-cyber-alert-windows_v2.png` (contact sheet = ref | v2 at 1 fps; triptych = ref | path-traced ground truth | raster)

## Checklist (strict)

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
