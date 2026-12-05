# fluted-glass

A warm, amber light pattern drifting behind vertical fluted (reeded) glass: soft bands of
light slide sideways through the flutes, and each flute's edge catches a thin gold line with a
red/green chromatic fringe toward the frame edges. 2D, rendered by a single WebGL 2 fragment
shader. Ten seconds, seamless loop every 5 s (150 frames).

| Composition        | Size        | FPS | Frames | Notes                                    |
| ------------------ | ----------- | --- | ------ | ---------------------------------------- |
| `V1-fluted-glass`  | 3840 × 2160 | 30  | 300    | matches the reference (amber palette)    |
| `V2-fluted-glass`  | 3840 × 2160 | 30  | 300    | same animation, cobalt/cyan palette      |
| `LookDev-fluted-glass` | 3840 × 2160 | 30 | 3   | the three look-dev moments (frames 0, 75, 120) |
| `LoopCheck-fluted-glass` | 3840 × 2160 | 30 | 2 | renders frame 0 and frame 300 (must be identical) |

## Install

Requires Node 20+.

```bash
npm ci
```

## Render

4K (full resolution):

```bash
npx remotion render V1-fluted-glass out/V1-fluted-glass-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-fluted-glass out/V2-fluted-glass-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered MP4s were made):

```bash
npx remotion render V1-fluted-glass out/03-V1-fluted-glass.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still, to test the install:

```bash
npx remotion still V1-fluted-glass out/frame0.png --frame=0 --scale=1 --gl=angle
```

Preview in the browser: `npm run dev`.

`remotion.config.ts` sets the ANGLE OpenGL renderer, PNG intermediate frames and rspack. It also
points Remotion at a pre-installed headless Chromium if one exists at the sandbox path it names;
on a normal machine that path does not exist and Remotion downloads its own browser.

## What Version 2 changes, and why

**Palette.** V2 swaps the amber/gold light for a cobalt-to-cyan ramp with ice-blue edge lines;
the flutes, timing, light motion, chromatic fringes and grain are identical (both compositions
render the same `FlutedGlass` component, only the `palette` prop differs).

The reference is a flat, frame-filling abstract texture with no subject and no depth, so a
camera angle or camera move has nothing to reveal and would just crop or skew the pattern. Its
character is almost entirely its colour, which makes the palette the change that is clearly
visible at a glance while staying obviously the same design.

## Where to change things

- **Colours:** `src/config.ts` → `PALETTE_V1` / `PALETTE_V2`. Each palette is a luminance → RGB
  ramp (`ramp: [L, r, g, b][]`, L in 0–255 of the underlying light) plus the flute edge colour
  (`edgeColor`).
- **Counts and geometry:** `src/config.ts` → `FLUTES` (`pitch` = flute width as a fraction of
  the frame width, so 1/pitch ≈ 25 flutes; `offset`; `magnification`, the inverted lens
  strength of each flute).
- **Timing:** `src/config.ts` → `TIMING` (`durationInFrames`, `loopFrames`) and `LIGHT.period`,
  `LIGHT.lagFramesPerHeight` (the diagonal delay of the light from top to bottom). The light
  pattern is periodic, so any `durationInFrames` that is a multiple of `loopFrames` loops.
- **Light pattern:** `src/config.ts` → `LIGHT` (static profile and Fourier harmonics measured from
  the reference, vertical brightness profile).
- **Look (exposure, contrast, edge width, chromatic aberration, grain, dither):**
  `src/look.ts`. Every setting has a comment.
- Shader: `src/shaders/fluted.ts`; WebGL 2 canvas wrapper: `src/gl/GlCanvas.tsx`.

## Determinism

Every value is a pure function of `useCurrentFrame()`. No `Math.random`, no
`requestAnimationFrame`, no clocks; the grain and dither use an integer hash of pixel and frame.
The canvas draws synchronously behind `delayRender` and calls `gl.finish()` before Remotion
captures it. A cold single-frame render matches the same frame from a range render byte for byte,
and frame 300 equals frame 0 byte for byte (see `LoopCheck-fluted-glass`).

## Render time

Measured on the build machine (software GL through ANGLE/SwiftShader, no GPU):

| Output | Time per frame | 300 frames |
| ------ | -------------- | ---------- |
| 1080p (`--scale=0.5`), measured | ≈ 1.0–1.3 s | ≈ 5–6.5 min |
| 4K (`--scale=1`), estimated from a 10-frame 4K test | ≈ 4.5–5.5 s | ≈ 23–28 min |

On a machine with a real GPU both are much faster.
