# led-matrix-glow

A 13×7 wall of round LEDs on black. Each LED's brightness follows a slowly drifting,
seeded noise field, so diagonal bands of light wander across the wall. Every LED has a
white-hot core, a glow and a green haze that merges with its neighbours. Behind each lit
region sits a broad wash of light, while the dark bands stay black. Original 2D
content: one full-screen WebGL2 fragment shader inside Remotion 4.0.548. All versions
are pinned exactly.

| Composition | Size | FPS | Frames | Duration |
|---|---|---|---|---|
| `V1-led-matrix-glow` | 3840×2160 | 30 | 300 | 10.000 s (seamless loop) |
| `V2-led-matrix-glow` | 3840×2160 | 30 | 300 | 10.000 s (seamless loop) |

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
npx remotion render V1-led-matrix-glow out/V1-led-matrix-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-matrix-glow out/V2-led-matrix-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p deliverables (these produced the delivered files):

```bash
npx remotion render V1-led-matrix-glow out/03-V1-led-matrix-glow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-led-matrix-glow out/04-V2-led-matrix-glow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame: `npx remotion still V1-led-matrix-glow out/v1-f150.png --frame=150 --scale=1 --gl=angle`

### Render time (measured on the build machine: a 4-core cloud VM, Intel Xeon 2.1 GHz, no GPU, so WebGL runs in software through ANGLE)

| | 1080p (`--scale=0.5`) | 4K (`--scale=1`) |
|---|---|---|
| V1 | 186.5 s (0.62 s/frame) | ≈ 3.2 s/frame, ≈ 16 min (estimate) |
| V2 | 184.7 s (0.62 s/frame) | ≈ 2.5 s/frame, ≈ 13 min (estimate) |

The 4K figure is an estimate. In the ZIP test, one frame was rendered as a still at
both 4K and 1080p. The extra time the 4K still took was added to the measured 1080p cost
per frame. Encoding time is not included. A GPU is many times faster.

## Version 2: what changes and why

**V2 changes only the palette:** green becomes a warm tungsten amber (`PALETTE_V2` in
`src/config.ts`). The reference's identity is the coloured haze around white-hot cores,
so swapping the haze colour is the clearest single change. It turns a "digital/matrix"
green into a "stage light / marquee bulb" warmth. The motion, layout and look settings
are identical.

Amber has one dominant channel, like the green, so it behaves the same through the tone
curve: deep colour in the dark haze, near-white cores. A two-channel colour such as
magenta was tried and washed out to pale pink.

## Where to change things

- **`src/config.ts`**: what the scene is:
  - `GRID`: LED pitch and offsets. The visible grid is 13×7, plus one ring off-frame so glow enters from the edges.
  - `PALETTE_V1` / `PALETTE_V2`: the glow colours.
  - `FIELD`: the animation:
    - `seed`, plus spatial scales `spatialScaleX/Y` (bigger = smaller patches).
    - `bandAngleDeg` / `bandStretch`: direction and length of the light bands (stretch 1 = round patches).
    - `timeRadius`: bigger = faster change.
    - Second octave strength.
    - `threshold` / `range`: how many LEDs are off (lower threshold = more LEDs lit).
    - `levelCurve`: the brightness distribution.
  - `FPS`, `DURATION_FRAMES`, `WIDTH`, `HEIGHT`.
- **`src/look.ts`**: how it looks, shared by V1 and V2:
  - Core size, edge and intensity.
  - Halo and two fog scales.
  - Dim-LED tint, `coreGate` (barely-on LEDs fade out instead of showing as dots), and
    the diffuser-cell texture.
  - The broad wash behind lit regions (`slabAmp`, `slabRadius`, `slabThreshold`, `slabPower`).
  - Highlight bleed (camera-like desaturation of bright light).
  - Exposure, gamma and dither.

  The model is written out in the header comment. The values were fitted to the
  reference by least squares (`scripts/fit-led-look.py`), then adjusted after the look checks.
- `src/shader.ts`: the fragment shader. `src/levels.ts`: per-LED level at a frame.

The loop is seamless by construction. Time enters the 4D simplex noise as a point on a
circle, (cos, sin) of 2π·frame/300, and the frame wraps modulo 300, so frame 300 equals
frame 0.

## Determinism

Everything derives from `useCurrentFrame()`:
- The noise is `@remotion/noise`, seeded by string.
- No `Math.random`, `Date.now`, `requestAnimationFrame` or `useState` drives visuals.
- Each frame is drawn in a `useLayoutEffect` behind `delayRender`.
- Dither is an integer hash of pixel and frame.

The shader computes in float, then applies a ±1/255 triangular dither. The dither fades
out in pure black, so empty areas stay exactly `#000000`.

Still compositions:
- `LookDev-start`, `LookDev-middle`, `LookDev-peak`: LED levels fitted from the reference key frames (`src/lookdev-levels.json`), so the look could be compared like for like.
- `LookDev-V2`: the V2 palette.
- `LoopCheck-first` / `LoopCheck-next`: frame 0 and frame N, for the loop test.

## Tools

- `scripts/measure-look.py`: look measurements. `--compare ref.json mine.json` prints the differences.
- `scripts/side-by-side.py`: reference | render | difference image.
- `scripts/qc-video.py`: spec, decode, frame-scan and banding checks for a rendered video.
- `scripts/fit-led-look.py`: least-squares fit of the look model. It needs the reference
  frames extracted to `REF_FRAMES/`; the reference clip is not included.
- `lookdev/`: the final look-dev comparisons (`compare-<moment>.png`), the measurement
  table, and a V2 still.
