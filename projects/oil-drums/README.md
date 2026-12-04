# oil-drums — Remotion project (three.js)

Two rows of black steel drums with an oval "OIL" label and a flammable-hazard
diamond. The camera trucks sideways along the stacks in a **seamless 17 s loop**
(510 frames at 30 fps). The compositions are **3840×2160**.

| Composition | What it is |
|---|---|
| `V1-oil-drums` | Matches the reference: front-on camera, raking light from the right, crushed blacks. |
| `V2-oil-drums` | The same scene and the same light. Only the **camera angle** changes: the camera is yawed 34° and tilted up 3°, so the rows recede diagonally into the dark. |
| `LookDev-oil-drums` | Three stills (frames 15, 255, 495) used for look development. |
| `LoopCheck-oil-drums` | 511 frames. Its last frame is "frame 510" and must equal frame 0. |

## Install

Requires Node 20.19+ or 22.13+.

```bash
npm ci
```

Remotion downloads its own headless Chrome on the first render. If that host is
blocked, point it at a local Chrome or Chromium with
`--browser-executable=/path/to/chrome-headless-shell`.

## Render

4K (`--scale=1`):

```bash
npx remotion render V1-oil-drums out/V1-oil-drums-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-oil-drums out/V2-oil-drums-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered finals were made):

```bash
npx remotion render V1-oil-drums out/01-V1-oil-drums.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single 4K frame:

```bash
npx remotion still V1-oil-drums out/frame-255.png --frame=255 --scale=1 --gl=angle
```

The renderer draws at the output pixel ratio (`dpr` = `--scale`), so a 1080p
render does not draw 4K pixels and then throw them away.

## Version 2: what changes, and why

V2 changes only the **camera angle**. The camera is yawed 34° to look along the rows,
lowered slightly and tilted up 3°. The reference is a flat, front-on truck
shot. An oblique angle is the change that best shows that this is a real 3D
scene: the drums overlap in depth and the far drums fade into the black fog.
It keeps the design, the lighting and the seamless loop, because the camera
still moves parallel to the rows. A palette change would also be easy to see,
but the reference's look depends on black paint against black, so recolouring
the drums would lose the design.

## Where to change things

- `src/config.ts`: drum size, spacing (`pitch`), loop length (`LOOP_PITCHES`),
  the two tiers (height, depth, offset and the label angle of each drum), the label
  layout, colours, and the V1/V2 camera.
- `src/look.ts`: everything about the look. This covers the exposure, black point,
  lights (key, strip, fill and ambient), paint roughness, label self-light, fog,
  bloom, vignette, softness and grain. V1 and V2 share it.
- `src/scene/textures.ts`: the procedural paint, label and diamond textures.
  They use a seeded PRNG.
- `src/scene/geometry.ts`: the drum profile (chimes and rolling hoops).

## How it stays deterministic

- Every value comes from `useCurrentFrame()`. The drums slide by
  `phase × 5 pitches` while the camera and lights stay fixed, and the rows repeat
  every 5 drums. Phase 1.0 is therefore exactly phase 0, and the loop is
  byte-exact.
- There is no `Math.random()`. A `mulberry32` stream, seeded at module level,
  supplies every random value.
- The only `useFrame` is the post-processing component's priority-1 callback. It
  issues the draw call when `<ThreeCanvas>` advances to a frame, and it reads
  no clock.
- The font loads behind `delayRender`.
- Grain and the ±1/255 dither are a hash of the pixel position and frame number.
  They fade out in pure black, so the background stays `#000000`.

## Look-dev

`scripts/measure-look.py` measures exposure, colour, glow, haze, grain, detail and
vignette for a frame or a video, optionally against a reference
(`--ref` / `--ref-video`). `scripts/lookdev-compare.py` renders nothing itself: it compares
the `LookDev-*` still sequence with reference frames and writes `lookdev/`.
`lookdev/final-table.txt` and `lookdev/measures.json` hold the frozen look numbers. The
side-by-side images contain frames of the third-party reference clip, so they are not
part of this ZIP. They are in the repository and in `QC-report.md`.

## Render times

These were measured in a 4-core cloud container with no GPU (Chromium headless shell, SwiftShader through ANGLE). A machine with a GPU will be much faster.

| Render | Time |
|---|---|
| V1 at 1080p (`--scale=0.5`) | 637–721 s for 510 frames (1.25–1.4 s/frame) |
| V2 at 1080p | 890–1000 s (1.75–1.95 s/frame); the oblique view shows more drums |
| 4K (`--scale=1`) | about 4× the 1080p time (estimated): about 5–8 s/frame, 45–65 min per video |
| One 4K still (`remotion still`) | 11–13 s including bundling |

## Assets

`public/fonts/oswald-latin-500-normal.woff2` is Oswald, under the SIL Open Font
License (see `OFL-Oswald.txt`). There are no other external assets: the
geometry and textures are generated in code.
