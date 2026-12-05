# iridescent-bubble

A single soap-like bubble floating in pure black. Several coloured lights wash across it at
once (deep blue, aqua, pink and white, amber), flickering and swelling to bright flashes over the
14 seconds. A luminous, streaky iridescent rim with white glints frames it. 3D, rendered with
three.js (WebGL 2) driven entirely by the Remotion frame number. It does not loop.

**How the light is made.** The large-scale light is a light map measured from the reference by
`scripts/measure-lightgrid.py`, stored in `src/lightgrid.ts`. For every reference
frame it holds the median colour of 9 rings × 24 sectors around the bubble centre: 216 colours,
a coarse map of where each coloured light falls. The stock watermark of the reference is masked
out before the medians are taken (it is static, so it is found as the sharp detail in the
clip's temporal median), so no trace of it reaches the light. Each video frame interpolates the
map in time, expands its contrast a little (`lightMapContrast`) and paints it onto the sphere
by view angle. Everything finer is procedural, on top of it:
- the rim: eight thin film strands that wander, cross and double (the inner ones are faint
  crescent reflections), a soft sheen under them, short streak highlights and drifting glints;
- the broken inner arcs;
- the thin-film interference colours and the glints;
- the caustic streaks and the wobble;
- bloom and grain.

| Composition                 | Size        | FPS | Frames | Notes                                      |
| --------------------------- | ----------- | --- | ------ | ------------------------------------------ |
| `V1-iridescent-bubble`      | 3840 × 2160 | 30  | 420    | matches the reference (static, centred camera) |
| `V2-iridescent-bubble`      | 3840 × 2160 | 30  | 420    | same bubble and light, moving camera        |
| `LookDev-iridescent-bubble` | 3840 × 2160 | 30  | 3      | the three look-dev moments (frames 0, 210, 360) |

## Install

Requires Node 20+.

```bash
npm ci
```

## Render

4K (full resolution):

```bash
npx remotion render V1-iridescent-bubble out/V1-iridescent-bubble-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-iridescent-bubble out/V2-iridescent-bubble-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-iridescent-bubble out/01-V1-iridescent-bubble.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still, to test the install:

```bash
npx remotion still V1-iridescent-bubble out/frame0.png --frame=0 --scale=1 --gl=angle
```

Preview in the browser: `npm run dev`.

`remotion.config.ts` sets the ANGLE OpenGL renderer, PNG intermediate frames and rspack. It also
points Remotion at a pre-installed headless Chromium if one exists at the sandbox path it names;
on a normal machine that path does not exist and Remotion downloads its own browser.

## What Version 2 changes, and why

**Camera movement.** V1 holds a locked-off, centred camera like the reference. V2 does a slow,
eased push-in that orbits about 60° around the bubble and drifts from slightly above to slightly
below it, while the framing slides from left of centre to right of centre. The bubble, film,
light map, flicker and finish are identical: both compositions render the same `Bubble`
component and only the `camera` prop differs.

The subject is a single 3D object on black. A palette change would fight the reference's
defining cyan-blue light, and a fixed different angle on a sphere looks almost the same as the
original. A moving camera is the change that reads at a glance: the bubble grows in frame, the
iridescent film and the reflections of the studio lights slide across its surface as the
viewpoint orbits, and the composition shifts. It is still clearly the same bubble.

## Where to change things

- **Colours and light timing:** `src/lightgrid.ts`, the measured light map (sRGB bytes:
  frame × ring × sector × RGB at 25 fps). Recolour all of it at once with `lightMapGain` /
  `innerMapGain` in `src/look.ts`, its light/dark contrast with `lightMapContrast`, or the finish-pass `saturation`. Regenerate it from another
  clip with `scripts/measure-lightgrid.py` (Python 3 + numpy + Pillow; give it a folder of PNG frames; the watermark-mask box in the script is specific to the reference clip). Its playback
  speed is `LIGHTGRID_FPS`.
- **Rim:** `src/look.ts` → `rimPeak`, `rimWidth` (position and width of the eight strands),
  `rimStreakGain`, `rimSaturation`, `rimHue` (colour bias), `rimSheen`, `rimGlitter` (streak
  highlights), `rimMottle`, `rimZone`, `rimFloor`, `rimEven`; halo `haloTint`/`haloGain`.
- **Bubble and film:** `src/config.ts` → `BUBBLE` (wobble, film thickness range, which sets the
  iridescent colours, flow speed, swell over the clip).
- **Timing:** `src/config.ts` → `TIMING.durationInFrames`.
- **Camera:** `src/config.ts` → `CAMERA` (V1) and `CAMERA_V2` (start/end azimuth, elevation,
  distance and framing offset of the move).
- **Studio light reflections:** `src/config.ts` → `ENV_LIGHTS`. **Rim glints** (count, position,
  length, brightness, pulse): `src/config.ts` → `GLINTS`.
- **Look (tone mapping, highlight, rim, bloom, softness, grain, dither, black clamp):**
  `src/look.ts`. Every setting has a comment.
- Shaders: `src/shaders.ts`; scene and post-processing: `src/Bubble.tsx`.

## Determinism

Every value is a pure function of `useCurrentFrame()`: the light map is interpolated by time
(its flicker is part of the measured map), the film and wobble use shader noise of `uTime`, and
the grain/dither use an integer hash of pixel and frame. No `Math.random`, no
`requestAnimationFrame`, no `useFrame`, no clocks, no temporal anti-aliasing (4× MSAA on a
half-float target instead). The renderer is created behind `delayRender`, each frame renders
synchronously in `useLayoutEffect`, then `gl.finish()`. The background stays exactly black: values
below 1.5/255 are clamped to 0, and grain and dither are never applied there.

## Render time

Measured on the build machine (software GL through ANGLE/SwiftShader, no GPU):

| Output | Time per frame | 420 frames |
| ------ | -------------- | ---------- |
| 1080p (`--scale=0.5`), measured (V1 7 min 35 s, V2 7 min 45 s) | ≈ 1.1 s | ≈ 7.6–7.8 min |
| 4K (`--scale=1`), estimated from a 1-frame vs 10-frame 4K test | ≈ 3.7 s | ≈ 26–28 min |

On a machine with a real GPU both are much faster.
