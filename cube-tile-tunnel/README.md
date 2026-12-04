# cube-tile-tunnel

An 8-second, seamlessly looping flight inside a sphere lined with bevelled metal cube tiles.
Soft electric-blue and steel-white light pools bloom and fade across the walls, single tiles
flare blue, and light glows through the seams on a few beats. Sharp white glints run along
the tile edges in clusters, and the unlit wall sinks to a faint navy grid on black. It is
built in Remotion with three.js 0.178 and pmndrs `postprocessing`, rendered imperatively per
frame. Every pixel is a pure function of the frame number.

| Composition | What it is |
|---|---|
| `V1-cube-tile-tunnel` | Version 1: a roaming, tumbling camera (yaw sweeps, pitch and roll swing) |
| `V2-cube-tile-tunnel` | Version 2: the same scene, filmed with a steady, level orbit |
| `LookDev-cube-tile-tunnel` | Look-dev still: one moment (`moment` 0/1/2, `version` v1/v2) or any `frame` |

All compositions are 3840 × 2160 (16:9), 30 fps, 240 frames (8.000 s), with no audio.

## Install

Node 20.19+ / 22.13+ / 24+.

```console
npm ci
```

## Render in 4K

```console
npx remotion render V1-cube-tile-tunnel out/V1-cube-tile-tunnel-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2-cube-tile-tunnel out/V2-cube-tile-tunnel-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

To render the 1080p deliverables, use `--scale=0.5`; everything else stays the same.
With `--scale=0.5` the WebGL canvas renders natively at 1920 × 1080.

Preview in the studio with `npm run dev`.

If Remotion can't download its headless browser, point it at a local Chrome or Chromium:
`REMOTION_BROWSER_EXECUTABLE=/path/to/chrome npx remotion render ...`. `remotion.config.ts`
picks it up.

## What Version 2 changes, and why

**The camera movement.** V1 is a restless, hand-held-feeling flight that swings left and
right, dips and rolls through the tile sphere. V2 films the same scene, with the same lights,
glints and beats, as one steady, level orbit:
- constant speed;
- no pitch and no roll;
- one turn per loop;
- filmed at an angle: the camera circles a quarter turn round from where it looks, so it
  sees the curved wall obliquely, receding like the side of a tunnel.

The reference is defined by its 3D space and by how the camera discovers the light pools.
Changing the movement keeps the design identical but completely changes how it feels:
- **V1:** energetic and disorienting;
- **V2:** calm and architectural.

Its horizontal tile rows stay level and the wall recedes in perspective, so the difference is visible at a glance. A palette
change would weaken the reference's signature electric-blue/steel contrast. A fixed camera
angle alone would lose the sense of travel.

## Where to change things

| What | File |
|---|---|
| Light pools: colour, brightness, position, size (cone), hot core, beat timing (`pulseAt`, `pulseWidth`) | `src/config.ts` → `LIGHTS` (`BLUE`, `STEEL`, `*_CORE` colours) |
| Tile sphere: tiles per face (count), gap, depth, bevel, jitter, protruding tiles | `src/config.ts` → `SPHERE` |
| Single glowing tiles: share of tiles, colour, strength, beats and stagger | `src/config.ts` → `TILE_GLOW` |
| Light glowing through the seams: patch direction, size, colour, strength and beat | `src/config.ts` → `SEAM_GLOWS` |
| V1 camera keyframes (seconds, yaw, pitch, roll, offset) | `src/config.ts` → `CAMERA_V1` |
| V2 orbit (radius, pitch, roll) | `src/config.ts` → `CAMERA_V2` |
| Duration, fps, size, seed | `src/config.ts` → `COMP`, `SEED` |
| Lens (field of view) | `src/config.ts` → `LENS` |
| Look: exposure, ambient fill, material, edge glints (density, clustering), fog, softening, bloom, vignette, grain, dither | `src/look.ts` → `LOOK` |
| Scene build, shader patch for the edge glints | `src/scene.ts` |
| Renderer, post-processing chain (soften, bloom + ACES, grain and dither) | `src/TileSphere.tsx` |

Timing: the camera keyframes are a periodic spline. The yaw gets exactly one full turn per
loop, and light beats use periodic Gaussian envelopes, so the clip always closes seamlessly.

## Determinism

- **Frame-pure.** Every value comes from `useCurrentFrame()`. Tile placement uses a seeded
  mulberry32. Glints and grain are hashed from geometry, pixel and frame. There's no
  `Math.random`, `Date.now`, `requestAnimationFrame`, `useFrame`, React state or temporal
  anti-aliasing. The post-processing composer is driven manually once per frame, so there's
  no render loop.
- **Precision.** Half-float render targets keep the gradients smooth, with a ±1/255 dither
  that fades to exactly zero on black. The void stays pure black.
- **Byte-identical frames.** A frame rendered alone is byte-identical to the same frame inside
  a full render.
- **Pixel-exact loop.** Frame 240 is pixel-identical to frame 0.

## Render time (measured on a 4-core cloud container, software GL)

| Resolution | Time per frame |
|---|---|
| 1080p (`--scale=0.5`) | 1.49 s (V1), 1.70 s (V2): a full 240-frame render takes about 6–7 min |
| 4K (`--scale=1`, estimated) | about 4.6 s, so about 18–20 min for 240 frames (from a short 4K test: 3 vs 9 frames, startup excluded) |

## Files

- `src/`: the compositions.
- `scripts/measure-look.py`: look metrics.
- `scripts/lookdev.sh`, `quickstats.sh`, `timeline.py`: look-dev helpers. They compare
  against reference frames, which aren't included.
