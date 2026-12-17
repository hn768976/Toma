# coin-growth-arrows (Remotion + three.js)

Flat rows of silver coins grow into stacks on a glossy blue slab, and glowing arrows rise above them.
The scene is original: a generic coin blank with no symbols, text or faces, and no logos or brands.

| Composition | What it is |
|---|---|
| `V1-coin-growth-arrows` | Matches the reference: blue palette, crane-up then slow orbit |
| `V2-coin-growth-arrows` | Same scene, **one change: the colour palette** (violet slab and sky, magenta arrows, silver coins kept) |
| `LookDev-coin-start / -mid / -end` | Look-development stills at the reference's three key moments (frames 15, 120, 297) |
| `LookDev-coin-v2-mid` | Version 2 at frame 120 |

Both videos are 3840×2160, 30 fps, 300 frames (10.000 s), no audio.

## Install

Requires Node 20.19+ or 22.13+.

```bash
npm ci
```

## Render in 4K

```bash
npx remotion render V1-coin-growth-arrows out/03-V1-coin-growth-arrows-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-coin-growth-arrows out/04-V2-coin-growth-arrows-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
# one 4K still
npx remotion still V1-coin-growth-arrows out/03-V1-coin-growth-arrows.png --frame=150 --scale=1 --gl=angle
```

For 1080p, use `--scale=0.5`. The WebGL drawing buffer follows the render scale, so 1080p really renders 1920×1080 pixels and 4K renders 3840×2160 (not a downscale).

Preview with `npm run dev` (Remotion Studio).

## What Version 2 changes, and why

**The colour palette.** The cool single-hue blue becomes deep violet with hot-magenta glowing arrows and a magenta front-edge light; the coins stay silver chrome.
The reference is a fixed product-shot layout whose identity is its single-hue blue grade, so a palette swap changes the read at a glance while every shape, beat and camera move stays identical.
Violet + magenta was chosen from three tested directions (black + gold, violet + magenta, teal + copper; see `lookdev/v2-palette-options.png`) because it is the only one where coins, arrows and background are three clearly separate hues; an earlier emerald + gold version was rejected.
Only `PALETTE_V2` in `src/config.ts` differs from Version 1.

## Where to change things

| What | Where |
|---|---|
| Colours (both versions) | `src/config.ts`: `PALETTE_V1`, `PALETTE_V2` |
| Timing beats (flat → grow → arrows → pulse) | `src/config.ts`: `TIMING` |
| Number, position and height of the stacks | `src/config.ts`: `STACKS` (count = coins per stack), `SPREAD` |
| Arrows (position, height, size, order) | `src/config.ts`: `ARROWS` |
| Camera path | `src/config.ts`: `CAMERA_KEYS` |
| Slab size, angle and corner position | `src/config.ts`: `SLAB` |
| Exposure, tone mapping, light strengths, fog, bloom, glow, reflection, contact shadows, grain, vignette | `src/look.ts` (shared by V1 and V2) |
| Coin model | `models/coin.sculta` (Sculta solid model) → `public/coin.glb` |

The reference's own timing is 0.6–2.0 s for the growth and 1.15 s for the arrows.
For the slower timing in the add-on brief, set `growStart: 1.5`, `growEnd: 4.0` and `arrowsStart: 2.5` in `TIMING`.

## How it's built

- Plain three.js (WebGL 2) inside a Remotion component (`src/engine/ThreeStage.tsx`).
  - The world is created once behind `delayRender` and redrawn from `useCurrentFrame()` only.
  - There's no `useFrame`, `requestAnimationFrame`, `Date.now()` or `Math.random()`.
  - Random values come from a seeded `mulberry32` (`src/engine/random.ts`).
  - Post-processing is called with an explicit delta of 0, so no clock is involved.
- **Coin:** modelled with Sculta.
  - It's a thin disc with a raised rim, a recessed field and a 96-groove reeded edge, and is watertight (strict check).
  - It's exported to GLB and drawn with one `InstancedMesh`.
  - Each coin drops in with a small settle bounce.
  - Hullyeah `inspect` reported the GLB as clean; Sculta's strict mode had already guaranteed a watertight solid, so no Hullyeah repair pass was needed.
- **Light:** the coins are chrome lit by a PMREM environment built from a procedural studio (neutral grey-blue surround and narrow light strips for contrast). A soft key and fill add highlights.
- **Slab:**
  - The top has a custom glossy shader with a blurred planar reflection (a mirrored camera render, mip-blurred), a broad sheen and depth fog.
  - The front edge has a soft cyan line light.
  - Each stack has a contact shadow.
- **Arrows:** SDF arrows with HDR emissive cores (bloom only picks up values above 1) and a soft round halo that fades to zero before the quad edge.
- **Post-processing** (pmndrs `postprocessing`): half-float HDR, then mipmap bloom, vignette, Khronos Neutral tone mapping (keeps the saturated cyan arrows from washing out), frame-seeded grain and a ±1/255 dither, then SMAA.

## Render time (measured on this machine: 4 CPU cores, software WebGL via ANGLE/SwiftShader, no GPU)

| | per frame | whole video (300 frames) |
|---|---|---|
| 1080p (`--scale=0.5`), measured | ≈ 1.2 s (368 s for V1, 356 s for V2, concurrency 2, sharing the CPU with another render) | ≈ 6 min |
| 4K (`--scale=1`), estimated | ≈ 4.5–5 s (4× the pixels; a single 4K still takes ≈ 10 s including browser start-up) | ≈ 25 min |

A machine with a GPU renders much faster.

## Scripts (in `scripts/`)

`scripts/measure-look.py` (included in this ZIP) measures exposure, grade, glow falloff, haze, grain, detail and vignette.
`scripts/compare.py` makes the reference | attempt | difference images in `lookdev/`.
