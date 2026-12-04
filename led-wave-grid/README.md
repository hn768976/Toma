# led-wave-grid

A 24 × 14 wall of round LED lamps playing a sequence of travelling wave
patterns: chevrons sweeping right, a mirrored converging X, chevrons sweeping
left, bands closing on the middle row, expanding rings, and wide ellipses. It
starts and ends on the dark wall. 22.6 s, 678 frames at 30 fps.

Everything is procedural. A WebGL2 fragment shader draws the lamps, glow,
lens texture, grain and dither. A pure function of the frame number drives
every lamp (`src/waves.ts`). There is no randomness, clock, texture or font to
load.

| Composition | What it is |
|---|---|
| `V1-led-wave-grid` | Version 1: front view, matching the reference (3840 × 2160, 30 fps, 678 frames) |
| `V2-led-wave-grid` | Version 2: the same wall and animation seen from an oblique 3D camera |
| `LookDev-led-wave-grid` | the 3 look-development stills (frames 60, 186, 549) |

## Install

Needs Node 20.19+, 22.13+ or 24+.

```console
npm ci
```

## Render

4K masters (full resolution):

```console
npx remotion render V1-led-wave-grid out/V1-led-wave-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-wave-grid out/V2-led-wave-grid-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (the delivered files):

```console
npx remotion render V1-led-wave-grid out/01-V1-led-wave-grid.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-wave-grid out/02-V2-led-wave-grid.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still: `npx remotion still V1-led-wave-grid out/still.png --frame=300 --scale=1 --gl=angle`

Preview in the Studio: `npm run dev`.

`--gl=angle` is required, because the scene is a WebGL2 shader. `remotion.config.ts` also sets it, and uses a
locally installed `chrome-headless-shell` when one exists at the path written there.
Otherwise Remotion downloads its own browser on first run.

**Render time** (4-core cloud VM, no GPU, so WebGL2 runs in software through SwiftShader;
a machine with a GPU is much faster):

| Composition | 1080p per frame (measured) | Full 1080p render (measured) | 4K per frame (measured on 60 frames) | Full 4K render (estimated) |
|---|---|---|---|---|
| `V1-led-wave-grid` | 0.78 s | 447.5 s for 678 frames (0.66 s/frame) | 3.71 s | about 42 min (678 × 3.71 s) |
| `V2-led-wave-grid` | 0.84 s | 474.6 s for 678 frames (0.70 s/frame) | 3.49 s | about 39 min (678 × 3.49 s) |

The per-frame numbers come from rendering frames 100–159 with the final settings at
`--scale=0.5` and `--scale=1`; they include about 10 s of bundling and browser start.
4K costs about 4.5× 1080p, because the shader runs once per output pixel.

## Where to change things

| What | File |
|---|---|
| Grid size, wave speed, every wave family (wavelength, direction, phase, which bands are lit), the mirror-line keyframes, timing beats | `src/config.ts` |
| Camera for Version 2 (position, target, field of view) | `src/config.ts` → `CAMERA_V2` |
| Lamp colour ramp (dim violet → pink → orange → gold → white-hot centre) | `src/look.ts` → `LAMP_RAMP` |
| Exposure, lamp size and softness, hot centre and core falloff, rim ring, LED die point, lens texture and streaks (`grating`), glow colours and sizes, spill onto unlit lamps, hot (flaring) lamps, veil, grain, dither, vignette | `src/look.ts` → `LOOK` |
| Per-lamp brightness variation and the share of hot lamps (seeded) | `src/config.ts` → `LED_VARIATION` |
| The intensity model (how the waves combine) | `src/waves.ts` |
| The shader | `src/LedWall.tsx` |

## Version 2: what changes and why

**V2 changes the camera angle.** The wall, the animation, the colours and the
look settings are identical to V1. V2 views the wall from an oblique 3D camera
low on the left, about 30° off the wall's axis: a real ray–plane intersection in
the shader, not a 2D skew. The wall recedes to the right, with true perspective
foreshortening of the lamps and their glow. The camera is framed so the wall
fills the picture, as it does in the reference; only the far top-right corner
shows the wall's end.

An LED wall is a physical object in a room, so seeing it from an angle is the
most natural alternative view. It also makes the travelling waves read as depth
(they run towards and away from the camera). A palette change would fight the
reference's identity, which is the violet-to-warm-white lamp ramp. A camera
movement would compete with the motion of the waves themselves.

## Determinism

- Every value comes from `useCurrentFrame()`: no `Math.random`, `Date.now`,
  `requestAnimationFrame` or state-driven animation.
- The per-lamp variation uses a mulberry32 generator seeded at module level.
- The shader is drawn synchronously in `useLayoutEffect` with
  `preserveDrawingBuffer` and `gl.finish()`, so any frame rendered on its own
  matches the same frame of a full render byte for byte.
- Banding: ±1/255 triangular dither in the final pass, never applied to pure black.

## How the motion was derived

The reference's lamp brightness was sampled at every lamp centre in every frame
(24 × 14 × 678). Each pattern was then fitted with a phase-wave model by least
squares. All families travel exactly one wavelength per 8.5 frames. Integer band
identities gate when each family starts and stops, and a moving mirror line folds
the first family into the converging X. The fitted values are the numbers in
`src/config.ts`.
