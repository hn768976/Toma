# fluted-glass

Soft blue lights drift and flare behind vertical ribbed (fluted) glass. Each flute refracts a
mirrored, squeezed slice of the light, with a dark seam and a thin bright glint at its edge. The
piece is 10 s at 30 fps and loops seamlessly.

Built with Remotion 4 and a hand-written WebGL 2 fragment shader. The scene goes into a
half-float target, then the finish pass applies a colour ramp, grain and ±1/255 dither. Every
pixel is a pure function of the frame number: there is no `Math.random`, no
`requestAnimationFrame` and no clock, and all motion is whole cycles over the 300 frames.

## Compositions (4K, 3840×2160, 30 fps, 300 frames)

| ID | What it is |
|---|---|
| `V1-fluted-glass` | Version 1: matches the reference (electric blue) |
| `V2-fluted-glass` | Version 2: identical, except for the **colour palette** |
| `LookDev-fluted-glass` | 3 look-development stills (0.5 s, 2.5 s, 5.0 s of V1) |

## Install and render

```bash
npm ci
# 4K
npx remotion render V1-fluted-glass out/V1-fluted-glass-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-fluted-glass out/V2-fluted-glass-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# 1080p (how the delivered files were made)
npx remotion render V1-fluted-glass out/03-V1-fluted-glass.mp4 --codec=h264 --scale=0.5 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still
npx remotion still V1-fluted-glass out/frame150.png --frame=150 --scale=1 --gl=angle
```

`--gl=angle` is required, because the scene uses WebGL 2. `remotion.config.ts` also sets it.
Preview the compositions with `npm run dev`.

## Version 2: what changes and why

The **colour palette** changes. The electric-blue ramp (navy → blue → lavender-white) is swapped
for a molten ramp that runs from deep plum and magenta through red-orange to amber and cream.

The reason: the piece is camera-locked and flat. A camera change would mostly crop or skew it,
while its whole character comes from one saturated hue. A palette swap is visible at a glance and
keeps the same glass, motion and timing. The only difference is `PALETTES.v2` in `src/config.ts`.

## Where to change things

- **Colours (both palettes):** `PALETTES` in `src/config.ts`. Each entry maps a display
  brightness from 0 to 1 to an sRGB hex colour.
- **Counts and timings:** `src/config.ts`. This covers the number of flutes and their width,
  jitter and slivers, the number of lights and their size, drift and pulse, and the hot-spot flare
  times and positions.
- **Look (exposure, tone curve, glass refraction, seams, glints, softness, grain):** `src/look.ts`.

## Render times (this build machine, CPU-only SwiftShader WebGL)

Measured on the build machine (CPU-only, software WebGL via ANGLE/SwiftShader, no GPU):

| Output | Measured | Per frame |
|---|---|---|
| 1080p (`--scale=0.5`), 300 frames | about 9 min 30 s on its own; 11–12 min while another render ran | ≈ 1.9–2.4 s |
| 4K (`--scale=1`), 30-frame sample from the ZIP test | 221 s marginal for 28 frames (while another render ran) | ≈ 7.9 s (estimate) |

Estimated full 4K render: about 300 × 7.9 s ≈ **40 min per composition** on the same machine. The cost is
the per-pixel loop over every light in the fragment shader; a machine with a GPU-backed Chrome renders it in a
fraction of that time.

## Notes

- On machines that cannot download Remotion's Chrome Headless Shell, `remotion.config.ts` uses a
  local Playwright copy if one exists. Otherwise Remotion's own browser is used.
