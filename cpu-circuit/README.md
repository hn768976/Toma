# cpu-circuit

A 3D Remotion piece made with three.js (WebGL 2) and pmndrs `postprocessing`: a
dark circuit board with a central processor and a cooling fan. Orange and blue
trace bundles race out from the chip and drain away. Small SMD lights glitter,
dust floats in the air, and the depth of field slowly closes in as the camera
moves.

- `V1-cpu-circuit` matches the reference camera. It starts top-down with a slow
  clockwise turn, then tilts down to a low angle while pushing in on the chip.
  The camera keys were fitted to the reference by least-squares on landmark
  positions in 7 frames.
- `V2-cpu-circuit` changes **the camera movement only**. It replaces the
  top-down tilt reveal with a steady low-angle orbit of about 150° around the
  chip and a slow push-in. The board, traces, timings, colours and look
  settings are the same as V1.
  *Why:* the orbit is the variant a product or tech reel is most likely to
  need. It shows the chip as a 3D object (fan depth, pins, lid) from the first
  frame instead of a flat map, and it keeps the same story beats, so you can
  cut it next to V1.

Both compositions are 3840×2160, 30 fps, 300 frames (10.000 s), with no audio.
A third composition, `LookDev-cpu-circuit`, renders the 3 look-dev moments as
frames 0–2.

## Install

```bash
npm ci
```

You need Node 20.19+, 22.13+ or 24+. Every package version is pinned exactly in
`package.json` and `package-lock.json`: `remotion`/`@remotion/cli` 4.0.548,
`three` 0.178.0, `postprocessing` 6.39.6 and React 19.3.1.

## Render (4K)

```bash
npx remotion render V1-cpu-circuit out/V1-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cpu-circuit out/V2-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

The 1080p deliverables used `--scale=0.5` instead of `--scale=1`.

For a quick check, render one 4K still:

```bash
npx remotion still V1-cpu-circuit out/v1-frame150.png --frame=150 --scale=1 --gl=angle
```

If your machine cannot download Remotion's headless Chrome, point Remotion at
one you already have with `--browser-executable=/path/to/chrome-headless-shell`.

To preview and edit live, run `npm run dev` (Remotion Studio).

## Where to change things

| What | Where |
|------|-------|
| Colours (board, traces, SMD lights, pin glow, lid strip, screen) | `src/config.ts`, `COLORS` |
| Fan floor and blade gradients | `src/scene/textures.ts` |
| Camera path of V1 and V2 (time, azimuth, elevation, distance, target, FOV) | `src/config.ts`, `CAMERA_V1` / `CAMERA_V2` |
| Trace bundles (paths, lane count, colour, draw and retract timing) | `src/config.ts`, `BUNDLES` |
| Trace speed and width, pulse speed | `src/config.ts`, `TRACE_SPEED`, `TRACE_WIDTH`, `PULSE_SPEED` |
| Counts (SMD lights, dust motes, IC density, board size) | `src/config.ts`, `DOT_COUNT`, `DUST_COUNT`, `IC_AREA`, `IC_CELL`, `BOARD_SIZE` |
| Fan speed | `src/config.ts`, `FAN_SPEED_DEG_PER_S` |
| Look (exposure, lights, fog, bloom, emissive strengths, dust, grain, DOF curve, vignette, CA) | `src/look.ts` |
| Look-dev moments | `src/config.ts`, `LOOKDEV_TIMES` |

## How it is built

- `src/CpuCircuit.tsx` creates one imperative three.js engine per tab. In each
  frame it calls `engine.render(t, frame, cameraKeys)` inside a
  `useLayoutEffect`, wrapped in `delayRender` / `continueRender`.
- The scene uses imperative three.js rather than `@remotion/three`'s
  `ThreeCanvas` because the post chain (DOF, mipmap bloom, CA, vignette, ACES,
  grade, grain) needs an `EffectComposer` that is rendered once per frame, on
  demand.
- `src/scene/build.ts` builds the board, ICs, chips, fan, dots and dust.
  `traces.ts` builds the trace bundles, `textures.ts` makes the procedural
  canvas textures, `post.ts` holds the effect chain and `engine.ts` holds the
  renderer and time evaluation.
- There are no image, model or font files. Every texture is generated
  procedurally and synchronously at start-up.

## Determinism

Every frame is a pure function of the frame number:

- Layouts use `mulberry32(SEED + n)` instead of `Math.random()`.
- Grain is a hash of the pixel and the frame.
- No `requestAnimationFrame`, `useFrame`, `Date.now()`, timers or state drive
  the visuals, and there is no TAA or other accumulation across frames.

A cold-start still of frame 150 is byte-identical to frame 150 of a full
sequence render (see `QC-report.md`). The piece is not a loop: like the
reference, it is a one-way camera move.

## Render times (measured in a 4-vCPU cloud container, software WebGL, no GPU)

| Output | Time |
|--------|------|
| 1080p (`--scale=0.5`), full 300 frames incl. bundling | V1 501 s, V2 484 s (≈1.6–1.7 s/frame) |
| 4K (`--scale=1`), one still from a fresh `npm ci` | 11.6 s incl. ~5.3 s bundling/browser/scene start (≈6.3 s for the frame) |
| 4K full render, estimated | ≈6.3 s/frame × 300 ≈ 30–35 min |

A machine with a real GPU is much faster.

**4K note:** the trace cores are thin and very bright (HDR). At 4K they cover
fewer, brighter pixels that clip harder in the ACES tone mapping, so frames
full of traces come out about 5–7% darker than the 1080p deliverables (frames
without traces match within 1%). If you want the 4K master to match the 1080p
brightness exactly, raise `LOOK.exposure` by about 5% for the 4K render.

## Scripts

- `scripts/measure-look.py` takes look measurements (numpy + Pillow). See the file header.
- `scripts/lookdev.sh` renders the look-dev stills and writes `lookdev/compare-*.png` and `lookdev/look-table.txt`.
