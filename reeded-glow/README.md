# reeded-glow

A warm band of light scrolling behind vertical reeded (fluted) glass: 13 flutes, a seamless
10-second loop. Original procedural rebuild in a WebGL 2 shader; no footage or images are used.

| Composition | What | Size | Frames |
|---|---|---|---|
| `V1-reeded-glow` | Matches the reference: amber palette | 3840×2160, 30 fps | 300 (10.000 s) |
| `V2-reeded-glow` | Same motion and glass, **glacial palette** | 3840×2160, 30 fps | 300 (10.000 s) |
| `LookDev/LookDev-reeded-glow` | The three look-dev key moments (frames 0, 150, 225) as stills | 3840×2160 | 3 |

## Install

Node 20.19+, 22.13+ or 24+.

```bash
npm ci
```

## Render

4K (the compositions' native size):

```bash
npx remotion render V1-reeded-glow out/V1-reeded-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-reeded-glow out/V2-reeded-glow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p (how the delivered files were made):

```bash
npx remotion render V1-reeded-glow out/01-V1-reeded-glow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still:

```bash
npx remotion still V1-reeded-glow out/frame-150.png --frame=150 --scale=1 --gl=angle
```

Preview: `npm run dev` (Remotion Studio).

`--gl=angle` is the renderer the deliverables were made with (`remotion.config.ts` sets it too).
On a machine without a GPU, as here, it falls back to SwiftShader on the CPU, and every frame is
bit-for-bit reproducible. On a machine with a GPU it uses the GPU, which is faster; output can then
differ by a code value or so between GPUs. To force the CPU path anywhere, use `--gl=swangle`. If Remotion cannot download its
headless browser on your network, the config falls back to a local Chromium headless shell when
one exists at `/opt/pw-browsers/chromium_headless_shell`; otherwise point
`Config.setBrowserExecutable` at your own Chrome.

## What V2 changes, and why

V2 swaps the **palette** and changes nothing else: same flutes, band spacing, scroll speed,
travelling arch and timing. The amber ramp (peach crest, orange, rust, maroon trough) becomes a
luminance-matched glacial ramp (ice-white crest, aqua, teal, deep ink-blue), and the seam light
is tinted cool to match. The reference is a flat, front-on, camera-less field whose identity is
its warm light seen through fluted glass. A camera angle or move would expose the panel's edges
or just skew the stripes, which changes the design rather than varying it. A palette change keeps
every beat identical and reads instantly. Each stop matches the luminance of the original
stop, so the light still falls off the same way.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Size, fps, duration; flute count; the `FIELD` motion block: band spacing (`bandsPerHeight`), scroll (`cyclesPerLoop`), the travelling arch (`archTravelFlutesPerLoop`, `archCos`/`archSin`, `sway`, `edgeTerms`); both palettes (`PALETTE_AMBER`, `PALETTE_GLACIAL`, crest → trough → crest); the V2 seam tint; look-dev frames. |
| `src/look.ts` | Look settings in tuning order: exposure, black lift, glass-edge colour shift, seam line and halo, streaks (off), supersampling, grain, dither. |
| `src/data/measured.ts` | Measured tables: the per-flute phase correction (6 harmonics) and the glass-edge colour-shift table. Set `phaseCorrectionAmount` (config) or `edgeShiftAmount` (look) to 0 to switch either off. |
| `src/shaders/reeded.ts` | The fragment shader. |
| `src/ReededGlow.tsx` | Turns the frame number into uniforms (loop phase `tau = frame / 300`). |

Everything is driven by `useCurrentFrame()`: no clocks, no randomness. The grain and dither
come from a hash of pixel and frame, and the dither seed wraps with the loop, so frame 300 is
exactly frame 0. The motion terms are whole cycles per loop, so the loop is seamless.

## Render time

Measured in a 4-vCPU cloud container with no GPU (`--gl=angle`, which falls back to SwiftShader on the CPU):

| Composition | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `V1-reeded-glow` | 127 s for 300 frames (0.42 s/frame) | about 8 min (1.7 s/frame: 4× the pixels) |
| `V2-reeded-glow` | 127 s for 300 frames (0.42 s/frame) | about 8 min (1.7 s/frame: 4× the pixels) |

The 4K figure scales the measured 1080p time by the pixel count (the shaders run per pixel on the CPU). On a machine with a GPU, `--gl=angle` uses it and renders much faster.

## Look-development tools

`scripts/measure-look.py` measures a frame's tonal and colour statistics and compares two frames
(±10% / ±10° targets). `scripts/compare-images.py` makes side-by-side and difference images.
