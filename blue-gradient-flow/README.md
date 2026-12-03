# blue-gradient-flow

A looping 12-second motion graphic (360 frames at 30 fps): a soft, slowly flowing
blue light field between two glowing cyan edge lines. It was rebuilt in Remotion
from a reference clip. All content is original and procedural, with no images,
video or stock assets.

- **2D.** One WebGL 2 full-screen fragment shader, drawn from `useCurrentFrame()`.
- **Seamless loop.** Every motion parameter is a periodic Fourier series with a
  360-frame period, so frame 360 draws exactly frame 0.
- **Deterministic.** There is no randomness, clock, `requestAnimationFrame` or
  state. Any frame can be rendered on its own and comes out byte-identical to the
  same frame in a full render.

## Compositions (3840×2160, 30 fps, 360 frames)

| Id | What |
|---|---|
| `V1-blue-gradient-flow` | Version 1: matches the reference (navy → royal blue → cyan). |
| `V2-blue-gradient-flow` | Version 2: the same piece in a warm palette (plum → magenta → coral). |
| `LookDev-blue-gradient-flow` | 3 frames (show frames 0, 120, 180) used to tune the look against the reference. |

## Install

```bash
npm ci
```

Node 20.19+, 22.13+ or 24+. Remotion downloads its own headless Chrome on the
first render.

## Render

4K masters:

```bash
npx remotion render V1-blue-gradient-flow out/V1-blue-gradient-flow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-blue-gradient-flow out/V2-blue-gradient-flow-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

1080p, the files that were delivered:

```bash
npx remotion render V1-blue-gradient-flow out/01-V1-blue-gradient-flow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-blue-gradient-flow out/02-V2-blue-gradient-flow.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K frame:

```bash
npx remotion still V1-blue-gradient-flow out/frame-180-4k.png --frame=180 --scale=1 --gl=angle
```

Preview in the studio with `npm run dev`.

### Render times

These were measured on a 4-core cloud container with no GPU. WebGL ran in
software (SwiftShader).

| | per frame | whole video (360 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | about 0.17 s | about 60 s, including bundling and encoding |
| 4K (`--scale=1`), estimated | about 0.6 s | about 4–5 min, including encoding |

The 4K figure was estimated from a short `--scale=1` run of a few frames, scaled up to
the whole video. `remotion.config.ts` allows up to 5 minutes per frame, because a 4K
frame in software WebGL can take longer than Remotion's default 30 s.

On a machine with a GPU, expect it to be much faster.

## What Version 2 changes, and why

Version 2 changes **only the palette**. Navy → royal blue → cyan becomes deep
plum → magenta → coral, and the edge lines turn pink-white with a rose glow.
Motion, timing, layout, glow and texture are identical. Each colour stop keeps
the brightness (HSV value) of the matching Version 1 stop. That way the dark
areas stay as deep and the light band peaks the same way, so the change reads
as a pure colour change.

Why the palette and not the camera: the reference is a flat, frontal 2D colour
field with no depth and no camera. A camera angle or move would not be clearly
visible on a flat field, or it would break the design. A palette change is
instantly visible and keeps the concept exactly the same.

## Where to change things

| File | What lives there |
|---|---|
| `src/config.ts` | Size, fps, duration, loop length; the colour ramps of both versions (`PALETTE_V1`, `PALETTE_V2`) and the edge-line colours. |
| `src/look.ts` | The look, tuned against the reference: exposure and toe, highlight roll-off, milky lift; edge-line core, glow and haze widths and strengths; end fade and irregularity; grain; dither (amount and cell size). |
| `src/data/blob-motion.json` | The motion: 5 soft elliptical light blobs as 4-harmonic Fourier series, fitted to the reference by `scripts/analysis/fit_global.py`. |
| `src/motion.ts` | Evaluates the motion for a frame. |
| `src/gl/shaders.ts` | The single fragment shader: field → colour ramp → edge lines → dither. |
| `src/GradientFlow.tsx` | The component: draws one frame synchronously in `useLayoutEffect`. |
| `lookdev/compare-*.png` | Look-dev side-by-sides: reference \| render \| difference ×2. |
| `scripts/measure-look.py` | The look measurements: luminance, saturation and hue by band, glow falloff, haze, grain, detail, vignette. Python 3 with numpy and Pillow. |
| `scripts/compare.py` | Makes the side-by-side images. |

Banding: the gradients are dithered ±2.5 levels (triangular) in 2-px cells at
1080p. The more usual ±1 level in 1-px cells is wiped out by H.264 at CRF 16,
and the gradients band again; `look.ts` holds both settings.

## Notes

- `remotion.config.ts` uses a pre-installed headless Chrome only if the sandbox
  path in it exists. Anywhere else Remotion uses its own browser.
- No audio.
