# data-globe

A close, oblique camera skims over a huge globe covered in glowing monospace glyphs. Rows of
characters flicker and change. Cyan `>KEYWORD<` tags drift past, a soft blue light pool sits in
the upper right. It is original content: the words, glyphs and
layout data are our own, and the font is IBM Plex Mono (SIL OFL, included in `public/fonts`).

three.js (WebGL 2) with pmndrs `postprocessing`:
- depth of field;
- mipmap bloom;
- ACES Filmic tone mapping;
- a custom grade, grain and dither pass.

It renders one frame synchronously per Remotion frame.

| Composition | What it is |
|---|---|
| `V1-data-globe` | Matches the reference camera, look and timing. |
| `V2-data-globe` | Same scene with **one change: the camera angle**. The camera is tilted up from the same position, so the globe's curved horizon is in frame. |
| `LookDev-start / -middle / -peak / -probe / -end` | Look-development stills (frames 0, 161, 240, 60, 300). |

3840×2160, 30 fps, 322 frames (10.733 s). There's no audio.

## Install

Node 20.19+ / 22.13+ / 24+.

```bash
npm ci
```

On first render Remotion downloads its Chrome Headless Shell. If your machine blocks that
download, point `REMOTION_BROWSER` at any Chrome / Chrome Headless Shell binary. See `remotion.config.ts`.

## Render the 4K versions

```bash
npx remotion render V1-data-globe out/V1-data-globe-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-data-globe out/V2-data-globe-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render one 4K frame as a quick test:

```bash
npx remotion still V1-data-globe out/v1-frame161.png --frame=161 --scale=1 --gl=angle
```

1080p finals were rendered with the same command at `--scale=0.5`. Pixel-sized effects (bokeh
kernel, grain size) scale with the output height, so 1080p and 4K look the same. Preview with
`npm run dev`.

## Render times

The machine was a 4-vCPU cloud container with no GPU (SwiftShader through ANGLE).

| | per frame | whole clip (322 frames) |
|---|---|---|
| 1080p (measured) | 2.36 s | V1 762 s, V2 757 s (about 12.7 min) |
| 4K (estimated, ×4 pixels) | ~9.5 s | ~51 min each |

A machine with a GPU will be many times faster.

## Version 2: what changes and why

V2 changes **only the camera angle**. The camera keeps V1's position (0.065 globe radii above the
surface) and lens (19.3° vertical FOV). It is tilted up (pitch 0.60 → 0.44 rad) and levelled
(roll −0.26 → −0.12 rad), so the globe's curved horizon and the dark space above it come into the
top quarter of the frame.

The reference is a strongly 3D shot: a lens skimming across a curved surface, so low and steep that
the globe reads as an endless plane. Lifting the gaze to the horizon shows that it is a globe. That
is the clearest single change that keeps the design: same glyph globe, glyph size, keywords, light,
timing and look. The look settings that depend on depth are measured against the
middle of the *visible surface*, not the frame centre:
- focus distance;
- foreground dimming;
- fog density;
- key-light size.

The key-light pool is likewise placed in the upper right of the visible surface. So with the
horizon in frame, V2 keeps the same focus band, dimming and light pool as V1. For V1, where the globe
fills the frame, the two are the same thing.

## Where to change things

- **`src/config.ts`**
  - Duration: `VIDEO`.
  - Colours: `PALETTE`.
  - Glyph grid: cell size, glyph size, blank rate, flicker rate and speed, grid lines, seed.
  - Keywords: the words and where/when they appear.
  - Cameras: `CAMERA_V1` and `CAMERA_V2`.
  - Rotation speed: `MOTION`.
  - Orbit lines: `RINGS`. They are switched **off** (`enabled: false`) because they were removed from both versions on request. Set `enabled: true` to bring back the two white arcs, which follow fitted keyframed paths.
- **`src/look.ts`**
  - Exposure, glyph and keyword brightness.
  - Key-light position, size and power, and fill.
  - Foreground dimming, horizon haze and fog.
  - Depth of field.
  - Bloom.
  - Grade gamma, grain and vignette.
- **`src/sphereShader.ts`**: the globe's surface shader (glyph atlas lookup, flicker, grid lines, lighting, fog).
- **`src/scene.ts`**: scene, camera rig, orbit lines (off by default) and the post-processing chain.

## Determinism

Everything is a pure function of the frame number:
- seeded `mulberry32`, with no `Math.random`;
- no `requestAnimationFrame`, `useFrame` or timers;
- the font loads behind `delayRender`;
- the scene renders synchronously in `useLayoutEffect`.

A frame rendered on its own matches the same frame in a full render byte for byte. The
reference does not loop, so neither does this clip.

## Scripts (how the reference was measured)

- `scripts/measure-look.py`: look metrics for frames; with `--compare ref.json ours.json`, a pass/fail table.
- `scripts/lookdev.sh`: renders the LookDev stills, round-trips them through the final H.264 settings, and prints the look table. The reference stills are not included.
- `scripts/compare.py`: reference | ours | difference side-by-sides.
- `scripts/calibrate-camera.mjs`: fits the V1 camera rig and globe rotation to keyword positions tracked in the reference. The result is in `scripts/camera-v1.json`.
- `scripts/fit-ring-plane.mjs`: fits the orbit-line circles to arc pixels measured in the reference (`scripts/ring-obs.json`).
- `scripts/ring-check.mjs`: prints a fitted line's projected arc.
- `scripts/cell-size.mjs`: glyph cell size.
- `scripts/depths.mjs`: camera-to-surface distances, used to set the focus.
- `scripts/lattice.py`: measures row and column angles.
