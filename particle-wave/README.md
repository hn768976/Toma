# particle-wave

A dark-blue field of glowing dots shaped into slow, rolling waves, with near and far depth of field,
floating out-of-focus dust and a soft streak of light along the far crest. It is a 13-second (390-frame) seamless loop.
Everything is procedural: three.js points rendered into half-float targets, with two-level bloom and
a custom final pass (tone map, vignette, grain, dither). There are no images, video or models.

| Composition | What it is | Size | Frames |
| --- | --- | --- | --- |
| `V1-particle-wave` | Version 1: low, grazing camera (closest match to the reference) | 3840×2160, 30 fps | 390 |
| `V2-particle-wave` | Version 2: high three-quarter camera (the one change) | 3840×2160, 30 fps | 390 |
| `LookDev-particle-wave` | 3 look-development stills (frames 0, 195, 300 of V1) | 3840×2160 | 3 |
| `LoopCheck-V1/V2-particle-wave` | Verification: frame 0 and the frame after the last (must be identical) | 3840×2160 | 2 |

## Install

Requires Node 20.19+ / 22.13+ / 24+.

```bash
npm ci
```

## Render in 4K (3840×2160)

```bash
npx remotion render V1-particle-wave out/V1-particle-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

```bash
npx remotion render V2-particle-wave out/V2-particle-wave-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

One 4K still, for a quick test:

```bash
npx remotion still V1-particle-wave out/V1-frame195-4k.png --frame=195 --scale=1 --gl=angle
```

The 1080p deliverables use the same command with `--scale=0.5`. Preview interactively with `npm run dev`.

**Browser:** Remotion downloads its own Chrome Headless Shell on first render. `remotion.config.ts`
uses a pre-installed Playwright headless shell instead **only if** it exists at the path listed
there (that was needed in the sandbox this was built in, which can't reach the download host).
Otherwise it has no effect.

## Version 2: what changes and why

**V2 changes only the camera angle.** The camera swings about 35° to the right and rises to look down
about 30° (V1 grazes the surface at about 22°). Everything else is identical: the wave motion,
the look, the timing and the loop. Because a higher camera sees less depth range and less of the
back-lit surface, the lens compensates so the image keeps the same exposure and shallow focus as V1:
`CAMERA_V2.dofScale` (3.5, a wider aperture) and `CAMERA_V2.exposureScale` (1.2, opened up slightly). The rows now run diagonally across the frame, and the waves read
as terrain instead of a horizon, so the difference is visible at a glance. The palette was not
changed because the deep-blue glow is the identity of the design. A camera move was not chosen
because the reference's static camera is part of its calm, hypnotic feel.

## Where to change things

- **Colours, light, glow, fog, grain, depth of field:** `src/look.ts`, shared by V1 and V2.
  - `dotColor`, `dotShadowColor`, `sparkleColor`, `ridgeGlowColor`, `dustColor`, `bgCentre`/`bgEdge`
  - `exposure`, `bloomTight`/`bloomWide`, `cocScale`/`cocScaleFar` (blur), `grain`, `vignette`
  - Bokeh size: `dustCocMaxPx` (largest floating-dust circle, px @4K; smaller = smaller bokeh) and
    `cocMaxPx` (largest blur circle on the surface). `dustIntensity` sets how bright the dust is.
- **Counts, layout, timing, cameras:** `src/config.ts`.
  - Duration: `DURATION_IN_FRAMES`.
  - Dot density: `GRID.dotSpacing`/`rowSpacing`. Sparkles: `SPARKLE.fraction`. Dust: `DUST.count`.
  - Waves: `WAVES` (`cycles` must stay whole numbers so the video loops). Far crest: `FAR_RIDGE`.
  - Cameras: `CAMERA_V1`, `CAMERA_V2` (position, target, field of view, focus distance, plus
    `dofScale`/`exposureScale`, the per-camera lens compensation).
  - Random layout: `SEED` (mulberry32; `Math.random` is never used).
- **Shaders:** `src/shaders.ts`. **Render passes:** `src/engine.ts`.

## Determinism

Every frame is a pure function of `useCurrentFrame()`:
- there is no `Math.random`, `requestAnimationFrame`, `Date.now`, clock or temporal accumulation;
- all randomness comes from a seeded mulberry32 at module level;
- the GL scene is created behind `delayRender`.

A frame rendered on its own is byte-identical to the same frame in a full render. All motion
advances by whole cycles per loop, so the frame after the last equals frame 0.

## Render times

Measured on the build machine (software GL via ANGLE, no GPU):

| Composition | 1080p measured (`--scale=0.5`) | 4K estimate (`--scale=1`) |
|---|---|---|
| `V1-particle-wave` | 90 s total, 0.23 s/frame | ≈ 0.9 s/frame, ≈ 6 min total |
| `V2-particle-wave` | 105 s total, 0.27 s/frame | ≈ 1.1 s/frame, ≈ 7 min total |

The 4K figures are estimates: 4K has 4× the pixels of 1080p, and the work here is almost entirely
per-pixel shading, so time scales about 4×. Only single 4K frames were rendered (to test the
project), not full 4K videos. A machine with a GPU will be much faster than these software-GL times.
