# motor-assembly

An exploded electric-motor assembly drifting past the camera on a dark technical
floor: blue plastic parts, dark metal, chrome rings and bolts, cyan holographic
sleeves, and floor HUD graphics (blueprint outline, ruler, a counting number and
animated dash bars). Built with Remotion and three.js (WebGL 2), all original
geometry, no external models, images or footage.

| Composition | Size | FPS | Frames | Length |
|---|---|---|---|---|
| `V1-motor-assembly` | 3840×2160 | 30 | 360 | 12.000 s |
| `V2-motor-assembly` | 3840×2160 | 30 | 360 | 12.000 s |
| `LookDev-motor-assembly` | 3840×2160 | 30 | 3 | the three look-dev moments (frames 0, 180, 357) |

## Install

Node 20.19+ (or 22.13+ / 24+).

```bash
npm ci
```

## Render in 4K

```bash
npx remotion render V1-motor-assembly out/V1-motor-assembly-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-motor-assembly out/V2-motor-assembly-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

(`npm run render:v1` / `npm run render:v2` run the same commands.) For 1080p,
use `--scale=0.5` instead (`npm run render:v1:1080`). The scene renders at the
output size, so `--scale=0.5` is a real 1920×1080 render, not a downscale.

Preview in the browser with `npm run dev`.

### Render time

Measured on the build machine (a shared cloud container, software GL through
ANGLE, other jobs running at the same time), 1080p with `--scale=0.5`:

| Composition | Frames | Wall time | Per frame |
|---|---|---|---|
| `V1-motor-assembly` @ 1080p | 360 | 8 min 16 s | ≈ 1.4 s |
| `V2-motor-assembly` @ 1080p | 360 | 8 min 03 s | ≈ 1.3 s |
| either @ 4K (estimate) | 360 | ≈ 30–35 min | ≈ 5–6 s |

The 4K figure is an estimate: four times the pixels, scaled from the 1080p
times and checked against a single 4K still (see the QC report). A machine with
a GPU renders much faster.

## What V2 changes, and why

**V2 changes the colour palette only.** The camera, models, motion, lights and
the whole look chain are shared; only `PALETTE_V2` replaces `PALETTE_V1`. The
blue-and-cyan scheme is the reference's single most defining trait, so swapping
it for an "industrial amber" scheme (orange plastic, warm grey metal, amber
holograms and HUD, warm brown floor) gives a clearly different film while the
composition and timing stay frame-for-frame identical, which makes the change
easy to read side by side.

## Where to change things

- **Colours:** `src/config.ts` → `PALETTE_V1` (reference match) and `PALETTE_V2`.
- **Counts** (bolts, holes, gear teeth, rotor bars, hologram streak columns, HUD
  dash lines, ruler ticks…): `src/config.ts` → `COUNTS`.
- **Timings** (camera acceleration and stop, wire and gear spin, hologram scroll,
  number counter step and start value, HUD fade-ins): `src/config.ts` → `TIMING`.
- **Layout / camera keys:** `src/config.ts` → `LAYOUT`.
- **Look** (exposure, tone mapping, bloom, grain, vignette, lens softness, depth of
  field, light strengths, fog, material response): `src/look.ts`.
- Scene construction: `src/scene/motor.ts`, materials: `src/scene/materials.ts`,
  post chain: `src/engine/post.ts`.

## Determinism

Every visual is a pure function of the frame number (`useCurrentFrame()`): no
`Math.random` (seeded mulberry32 in `src/engine/rng.ts`), no
`requestAnimationFrame`, clocks or React state driving motion, and the effect
composer is always rendered with delta 0. Fonts load behind `delayRender`. A
frame rendered on its own is byte-identical to the same frame inside a full
render. The final pass works on half-float buffers and adds ±1/255 dither to
avoid banding.

## Look development

`scripts/measure-look.py` (numpy + Pillow) measures brightness percentiles,
saturation and hue by tonal range, glow falloff, haze/contrast by region, grain,
detail and vignette. `scripts/lookdev.sh <reference.mp4> <outdir>` renders the
LookDev composition and writes side-by-side comparisons; the final ones are in
`lookdev/` (`compare-<frame>.png`: reference | render | difference) with the
measured tables per round.

## Fonts

Share Tech Mono (SIL Open Font License 1.1, `public/fonts/OFL-ShareTechMono.txt`).
