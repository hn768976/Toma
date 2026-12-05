# code-hologram

A slow camera drift through a volume of floating holographic code panels:
two sharp hero panels with scrolling code, dozens of further panels and loose
code lines receding into depth, thin construction and dotted lines, wire boxes,
distant blue and violet dashes and a few faint ember lines, with real depth of
field. Built with Remotion and three.js (WebGL 2); all text is generated
pseudo-code drawn into a texture at start-up, no external images or footage.

| Composition | Size | FPS | Frames | Length |
|---|---|---|---|---|
| `V1-code-hologram` | 3840×2160 | 30 | 240 | 8.000 s |
| `V2-code-hologram` | 3840×2160 | 30 | 240 | 8.000 s |
| `LookDev-code-hologram` | 3840×2160 | 30 | 3 | the three look-dev moments (frames 0, 120, 237) |

## Install

Node 20.19+ (or 22.13+ / 24+).

```bash
npm ci
```

## Render in 4K

```bash
npx remotion render V1-code-hologram out/V1-code-hologram-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-code-hologram out/V2-code-hologram-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

(`npm run render:v1` / `npm run render:v2` run the same commands.) For 1080p,
use `--scale=0.5` instead (`npm run render:v1:1080`). Line widths, blur radii
and glyph sizes are defined per 1080 lines and scaled with the render size, so
4K and 1080p look the same.

Preview in the browser with `npm run dev`.

### Render time

Measured on the build machine (a shared cloud container, software GL through
ANGLE, other jobs running at the same time), 1080p with `--scale=0.5`:

| Composition | Frames | Wall time | Per frame |
|---|---|---|---|
| `V1-code-hologram` @ 1080p | 240 | 7 min 59 s | ≈ 2.0 s |
| `V2-code-hologram` @ 1080p | 240 | 9 min 11 s | ≈ 2.3 s |
| either @ 4K (estimate) | 240 | ≈ 35–40 min | ≈ 8–9 s |

The 4K figure is an estimate: the nine depth-of-field slices and their blurs all
scale with the pixel count, so about four times the 1080p time. A machine with a
GPU renders much faster.

## What V2 changes, and why

**V2 changes the camera movement only.** V1 trucks slowly sideways and up past
the panels, like the reference. V2 starts from exactly the same pose and instead
pushes straight in towards the left hero panel (an eased dolly-in of 3.5 units,
no pan), pulling focus with the move so the panel stays sharp and stopping the
virtual lens down as focus comes closer, so the depth of field reads the same as
in V1. The reference is a real 3D space with depth of field, and a push-in shows
that depth (parallax in z, panels growing, the lattice sliding past) in a way the
lateral drift does not, while scene, colours and look are identical.

## Where to change things

- **Colours:** `src/config.ts` → `COLORS`.
- **Counts** (panels, loose code lines, grid / dotted lines, wire boxes, distant
  dashes, ember lines, depth-of-field slices): `src/config.ts` → `COUNTS`.
- **Timings** (line-scroll interval): `src/config.ts` → `TIMING`; camera moves
  (start/end position, look-at, focus, easing): `CAMERA_V1`, `CAMERA_V2`;
  hero-panel placement and camera roll: `LAYOUT`; blur strength: `DOF`.
- **Look** (exposure, tone mapping, bloom, grain, vignette, saturation, panel /
  text / line brightness, depth haze, background level): `src/look.ts`.
- Scene construction: `src/scene/hologram.ts`; code texture: `src/scene/atlas.ts`;
  materials: `src/scene/materials.ts`; depth of field: `src/scene/dofPass.ts`;
  post chain: `src/engine/post.ts`.

## Panels never overlap

Framed panels ("cells") never overlap on screen, in either video. While the
scene is built, every candidate panel is projected through both camera moves
(V1 and V2 share one layout) at 61 points in time, and it is placed only if its
screen rectangle keeps a gap to every panel already placed; hero sub-panels
search outwards from their layout offset until they find free space. Check it
on every frame with:

```bash
node_modules/.bin/esbuild scripts/cells_check.ts --bundle --platform=node --outfile=/tmp/cells_check.js && node /tmp/cells_check.js
```

which reports the number of overlaps (0) and the smallest gap between two
panels in pixels at 1080p. Sample count and minimum gap: `LAYOUT.cellSamples`,
`LAYOUT.cellGap` in `src/config.ts`. Loose code lines without a frame are not
cells and may pass in front of or behind panels.

## How the depth of field works

Every element is additive light (no occlusion), so the frame is exactly the sum
of its depth slices. `SliceDofPass` renders the scene in 9 overlapping slices
(each material weights its fragments into a slice with a tent in 1/depth), blurs
each slice by its own circle of confusion on half-float buffers and adds them up.
This gives clean, artefact-free focus fall-off on thin lines and text, which a
depth-buffer DOF cannot do for transparent geometry.

## Determinism

Every visual is a pure function of the frame number (`useCurrentFrame()`): no
`Math.random` (seeded mulberry32), no `requestAnimationFrame`, clocks or React
state driving motion, and the composer is rendered with delta 0. The font loads
behind `delayRender`. A frame rendered on its own is byte-identical to the same
frame inside a full render. Half-float buffers and ±1/255 dither in the final
pass prevent banding in the dark gradient background.

## Look development

`scripts/measure-look.py` (numpy + Pillow) measures brightness percentiles,
saturation and hue by tonal range, glow falloff, haze/contrast by region, grain,
detail and vignette. `scripts/lookdev.sh <reference.mp4> <outdir>` renders the
LookDev composition and writes side-by-side comparisons; the final ones are in
`lookdev/` (`compare-<frame>.png`: reference | render | difference) with the
measured tables per round.

## Fonts

JetBrains Mono (SIL Open Font License 1.1, `public/fonts/OFL-JetBrainsMono.txt`).
