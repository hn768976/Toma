# cube-lattice-sweep

A wall of frosted glass cubes held in a metal truss, with a train of lights travelling
behind it, alternating teal and red. A central block of seven columns stays in place,
while the side blocks step back and return once per loop. Original 3D content, built with Remotion 4.0.548,
three.js 0.178 (@react-three/fiber 9.2 / @remotion/three) and postprocessing 6.39.6.
All versions are pinned exactly.

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-cube-lattice-sweep` | 3840×2160 | 30 | 120 | 4.000 s (seamless loop) |
| `V2-cube-lattice-sweep` | 3840×2160 | 30 | 120 | 4.000 s (seamless loop) |

## Setup

```bash
npm ci
npx remotion studio            # preview
```

Rendering needs Chromium with WebGL2. ANGLE is set in `remotion.config.ts`, and every
command also passes `--gl=angle`. If Remotion can't download its own headless shell,
the config falls back to a Playwright headless shell under `/opt/pw-browsers` when that
folder exists.

## Render

4K masters (`--scale=1`):

```bash
npx remotion render V1-cube-lattice-sweep out/V1-cube-lattice-sweep-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cube-lattice-sweep out/V2-cube-lattice-sweep-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p deliverables (these produced the delivered files):

```bash
npx remotion render V1-cube-lattice-sweep out/01-V1-cube-lattice-sweep.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cube-lattice-sweep out/02-V2-cube-lattice-sweep.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame: `npx remotion still V1-cube-lattice-sweep out/v1-f60.png --frame=60 --scale=1 --gl=angle`

### Render time (measured on the build machine: a 4-core cloud VM, Intel Xeon 2.1 GHz, no GPU, so WebGL runs in software through ANGLE)

| | 1080p (`--scale=0.5`) | 4K (`--scale=1`) |
|---|---|---|
| V1 | 175.0 s (1.46 s/frame) | ≈ 6.6 s/frame, ≈ 13 min (estimate) |
| V2 | 252.1 s (2.10 s/frame) | ≈ 7.4 s/frame, ≈ 15 min (estimate) |

The 4K figure is an estimate. In the ZIP test, one frame was rendered as a still at
both 4K and 1080p. The extra time the 4K still took was added to the measured 1080p cost
per frame. Encoding time is not included. A machine with a GPU is many times faster.

## Version 2: what changes and why

**V2 changes only the camera angle.** V1 looks straight at the wall from the front, like
the reference. V2 is a three-quarter view (`CAMERA_V2` in `src/config.ts`): the camera
moves to the left and slightly down, looks back across the wall, and uses a slightly
longer lens (32° vertical field of view). The wall recedes to the right, so the lights
read as a train travelling into depth. The cube depth, the truss and the side blocks
stepping back and forth also become visible. The reference's flat view hides all of
these. Everything else is identical: geometry, light train, timing, colours and look.

## Where to change things

- **`src/config.ts`**: what the scene is:
  - `LATTICE`: cube size and depth, rounding, truss and rail sizes, back-layer depth. It also sets the
    central window block (`windowHalf` columns either side of the centre) and how far the side
    blocks step back once per loop (`sideRecess`, in cube pitches).
  - `LIGHTS`: speed (`cycleFrames`), spacing between lights, depth behind the glass, falloff.
  - `PALETTE`: the two light colours, linear and HDR-scaled.
  - `CAMERA_V1` / `CAMERA_V2`: camera position, target, lens, and how many cubes are built.
  - `FPS`, `DURATION_FRAMES`, `WIDTH`, `HEIGHT`.
- **`src/look.ts`**: how it looks, shared by V1 and V2: exposure, glass transmission and
  absorption, hot core, light leaking along the gaps, rail glints, truss material, bloom,
  grain, dither, vignette and lens softness. Every value is commented.
- `src/materials.ts`: the GLSL lighting model. `src/postfx.ts`: bloom and the final grade.
  `src/lattice.ts`: the instanced geometry.

The loop is seamless by construction. The lights move exactly two spacings in 120 frames,
and the colours alternate. The side blocks' step back is a full cosine cycle, so frame
120 equals frame 0. If you change the duration, keep
`LIGHTS.cycleFrames = DURATION_FRAMES / 2`.

## Determinism

Everything derives from `useCurrentFrame()`:
- No `Math.random`, `Date.now`, `requestAnimationFrame`, `useFrame` or `useState` drives visuals.
- No temporal AA.
- The scene is rendered by our own frame-keyed effect behind `delayRender`.
- Grain and dither are integer hashes of pixel and frame.

Rendering uses half-float targets plus a ±1/255 dither. The dither fades out in pure
black, so black stays `#000`.

Still compositions:
- `LookDev-start`, `LookDev-middle`, `LookDev-peak`: the reference's key moments, used for look development.
- `LookDev-V2`: the V2 camera.
- `LoopCheck-first` / `LoopCheck-next`: frame 0 and frame N, for the loop test.

## Tools

- `scripts/measure-look.py`: look measurements: luminance percentiles, clipping,
  saturation, hue by zone, glow falloff, haze, grain, detail and vignette.
  `--compare ref.json mine.json` prints the differences.
- `scripts/side-by-side.py`: reference | render | difference image.
- `scripts/qc-video.py`: spec, decode, frame-scan and banding checks for a rendered video.
- `scripts/fit-panels.py`: the fit of the light falloff and glass absorption to the
  reference's panel colours. It needs the reference frames extracted to `REF_FRAMES/`;
  the reference clip is not included.
- `lookdev/`: the final look-dev comparisons (`compare-<moment>.png`: reference | render |
  difference), the measurement table, and a V2 still.
