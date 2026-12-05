# iridescent-bubble

A single soap-like bubble floating in pure black: a thin iridescent rim (cyan, lilac, green
glints), an interior lit by a soft, drifting cyan-blue light with a hot specular core, and a
light that flickers and swells to bright aqua flashes over the 14 seconds. 3D, rendered with
three.js (WebGL 2) driven entirely by the Remotion frame number. It does not loop.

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
light timing, flicker and finish are identical: both compositions render the same `Bubble`
component and only the `camera` prop differs.

The subject is a single 3D object on black. A palette change would fight the reference's
defining cyan-blue light, and a fixed different angle on a sphere looks almost the same as the
original. A moving camera is the change that reads at a glance: the bubble grows in frame, the
iridescent film and the reflections of the studio lights slide across its surface as the
viewpoint orbits, and the composition shifts. It is still clearly the same bubble.

## Where to change things

- **Colours and light timing:** `src/keyframes.ts` holds the interior colour, rim colour and
  highlight position every 0.2 s, measured from the reference (`INNER_KEYS`, `RIM_KEYS`,
  `SPOT_KEYS`; sRGB 0–255). Edit or replace these to recolour or retime the light.
- **Bubble, film and flicker:** `src/config.ts` → `BUBBLE` (wobble, film thickness range, which
  sets the iridescent colours, flow speed, flicker amount and speed).
- **Timing:** `src/config.ts` → `TIMING.durationInFrames`.
- **Camera:** `src/config.ts` → `CAMERA` (V1) and `CAMERA_V2` (start/end azimuth, elevation,
  distance and framing offset of the move).
- **Studio light reflections:** `src/config.ts` → `ENV_LIGHTS`. **Rim glints** (count, position,
  length, brightness, pulse): `src/config.ts` → `GLINTS`.
- **Look (tone mapping, highlight, rim, bloom, softness, grain, dither, black clamp):**
  `src/look.ts`. Every setting has a comment.
- Shaders: `src/shaders.ts`; scene and post-processing: `src/Bubble.tsx`.

## Determinism

Every value is a pure function of `useCurrentFrame()`: the keyframes are interpolated by time,
the flicker uses seeded `@remotion/noise`, the film and wobble use shader noise of `uTime`, and
the grain/dither use an integer hash of pixel and frame. No `Math.random`, no
`requestAnimationFrame`, no `useFrame`, no clocks, no temporal anti-aliasing (4× MSAA on a
half-float target instead). The renderer is created behind `delayRender`, each frame renders
synchronously in `useLayoutEffect`, then `gl.finish()`. The background stays exactly black: values
below 1.5/255 are clamped to 0, and grain and dither are never applied there.

## Render time

Measured on the build machine (software GL through ANGLE/SwiftShader, no GPU):

| Output | Time per frame | 420 frames |
| ------ | -------------- | ---------- |
| 1080p (`--scale=0.5`), measured | ≈ 0.77–0.88 s | ≈ 5.4–6.1 min |
| 4K (`--scale=1`), estimated from a 10-frame 4K test | ≈ 3–3.6 s | ≈ 21–25 min |

On a machine with a real GPU both are much faster.
