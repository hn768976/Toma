# data-hud — Remotion project (three.js)

A tilted, procedurally laid-out data-HUD board with grid, node graphs, bar charts,
number columns, gauges and panels. A trucking camera with shallow depth of
field moves over it for **20 s** (600 frames at 30 fps). The compositions are
**3840×2160**. The clip does not loop, just like the reference.

| Composition | What it is |
|---|---|
| `V1-data-hud` | Matches the reference: navy board, cobalt/cyan charts and small amber markers. |
| `V2-data-hud` | Same board, camera, depth of field and timing. Only the **colour palette** changes: wine-black board, magenta/rose charts and mint-cyan markers. |
| `LookDev-data-hud` | Three stills (frames 15, 300, 585) used for look development. |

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
npx remotion render V1-data-hud out/V1-data-hud-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-data-hud out/V2-data-hud-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered finals were made):

```bash
npx remotion render V1-data-hud out/03-V1-data-hud.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

A single 4K frame:

```bash
npx remotion still V1-data-hud out/frame-300.png --frame=300 --scale=1 --gl=angle
```

The bokeh size, softness and grain are defined relative to a 1080p frame and
scale with the output, so 1080p and 4K renders look the same.

## Version 2: what changes, and why

V2 changes only the **colour palette** (`PALETTES.v2` in `src/config.ts`). The
layout, camera move, depth of field, bloom and timing are identical.

The reference's identity is a colour code: blue data with sparse warm
markers. A HUD is exactly the kind of design that gets re-skinned per brand or
per mood, and swapping that code is the change a viewer notices at once. A new
camera angle or move would fight the reference's single, steady truck shot.
The new palette keeps the same logic: a dark base, one dominant chart colour,
and one sparse, contrasting marker colour.

## Where to change things

- `src/config.ts`: duration, board size and texture resolution (`BOARD`), the
  camera (target, velocity, distance, elevation, azimuth, roll, FOV), the board's
  far edge (`FAR_EDGE`, which shapes the empty dark wedge top-left), depth of
  field (`DOF`) and both palettes.
- `src/look.ts`: exposure, glow gain, bloom, fog (depth fade), vignette,
  softness and grain. V1 and V2 share it.
- `src/scene/hud.ts`: the module layout (module types, sizes, weights and fill
  density) and how each module is drawn. The layout is seeded
  (`BOARD.seed`), so changing the seed gives a new board.

## How it stays deterministic

- The camera position is a pure function of `frame / fps`. Nothing animates on
  a clock.
- There is no `Math.random()`. The layout and every module use seeded
  `mulberry32` streams.
- The board is drawn once into canvas tiles after the font has loaded (behind
  `delayRender`).
- The only `useFrame` is the post-processing component's priority-1 callback. It
  issues the draw call when `<ThreeCanvas>` advances to a frame.
- Grain and the ±1/255 dither are a hash of the pixel position and frame number.
- Bloom and depth-of-field targets are half-float.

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
| V1 or V2 at 1080p (`--scale=0.5`) | about 605 s for 600 frames (1.0 s/frame) |
| 4K (`--scale=1`) | about 4× the 1080p time (estimated): about 4 s/frame, about 40 min per video |
| One 4K still (`remotion still`) | 12–13 s including bundling |

## Assets

`public/fonts/ibm-plex-mono-latin-500-normal.woff2` is IBM Plex Mono, under the
SIL Open Font License (see `OFL-IBMPlexMono.txt`). Everything else is
generated in code.
